import { defineWidgetConfig } from "@medusajs/admin-sdk"

/**
 * Cierre visual del login. No añade acciones de autenticación: el enlace de
 * recuperación y los proveedores los sigue renderizando Medusa.
 */
const LoginBrandFooter = () => {
  return (
    <div className="jovy-login-meta" aria-hidden={false}>
      <span className="jovy-login-rule" />
      <p>Acceso exclusivo del equipo JovyCandy.</p>
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "login.after",
})

export default LoginBrandFooter
