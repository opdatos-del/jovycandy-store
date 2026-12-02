import { assertKeyAllowsCartChannel, checkJovyBootstrapIdentity, resolveJovyChannel, shouldApplyJovyRestrictions } from "../commercial-channel"

describe("identidad comercial Jovy", () => {
  const query = (stores: unknown[], channels: unknown[]) => ({
    graph: jest.fn(async ({ entity }: { entity: string }) => ({
      data: entity === "store" ? stores : channels,
    })),
  })

  it("resuelve únicamente la asociación persistida de una tienda y un canal vigente", async () => {
    const graph = query(
      [{ id: "store_1", metadata: { jovy_sales_channel_id: "sc_jovy" } }],
      [{ id: "sc_jovy", is_disabled: false }],
    )
    await expect(resolveJovyChannel(graph as never)).resolves.toBe("sc_jovy")
  })

  it.each([
    [[], []],
    [[{ id: "s1", metadata: {} }], []],
    [[{ id: "s1", metadata: { jovy_sales_channel_id: "sc_jovy" } }], []],
    [[{ id: "s1", metadata: { jovy_sales_channel_id: "sc_jovy" } }], [{ id: "sc_jovy", is_disabled: true }]],
    [[{ id: "s1", metadata: { jovy_sales_channel_id: "sc_jovy" } }, { id: "s2" }], []],
  ])("rechaza identidad ausente, ambigua o inválida", async (stores, channels) => {
    await expect(resolveJovyChannel(query(stores, channels) as never)).rejects.toThrow()
  })

  it("aplica restricciones al canal Jovy y a claves que incluyen varios canales", () => {
    expect(shouldApplyJovyRestrictions("sc_jovy", ["sc_jovy"])).toBe(true)
    expect(shouldApplyJovyRestrictions("sc_jovy", ["sc_other", "sc_jovy"])).toBe(true)
    expect(shouldApplyJovyRestrictions("sc_jovy", ["sc_other"])).toBe(false)
  })

  it("rechaza un contexto de canales ausente o inválido", () => {
    expect(() => shouldApplyJovyRestrictions("sc_jovy", [])).toThrow()
    expect(() => shouldApplyJovyRestrictions("sc_jovy", [""])).toThrow()
  })

  it("exige que la key incluya el canal persistido del carrito", () => {
    expect(() => assertKeyAllowsCartChannel("sc_jovy", ["sc_jovy", "sc_other"])).not.toThrow()
    for (const channels of [[], ["sc_other"], ["sc_jovy", ""]]) {
      expect(() => assertKeyAllowsCartChannel("sc_jovy", channels)).toThrow()
    }
    expect(() => assertKeyAllowsCartChannel(null, ["sc_jovy"])).toThrow()
  })

  describe("check de aprovisionamiento", () => {
    const makeQuery = (keys: unknown[], stores = [{ metadata: { jovy_sales_channel_id: "sc_jovy" } }]) => ({
      graph: jest.fn(async ({ entity }: { entity: string }) => ({
        data: entity === "store" ? stores : entity === "sales_channel"
          ? [{ id: "sc_jovy", is_disabled: false }] : keys,
      })),
    })
    const valid = { id: "pk_1", type: "publishable", revoked_at: null, sales_channels: [{ id: "sc_jovy" }] }

    it("acepta una relación inequívoca y no ejecuta escrituras", async () => {
      const query = makeQuery([valid])
      await expect(checkJovyBootstrapIdentity(query as never, "pk_1", "sc_jovy")).resolves.toBe("sc_jovy")
      expect(query.graph.mock.calls.map(([input]) => input.entity)).toEqual(["store", "sales_channel", "api_key"])
    })

    it.each([
      [],
      [{ ...valid, revoked_at: new Date(0) }],
      [{ ...valid, type: "secret" }],
      [{ ...valid, sales_channels: [] }],
      [{ ...valid, sales_channels: [{ id: "sc_other" }] }],
      [{ ...valid, sales_channels: [{ id: "sc_jovy" }, { id: "sc_other" }] }],
      [valid, valid],
    ])("rechaza clave ausente, revocada o asociación inválida", async (...keys) => {
      await expect(checkJovyBootstrapIdentity(makeQuery(keys) as never, "pk_1")).rejects.toThrow()
    })

    it("rechaza configuración contradictoria o ausente", async () => {
      const query = makeQuery([valid])
      await expect(checkJovyBootstrapIdentity(query as never, "pk_1", "sc_other")).rejects.toThrow()
      await expect(checkJovyBootstrapIdentity(query as never, "")).rejects.toThrow()
    })
  })
})
