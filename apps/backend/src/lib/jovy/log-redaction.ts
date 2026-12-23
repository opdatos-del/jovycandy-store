import { StringDecoder } from "node:string_decoder"

/**
 * Redacción de información sensible en registros HTTP.
 *
 * Medusa registra las peticiones con morgan (`express-loader`): en producción
 * escribe directamente en `process.stdout` una línea JSON con `level: "http"`,
 * `path` (URL completa con query) y `referrer`. El framework no expone un
 * stream ni formato configurable para ese logger, así que el filtro se instala
 * sobre el stream de salida: redacta `path` y `referrer` antes de escribir,
 * conserva el resto de la línea para diagnóstico y nunca lanza hacia el
 * llamador (si falla, escribe el contenido original).
 */
const SENSITIVE_QUERY_KEYS = new Set([
  "token",
  "access_token",
  "refresh_token",
  "id_token",
  "authorization",
  "auth",
  "code",
  "secret",
  "password",
  "passwd",
  "pwd",
  "session",
  "session_id",
  "api_key",
  "apikey",
  "key",
  "signature",
  "sig",
  "jwt",
])

const REDACTED = "[REDACTED]"
const MARKER = Symbol.for("jovy.httpLogRedaction")
const MAX_PENDING_CHARS = 1_048_576
const SENSITIVE_KEY_PATTERN = Array.from(SENSITIVE_QUERY_KEYS)
  .map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|")
const SENSITIVE_QUERY_TEXT = new RegExp(
  `([?&;\\s"'(=])((?:${SENSITIVE_KEY_PATTERN})(?:%5B%5D|\\[\\])?)(=|%3D)([^&\\s"'<>\\\\}\\])#]+)`,
  "gi",
)

/**
 * Redacción defensiva por texto para casos en los que la línea no es JSON
 * válido (truncada, malformada, log de desarrollo o fallo del filtro).
 * Solo sustituye valores de parámetros sensibles con forma `clave=valor`.
 */
export function redactSensitiveQueryText(text: string): string {
  if (!text) return text
  try {
    return text.replace(
      SENSITIVE_QUERY_TEXT,
      (match: string, prefix: string, key: string, sep: string, value: string) =>
        value === "[REDACTED" || value === REDACTED
          ? match
          : `${prefix}${key}${sep}${REDACTED}`,
    )
  } catch {
    return text
  }
}

function isSensitiveKey(rawKey: string): boolean {
  let key = rawKey
  try {
    key = decodeURIComponent(rawKey)
  } catch {
    // Una codificación inválida no debe saltarse la redacción.
  }
  const normalized = key.toLowerCase().replace(/\[\]$/, "").replace(/^amp;/, "")
  return SENSITIVE_QUERY_KEYS.has(normalized)
}

/**
 * Sustituye solo los valores de parámetros sensibles en la query de una URL.
 * El pathname, el fragmento y los parámetros no sensibles se conservan.
 */
export function redactSensitiveUrl(rawUrl: string): string {
  const queryStart = rawUrl.indexOf("?")
  if (queryStart === -1) return rawUrl
  const pathPart = rawUrl.slice(0, queryStart)
  const rest = rawUrl.slice(queryStart + 1)
  const hashStart = rest.indexOf("#")
  const query = hashStart === -1 ? rest : rest.slice(0, hashStart)
  const fragment = hashStart === -1 ? "" : rest.slice(hashStart)
  if (!query) return rawUrl

  let changed = false
  const parts = query.split("&").map((part) => {
    if (!part) return part
    const eq = part.indexOf("=")
    const rawKey = eq === -1 ? part : part.slice(0, eq)
    if (!isSensitiveKey(rawKey)) return part
    changed = true
    return `${rawKey}=${REDACTED}`
  })

  return changed ? `${pathPart}?${parts.join("&")}${fragment}` : rawUrl
}

/**
 * Redacta una línea de log HTTP. Conserva método, ruta base, estado, duración
 * y request_id para correlación. Cualquier otra línea se devuelve intacta.
 */
