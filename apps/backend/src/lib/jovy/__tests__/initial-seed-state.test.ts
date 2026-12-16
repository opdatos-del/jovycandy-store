import {
  cappedSampleCount,
  classifyInitialSeedState,
  describeInitialSeedCounts,
  type InitialSeedCounts,
} from "../initial-seed-state"

const EMPTY: InitialSeedCounts = {
  store: 0,
  salesChannel: 0,
  apiKey: 0,
  region: 0,
  product: 0,
}

const DEFAULTS: InitialSeedCounts = {
  store: 1,
  salesChannel: 1,
  apiKey: 1,
  region: 0,
  product: 0,
}

const INITIALIZED: InitialSeedCounts = {
  store: 1,
  salesChannel: 1,
  apiKey: 1,
  region: 1,
  product: 1,
}

describe("classifyInitialSeedState", () => {
  it("clasifica una base sin entidades como empty", () => {
    expect(classifyInitialSeedState(EMPTY)).toBe("empty")
  })

  it("reconoce el baseline de defaults creado por Medusa al cargar la app", () => {
    expect(classifyInitialSeedState(DEFAULTS)).toBe("defaults")
    expect(classifyInitialSeedState({ ...DEFAULTS, apiKey: 2 })).toBe("defaults")
  })

  it("clasifica una base completa con un store y un canal como initialized", () => {
    expect(classifyInitialSeedState(INITIALIZED)).toBe("initialized")
    expect(
      classifyInitialSeedState({ ...INITIALIZED, apiKey: 2, region: 2, product: 60 }),
    ).toBe("initialized")
  })

  it("clasifica como partial mezclas que no son defaults ni base completa", () => {
    expect(classifyInitialSeedState({ ...EMPTY, store: 1 })).toBe("partial")
    expect(classifyInitialSeedState({ ...EMPTY, salesChannel: 1 })).toBe("partial")
    expect(classifyInitialSeedState({ ...EMPTY, apiKey: 1 })).toBe("partial")
    expect(classifyInitialSeedState({ ...EMPTY, region: 1 })).toBe("partial")
    expect(classifyInitialSeedState({ ...EMPTY, product: 1 })).toBe("partial")
    // Defaults de store/canal pero sin publishable key
    expect(classifyInitialSeedState({ ...DEFAULTS, apiKey: 0 })).toBe("partial")
    // Defaults más región pero sin productos (seed interrumpido)
    expect(classifyInitialSeedState({ ...DEFAULTS, region: 1 })).toBe("partial")
    // Defaults más productos pero sin región
    expect(classifyInitialSeedState({ ...DEFAULTS, product: 1 })).toBe("partial")
    // Base inicializada sin productos
    expect(classifyInitialSeedState({ ...INITIALIZED, product: 0 })).toBe("partial")
  })

  it("clasifica como inconsistent si hay entidades base duplicadas", () => {
    expect(classifyInitialSeedState({ ...INITIALIZED, store: 2 })).toBe("inconsistent")
    expect(classifyInitialSeedState({ ...INITIALIZED, salesChannel: 2 })).toBe(
      "inconsistent",
    )
    expect(classifyInitialSeedState({ ...INITIALIZED, store: 2, salesChannel: 2 })).toBe(
      "inconsistent",
    )
    expect(classifyInitialSeedState({ ...DEFAULTS, store: 2 })).toBe("inconsistent")
    expect(classifyInitialSeedState({ ...DEFAULTS, salesChannel: 2 })).toBe("inconsistent")
    expect(classifyInitialSeedState({ ...EMPTY, store: 2 })).toBe("inconsistent")
  })
})

describe("cappedSampleCount", () => {
  it("mantiene 0 y 1 exactos y satura en 2", () => {
    expect(cappedSampleCount(0)).toBe(0)
    expect(cappedSampleCount(1)).toBe(1)
    expect(cappedSampleCount(2)).toBe(2)
    expect(cappedSampleCount(25)).toBe(2)
    expect(cappedSampleCount(-1)).toBe(0)
  })
})

describe("describeInitialSeedCounts", () => {
  it("resume los conteos base para diagnóstico", () => {
    expect(describeInitialSeedCounts(INITIALIZED)).toBe(
      "store=1, sales_channel=1, api_key=1, region=1, product=1",
    )
  })
})
