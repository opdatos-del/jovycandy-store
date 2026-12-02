import { initializeJovyCommercialIdentity } from "../commercial-identity-bootstrap"

const run = jest.fn()

jest.mock("@medusajs/medusa/core-flows", () => ({
  updateStoresWorkflow: () => ({ run }),
}))

type Row = Record<string, unknown>

/** Simula Store/Sales Channel/API key con estado mutable para probar escrituras. */
function fakeWorld(initial: {
  stores: Row[]
  channels: Row[]
  keys?: Row[]
}) {
  const world = {
    stores: structuredClone(initial.stores),
    channels: structuredClone(initial.channels),
    keys: structuredClone(initial.keys ?? []),
  }
  const graph = jest.fn(async ({ entity, filters }: { entity: string; filters?: Record<string, unknown> }) => {
    const match = (row: Row) => !filters || Object.entries(filters).every(([key, value]) => row[key] === value)
    if (entity === "store") return { data: world.stores.filter(match) }
    if (entity === "sales_channel") return { data: world.channels.filter(match) }
    if (entity === "api_key") return { data: world.keys.filter(match) }
    return { data: [] }
  })
  return { world, graph }
}

const container = { resolve: jest.fn() }

beforeEach(() => run.mockReset())

describe("inicialización de identidad comercial Jovy", () => {
  it("crea la identidad con la relación única y preserva metadata ajena", async () => {
    const { world, graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: { keep: "value" } }],
      channels: [{ id: "sc_only", is_disabled: false }],
    })
    run.mockImplementation(async ({ input }: { input: { update: { metadata: Row } } }) => {
      world.stores[0].metadata = structuredClone(input.update.metadata)
      return {}
    })

    const result = await initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
    })

    expect(result).toMatchObject({ channelId: "sc_only", status: "created", metadataPreserved: true })
    expect(world.stores[0].metadata).toEqual({ keep: "value", jovy_sales_channel_id: "sc_only" })
    expect(run).toHaveBeenCalledTimes(1)
  })

  it("es idempotente: una segunda ejecución valida sin escribir", async () => {
    const { graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: { keep: "value", jovy_sales_channel_id: "sc_only" } }],
      channels: [{ id: "sc_only", is_disabled: false }],
    })

    const result = await initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
    })

    expect(result).toMatchObject({ channelId: "sc_only", status: "validated" })
    expect(run).not.toHaveBeenCalled()
  })

  it("aborta si la configuración contradice la identidad persistida", async () => {
    const { graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: { jovy_sales_channel_id: "sc_jovy" } }],
      channels: [{ id: "sc_jovy", is_disabled: false }],
    })

    await expect(initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
      configuredChannelId: "sc_other",
    })).rejects.toThrow("contradice")
    expect(run).not.toHaveBeenCalled()
  })

  it("no crea identidad sin autorización explícita ni en modo check", async () => {
    const { graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: {} }],
      channels: [{ id: "sc_only", is_disabled: false }],
    })

    await expect(initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: false,
    })).rejects.toThrow("no está autorizado")
    await expect(initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
      checkOnly: true,
    })).rejects.toThrow("no la crea")
    expect(run).not.toHaveBeenCalled()
  })

  it.each([
    [[], "no existe o está deshabilitado"],
    [[{ id: "sc_other", is_disabled: false }], "no existe o está deshabilitado"],
    [[{ id: "sc_jovy", is_disabled: true }], "deshabilitado"],
  ])("rechaza un canal configurado inválido", async (channels, message) => {
    const { graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: {} }],
      channels: channels as Row[],
    })

    await expect(initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
      configuredChannelId: "sc_jovy",
    })).rejects.toThrow(message)
    expect(run).not.toHaveBeenCalled()
  })

  it("rechaza ambigüedad cuando hay varios canales habilitados y falta configuración", async () => {
    const { graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: {} }],
      channels: [
        { id: "sc_a", is_disabled: false },
        { id: "sc_b", is_disabled: false },
      ],
    })

    await expect(initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
    })).rejects.toThrow("No hay una relación única e inequívoca")
    expect(run).not.toHaveBeenCalled()
  })

  it("rechaza una key vinculada a otro canal sin crear un segundo vínculo", async () => {
    const { graph } = fakeWorld({
      stores: [{ id: "store_1", metadata: { jovy_sales_channel_id: "sc_jovy" } }],
      channels: [{ id: "sc_jovy", is_disabled: false }],
      keys: [{
        id: "pk_1",
        type: "publishable",
        revoked_at: null,
        sales_channels: [{ id: "sc_other" }],
      }],
    })

    await expect(initializeJovyCommercialIdentity(container as never, { graph } as never, {
      authorizeInit: true,
      jovyPublishableKeyId: "pk_1",
    })).rejects.toThrow("ya está asociada a otro canal")
  })
})
