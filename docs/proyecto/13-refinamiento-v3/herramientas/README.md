# Herramientas documentales

No se instalan dependencias en las aplicaciones. Las fuentes, el render y la galer?a est?n en `../fuentes/`.

- `node ../fuentes/renderizar.cjs`: regenera los 21 SVG vigentes desde `modelos.cjs`.
- `node ../fuentes/ux.cjs`: regenera las 10 l?minas HTML de `../mockups/`.
- `node ../fuentes/galeria.cjs`: reconstruye la galer?a y `manifest-v3.json` con hashes.
- `node ../fuentes/verificar.cjs <directorio-absoluto-opcional>`: usa Playwright de `apps/storefront`; valida geometr?a, anclaje, cruces, superposici?n, grupos, IDs, enlaces, im?genes, consistencia fuente/exportaci?n y hashes. Devuelve error si algo falla.

Las exportaciones PNG de las l?minas UX y las hojas de contacto se generan fuera de Git. Los videos, trazas y logs no se versionan.
