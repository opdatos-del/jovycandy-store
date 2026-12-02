import { canModifyStoreMetadata } from "../middleware"

describe("protección de metadata comercial de Store", () => {
  it("reserva las escrituras de metadata al administrador global", () => {
    for (const metadata of [{ jovy_sales_channel_id: "sc_other" }, {}, null]) {
      expect(canModifyStoreMetadata("POST", "/admin/stores/store_1", { metadata }, false)).toBe(false)
      expect(canModifyStoreMetadata("POST", "/admin/stores/store_1", { metadata }, true)).toBe(true)
    }
  })

  it("no bloquea lecturas ni cambios sin metadata", () => {
    expect(canModifyStoreMetadata("GET", "/admin/stores/store_1", {}, false)).toBe(true)
    expect(canModifyStoreMetadata("POST", "/admin/stores/store_1", { name: "Store" }, false)).toBe(true)
    expect(canModifyStoreMetadata("POST", "/admin/products/prod_1", { metadata: {} }, false)).toBe(true)
  })
})
