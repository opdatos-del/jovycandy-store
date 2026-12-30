jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useSyncExternalStore: jest.fn(
    (subscribe: (listener: () => void) => () => void, getSnapshot: () => unknown, getServerSnapshot: () => unknown) =>
      jest.requireActual("react").useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot),
  ),
}))

import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  registerWorkspaceBlock,
  saveWorkspaceBlocks,
  setWorkspaceMeta,
  unregisterWorkspaceBlock,
  useWorkspace,
  useWorkspaceMeta,
  type WorkspaceBlock,
} from "../product-workspace"

function block(
  id: string,
  dirty: boolean,
  save: WorkspaceBlock["save"],
): WorkspaceBlock {
  return { id, label: id, dirty, saving: false, save }
}

describe("guardado coordinado del espacio de producto", () => {
  it("informa éxito y fallo por bloque sin omitir los cambios pendientes", async () => {
    const saved = jest.fn().mockResolvedValue(true)
    const failed = jest.fn().mockResolvedValue(false)
    const untouched = jest.fn().mockResolvedValue(true)

    await expect(
      saveWorkspaceBlocks([
        block("editorial", true, saved),
        block("visual", true, failed),
        block("native", false, untouched),
      ]),
    ).resolves.toEqual({ saved: ["editorial"], failed: ["visual"] })

    expect(saved).toHaveBeenCalledTimes(1)
    expect(failed).toHaveBeenCalledTimes(1)
    expect(untouched).not.toHaveBeenCalled()
  })

  it("marca como fallido un bloque que lanza y continúa con los siguientes", async () => {
    const rejected = jest.fn().mockRejectedValue(new Error("red caída"))
    const saved = jest.fn().mockResolvedValue(true)

    await expect(
      saveWorkspaceBlocks([block("editorial", true, rejected), block("visual", true, saved)]),
    ).resolves.toEqual({ saved: ["visual"], failed: ["editorial"] })
  })
})

function renderHook<T>(useHook: () => T): T {
  let value!: T
  function Probe() {
    value = useHook()
    return null
  }
  renderToStaticMarkup(React.createElement(Probe))
  return value
}

describe("estado compartido del espacio de producto", () => {
  beforeEach(() => {
    for (const id of ["editorial", "visual", "desconocido"]) unregisterWorkspaceBlock(id)
    setWorkspaceMeta("editorialStatus", null)
    setWorkspaceMeta("visualMode", null)
  })

  it("registra, reemplaza y retira bloques notificando a los suscriptores", () => {
    let subscribe!: (listener: () => void) => () => boolean | void
    let getSnapshot!: () => Record<string, WorkspaceBlock>
    const mock = React.useSyncExternalStore as unknown as jest.Mock
    const actualUseSyncExternalStore = jest.requireActual("react").useSyncExternalStore
    mock.mockImplementationOnce((
      listenerSubscribe: (listener: () => void) => () => boolean | void,
      snapshot: () => Record<string, WorkspaceBlock>,
    ) => {
      subscribe = listenerSubscribe
      getSnapshot = snapshot
      return actualUseSyncExternalStore(listenerSubscribe, snapshot, snapshot)
    })
    const listener = jest.fn()

    try {
      renderHook(useWorkspace)
      const unsubscribe = subscribe(listener)

      const editorial = block("editorial", true, () => true)
      registerWorkspaceBlock(editorial)
      expect(listener).toHaveBeenCalledTimes(1)
      expect(getSnapshot().editorial).toBe(editorial)

      registerWorkspaceBlock({ ...editorial, dirty: false })
      expect(getSnapshot().editorial.dirty).toBe(false)

      unregisterWorkspaceBlock("desconocido")
      expect(listener).toHaveBeenCalledTimes(2)

      unregisterWorkspaceBlock("editorial")
      expect(getSnapshot().editorial).toBeUndefined()
      expect(listener).toHaveBeenCalledTimes(3)

      unsubscribe()
      registerWorkspaceBlock(editorial)
      expect(listener).toHaveBeenCalledTimes(3)
    } finally {
      mock.mockImplementation((
        listenerSubscribe: (listener: () => void) => () => void,
        snapshot: () => unknown,
        serverSnapshot: () => unknown,
      ) => actualUseSyncExternalStore(listenerSubscribe, snapshot, serverSnapshot))
      unregisterWorkspaceBlock("editorial")
    }
  })

  it("expone bloques, pendientes, guardado y metadatos a los hooks", async () => {
    const save = jest.fn().mockResolvedValue(true)
    registerWorkspaceBlock(block("editorial", true, save))
    registerWorkspaceBlock({ ...block("visual", false, () => true), saving: true })
    setWorkspaceMeta("editorialStatus", "published")
    setWorkspaceMeta("visualMode", "layered")

    const state = renderHook(useWorkspace)
    expect(state.blocks.map((item) => item.id).sort()).toEqual(["editorial", "visual"])
    expect(state.dirty.map((item) => item.id)).toEqual(["editorial"])
    expect(state.saving).toBe(true)
    expect(await state.saveAll()).toEqual({ saved: ["editorial"], failed: [] })
    expect(save).toHaveBeenCalledTimes(1)

    expect(renderHook(useWorkspaceMeta)).toEqual({
      editorialStatus: "published",
      visualMode: "layered",
    })

    setWorkspaceMeta("visualMode", null)
    expect(renderHook(useWorkspaceMeta).visualMode).toBeNull()
  })
})
