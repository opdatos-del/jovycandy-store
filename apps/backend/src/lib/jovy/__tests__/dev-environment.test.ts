import { inspectSecretConfiguration } from "@jovy/lib/jovy/dev-environment"

const buildSecret = (length: number, offset = 0) =>
  Array.from({ length }, (_, index) =>
    String.fromCharCode(97 + ((index + offset) % 26)),
  ).join("")

const JWT = buildSecret(40)
const COOKIE = buildSecret(40, 7)
const COMMERCE = buildSecret(40, 13)
const REVALIDATION = buildSecret(40, 19)
const MFA = "a1b2c3d4".repeat(8)

const validEnvironment = {
  JWT_SECRET: JWT,
  COOKIE_SECRET: COOKIE,
  JOVY_COMMERCE_SECRET: COMMERCE,
  JOVY_REVALIDATION_SECRET: REVALIDATION,
  STOREFRONT_REVALIDATION_SECRET: REVALIDATION,
  AUTH_MFA_ENCRYPTION_KEY: MFA,
} as NodeJS.ProcessEnv

describe("higiene de secretos del entorno", () => {
  it("acepta secretos válidos y distintos", () => {
    expect(inspectSecretConfiguration(validEnvironment)).toMatchObject({
      ok: true,
      problems: [],
    })
  })

  it("rechaza JWT_SECRET y COOKIE_SECRET repetidos", () => {
    const result = inspectSecretConfiguration({
      ...validEnvironment,
      COOKIE_SECRET: JWT,
    })
    expect(result.ok).toBe(false)
    expect(result.problems).toEqual(
      expect.arrayContaining([
        expect.stringContaining("JWT_SECRET y COOKIE_SECRET"),
      ]),
    )
  })

  it("rechaza secretos cortos o ausentes", () => {
    const result = inspectSecretConfiguration({
      ...validEnvironment,
      JWT_SECRET: "corto",
      COOKIE_SECRET: "",
    })
    expect(result.ok).toBe(false)
    expect(result.problems).toEqual(
      expect.arrayContaining([
        expect.stringContaining("JWT_SECRET"),
        expect.stringContaining("COOKIE_SECRET"),
      ]),
    )
  })

  it("exige que las dos variables de revalidación coincidan", () => {
    const result = inspectSecretConfiguration({
      ...validEnvironment,
      STOREFRONT_REVALIDATION_SECRET: buildSecret(40, 3),
    })
    expect(result.ok).toBe(false)
    expect(result.problems).toContain(
      "JOVY_REVALIDATION_SECRET y STOREFRONT_REVALIDATION_SECRET deben coincidir",
    )
  })

  it("exige comercio y revalidación en modo demo", () => {
    const result = inspectSecretConfiguration({
      ...validEnvironment,
      JOVY_DEMO_MODE: "true",
      JOVY_COMMERCE_SECRET: "",
      JOVY_REVALIDATION_SECRET: "",
      STOREFRONT_REVALIDATION_SECRET: "",
    })
    expect(result.ok).toBe(false)
    expect(result.problems).toEqual(
      expect.arrayContaining([
        "JOVY_COMMERCE_SECRET es obligatoria en modo demo",
        "JOVY_REVALIDATION_SECRET es obligatoria en modo demo",
      ]),
    )
  })
})
