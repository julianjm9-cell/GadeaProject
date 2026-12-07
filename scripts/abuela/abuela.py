"""Puente entre LA TERRAZA y los scripts de los vídeos de la abuela.

No modifica los scripts originales ni los vídeos en bruto: carga los datos editables desde
EDITADOS/datos/*.json (los crea la primera vez a partir de los .py), los aplica sobre los
diccionarios de clips_datos y generar_excel y llama a las mismas funciones.

Uso: python abuela.py <orden> [argumento]
  biblioteca            JSON con temáticas, clips, vídeos, resúmenes y vídeos sin procesar
  guardar               coloca los clips en su carpeta y nombre actuales y regenera el Excel
  clip V:ID             rehace ese clip y regenera el Excel
  video CLAVE           rehace el vídeo editado completo (montar.py)
  resumen               rehace el resumen y su versión para compartir
  transcribir ARCHIVO   transcribe un vídeo nuevo, lo registra y monta su versión editada
  excel                 regenera el Excel
La carpeta raíz llega en la variable de entorno ABUELA_DIR.
"""
import io, json, os, re, shutil, subprocess, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", line_buffering=True)
RAIZ = os.environ.get("ABUELA_DIR") or sys.exit("Falta ABUELA_DIR")
ED = os.path.join(RAIZ, "EDITADOS")
DATOS = os.path.join(ED, "datos")
CLIPS_DIR = os.path.join(RAIZ, "CLIPS POR PREGUNTA")
sys.path.insert(0, ED)
os.chdir(ED)

import generar_excel as ge  # noqa: E402
import clips_datos as cd  # noqa: E402
import clips as cl  # noqa: E402


def leer(nombre, defecto):
    ruta = os.path.join(DATOS, nombre)
    if not os.path.exists(ruta):
        return defecto
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def escribir(nombre, valor):
    os.makedirs(DATOS, exist_ok=True)
    ruta = os.path.join(DATOS, nombre)
    with open(ruta + ".tmp", "w", encoding="utf-8") as f:
        json.dump(valor, f, ensure_ascii=False, indent=1)
    os.replace(ruta + ".tmp", ruta)


def exportar():
    """Primera vez: copia los datos de los .py a JSON editables."""
    if os.path.exists(os.path.join(DATOS, "clips.json")):
        return
    escribir("videos.json", dict(ge.V))
    escribir("temas.json", list(ge.ORDEN_TEMAS))
    escribir("preguntas.json", [dict(zip(("tema", "video", "id", "pregunta", "respuesta", "estado", "notas"), f))
                                for f in ge.FILAS])
    escribir("clips.json", [{"video": v, "id": i, "titulo": t, "ini": a, "fin": b, "quitar": list(q)}
                            for (v, i), (t, a, b, q) in cd.CLIPS.items()])
    escribir("correcciones.json", {v: {str(k): t for k, t in m.items()} for v, m in cd.CORRECCIONES.items()})


def cargar():
    exportar()
    videos = leer("videos.json", {})
    ge.V.update(videos)
    for k, nombre in videos.items():
        if k not in ge.MAPAS and os.path.exists(os.path.join(ED, nombre, "transcripcion.json")):
            ge.MAPAS[k] = ge.cargar_mapa(nombre)
    ge.FILAS[:] = [(p["tema"], p["video"], p["id"], p["pregunta"], p["respuesta"], p["estado"], p["notas"])
                   for p in leer("preguntas.json", [])]
    ge.ORDEN_TEMAS[:] = leer("temas.json", ge.ORDEN_TEMAS)
    ge.COLOR_TEMA.clear()
    ge.COLOR_TEMA.update({t: ge.COLORES[i % len(ge.COLORES)] for i, t in enumerate(ge.ORDEN_TEMAS)})
    cd.CLIPS.clear()
    cd.CLIPS.update({(c["video"], c["id"]): (c["titulo"], c["ini"], c["fin"], tuple(c["quitar"]))
                     for c in leer("clips.json", [])})
    cd.CORRECCIONES.clear()
    for v, m in leer("correcciones.json", {}).items():
        cd.CORRECCIONES[v] = {int(k): t for k, t in m.items()}
    if not os.path.exists(os.path.join(DATOS, "rutas.json")):
        escribir("rutas.json", rutas_actuales())


def rutas_actuales():
    """{"V:ID": ruta relativa del .mp4} con la numeración y los nombres vigentes."""
    return {f"{v}:{sid}": cl.ruta_clip(v, sid) for _, v, sid, _, _ in cl.lista()}


