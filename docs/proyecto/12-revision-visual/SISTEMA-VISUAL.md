# Sistema documental visual · JovyCandy 3.0

**Versión 2.0 · 2026-12-03 · Estado: documentación B2C**
**Alcance:** diagramas técnicos, láminas de interfaz y evidencia gráfica.
**Referencias:** [arquitectura](../03-arquitectura/ARQUITECTURA.md), [tokens de producto](../04-diseno-ux-ui/UX-UI.md), [galería](galeria.html).
**Límite:** el sistema de documentación no sustituye los componentes ni cambia la interfaz de las aplicaciones.
**Historial:** v2.0 — convención y catálogo navegable.

## Lenguaje visual

| Uso | Superficie / tinta | Etiqueta requerida |
|---|---|---|
| Interfaz pública o Admin | `#EAF3FC` / `#24598B` | Interfaz y nombre de frontera |
| Backend y lógica | `#F0EDFA` / `#58427F` | Aplicación, API o workflow |
| Datos y almacenamiento | `#E7F4ED` / `#285F4C` | Datos, módulo o proveedor |
| Infraestructura o actor | `#ECF0F4` / `#42566A` | Infraestructura, actor o entorno |
| Pendiente | `#FFF3D9` / `#78510D` | Propuesta, dependencia o condición |
| Fallo | `#FCEBEC` / `#9D3443` | Resultado concreto, como 504 o rechazo |

**Figuras técnicas:** Arial/Helvetica local; en `viewBox` de 1280, título 35, pregunta 18, nodo 17, mensajes 14 y etiquetas 11–12. Margen horizontal 48, borde de nodo 1.3, esquinas de 12, flecha direccional y rótulo de mecanismo. La línea discontinua representa dependencia condicionada, relación lógica o estado no confirmado según leyenda local. Un paso sobre la propia línea de vida no representa un mensaje HTTP.

**Láminas de producto:** azul comercial `#0D3B6E`, crema `#FFFAF0`, arena `#FFFDF7`, turquesa `#007F7B`; activos versionados y datos DEMO explícitos. Medusa usa superficie neutral; resolución desktop ilustrada. La galería refluye para leer los documentos, sin implicar que Admin soporte el diseño móvil mostrado por el navegador de la galería.

**Encabezado y pie:** ID, versión, título, pregunta o propósito y estado. El pie contiene condición de lectura o anotación. En evidencia se agregan fecha, ambiente, SHA, tarea, resultado y vínculo al original. Las anotaciones están fuera del área rasterizada. Ampliar mediante el vínculo a la fuente visual, no estirar una miniatura.

**Estados:** `AS-IS` = deriva de código/evidencia; `TO-BE` = propuesta o dependencia sin validación; `CAPTURA REAL` = aplicación observada. Una captura de configuración conserva la distinción entre borrador, guardado y relectura. El wireframe describe organización y acciones, no certifica implementación.

## Reproducción

Desde el repositorio: `node docs/proyecto/12-revision-visual/renderizar.cjs` y `node docs/proyecto/12-revision-visual/galeria.cjs`. Las fuentes editables son `diagramas.cjs`, `ui.cjs`, `evidencias.cjs` y `galeria.css`. No hay instalación de dependencias en las aplicaciones. Los SVG son vectoriales autocontenidos y no requieren `foreignObject` ni fuentes remotas. La galería se abre localmente con `file:`; sus activos de marca enlazan a archivos versionados mediante rutas relativas.

`node docs/proyecto/12-revision-visual/verificar.cjs <salida-absoluta>` verifica enlaces y anclas, apertura de imágenes, límites de texto en SVG, hashes y desbordamiento en Chromium. Usa el Playwright ya instalado, o `VISUAL_PLAYWRIGHT_ROOT` para apuntar a una copia externa; admite `PLAYWRIGHT_BROWSER_EXECUTABLE`. Con directorio de salida exporta PNG a 2× y un registro JSON. La inspección de legibilidad sigue siendo una comprobación visual aparte.
