# Sistema visual documental V3

**Versión 3.0 · 4 de diciembre de 2026 · Estado:** convención vigente  
**Alcance:** diagramas técnicos, láminas de evidencia y galería.  
**Referencias:** [galería](galeria.html), [auditoría](AUDITORIA-V3.md), [tokens del producto](../12-revision-visual/SISTEMA-VISUAL.md).  
**Limitaciones:** no sustituye el sistema de componentes de las aplicaciones.  
**Historial:** v3.0 — lenguajes por tipo de diagrama y validación geométrica.

## Lenguaje por problema

| Problema | Representación | Regla |
|---|---|---|
| Fronteras y despliegue | C4 / topología de zonas | Grupos = límites; nodos = contenedor/servicio; aristas = protocolo y dirección |
| Interacción temporal | UML de secuencia | Línea de vida por participante; una fila = un mensaje; panel separado para hechos |
| Proceso de negocio | Flujo con decisiones | Diamante = decisión; ramas alternativas, no pasos consecutivos falsos |
| Datos | ER | Entidad con PK/UK/FK; línea continua = FK física; discontinua = link o ID lógico |
| Algoritmo | Flujo de decisión | Estado de entrada, fallback de resolución y fallback de render separados |
| Planificación | Red de dependencias / Gantt | Nodos = fase; aristas = dependencia; fechas no comprometidas |
| Evidencia | Lámina documental | Original separado; anotaciones fuera de la captura; resultado y límite |
| Infraestructura | Topología de red | Puertos, volúmenes, healthchecks, one-shot y publicación exterior visibles |

## Semántica

- **Azul** `#24598B`: interfaz, borde o componente Next.
- **Violeta** `#58427F`: lógica Medusa, workflow o aplicación.
- **Verde** `#285F4C`: datos, persistencia o resultado correcto.
- **Ámbar** `#78510D`: pendiente, preparado o incierto.
- **Rojo** `#9D3443`: fallo observado o gate NO-GO.
- **Gris** `#42566A`: actor, infraestructura o decisión neutral.

El color no es el único portador: cada nodo lleva etiqueta de tipo y cada arista relevante lleva texto de mecanismo. Una línea discontinua se explica en el pie.

## Geometría

- Lienzo mínimo de 1280 px; no se reduce tipografía para “hacer caber” un diagrama. Si no cabe, se divide.
- Título 31–35 px; nodo 15–17 px; texto secundario 11.5–12.5 px. Arial local; sin fuentes remotas.
- Márgenes laterales de 48 px; separación entre nodos ≥ 24 px; agrupaciones con etiqueta y borde tenue.
- Aristas ortogonales, etiqueta con fondo blanco y posición explícita. No se aceptan cruces sobre nodos ni texto sobre conectores.
- Nodo con tag, título, máximo 7 líneas efectivas y alto suficiente. El validador comprueba el texto real, no una estimación de caracteres.

## Estados y capas

- `AS-IS`, `TO-BE`, `FALLO OBSERVADO`, `VALIDADO DEMO`, `PREPARADO` y `REFERENCIA` son etiquetas distintas.
- Un entorno preparado en Compose no se dibuja como desplegado.
- Un check verde de CI no se dibuja como aceptación comercial.
- Una captura de Admin en borrador no se dibuja como configuración persistida.
- Una selección de `swap`, `zoom` o `none` en Admin no se dibuja como comportamiento ejecutado en la tienda.

## Reglas de revisión

1. Cada figura responde una pregunta concreta y cita la fuente.
2. Se abre a tamaño completo; una miniatura no es aprobación.
3. Se comprueba que los textos estén dentro de su nodo y que no se superpongan.
4. Se comprueba que las aristas no atraviesen nodos ajenos y que lleguen a un extremo.
5. Se contrastan nombres y relaciones con código/configuración.
6. Si una relación no se puede justificar, se elimina o se marca como supuesto.
7. Un recurso visualmente atractivo pero técnicamente incorrecto se rechaza.
8. Un recurso técnicamente correcto pero ilegible se rediseña.

## Reproducción

Desde la raíz:

```powershell
node docs/proyecto/13-refinamiento-v3/fuentes/renderizar.cjs
node docs/proyecto/13-refinamiento-v3/fuentes/galeria.cjs
$env:PLAYWRIGHT_BROWSER_EXECUTABLE="C:\Program Files\Google\Chrome\Application\chrome.exe"
node docs/proyecto/13-refinamiento-v3/fuentes/verificar.cjs
```

El verificador usa Playwright ya instalado en `apps/storefront`, no instala dependencias ni inicia servidores. Las exportaciones PNG y hojas de contacto se generan en un directorio temporal autorizado.
