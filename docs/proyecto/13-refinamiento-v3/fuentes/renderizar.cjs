const fs = require("node:fs")
const path = require("node:path")
const groups = require("./modelos.cjs")

const out = path.resolve(__dirname, "..", "diagramas")
const manifest = []
for (const [key, items] of Object.entries(groups)) {
  const dir = path.join(out, key)
  fs.mkdirSync(dir, { recursive: true })
  for (const item of items) {
    fs.writeFileSync(path.join(dir, `${item.id}.svg`), item.svg, "utf8")
    manifest.push({ id: item.id, group: key, title: item.title, file: `diagramas/${key}/${item.id}.svg` })
  }
}
fs.writeFileSync(path.join(__dirname, "salida.json"), JSON.stringify(manifest, null, 2) + "\n")
console.log(`${manifest.length} diagramas`)
