---
name: contexto-app
description: Carga el contexto vigente de una app de Educame (ficha, criterios confirmados, reglas y últimos cambios) antes de diseñar o cambiar algo. Úsala al empezar cualquier encargo sobre Profesor Particular, ESO Adultos, Inglés, Diplomator, GADEOS, LA TERRAZA u otra app, o cuando no sepas qué preferencias aplica el propietario.
---

# Contexto de una app

1. Identifica la app por su ID: `profesor`, `eso`, `ingles`, `diplomator`, `universidad`, `facturas`, `hazlotu`, `gadeos`, `control` (LA TERRAZA) o `ecosistema` (varias).
2. Lee las reglas comunes: `AGENTS.md`, la sección pertinente de `docs/guia-desarrollo-educame.md` y `docs/FASE2-CHECKPOINT.md` (estado vigente y qué está pausado).
3. Si LA TERRAZA está abierta, exporta la memoria de la app (criterios confirmados por el propietario):
   ```powershell
   (Invoke-RestMethod 'http://127.0.0.1:4317/api/memoria/exportar?format=md&app=<id>').text
   ```
   Si no responde, usa la ficha de `scripts/educame-dashboard/project-context.mjs` y dilo en la entrega.
4. Ejecuta `git fetch origin` y `npm run bitacora` para ver qué ha cambiado y quién trabaja en qué. Busca relevos abiertos en `docs/relevos/`.
5. Localiza el punto de entrada y las pruebas de la app en `docs/auditoria-ecosistema.md` (tabla por producto) y en `tests/` (`<app>-*-browser*.cjs`).

Resume en 5 líneas: público, reglas que afectan al encargo, archivos que vas a tocar, pruebas que pasarás y riesgos (progreso guardado, licencias, contenido existente). No inventes preferencias: si falta una decisión del propietario, pregúntala.
