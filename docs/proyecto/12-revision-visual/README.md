# Colección visual V2

**Versión 2.0 · 2026-12-03 · Estado:** documentación revisada, release NO-GO
**Alcance:** selección gráfica B2C del corte `dev` `24a3565`.
**Referencias:** [galería](galeria.html), [auditoría](AUDITORIA-VISUAL.md), [revisión](REVISION-FINAL.md), [arquitectura](../03-arquitectura/ARQUITECTURA.md).
**Límites:** los mockups AS-IS son interpretativos; sólo las fichas EV son capturas de la aplicación ejecutada.
**Historial:** v2 — 89 recursos originales auditados; 33 entradas aprobadas; 15 capturas reales nuevas.

## Entradas
- **[Galería navegable](galeria.html)** con arquitectura, procesos, infraestructura, datos, plan, storefront, Admin y evidencia.
- [Convenciones visuales](SISTEMA-VISUAL.md) · [documento de arquitectura](../03-arquitectura/ARQUITECTURA.md) · [QA](../08-pruebas-calidad/RESULTADOS.md).
- Fuentes: [diagramas.cjs](diagramas.cjs), [ui.cjs](ui.cjs), [evidencias.cjs](evidencias.cjs), [galeria.css](galeria.css).
- Verificación: `node verificar.cjs <carpeta-absoluta>` (Playwright local; no inicia servidores).
- Originales conservados: [Mermaid/SVG V1](../03-arquitectura/DIAGRAMAS.md), [30 láminas V1](../04-diseno-ux-ui/mockups.html), [capturas anteriores](../10-evidencias/CAPTURAS.md) y [matriz antes/después](AUDITORIA-VISUAL.md).

## Selección recomendada
1. **[D19 · Checkout 200 y consulta 504](svg/D19.svg)** — fallo reproducido con límites explícitos.
2. **[D02 · Contenedores y fronteras](svg/D02.svg)** — lectura rápida de la arquitectura ejecutada.
3. **[D10 · Ambientes y topología](svg/D10.svg)** — separa laboratorio, CI, staging y producción.
4. **[EV-014 · Dashboard autenticado](fichas/EV-014.html)** — captura real con datos DEMO.
5. **[EV-015 · Configuración y persistencia](fichas/EV-015.html)** — el Visual Manager en ejecución.
6. **[EV-016 · Rings reposo/hover](fichas/EV-016.html)** — comparación de capas y móvil.
7. **[UX02 · Catálogo y ficha](fichas/UX02.html)** — representación con producto real, precio y presentación.
8. **[UX09 · Pedido confirmado](fichas/UX09.html)** — resultado LAB sin insinuar cobro o despacho.

Las láminas marcadas TO-BE (UX08, D22, D31) explican una necesidad o dependencia; no son funcionalidad entregada.