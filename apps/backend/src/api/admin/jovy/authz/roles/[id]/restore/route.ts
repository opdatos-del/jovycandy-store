import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getAuthz } from "@jovy/lib/jovy/authz/permissions"
import { authzError, authzService, currentActorId } from "@jovy/lib/jovy/authz/http"

/**
 * Restaura las políticas de un rol del sistema desde su plantilla. Es la única
 * vía de escritura para roles inmutables y exige un superadministrador.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const actor = getAuthz(req)
    if (!actor?.wildcard) {
      return res.status(403).json({
        type: "not_allowed",
        message: "Solo un superadministrador puede restaurar roles del sistema.",
      })
    }
    const service = authzService(req)
    await service.restoreSystemRoleTemplate(req.params.id, currentActorId(req))
    const roles = await service.listRolesWithPolicies()
    res.json({ role: roles.find((role) => role.id === req.params.id) })
  } catch (error) {
    authzError(res, error)
  }
}
