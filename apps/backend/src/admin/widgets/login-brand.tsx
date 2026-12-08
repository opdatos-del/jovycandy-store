import { defineWidgetConfig } from "@medusajs/admin-sdk"

import logo from "../assets/jovy-logo.png"
import "../styles/login-brand.css"

/**
 * Identidad del login del Admin. Solo diseño: el formulario, la sesión, MFA y
 * los proveedores siguen siendo los de Medusa. Este widget se monta dentro de
 * la columna del formulario, antes de los campos.
 */
const LoginBrand = () => {
  return (
    <div className="jovy-login-brand">
      <div className="jovy-login-logo">
        <img src={logo} alt="Jovy" width={480} height={160} />
      </div>
      <p className="jovy-login-eyebrow">JovyCandy · Admin</p>
      <h1 className="jovy-login-title">Bienvenido de nuevo</h1>
      <p className="jovy-login-lead">
        Administra catálogo, pedidos y contenido de la tienda.
      </p>
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "login.before",
})

export default LoginBrand
