# Herramientas documentales

No se instalan dependencias en las aplicaciones. Las fuentes, el render y la galería están en `../fuentes/`.

- `node ../fuentes/renderizar.cjs`: regenera los 17 SVG V3.
- `node ../fuentes/galeria.cjs`: reconstruye la galería y `manifest-v3.json`.
- `node ../fuentes/verificar.cjs <directorio-absoluto-opcional>`: usa Playwright de `apps/storefront`; valida texto, nodos, enlaces, imágenes y genera PNG a 2× si se indica un destino.

El paquete ZIP se prepara fuera de Git. Los videos, trazas y logs no se versionan.
