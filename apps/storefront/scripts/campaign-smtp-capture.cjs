"use strict"
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Capturador SMTP mínimo para la campaña E2E aislada.
 *
 * Corre en un proceso hijo porque el runner bloquea su event loop con
 * `spawnSync` mientras Playwright ejecuta las pruebas. Acepta correo sin TLS ni
 * autenticación en loopback y anexa cada mensaje como una línea JSON al archivo
 * de log; las pruebas leen el código de verificación de ese log.
 */

const fs = require("node:fs")
const net = require("node:net")

const [logFile, portFile] = process.argv.slice(2)
if (!logFile || !portFile) {
  console.error("Uso: campaign-smtp-capture.cjs <logFile> <portFile>")
  process.exit(2)
}

fs.writeFileSync(logFile, "", "utf8")

const server = net.createServer((socket) => {
  let buffer = ""
  let inData = false
  let dataLines = []
  let recipients = []
  const reply = (line) => socket.write(`${line}\r\n`)
  socket.setEncoding("utf8")
  reply("220 localhost ESMTP")
  socket.on("data", (chunk) => {
    buffer += chunk
    while (true) {
      if (inData) {
        const end = buffer.indexOf("\r\n.\r\n")
        if (end === -1) break
        dataLines.push(buffer.slice(0, end))
        buffer = buffer.slice(end + 5)
        inData = false
        fs.appendFileSync(
          logFile,
          `${JSON.stringify({ to: recipients, body: dataLines.join("\r\n") })}\n`,
          "utf8",
        )
        dataLines = []
        recipients = []
        reply("250 OK")
        continue
      }
      const lineEnd = buffer.indexOf("\r\n")
      if (lineEnd === -1) break
      const line = buffer.slice(0, lineEnd)
      buffer = buffer.slice(lineEnd + 2)
      const upper = line.toUpperCase()
      if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
        reply("250-localhost")
        reply("250 SIZE 10485760")
      } else if (upper.startsWith("MAIL FROM")) {
        recipients = []
        reply("250 OK")
      } else if (upper.startsWith("RCPT TO")) {
        const match = line.match(/<([^>]+)>/)
        if (match) recipients.push(match[1])
        reply("250 OK")
      } else if (upper.startsWith("DATA")) {
        inData = true
        reply("354 End data with <CR><LF>.<CR><LF>")
      } else if (upper.startsWith("QUIT")) {
        reply("221 Bye")
        socket.end()
      } else if (upper.startsWith("RSET")) {
        recipients = []
        reply("250 OK")
      } else {
        reply("250 OK")
      }
    }
  })
  socket.on("error", () => {})
})

server.on("error", (error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})

server.listen(0, "127.0.0.1", () => {
  const address = server.address()
  if (!address || typeof address === "string") {
    console.error("No se pudo obtener el puerto SMTP")
    process.exit(1)
  }
  fs.writeFileSync(portFile, String(address.port), "utf8")
})

function shutdown() {
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 2_000).unref()
}

process.on("SIGTERM", shutdown)
process.on("SIGINT", shutdown)
