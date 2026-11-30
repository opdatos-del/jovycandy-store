# Auditoría y optimización UX DEV

**Estado:** PROPUESTO. Ninguna pantalla se declara revisada visualmente en este incremento. Evidencia anterior: `docs/100-AUDITORIA-UX-INTEGRAL.md` (desktop 1440, tablet 768 y móvil 390; capturas locales no versionadas). Sus cifras LCP/CLS son sintéticas en dev, no medición nueva ni p75 real.

## Plan de inspección

Usar navegador real con backend y datos de laboratorio **aislados**; registrar ID de corrida, viewport 375/390/768/1280/1440 y 1920 si aporta, idioma, datos, zoom 200 %, estado de carga y ruta. Recorrer home, navegación móvil, categorías/colecciones, búsqueda/filtros, ficha/galería/variantes/Rings, favoritos, carrito/drawer, checkout/confirmación, login/registro y cuenta (pedidos, listas, direcciones, perfil, avisos). Capturar antes/después con mismas condiciones y verificar teclado, foco, lector de pantalla y `prefers-reduced-motion`; axe no sustituye pruebas manuales.

| Hallazgo previo | Evidencia previa | Severidad | Estado actual |
| --- | --- | --- | --- |
| Saltos de carrito frío | `docs/100` midió CLS 0,1749→0,0572 en dev tras skeleton | P2 | Cambio histórico implementado; regresión pendiente |
| Categorías con conteo cero | `docs/100`, captura `after/desktop-catalogo.png` | P2 | Decisión de contenido pendiente; no ocultar sin datos fiables |
| Ficha móvil/barra sticky, zoom y teclado | `docs/100`, pendientes | P2 | Revisión actual pendiente |
| Checkout Stripe conectado y 3DS | `docs/96`–`97` | P1 potencial | Bloqueado hasta claves nuevas; no cambiar captura |

## Medición antes de cambios

Registrar build representativo separado de `next dev`: LCP, INP, CLS, TTFB, latencia CMS/comercio, peso de imágenes, JS y secuencia de interacción; documentar método, red/dispositivo y muestra. Investigar `apps/storefront/src/app/[locale]/layout.tsx` y `getHomeContent(locale)` sin atribuirles lentitud sin medición. Revisar `next/image` y assets Rings sin convertir imágenes o animaciones indiscriminadamente. Objetivos LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 solo evaluables con muestra representativa (preferentemente p75).

Inspección de código al corte: el layout espera contenido CMS de siete endpoints en paralelo para todas las rutas del locale; el catálogo editorial lee hasta 1.000 productos y filtra por canal en memoria; `CatalogPage` filtra y pagina en cliente. Son candidatos a **medición**, no defectos de rendimiento demostrados. Para >1.000, el límite actual sí impide garantizar cobertura completa.

La matriz nueva de hallazgos debe contener pantalla, problema, impacto, evidencia visual, reproducción, severidad, corrección, implementación y validación posterior. Prioridad P0/P1 del flujo de compra; mantener identidad JovyCandy y no introducir efectos decorativos costosos. **Cambios UX nuevos / capturas comparables / métricas nuevas:** ninguno todavía.
