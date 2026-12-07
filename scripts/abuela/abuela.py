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
  solo V:ID|todos       versión «solo la abuela»: sin las otras voces y con la pregunta escrita arriba
  previa CLAVE          vista previa ligera (H.264, 540p) del vídeo original para el editor
La carpeta raíz llega en la variable de entorno ABUELA_DIR.
"""
import io, json, os, re, shutil, subprocess, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", line_buffering=True)
RAIZ = os.environ.get("ABUELA_DIR") or sys.exit("Falta ABUELA_DIR")
ED = os.path.join(RAIZ, "EDITADOS")
DATOS = os.path.join(ED, "datos")
CLIPS_DIR = os.path.join(RAIZ, "CLIPS POR PREGUNTA")
SOLO_DIR = os.path.join(RAIZ, "CLIPS SOLO ABUELA")
PREVIA_DIR = os.environ.get("ABUELA_PREVIA") or os.path.join(DATOS, "previa")  # fuera de OneDrive: son copias de trabajo
OTRAS = {}  # (vídeo, id) -> frases de otras voces (nieto, padres…) que la versión «solo la abuela» quita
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
    OTRAS.clear()
    for c in leer("clips.json", []):
        cd.CLIPS[(c["video"], c["id"])] = (c["titulo"], c["ini"], c["fin"], tuple(c["quitar"]))
        if "otras" in c:
            OTRAS[(c["video"], c["id"])] = [int(i) for i in c["otras"]]
    cd.CORRECCIONES.clear()
    for v, m in leer("correcciones.json", {}).items():
        cd.CORRECCIONES[v] = {int(k): t for k, t in m.items()}
    if not os.path.exists(os.path.join(DATOS, "rutas.json")):
        escribir("rutas.json", rutas_actuales())


def es_pregunta(texto):
    """Primera sugerencia de «otra voz»: quien entrevista suele preguntar. Se corrige a mano en el editor."""
    t = texto.strip()
    return "¿" in t or t.endswith("?")


_VOCES_AUTO = None


def voces_auto():
    global _VOCES_AUTO
    if _VOCES_AUTO is None:
        _VOCES_AUTO = leer("voces_auto.json", {})
    return _VOCES_AUTO


def analizar_voces(k):
    """Separa la voz de la abuela de las demás por el audio (tono, timbre y volumen) y lo guarda como sugerencia.
    Agrupa las frases del vídeo en dos voces; la abuela es la que más tiempo habla."""
    import numpy as np
    sr, win, hop = 16000, 400, 160
    datos = cl.transcripcion(k)
    print(f"Escuchando las voces del vídeo {k}…", flush=True)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", datos["video"], "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"],
                         capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    puntos = 700 * (10 ** (np.linspace(mel(80), mel(7600), 26) / 2595) - 1)
    bins = np.floor(513 * puntos / sr).astype(int)
    filtros = np.zeros((24, 257))
    for b in range(24):
        a, c, d = bins[b], bins[b + 1], bins[b + 2]
        filtros[b, a:c] = (np.arange(a, c) - a) / max(1, c - a)
        filtros[b, c:d] = (d - np.arange(c, d)) / max(1, d - c)
    ids, rasgos, durs = [], [], []
    for s in datos["segments"]:
        trozo = x[int(s["start"] * sr):int(s["end"] * sr)]
        if len(trozo) < win * 3:
            continue
        n = 1 + (len(trozo) - win) // hop
        tramas = trozo[np.arange(win)[None, :] + hop * np.arange(n)[:, None]] * np.hanning(win)
        energia = np.sqrt((tramas ** 2).mean(1)) + 1e-9
        voz = tramas[energia >= np.percentile(energia, 50)]
        espectro = np.log((np.abs(np.fft.rfft(voz, 512)) ** 2) @ filtros.T + 1e-10).mean(0)
        f0s = []
        for fr in voz[::max(1, len(voz) // 40)]:
            ac = np.correlate(fr, fr, "full")[win - 1:]
            j = sr // 400 + int(np.argmax(ac[sr // 400:sr // 75]))
            if ac[0] > 0 and ac[j] / ac[0] > 0.35:
                f0s.append(sr / j)
        ids.append(s["id"]); durs.append(s["end"] - s["start"])
        rasgos.append([20 * np.log10(np.median(energia)), np.log(np.median(f0s)) if f0s else np.nan, *(espectro - espectro.mean())])
    resultado = {}
    if len(ids) >= 4:
        F = np.array(rasgos)
        F[np.isnan(F[:, 1]), 1] = np.nanmedian(F[:, 1])
        Z = (F - F.mean(0)) / (F.std(0) + 1e-9)
        Z[:, 0] *= 0.3; Z[:, 1] *= 4.0; Z[:, 2:] *= 0.35  # el tono es lo que mejor distingue las voces
        centros = np.array([Z[np.argmin(F[:, 1])], Z[np.argmax(F[:, 1])]])
        for _ in range(30):
            grupo = np.argmin(((Z[:, None, :] - centros[None]) ** 2).sum(2), 1)
            centros = np.array([Z[grupo == g].mean(0) if (grupo == g).any() else centros[g] for g in range(2)])
        abuela = int(np.argmax([sum(d for d, g in zip(durs, grupo) if g == c) for c in range(2)]))
        resultado = {str(i): ("abuela" if g == abuela else "otra") for i, g in zip(ids, grupo)}
    todas = leer("voces_auto.json", {})
    todas[k] = resultado
    escribir("voces_auto.json", todas)
    voces_auto()[k] = resultado
    print(f"Voces analizadas: {sum(v == 'otra' for v in resultado.values())} frases de otras personas.", flush=True)


def otras_voces(v, sid):
    """Frases que no son de la abuela: lo marcado a mano en el editor, si no lo que sugiere el audio y, sin análisis, las preguntas."""
    if (v, sid) in OTRAS:
        return OTRAS[(v, sid)]
    _, ini, fin, quitar = cd.CLIPS[(v, sid)]
    segs = {s["id"]: s for s in cl.transcripcion(v)["segments"]}
    dentro = [i for i in range(ini, fin + 1) if i in segs and i not in quitar]
    auto = voces_auto().get(v)
    if auto:
        otras = [i for i in dentro if auto.get(str(i)) == "otra"]
        if len(otras) < len(dentro):
            return otras
        # Si el audio no deja ninguna frase de la abuela (varias voces parecidas), se usa la regla de las preguntas.
    return [i for i in dentro if es_pregunta(segs[i]["text"])]


def ruta_solo(rel):
    return os.path.join("CLIPS SOLO ABUELA", os.path.relpath(rel, "CLIPS POR PREGUNTA"))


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
        for version, (v_rel, n_rel) in enumerate(((viejo, nuevo), (ruta_solo(viejo), ruta_solo(nuevo)))):
            for ext in (".mp4", ".srt"):
                origen = os.path.join(RAIZ, v_rel[:-4] + ext)
                if os.path.exists(origen):
                    tmp = os.path.join(os.path.dirname(os.path.join(RAIZ, v_rel)), f"_mover_{version}_{i}{ext}")
                    os.replace(origen, tmp)
                    temporales.append((tmp, os.path.join(RAIZ, n_rel[:-4] + ext)))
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
        solo = os.path.join(RAIZ, ruta_solo(rel))
        temas[ntm - 1]["clips"].append({
            "otras": otras_voces(v, sid), "otrasRevisadas": (v, sid) in OTRAS,
            "rutaSolo": ruta_solo(rel).replace("\\", "/") if os.path.exists(solo) else None,
            "srtSolo": ruta_solo(rel)[:-4].replace("\\", "/") + ".srt" if os.path.exists(solo[:-4] + ".srt") else None,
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
            if os.path.exists(os.path.join(RAIZ, ruta_solo(cl.ruta_clip(v, sid)))):
                hacer_solo(v, sid, n, tema, ntm)  # mantiene al día la versión «solo la abuela» si ya existía
            break
    else:
        sys.exit("No existe ese clip.")
    escribir("rutas.json", rutas_actuales())
    excel()


def hacer_solo(v, sid, n, tema, ntm):
    """Clip sin narrador: solo las frases de la abuela y la pregunta escrita arriba durante todo el clip."""
    _, ini, fin, quitar = cd.CLIPS[(v, sid)]
    fuera = set(quitar) | set(otras_voces(v, sid))
    ids = [i for i in range(ini, fin + 1) if i not in fuera]
    segs = {s["id"] for s in cl.transcripcion(v)["segments"]}
    if not any(i in segs for i in ids):
        print(f"{n:03d}: no queda ninguna frase de la abuela; revisa las voces de este clip.")
        return None
    pregunta = next(f[3] for f in ge.FILAS if (f[1], f[2]) == (v, sid)).strip() or cd.CLIPS[(v, sid)][0]
    rel = ruta_solo(cl.ruta_clip(v, sid))
    partir_original, dur_original = cl.partir, cl.DUR_TITULO

    def partir(texto, maxc):  # la pregunta se ve entera, en tantas líneas como haga falta
        bloques = partir_original(texto, maxc)
        return ["\n".join(bloques)] if texto == pregunta else bloques

    cl.partir, cl.DUR_TITULO = partir, 10 ** 6
    try:
        ruta, estado = cl.hacer_clip(v, sid, n, tema, ntm, True, solo_ids=ids, carpeta=os.path.dirname(os.path.join(RAIZ, rel)),
                                     nombre=os.path.basename(rel)[:-4], con_tema=False, titulo=pregunta)
    finally:
        cl.partir, cl.DUR_TITULO = partir_original, dur_original
    if estado == "ERROR":
        sys.exit("ffmpeg no pudo generar la versión solo la abuela.")
    print(f"{n:03d} solo la abuela ({estado}): {os.path.relpath(ruta, RAIZ)}", flush=True)
    return ruta


def solo(clave):
    colocar()
    elegidos = None if clave in ("", "todos") else {(clave.split(":")[0], int(clave.split(":")[1]))}
    for v in sorted({v for _, v, sid, _, _ in cl.lista() if not elegidos or (v, sid) in elegidos}):
        if v not in voces_auto():
            analizar_voces(v)
    hechos = 0
    for n, v, sid, tema, ntm in cl.lista():
        if elegidos and (v, sid) not in elegidos:
            continue
        if hacer_solo(v, sid, n, tema, ntm):
            hechos += 1
    if elegidos and not hechos:
        sys.exit("No se pudo generar la versión solo la abuela de ese clip.")
    print(f"Versiones solo la abuela listas: {hechos}")


def previa(k):
    """Copia ligera del vídeo original con los mismos tiempos, para escuchar cada frase en el editor."""
    nombre = ge.V.get(k) or sys.exit("No existe ese vídeo.")
    origen = cl.transcripcion(k)["video"]
    os.makedirs(PREVIA_DIR, exist_ok=True)
    destino = os.path.join(PREVIA_DIR, f"{k}.mp4")
    print(f"Preparando la vista previa de {nombre}…", flush=True)
    comun = ["-vf", "scale=-2:540", "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", destino + ".tmp.mp4"]
    nvenc = ["-c:v", "h264_nvenc", "-preset", "p4", "-cq", "30", "-pix_fmt", "yuv420p"]
    for entrada, codec in ((["-hwaccel", "cuda"], nvenc), ([], nvenc),
                           ([], ["-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p"])):
        r = subprocess.run(["ffmpeg", "-y", "-v", "error", *entrada, "-i", origen, *codec, *comun])
        if r.returncode == 0:
            os.replace(destino + ".tmp.mp4", destino)
            print("Vista previa lista.")
            if k not in voces_auto():
                analizar_voces(k)
            return
    sys.exit("ffmpeg no pudo preparar la vista previa.")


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
                "transcribir": lambda: transcribir(arg), "solo": lambda: solo(arg), "previa": lambda: previa(arg)}
    if orden not in acciones:
        sys.exit(__doc__)
    acciones[orden]()
    print("TERMINADO" if orden != "biblioteca" else "", end="\n" if orden != "biblioteca" else "")
