# Gestión de accesos del Admin

**Versión:** 1.0 · **Fecha:** 2026-12-12 · **Estado:** implementado; MFA no activa
**Alcance:** autenticación Medusa + autorización Jovy (`jovy-authz`).
**Referencias:** [D37](../13-refinamiento-v3/diagramas/seguridad/D37.svg), [D09](../13-refinamiento-v3/diagramas/seguridad/D09.svg), [authz](../../../apps/backend/src/lib/jovy/authz), [módulo](../../../apps/backend/src/modules/jovy-authz).
**Limitaciones:** el sidebar no es una frontera de seguridad; no se creó un usuario restringido nuevo en esta campaña.

## Autenticación y autorización

Medusa autentica al usuario (`actor_type=user`) y emite la sesión. Jovy añade una capa propia:

1. `authenticate` deja el actor en `req.auth_context`.
2. `authorizeJovyAdmin` rechaza rutas ambiguas, exige actor `user`, resuelve un snapshot y aplica la política.
3. El inventario declarativo `JOVY_ENDPOINT_INVENTORY` clasifica cada endpoint Jovy; una ruta no clasificada se deniega.
4. El handler puede aplicar una decisión adicional, por ejemplo el tipo real de contacto.

Un usuario sin roles queda autenticado pero recibe **403** en `/admin/stores` y `/admin/users/me`; `/admin/feature-flags` sigue siendo lectura pública del shell. `/admin/jovy/authz/me` está disponible para diagnóstico autenticado.

## Modelo

| Elemento | Función |
|---|---|
| `jovy_authz_role` | Rol con `code`, nombre, descripción y `is_system`. |
| `jovy_authz_policy` | Permiso `role_id + resource + operation`. |
| `jovy_authz_assignment` | Asignación usuario ↔ rol, única. |
| `jovy_authz_user_policy` | Excepción individual `allow`/`deny`; `deny` gana. |
| `jovy_authz_audit_log` | Auditoría de cambios, sin secretos ni PII. |

Los recursos se agrupan en `cms`, `contacts`, `commerce` y `settings`. Las operaciones son `read`, `create`, `update`, `delete`, `publish`, `archive`, `restore`, `export` y `manage_settings`; solo se declaran las que un endpoint real usa.

## Roles y permisos efectivos

- Roles del sistema: plantillas semilla creadas por `ensureSystemRoles`; no se sobrescriben si ya existen.
- Roles personalizados: código en minúsculas, nombres y políticas validadas.
- Políticas directas: se combinan con la unión de roles; una denegación individual anula la concesión.
- Snapshot: usuario, roles, permisos, `wildcard` y función `can`.
- Caché: por usuario, invalidada al cambiar roles, políticas o asignaciones.
- La UI de accesos muestra roles, usuarios, usuarios sin rol, cambios de auditoría y limitaciones.

La captura actual muestra **10 roles**, **3 usuarios** y **1 sin roles**. El rol `cms_viewer` aparece con 10 permisos; el superadministrador conserva wildcard. Los roles del sistema tienen plantilla y botón “Restaurar plantilla” cuando hay deriva.

## Navegación y welcome

`visibleNavigation` filtra el catálogo por permisos efectivos. El widget `sidebar-permissions`:

- consulta `/admin/jovy/authz/navigation`;
- oculta enlaces no permitidos mediante CSS;
- guarda la última ruta permitida en `localStorage`;
- redirige a la última ruta o a `/app/welcome` si la entrada no está autorizada.

Esto es UX. El backend vuelve a autorizar cada petición. Ocultar un enlace no concede ni niega acceso.

## Módulos

- **CMS:** dashboard, catálogo, lanzamientos, galería, logos, anuncios, eventos, marketing, contenido y ficha editorial.
- **Contactos:** ventas nacionales, internacionales, atención al cliente y solicitudes de catálogo.
- **Comercio:** productos, pedidos, clientes, inventario, precios, promociones y canales.
- **Configuración:** usuarios, accesos, tienda, regiones, monedas, impuestos, envíos, pagos y API keys.

## Invitaciones y recuperación

- `invite.created` / `invite.resent` envían un enlace `/app/invite?token=...` con plantilla de Admin.
- `auth.password_reset` para `actor_type=user` envía `/app/reset-password?token=...` con vigencia de 15 minutos.
- La aceptación de invitación es una ruta administrativa pública controlada; no concede acceso por sí sola.
- Las contraseñas y la sesión siguen siendo de Medusa.

## MFA

MFA TOTP se probó con `admin@jovy.mx` y se desactivó a pedido. **No hay factores activos** y el login es solo correo y contraseña. `AUTH_MFA_ENCRYPTION_KEY` se conserva como variable requerida para el día que se decida activar; no se representa MFA como habilitada.

## Evidencia visual

- [Login Admin](../10-evidencias/actual-2026-12-12/admin-login-1440.png)
- [Accesos y permisos](../10-evidencias/actual-2026-12-12/admin-accesos-1440.png)
- [Welcome](../10-evidencias/actual-2026-12-12/admin-welcome-1440.png)
- [Productos](../10-evidencias/actual-2026-12-12/admin-productos-1440.png)

Las capturas se tomaron con el superadministrador sintético de la demo. No se creó un usuario restringido nuevo; la evidencia de restricción y redirección es la campaña E2E registrada en `CONTINUIDAD-CONSOLIDACION-JOVYCANDY-3.0.md`.

## Límites

- MFA no está habilitada.
- El sidebar no autoriza; no usarlo como control de seguridad.
- La captura de accesos muestra el estado actual, no una prueba de cada rol.
- No se reejecutó la campaña de usuario restringido en esta línea base.
- La caché de permisos y el rate limit son por proceso; un despliegue multi-réplica requiere almacenamiento compartido.
