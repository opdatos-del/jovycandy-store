# Diagramas de JovyCandy 3.0

> **Actualización 2026-12-12:** la selección vigente es la [galería V3.1](../13-refinamiento-v3/galeria.html), con 28 diagramas; esta página conserva el inventario histórico V1.

**Inventario original V1 conservado.** Para lectura, presentación y evidencia nueva, preferir la [galería V2](../12-revision-visual/galeria.html#arquitectura) y su [matriz antes/después](../12-revision-visual/AUDITORIA-VISUAL.md). Los SVG de esta página conservan sus identificadores y rutas históricas.

**Versión:** 1.0 · **Fecha:** 2026-12-03 · **Estado:** fuentes editables de auditoría
**Alcance:** arquitectura, secuencias y planificación B2C.
**Referencias:** [arquitectura](ARQUITECTURA.md), [infraestructura](../07-infraestructura-devops/INFRAESTRUCTURA.md), [cronograma](../01-gestion/CRONOGRAMA.md).
**Limitaciones:** secuencias simplificadas; objetivos externos no aprobados.
**Historial:** 1.0 — primer conjunto de diagramas.

Los SVG se exportaron con Mermaid CLI 12.2.0 y se abrieron en Chromium. Los bloques siguientes son las fuentes editables.

Para regenerar, ejecutar `mmdc -i DIAGRAMAS.md -o <directorio-temporal>/diagramas-renderizados.md -a <directorio-SVG> -b white` desde esta área, con Chromium local. Verificar un SVG por bloque y abrirlo al tamaño de lectura; el PNG de la hoja de inspección no sustituye el SVG.

| ID | SVG | ID | SVG |
|---|---|---|---|
| D01 | [Contexto](svg/diagramas-renderizados-1.svg) | D14 | [Publicación CMS](svg/diagramas-renderizados-14.svg) |
| D02 | [Contenedores](svg/diagramas-renderizados-2.svg) | D15 | [Medios](svg/diagramas-renderizados-15.svg) |
| D03 | [Componentes](svg/diagramas-renderizados-3.svg) | D16 | [Resolución visual](svg/diagramas-renderizados-16.svg) |
| D04 | [Monorepo](svg/diagramas-renderizados-4.svg) | D17 | [Carrito](svg/diagramas-renderizados-17.svg) |
| D05 | [Storefront/BFF](svg/diagramas-renderizados-5.svg) | D18 | [Sesión cliente](svg/diagramas-renderizados-18.svg) |
| D06 | [APIs](svg/diagramas-renderizados-6.svg) | D19 | [Checkout invitado](svg/diagramas-renderizados-19.svg) |
| D07 | [ER](svg/diagramas-renderizados-7.svg) | D20 | [Generación del pedido](svg/diagramas-renderizados-20.svg) |
| D08 | [Autenticación](svg/diagramas-renderizados-8.svg) | D21 | [Autorización administrativa](svg/diagramas-renderizados-21.svg) |
| D09 | [Autorización](svg/diagramas-renderizados-9.svg) | D22 | [Pago objetivo](svg/diagramas-renderizados-22.svg) |
| D10 | [Infraestructura](svg/diagramas-renderizados-10.svg) | D23 | [Logística propuesta](svg/diagramas-renderizados-23.svg) |
| D11 | [Ambientes/CI](svg/diagramas-renderizados-11.svg) | D24 | [Facturación propuesta](svg/diagramas-renderizados-24.svg) |
| D12 | [Confianza](svg/diagramas-renderizados-12.svg) | D25 | [Gantt relativo](svg/diagramas-renderizados-25.svg) |
| D13 | [Catálogo](svg/diagramas-renderizados-13.svg) | D26 | [Dependencias](svg/diagramas-renderizados-26.svg) |

### D01 · C4 contexto — observado
```mermaid
flowchart LR
  B[Comprador B2C] -->|Consulta y compra| J[JovyCandy 3.0]
  O[Operación comercial] -->|Gestiona productos y pedidos| J
  E[Edición corporativa] -->|Gestiona contenido| J
```

### D02 · C4 contenedores — observado
```mermaid
flowchart LR
  B[Navegador comprador] --> N[Next.js · páginas y BFF]
  N -->|Store API| M[Medusa · API y runtime]
  O[Navegador operación] --> A[Medusa Admin]
  A -->|Admin API| M
  M --> P[(PostgreSQL)]
  M --> F[(File Module · local)]
```

### D03 · C4 componentes / Medusa y Jovy
```mermaid
flowchart LR
  A[HTTP y middlewares] --> W[Workflows y hooks]
  W --> C[Medusa commerce]
  W --> J[Servicios Jovy]
  J --> P[CMS, catálogo y permisos]
  J --> U[Cuenta, listas y avisos]
  W --> E[Eventos]
  E --> S[Subscribers de avisos y revalidación]
```

### D04 · Monorepo
```mermaid
flowchart LR
  R[pnpm workspace] --> N[apps/storefront]
  R --> B[apps/backend]
  R --> T[Lockfile y orquestación]
  N -->|HTTP| B
  B --> A[Admin nativo y extensiones]
```

### D05 · Storefront / BFF
```mermaid
flowchart LR
  U[Navegador] --> P[Páginas y features]
  U -->|Mutaciones| H[Route Handlers]
  H --> S[Cookies y validación]
  S --> L[lib/medusa]
  P -->|Lectura server-side| L
  L -->|Clave publicable y token cuando aplica| API[Store API]
```

### D06 · Store API y Admin API
```mermaid
flowchart LR
  S[Storefront] -->|Clave publicable y sesión si aplica| Store[/Store API/]
  A[Medusa Admin] -->|Sesión administrativa| Admin[/Admin API/]
  Store --> H[Validación comercial y propiedad]
  Admin --> R[RBAC Jovy]
  H --> D[Servicios Medusa y Jovy]
  R --> D
```

### D07 · Entidad–relación seleccionado
```mermaid
erDiagram
  WISHLIST ||--o{ WISHLIST_ITEM : contiene
  PRODUCT_FAMILY o|..o{ PRODUCT : "Module Link"
  PRODUCT_VARIANT o|..o{ WISHLIST_ITEM : "link de solo lectura por ID"
  WISHLIST {
    string id PK
  }
  WISHLIST_ITEM {
    string id PK
    string product_variant_id
  }
  CUSTOMER_NOTICE {
    string id PK
    string customer_id
    string event_key UK
  }
  PRODUCT_FAMILY {
    string id PK
    string card_preset
  }
  AUTHZ_ASSIGNMENT {
    string id PK
    string user_id
    string role_id
  }
```

### D08 · Autenticación
```mermaid
flowchart LR
  C[Cliente] --> B[BFF cuenta]
  B -->|Credenciales| M[Auth Medusa · customer]
  M -->|Token| B
  B --> K[Cookie HttpOnly]
  A[Usuario Admin] --> U[Auth Medusa · user]
  U --> S[Sesión Admin]
```

### D09 · Autorización
```mermaid
flowchart LR
  A[Petición Admin] --> I[Identidad autenticada]
  I --> P[Política Jovy]
  P -->|Permiso| C[Operación]
  P -->|Denegación| X[Error de acceso]
  B[Petición cliente] --> O[Identidad y propiedad]
  O -->|Coincide| R[Recurso del cliente]
```

### D10 · Infraestructura local y objetivo
```mermaid
flowchart LR
  subgraph L[Local comprobado o configurado]
    N[Next] --> M[Medusa compartido]
    M --> P[(PostgreSQL)]
    M --> F[(Archivos locales)]
  end
  subgraph T[Objetivo por autorizar]
    X[Proxy TLS] --> S[Next y API Medusa]
    S --> DB[(PostgreSQL aislado)]
    S -. optativo .-> R[(Redis)]
    R -. si se separa .-> W[Worker]
    S -. optativo .-> B[(S3 compatible)]
  end
```

### D11 · Ambientes y CI/CD
```mermaid
flowchart LR
  D[Dev local] -->|Push autorizado fuera de auditoría| C[CI GitHub]
  C --> U[Tipos, build, lint y unitarias]
  C --> I[Integraciones con PostgreSQL 16]
  C --> S[Secretos y dependencias]
  C -. mismo SHA y aprobación .-> G[Workflow manual de staging]
  G -. propuesta .-> T[Staging aislado]
  T -. gate independiente .-> P[Producción]
```

### D12 · Fronteras de confianza
```mermaid
flowchart LR
  U[Internet · comprador] -->|Entrada no confiable| B[BFF / validación y sesión]
  A[Operador] -->|Identidad separada| G[Admin API / RBAC]
  B --> S[Store API / propiedad]
  G --> D[(Datos y medios)]
  S --> D
  S -. integración externa futura o sandbox .-> E[Proveedor externo]
```

### D13 · Catálogo
```mermaid
sequenceDiagram
  actor C as Comprador
  participant N as Next servidor
  participant M as Store API
  participant P as Medusa y Jovy
  C->>N: Abrir catálogo o ficha
  N->>M: Región, clave publicable y consulta
  M->>P: Elegibilidad, productos y datos asociados
  P-->>M: Datos elegibles
  M-->>N: Catálogo proyectado
  N-->>C: Tarjetas o ficha
```

### D14 · Publicación CMS
```mermaid
sequenceDiagram
  actor E as Editor
  participant A as Admin API
  participant C as Módulo CMS
  participant S as Store API
  participant N as Storefront
  E->>A: Guardar y publicar con permiso
  A->>C: Persistir estado editorial
  opt Revalidación habilitada
    C-->>N: Evento y aviso de revalidación mediante subscriber
  end
  N->>S: Leer contenido publicado
```

### D15 · Carga de imágenes
```mermaid
sequenceDiagram
  actor O as Operador
  participant A as Carril Admin de medios
  participant F as File Module
  O->>A: Imagen con sesión y permiso
  A->>A: Validar tipo, tamaño y decodificación
  A->>F: Persistir archivo válido
  F-->>A: Archivo y URL
  A-->>O: URL gestionada por Medusa
  O->>A: Guardar configuración que referencia URL
```

### D16 · Configuración y resolución visual
```mermaid
sequenceDiagram
  actor O as Editor Admin
  participant M as Medusa
  participant R as Resolver del storefront
  participant V as Tarjeta
  O->>M: Guardar metadata de producto o preset familiar
  M-->>R: Overrides y datos de familia
  R->>R: Producto, familia, global y fallback
  R-->>V: Modo y parámetros efectivos
  V->>V: Aplicar hover, foco o movimiento reducido
```

### D17 · Carrito
```mermaid
sequenceDiagram
  actor C as Comprador
  participant B as BFF carrito
  participant M as Store API
  C->>B: Agregar variante o cambiar cantidad
  B->>M: Recuperar o crear carrito en región y canal
  B->>M: Mutar línea, validar elegibilidad y stock
  M-->>B: Carrito actualizado o rechazo
  B-->>C: Estado de carrito y cookie cuando aplica
```

### D18 · Inicio de sesión cliente
```mermaid
sequenceDiagram
  actor C as Cliente
  participant B as BFF cuenta
  participant M as Medusa Auth
  C->>B: Solicitud de inicio de sesión
  B->>M: Validar credenciales del actor customer
  M-->>B: Token o rechazo
  B-->>C: Cookie HttpOnly y resultado
```

### D19 · Checkout invitado
```mermaid
sequenceDiagram
  actor C as Invitado
  participant B as BFF checkout
  participant M as Store API
  C->>B: Datos de contacto y entrega
  B->>M: Actualizar carrito y obtener opciones
  C->>B: Selección de envío
  B->>M: Asociar envío y resolver pago o total cero
  C->>B: Completar
  B->>M: Ejecutar completion
  M-->>B: Pedido o rechazo
  B-->>C: Resultado de checkout
```

### D20 · Generación del pedido
```mermaid
sequenceDiagram
  participant B as BFF o cliente Store API
  participant W as Workflow de completion
  participant O as Pedido Medusa
  participant N as Subscriber
  B->>W: Completar carrito
  W->>W: Validar restricciones e integridad de pago
  W->>O: Crear pedido si es válido
  O-->>N: Evento order.placed
  N->>N: Persistir aviso con clave única si aplica
```

### D21 · Autorización administrativa
```mermaid
sequenceDiagram
  actor A as Operador
  participant H as Admin API
  participant R as Política Jovy
  participant W as Operación
  A->>H: Mutación con sesión
  H->>R: Actor, recurso y acción
  alt Permiso concedido
    H->>W: Ejecutar y auditar según dominio
  else Permiso denegado
    H-->>A: Rechazo
  end
```

### D22 · Pago externo — objetivo condicionado
```mermaid
sequenceDiagram
  actor C as Comprador
  participant J as Checkout Jovy
  participant P as Sandbox autorizado
  C->>J: Confirmar intento
  J->>P: Sesión por importe y moneda del carrito
  P-->>C: Autenticación adicional si aplica
  P-->>J: Evento autenticado o estado consultado
  J->>J: Conciliar antes de completar
  J-->>C: Resultado confirmado o pendiente
```

### D23 · Logística — propuesta
```mermaid
sequenceDiagram
  actor O as Operación
  participant J as Plataforma Jovy
  participant L as Operador logístico por definir
  O->>J: Solicitar preparación de pedido elegible
  J->>L: Proponer envío según contrato aprobado
  L-->>J: Identificador de rastreo o excepción
  J-->>O: Estado operativo conciliado
```

### D24 · Facturación — propuesta
```mermaid
sequenceDiagram
  actor C as Cliente
  participant J as Plataforma Jovy
  participant F as Servicio fiscal por definir
  C->>J: Solicitar comprobante con datos autorizados
  J->>J: Validar elegibilidad y minimizar datos
  J->>F: Solicitar emisión si procede
  F-->>J: Referencia o rechazo
  J-->>C: Resultado por canal seguro
```

### D25 · Gantt relativo
Fechas de máquina ficticias para dibujar los cinco bloques; no son fechas del proyecto.
```mermaid
gantt
  title Secuencia relativa de trabajo — sin fechas comprometidas
  dateFormat YYYY-MM-DD
  axisFormat Bloque %d
  tickInterval 1day
  todayMarker off
  section Evidencia
  A Expediente y diagnóstico :a, 2000-01-01, 1d
  B Verificación y reglas :b, after a, 1d
  section Gates
  C QA sandbox y staging :c, after b, 1d
  D Aceptación y recuperación :d, after c, 1d
  E Ventana y estabilización :e, after d, 1d
```

### D26 · Dependencias principales
```mermaid
flowchart LR
  A[F01 Gestión y F02 base] --> B[F03–F06 plataforma]
  B --> C[F07 Compra y cuenta]
  B --> D[F08 Operación]
  C --> E[F11 QA]
  C --> F[F09 Pagos autorizados]
  D --> F
  A --> G[F10 Staging y restauración]
  E --> H[F12 Gate de salida]
  F --> H
  G --> H
```
