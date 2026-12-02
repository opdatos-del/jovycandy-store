import { assertCartChannelUnchanged } from "../cart-channel-transition"

describe("transición de canal de carrito", () => {
  it("permite actualizaciones que conservan el canal persistido", () => {
    expect(() => assertCartChannelUnchanged({
      cart: { sales_channel_id: "sc_jovy" },
      input: { sales_channel_id: "sc_jovy" },
    })).not.toThrow()
    expect(() => assertCartChannelUnchanged({
      cart: { sales_channel_id: "sc_jovy" },
      input: {},
    })).not.toThrow()
  })

  it("rechaza cambios hacia otro canal antes de actualizar el carrito", () => {
    expect(() => assertCartChannelUnchanged({
      cart: { sales_channel_id: "sc_independent" },
      input: { sales_channel_id: "sc_jovy" },
    })).toThrow("No se puede cambiar el canal")
  })

  it("falla cerrado si falta el canal persistido o el valor propuesto es inválido", () => {
    for (const data of [
      null,
      { cart: {}, input: { sales_channel_id: "sc_jovy" } },
      { cart: { sales_channel_id: "sc_jovy" }, input: { sales_channel_id: null } },
    ]) {
      expect(() => assertCartChannelUnchanged(data)).toThrow()
    }
  })
})