export function redactHttpLogLine(line: string): string {
  if (!line.includes('"level":"http"') && !line.includes('"path"')) return line
  const trimmed = line.trimEnd()
  const suffix = line.slice(trimmed.length)
  if (!trimmed.startsWith("{")) return redactSensitiveQueryText(line)

  let entry: Record<string, unknown>
  try {
    entry = JSON.parse(trimmed) as Record<string, unknown>
  } catch {
    // Línea truncada o malformada: el fallback de texto sigue redactando.
    return redactSensitiveQueryText(line)
  }
  if (!entry || entry.level !== "http") return redactSensitiveQueryText(line)

  let changed = false
  if (typeof entry.path === "string") {
    const redactedPath = redactSensitiveUrl(entry.path)
    if (redactedPath !== entry.path) {
      entry.path = redactedPath
      changed = true
    }
  }
  if (typeof entry.referrer === "string") {
    const redactedReferrer = redactSensitiveUrl(entry.referrer)
    if (redactedReferrer !== entry.referrer) {
      entry.referrer = redactedReferrer
      changed = true
    }
  }
  if (typeof entry.message === "string") {
    const redactedMessage = redactSensitiveQueryText(entry.message)
    if (redactedMessage !== entry.message) {
      entry.message = redactedMessage
      changed = true
    }
  }
  const output = changed ? JSON.stringify(entry) + suffix : line
  // Cobertura adicional por si algún campo extra porta una query sensible.
  return redactSensitiveQueryText(output)
}

type WritableStreamLike = {
  write: (chunk: string | Uint8Array, encodingOrCallback?: unknown, callback?: unknown) => boolean
}

type RedactionState = {
  pending: string
  decoder: StringDecoder
  flush: () => void
}

const STATES = new WeakMap<object, RedactionState>()

function redactCompleteLines(complete: string): string {
  const lines = complete.split("\n")
  let out = ""
  for (let i = 0; i < lines.length - 1; i++) {
    out += redactHttpLogLine(lines[i]) + "\n"
  }
  return out
}

/**
 * Instala (una sola vez por stream) el filtro de redacción.
 * Mantiene un buffer por stream para líneas escritas en varios fragmentos y
 * decodifica UTF-8 con `StringDecoder` para no partir caracteres multibyte.
 */
export function installHttpLogRedaction(target: WritableStreamLike = process.stdout) {
  const holder = target as unknown as Record<symbol, boolean>
  if (holder[MARKER]) return
  holder[MARKER] = true

  const originalWrite = target.write.bind(target)
  const state: RedactionState = {
    pending: "",
    decoder: new StringDecoder("utf8"),
    flush: () => {
      if (!state.pending) return
      const remaining = state.pending
      state.pending = ""
      try {
        originalWrite(redactHttpLogLine(remaining))
      } catch {
        originalWrite(remaining)
      }
    },
  }
  STATES.set(target as object, state)

  const writeEmpty = (encodingOrCallback?: unknown, callback?: unknown) => {
    const cb =
      typeof encodingOrCallback === "function"
        ? encodingOrCallback
        : typeof callback === "function"
          ? callback
          : undefined
    if (cb) process.nextTick(cb)
    return true
  }

  target.write = function (
    chunk: string | Uint8Array,
    encodingOrCallback?: unknown,
    callback?: unknown,
  ) {
    try {
      let incoming: string
      if (typeof chunk === "string") {
        incoming = chunk
      } else if (chunk instanceof Uint8Array) {
        incoming = state.decoder.write(Buffer.from(chunk))
      } else {
        return originalWrite(chunk, encodingOrCallback, callback)
      }
      if (!incoming) return writeEmpty(encodingOrCallback, callback)

      const combined = state.pending + incoming
      const lastNewline = combined.lastIndexOf("\n")
      if (lastNewline === -1) {
        state.pending = combined
        if (state.pending.length > MAX_PENDING_CHARS) {
          // Salvaguarda de memoria: se redacta como línea y se vacía el búfer.
          const overflow = state.pending
          state.pending = ""
          return originalWrite(redactHttpLogLine(overflow), encodingOrCallback, callback)
        }
        return writeEmpty(encodingOrCallback, callback)
      }

      const complete = combined.slice(0, lastNewline + 1)
      state.pending = combined.slice(lastNewline + 1)
      return originalWrite(redactCompleteLines(complete), encodingOrCallback, callback)
    } catch {
      // El filtro nunca debe romper la salida de logs ni exponer valores conocidos.
      try {
        if (typeof chunk === "string") {
          return originalWrite(redactSensitiveQueryText(chunk), encodingOrCallback, callback)
        }
        if (chunk instanceof Uint8Array) {
          return originalWrite(
            redactSensitiveQueryText(Buffer.from(chunk).toString("utf8")),
            encodingOrCallback,
            callback,
          )
        }
      } catch {
        // último recurso: propagar la escritura original
      }
      return originalWrite(chunk, encodingOrCallback, callback)
    }
  }

  process.once("exit", () => state.flush())
}

/** Vacía el búfer pendiente de un stream (útil en pruebas y apagado ordenado). */
export function flushHttpLogRedaction(target: WritableStreamLike = process.stdout) {
  const state = STATES.get(target as object)
  if (state) state.flush()
}
