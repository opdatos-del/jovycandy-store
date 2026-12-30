/**
 * Crea o repara una cuenta de administrador con rol Superadministrador.
 *
 * Solo laboratorio local (nunca `production`), con confirmación explícita:
 *
 *   pnpm --dir apps/backend superadmin:create -- \
 *     --confirm=local-lab \
 *     --email=admin@jovy.test --password="una-contraseña-larga" \
 *     --first-name=Admin --last-name=Jovy
 *
 * Salvaguardas deliberadas para que no sirva como elevación genérica:
 * - Exige `--confirm=local-lab` o `JOVY_SUPERADMIN_CONFIRM=local-lab`; sin esa
 *   marca el script no hace nada.
 * - Solo corre con `NODE_ENV` distinto de `production` y `DEPLOYMENT_ENV`
 *   vacío o `development`.
 * - Una identidad existente no cambia de contraseña salvo que se pase
 *   `--rotate-password` de forma explícita o `JOVY_SUPERADMIN_ROTATE_PASSWORD=true`.
 * - Reutiliza o crea el usuario y enlaza la identidad con `app_metadata.user_id`.
 * - Garantiza los roles del sistema y asigna `superadmin` con el servicio de
 *   autorización. No imprime ni registra contraseñas.
 */
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"
import { JOVY_AUTHZ_MODULE } from "@jovy/modules/jovy-authz"
import type JovyAuthzModuleService from "@jovy/modules/jovy-authz/service"

const MIN_PASSWORD_LENGTH = 16
const SUPERADMIN_CODE = "superadmin"
const CONFIRMATION = "local-lab"
const PUBLIC_ADMIN_PASSWORDS = new Set(["jovy-demo-admin-2026"])

function readFlag(args: string[], name: string) {
  const prefix = `--${name}=`
  const match = args.find((arg) => arg.startsWith(prefix))
  return match ? match.slice(prefix.length).trim() : ""
}

function hasFlag(args: string[], name: string) {
  return args.some((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`))
}

function assertLocalOnly() {
  const deployment = (process.env.DEPLOYMENT_ENV ?? "").trim().toLowerCase()
  const nodeEnv = (process.env.NODE_ENV ?? "").trim().toLowerCase()
  if (nodeEnv === "production" || (deployment && deployment !== "development")) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Esta operación solo se permite en un entorno local de desarrollo.",
    )
  }
}

function assertConfirmed(args: string[]) {
  const confirmed =
    readFlag(args, "confirm") === CONFIRMATION ||
    process.env.JOVY_SUPERADMIN_CONFIRM === CONFIRMATION

  if (!confirmed) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `Falta la confirmación explícita. Ejecuta con --confirm=${CONFIRMATION} o JOVY_SUPERADMIN_CONFIRM=${CONFIRMATION} solo en un laboratorio local propio.`,
    )
  }
}

function resolveAdminInput(args: string[]) {
  const email = (readFlag(args, "email") || process.env.JOVY_SUPERADMIN_EMAIL?.trim() || "").toLowerCase()
  const password = readFlag(args, "password") || process.env.JOVY_SUPERADMIN_PASSWORD?.trim() || ""
  const firstName = readFlag(args, "first-name") || process.env.JOVY_SUPERADMIN_FIRST_NAME?.trim() || "Admin"
  const lastName = readFlag(args, "last-name") || process.env.JOVY_SUPERADMIN_LAST_NAME?.trim() || "Jovy"
  return { email, password, firstName, lastName }
}

function assertValidCredentials(email: string, password: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Indica un correo válido con --email=...")
  }
  if (PUBLIC_ADMIN_PASSWORDS.has(password)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "La contraseña demo pública no es válida; usa una contraseña única.",
    )
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    )
  }
}

export default async function createSuperadmin({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  assertLocalOnly()
  assertConfirmed(args)
  const rotatePassword =
    hasFlag(args, "rotate-password") ||
    process.env.JOVY_SUPERADMIN_ROTATE_PASSWORD?.trim().toLowerCase() === "true"

  const { email, password, firstName, lastName } = resolveAdminInput(args)
  assertValidCredentials(email, password)

  const auth = container.resolve(Modules.AUTH)
  const users = container.resolve(Modules.USER)

  const resolveIdentityId = async () => {
    const identity = await auth.register("emailpass", { body: { email, password }, protocol: "https" })
    let identityId = identity.authIdentity?.id
    if (identityId) return identityId

    // La identidad ya existe. Solo se repara su contraseña cuando el operador
    // pide la rotación; de lo contrario el script no puede apropiarse de una
    // cuenta ajena por conocer su correo.
    const login = await auth.authenticate("emailpass", { body: { email, password } })
    identityId = login.authIdentity?.id
    if (identityId) return identityId

    if (!rotatePassword) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "La identidad ya existe y la contraseña no coincide. Añade --rotate-password para cambiarla de forma explícita.",
      )
    }
    const updated = await auth.updateProvider("emailpass", { entity_id: email, password })
    const retried = await auth.authenticate("emailpass", { body: { email, password } })
    identityId = retried.authIdentity?.id
    if (!identityId || !updated?.success) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "No se pudo registrar ni actualizar la identidad. Revisa los datos o el proveedor de autenticación.",
      )
    }
    return identityId
  }
  const identityId = await resolveIdentityId()

  const existingUsers = await users.listUsers({ email })
  const user =
    existingUsers[0] ??
    (await users.createUsers({ email, first_name: firstName, last_name: lastName }))

  const current = await auth.retrieveAuthIdentity(identityId)
  if (!current.app_metadata?.user_id) {
    await auth.updateAuthIdentities({
      id: identityId,
      app_metadata: { ...current.app_metadata, user_id: user.id },
    })
  }

  const authz = container.resolve(JOVY_AUTHZ_MODULE) as JovyAuthzModuleService
  await authz.ensureSystemRoles()
  const [role] = await authz.listJovyAuthzRoles({ code: SUPERADMIN_CODE })
  if (!role) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "No existe el rol superadmin.")
  }
  await authz.replaceUserAccess(user.id, [role.id], [], null)

  logger.info(`[superadmin] acceso garantizado para ${email} (usuario ${user.id}).`)
  logger.info("[superadmin] contraseña no registrada en logs; guárdala en tu gestor de secretos.")
}