def colocar():
    """Mueve los clips ya generados si cambió su título, temática o número. No re-renderiza."""
    anteriores = leer("rutas.json", {})
    nuevas = rutas_actuales()
    movimientos = [(anteriores[k], r) for k, r in nuevas.items() if anteriores.get(k) and anteriores[k] != r]
    temporales = []
    for i, (viejo, nuevo) in enumerate(movimientos):  # en dos pasos, por si dos clips se intercambian el nombre
        for ext in (".mp4", ".srt"):
            origen = os.path.join(RAIZ, viejo[:-4] + ext)
            if os.path.exists(origen):
                tmp = os.path.join(CLIPS_DIR, f"_mover_{i}{ext}")
                os.replace(origen, tmp)
                temporales.append((tmp, os.path.join(RAIZ, nuevo[:-4] + ext)))
    for tmp, destino in temporales:
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        os.replace(tmp, destino)
    escribir("rutas.json", nuevas)
    if movimientos:
        print(f"Clips recolocados: {len(movimientos)}")


def duracion(ruta, cache):
    try:
        clave, marca = os.path.relpath(ruta, RAIZ), os.path.getmtime(ruta)
    except OSError:
        return None
    if cache.get(clave, [None])[0] != marca:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ruta],
                             capture_output=True, text=True).stdout.strip()
        cache[clave] = [marca, float(out) if re.match(r"^[\d.]+$", out) else None]
    return cache[clave][1]


def biblioteca():
    cache = leer("_duraciones.json", {})
    preguntas = {(f[1], f[2]): f for f in ge.FILAS}
    temas = [{"numero": n, "nombre": t, "clips": []} for n, t in enumerate(ge.ORDEN_TEMAS, 1)]
    for n, v, sid, tema, ntm in cl.lista():
        f = preguntas[(v, sid)]
        titulo, ini, fin, quitar = cd.CLIPS[(v, sid)]
        rel = cl.ruta_clip(v, sid)
        mp4 = os.path.join(RAIZ, rel)
        temas[ntm - 1]["clips"].append({
            "clave": f"{v}:{sid}", "numero": n, "video": v, "id": sid, "titulo": titulo, "tema": tema,
            "pregunta": f[3], "respuesta": f[4], "estado": f[5], "notas": f[6], "ini": ini, "fin": fin,
            "quitar": list(quitar), "ruta": rel.replace("\\", "/") if os.path.exists(mp4) else None,
            "srt": rel[:-4].replace("\\", "/") + ".srt" if os.path.exists(mp4[:-4] + ".srt") else None,
            "duracion": duracion(mp4, cache)})
    videos = []
    for k, nombre in ge.V.items():
        carpeta = os.path.join(ED, nombre)
        trans = os.path.join(carpeta, "transcripcion.json")
        if not os.path.exists(trans):
            continue
        editado = os.path.join(carpeta, nombre + "_editado.mp4")
        with open(trans, encoding="utf-8") as fh:
            dur = json.load(fh)["duration"]
        videos.append({"clave": k, "nombre": nombre, "duracion": dur,
                       "temas": [t for t in ge.ORDEN_TEMAS if any(f[0] == t and f[1] == k for f in ge.FILAS)],
                       "clips": sum(1 for f in ge.FILAS if f[1] == k),
                       "editado": os.path.relpath(editado, RAIZ).replace("\\", "/") if os.path.exists(editado) else None,
                       "srt": os.path.relpath(editado[:-4] + ".srt", RAIZ).replace("\\", "/")
                       if os.path.exists(editado[:-4] + ".srt") else None,
                       "duracionEditado": duracion(editado, cache)})
    resumenes = []
    for carpeta in (RAIZ, os.path.join(RAIZ, "RESUMEN")):
        if os.path.isdir(carpeta):
            for nombre in sorted(os.listdir(carpeta)):
                if nombre.lower().startswith("resumen") and nombre.lower().endswith(".mp4"):
                    ruta = os.path.join(carpeta, nombre)
                    resumenes.append({"nombre": nombre[:-4], "ruta": os.path.relpath(ruta, RAIZ).replace("\\", "/"),
                                      "duracion": duracion(ruta, cache), "tamano": os.path.getsize(ruta)})
    procesados = set(ge.V.values())
    nuevos = []
    for carpeta in (RAIZ, os.path.join(RAIZ, "BRUTO")):
        if os.path.isdir(carpeta):
            for nombre in sorted(os.listdir(carpeta)):
                base = nombre[:-4]
                if nombre.lower().endswith(".mp4") and base not in procesados and not nombre.lower().startswith("resumen") \
                        and not re.search(r" \(\d+\)$", base):
                    nuevos.append({"nombre": nombre, "ruta": os.path.relpath(os.path.join(carpeta, nombre), RAIZ).replace("\\", "/"),
                                   "tamano": os.path.getsize(os.path.join(carpeta, nombre))})
    escribir("_duraciones.json", cache)
    print(json.dumps({"temas": temas, "videos": videos, "resumenes": resumenes, "nuevos": nuevos,
                      "estados": [ge.R, ge.P, ge.S, ge.D]}, ensure_ascii=False))


