import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  allowedModules,
  effectivePermissionKeys,
  isGlobalAdmin,
} from "@jovy/lib/jovy/authz/permissions"
import { authzError, authzService, userById } from "@jovy/lib/jovy/authz/http"

/**
 * Resumen efectivo de un usuario para la pantalla de accesos: roles, políticas
 * directas y módulos con las operaciones que realmente puede ejecutar.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const user = await userById(req, req.params.id)
    const service = authzService(req)
    const [effective, access] = await Promise.all([
      service.resolveEffectivePermissions(user.id),
      service.getUserAccess(user.id),
    ])
    const roles = access.role_ids.length
      ? await service.listJovyAuthzRoles({ id: access.role_ids })
      : []

    res.json({
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name ?? null,
        last_name: user.last_name ?? null,
      },
      role_ids: access.role_ids,
      roles: roles.map((role) => role.code).sort(),
      policies: access.policies,
      permissions: effectivePermissionKeys(effective.allow, effective.deny),
      wildcard: isGlobalAdmin(effective.allow, effective.deny),
      modules: allowedModules(effective.allow, effective.deny),
    })
  } catch (error) {
    authzError(res, error)
  }
}
