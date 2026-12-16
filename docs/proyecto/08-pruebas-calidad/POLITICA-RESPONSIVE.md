# Política responsive: storefront y Admin

## Objetivo

Definir qué anchos de pantalla están soportados, cómo se validan y qué se
considera una regresión responsive antes de integrar cambios.

## Matriz oficial

| Superficie | Anchos soportados | Uso esperado |
|---|---|---|
| Storefront público | 320, 375, 414, 768, 1024, 1440, 1920 px | Compra y consulta desde móvil, tablet y escritorio |
| Cuenta y checkout | 320, 375, 768, 1024, 1440 px | Formularios y resumen de compra |
| Admin: consulta | 375, 768, 1024, 1440 px | Revisar pedidos, productos y CMS |
| Admin: edición intensiva | 1024, 1280, 1440 px | Tablas densas, roles y edición masiva |

## Criterios de aceptación

Un cambio responsive se considera válido cuando:

1. No genera scroll horizontal global (`scrollWidth <= clientWidth + 1`).
2. Ningún control principal queda fuera del viewport.
3. Los menús y diálogos móviles ocupan el ancho disponible sin recortar contenido.
4. Los botones táctiles principales mantienen al menos 44 px efectivos.
5. Las tablas anchas pueden desplazarse dentro de su contenedor, nunca en la página.
6. El movimiento reducido (`prefers-reduced-motion`) sigue funcionando.
7. Las áreas seguras (`safe-area-inset-*`) se respetan en pantallas con notch.

La suite `e2e/responsive.spec.ts` y `e2e/admin-responsive.spec.ts` cubre los
puntos 1, 2, 3 y 6 de forma automatizada.

## Breakpoints de referencia

- Tailwind: `640`, `768`, `1024`, `1280`, `1536` px.
- CSS legacy: `389` (máximo), `700–767`, `1920`, `2560`, `3440` px y
  `orientation: landscape` con `max-height: 600`.
- Nuevos componentes deben preferir los breakpoints de Tailwind y `svh`/`dvh`
  para alturas móviles.

## Política del Admin

El Admin es una herramienta **desktop-first**:

- **375 px:** consulta básica y navegación. No se garantiza una edición cómoda
  de tablas, roles o formularios largos.
- **768 px:** consulta y ediciones simples.
- **1024 px o más:** experiencia completa recomendada.
- Las tablas del core de Medusa conservan scroll horizontal interno; es un
  comportamiento aceptado.

Cualquier nueva pantalla del Admin debe entregar:

- grid de una columna en móvil y columnas progresivas desde `md`/`lg`;
- `min-w-0` en contenedores flexibles;
- `overflow-x-auto` en tablas;
- diálogos tipo bottom sheet por debajo de `sm`.

## Comando de validación

```powershell
pnpm --filter storefront test:e2e:responsive
```

El comando ejecuta la matriz del storefront (320–1440) y la del Admin
autenticado (375/768/1440).

Las pruebas del Admin requieren credenciales por entorno, nunca en el repo:

```powershell
$env:JOVY_ADMIN_URL="http://localhost:9000"
$env:JOVY_ADMIN_EMAIL="<email>"
$env:JOVY_ADMIN_PASSWORD="<password>"
pnpm --filter storefront test:e2e:responsive
```

Si faltan credenciales, los casos del Admin se omiten; la matriz pública del
storefront se ejecuta igual.

Contra la demo compartida publicada a través del gateway Caddy (`localhost:8080`
o la URL LAN), el Admin se sirve en `/app` por ese mismo origen: usar
`JOVY_ADMIN_URL=http://localhost:8080` (el valor por defecto `:9000` corresponde
al desarrollo nativo del backend). Ejemplo para un entorno ya levantado:

```powershell
$env:PLAYWRIGHT_BASE_URL="http://localhost:8080"
$env:JOVY_ADMIN_URL="http://localhost:8080"
$env:JOVY_E2E_EXTERNAL="true"
pnpm --filter storefront test:e2e:responsive
```

## Integración continua

La matriz está disponible en el workflow opcional `Responsive E2E`
(`.github/workflows/responsive-e2e.yml`) y se activa con la variable de
repositorio `JOVY_RUN_RESPONSIVE_E2E=true`.

Configuración requerida en el repositorio:

| Tipo | Nombre | Uso |
|---|---|---|
| Variable | `JOVY_RUN_RESPONSIVE_E2E` | `true` habilita el workflow |
| Variable | `JOVY_STOREFRONT_URL` | URL pública del storefront |
| Variable | `JOVY_ADMIN_URL` | URL del Admin de Medusa |
| Secreto | `JOVY_ADMIN_EMAIL` | Usuario con permisos de lectura |
| Secreto | `JOVY_ADMIN_PASSWORD` | Contraseña del usuario |

El workflow usa `JOVY_E2E_EXTERNAL=true`, por lo que no levanta servidores
locales: espera un entorno accesible con catálogo sembrado. Si no hay entorno
disponible, la validación se ejecuta localmente con el comando anterior.

Mientras no exista un job obligatorio con PostgreSQL efímero, migraciones y
seed, la matriz no bloquea los PR por defecto.

## Excepciones

- Scroll horizontal dentro de tablas del Admin: aceptado.
- Hero animado con frames: aceptado con `prefers-reduced-motion`.
- Formularios largos del Admin en 375 px: scroll vertical aceptado.
- Promociones o banners con imágenes externas deben revisarse manualmente en
  320 px antes de publicarse.