def excel():
    try:
        ge.crear_excel()
    except PermissionError:
        print("AVISO: no se pudo guardar el Excel. Ciérralo si está abierto y pulsa «Actualizar Excel».")


def clip(clave):
    v, sid = clave.split(":")
    sid = int(sid)
    colocar()
    for n, vv, ss, tema, ntm in cl.lista():
        if (vv, ss) == (v, sid):
            print(f"Generando el clip {n:03d}…", flush=True)
            ruta, estado = cl.hacer_clip(v, sid, n, tema, ntm, True)
            if estado == "ERROR":
                sys.exit("ffmpeg no pudo generar el clip.")
            print(f"Clip listo ({estado}): {os.path.relpath(ruta, RAIZ)}")
            break
    else:
        sys.exit("No existe ese clip.")
    escribir("rutas.json", rutas_actuales())
    excel()


def video(k):
    nombre = ge.V.get(k) or sys.exit("No existe ese vídeo.")
    print(f"Montando {nombre}…", flush=True)
    r = subprocess.run([sys.executable, "-u", "montar.py", nombre], cwd=ED)
    if r.returncode:
        sys.exit("montar.py terminó con error.")
    ge.MAPAS[k] = ge.cargar_mapa(nombre)
    excel()


def resumen():
    import resumen as rs
    print("Rehaciendo las piezas del resumen. Tarda unos minutos.", flush=True)
    sys.argv = ["resumen.py", "--forzar"]
    rs.main()
    salida = rs.SALIDA
    compartir = salida[:-4] + " (para compartir).mp4"
    print("Comprimiendo la versión para compartir…", flush=True)
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-stats", "-i", salida, "-c:v", "h264_nvenc", "-preset", "p7",
                        "-tune", "hq", "-multipass", "fullres", "-rc", "vbr", "-b:v", "2400k", "-maxrate", "4000k",
                        "-bufsize", "8000k", "-profile:v", "high", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
                        "-movflags", "+faststart", compartir])
    if r.returncode:
        sys.exit("No se pudo comprimir la versión para compartir.")
    print("Resumen listo.")


def transcribir(rel):
    ruta = os.path.normpath(os.path.join(RAIZ, rel))
    if not ruta.startswith(RAIZ) or not os.path.isfile(ruta):
        sys.exit("No encuentro ese vídeo.")
    nombre = os.path.basename(ruta)[:-4]
    print(f"Transcribiendo {nombre} con Whisper…", flush=True)
    r = subprocess.run([sys.executable, "-u", "transcribir.py", ruta, "medium"], cwd=ED)
    if r.returncode:
        sys.exit("La transcripción falló.")
    videos = leer("videos.json", {})
    if nombre not in videos.values():
        letra = next(chr(c) for c in range(ord("A"), ord("Z") + 1) if chr(c) not in videos)
        videos[letra] = nombre
        escribir("videos.json", videos)
        ge.V[letra] = nombre
        ge.MAPAS[letra] = ge.cargar_mapa(nombre)
        print(f"Registrado como vídeo {letra}.")
    k = next(k for k, n in ge.V.items() if n == nombre)
    video(k)


if __name__ == "__main__":
    orden = sys.argv[1] if len(sys.argv) > 1 else ""
    arg = sys.argv[2] if len(sys.argv) > 2 else ""
    cargar()
    acciones = {"biblioteca": biblioteca, "guardar": lambda: (colocar(), excel()), "excel": excel,
                "clip": lambda: clip(arg), "video": lambda: video(arg), "resumen": resumen,
                "transcribir": lambda: transcribir(arg)}
    if orden not in acciones:
        sys.exit(__doc__)
    acciones[orden]()
    print("TERMINADO" if orden != "biblioteca" else "", end="\n" if orden != "biblioteca" else "")
