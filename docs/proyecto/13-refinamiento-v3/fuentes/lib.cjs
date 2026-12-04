// Primitivas SVG sin dependencias. Cada diagrama usa coordenadas explícitas y
// declara sus nodos, grupos y conectores para que el verificador pueda medirlos.
const C = {
  ink: "#182b3e",
  muted: "#4b6278",
  line: "#9eb1c1",
  front: ["#eaf3fc", "#24598b", "Interfaz"],
  back: ["#f0edfa", "#58427f", "Aplicación"],
  data: ["#e7f4ed", "#285f4c", "Datos"],
  neutral: ["#edf1f4", "#42566a", "Infraestructura"],
  pending: ["#fff3d9", "#78510d", "Pendiente"],
  bad: ["#fcebec", "#9d3443", "Fallo observado"],
  ok: ["#e7f4ed", "#285f4c", "Resultado favorable"],
  external: ["#f4f4f4", "#5d6570", "Externo"],
}
const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
const wrap = (value, limit) => {
  const lines = [""]
  for (const word of String(value).split(" ")) {
    const last = lines.at(-1)
    if (last && last.length + word.length + 1 > limit) lines.push(word)
    else lines[lines.length - 1] = `${last} ${word}`.trim()
  }
  return lines
}
const text = (x, y, content, cls = "", anchor = "start", owner = "") =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}"${owner ? ` data-owner="${owner}"` : ""}>${esc(content)}</text>`
const badge = (x, y, value, tone = "neutral") => {
  const [fill, ink] = C[tone] ?? C.neutral
  return `<rect x="${x}" y="${y - 12}" width="${Math.max(54, value.length * 6.4 + 14)}" height="18" rx="4" fill="${fill}" stroke="${ink}"/><text x="${x + 7}" y="${y + 1}" class="badgeText" fill="${ink}">${esc(value)}</text>`
}

function node({ id, x, y, w, h, title, lines = [], tone = "front", tag = "", dashed = false, label = "", inGroup = "", standalone = false }) {
  const [fill, ink, type] = C[tone] ?? C.front
  const titleLines = wrap(title, Math.max(16, Math.floor((w - 30) / 8.4)))
  if (tag === "") tag = type
  const bodyLines = lines.flatMap((line) => wrap(line, Math.max(18, Math.floor((w - 30) / 6.0))))
  if (titleLines.length > 2 || bodyLines.length > 7) throw new Error(`Nodo demasiado denso: ${id}`)
  let body = `<g data-node="${id}" data-box="${x},${y},${w},${h}"${inGroup ? ` data-in-group="${inGroup}"` : ""}${standalone ? ' data-standalone="1"' : ""}>`
  body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="${ink}" stroke-width="1.4"${dashed ? ' stroke-dasharray="6 4"' : ""}/>`
  body += text(x + 15, y + 20, tag.toUpperCase(), "nodeTag", "start", id)
  titleLines.forEach((line, i) => { body += text(x + 15, y + 42 + i * 18, line, "nodeTitle", "start", id) })
  const start = y + 43 + titleLines.length * 18
  bodyLines.forEach((line, i) => { body += text(x + 15, start + i * 15, line, "nodeSmall", "start", id) })
  if (label) body += text(x + 15, y + h - 10, label, "nodeSmall", "start", id)
  return `${body}</g>`
}

function group({ id, x, y, w, h, title, tone = "neutral", dashed = false }) {
  const [fill, ink] = C[tone] ?? C.neutral
  const gid = id || String(title).toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replaceAll(/^-|-$/g, "")
  return `<g data-group="${gid}" data-box="${x},${y},${w},${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" fill-opacity="0.45" stroke="${ink}" stroke-opacity="0.55" stroke-width="1.2"${dashed ? ' stroke-dasharray="7 5"' : ""}/><text x="${x + 14}" y="${y + 22}" class="groupLabel" fill="${ink}">${esc(title)}</text></g>`
}

function arrow(points, label = "", { dashed = false, tone = "neutral", labelAt = null, toneOverride = null, from = "", to = "", kind = "" } = {}) {
  const color = toneOverride ?? (C[tone]?.[1] ?? C.neutral[1])
  const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ")
  let out = `<path d="${d}" class="connector${dashed ? " dashed" : ""}" stroke="${color}" fill="none" marker-end="url(#arrow-${tone})"${from ? ` data-from="${from}"` : ""}${to ? ` data-to="${to}"` : ""}${kind ? ` data-kind="${kind}"` : ""}/>`
  if (label) {
    let lx = labelAt?.[0]
    let ly = labelAt?.[1]
    if (lx == null || ly == null) {
      let best = 0, bestLen = -1
      for (let i = 0; i < points.length - 1; i++) {
        const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1])
        if (len > bestLen) { bestLen = len; best = i }
      }
      const a = points[best], b = points[best + 1]
      if (Math.abs(a[1] - b[1]) < 0.5) { lx = (a[0] + b[0]) / 2; ly = a[1] - 10 }
      else { lx = a[0] + 8 + Math.min(90, label.length * 3.2); ly = (a[1] + b[1]) / 2 }
    }
    const width = Math.min(280, Math.max(40, label.length * 6.95 + 16))
    out += `<g data-label="${esc(label)}"><rect x="${lx - width / 2}" y="${ly - 12}" width="${width}" height="19" rx="3" fill="#fff" fill-opacity="0.95"/><text x="${lx}" y="${ly + 1}" text-anchor="middle" class="edgeText" fill="${color}">${esc(label)}</text></g>`
  }
  return out
}

const SIDES = {
  left: (n, t = 0.5) => [n.x, n.y + n.h * t],
  right: (n, t = 0.5) => [n.x + n.w, n.y + n.h * t],
  top: (n, t = 0.5) => [n.x + n.w * t, n.y],
  bottom: (n, t = 0.5) => [n.x + n.w * t, n.y + n.h],
}
function arrowBetween(a, b, opts = {}) {
  const from = opts.from || "right", to = opts.to || "left"
  const p1 = SIDES[from](a, opts.fromT ?? 0.5), p2 = SIDES[to](b, opts.toT ?? 0.5)
  const pts = [p1]
  if (opts.via) pts.push(...opts.via)
  else {
    const h1 = from === "left" || from === "right"
    const h2 = to === "left" || to === "right"
    if (h1 && h2) {
      if (Math.abs(p1[1] - p2[1]) > 0.5) {
        const mx = (p1[0] + p2[0]) / 2
        pts.push([mx, p1[1]], [mx, p2[1]])
      }
    } else if (!h1 && !h2) {
      if (Math.abs(p1[0] - p2[0]) > 0.5) {
        const my = (p1[1] + p2[1]) / 2
        pts.push([p1[0], my], [p2[0], my])
      }
    } else if (h1) pts.push([p2[0], p1[1]])
    else pts.push([p1[0], p2[1]])
  }
  pts.push(p2)
  return arrow(pts, opts.label || "", { ...opts, from: opts.fromId ?? a.id, to: opts.toId ?? b.id })
}

function diamond({ id, x, y, w, h, title, tone = "pending" }) {
  const [fill, ink] = C[tone] ?? C.pending
  const lines = wrap(title, Math.floor((w - 22) / 6.5))
  return `<g data-node="${id}" data-box="${x},${y},${w},${h}" data-shape="diamond"><path d="M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z" fill="${fill}" stroke="${ink}" stroke-width="1.4"/>${lines.map((l, i) => text(x + w / 2, y + h / 2 - (lines.length - 1) * 7 + i * 14, l, "decisionText", "middle", id)).join("")}</g>`
}

function entity({ id, x, y, w, title, fields, tone = "data", note = "" }) {
  const [fill, ink] = C[tone] ?? C.data
  const rowH = 23, headerH = 40
  const h = headerH + fields.length * rowH + (note ? 24 : 8)
  let out = `<g data-node="${id}" data-box="${x},${y},${w},${h}" data-shape="entity"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#fff" stroke="${ink}" stroke-width="1.5"/><rect x="${x}" y="${y}" width="${w}" height="${headerH}" rx="7" fill="${fill}" stroke="${ink}"/><text x="${x + 12}" y="${y + 25}" class="entityTitle" data-owner="${id}">${esc(title)}</text>`
  fields.forEach((field, i) => {
    const yy = y + headerH + 17 + i * rowH
    const [name, key = ""] = Array.isArray(field) ? field : [field, ""]
    out += text(x + 12, yy, name, "entityField", "start", id)
    if (key) out += text(x + w - 12, yy, key, "entityKey", "end", id)
    if (i < fields.length - 1) out += `<path d="M${x} ${y + headerH + i * rowH + 23}H${x + w}" stroke="#d6e0e8"/>`
  })
  if (note) out += text(x + 12, y + h - 8, note, "entityNote", "start", id)
  return `${out}</g>`
}

function noteBox(x, y, w, h, title, lines, tone = "neutral", id = "") {
  const [fill, ink] = C[tone] ?? C.neutral
  const noteId = id || String(title).toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replaceAll(/^-|-$/g, "")
  const owner = ` data-owner="${noteId}"`
  return `<g data-note="${noteId}" data-box="${x},${y},${w},${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" fill-opacity="0.72" stroke="${ink}" stroke-opacity="0.55"/><text x="${x + 14}" y="${y + 22}" class="noteTitle" fill="${ink}"${owner}>${esc(title)}</text>${lines.flatMap((line) => wrap(line, Math.max(18, Math.floor((w - 28) / 6.0)))).map((line, i) => text(x + 14, y + 43 + i * 18, line, "noteText", "start", noteId)).join("")}</g>`
}

function altFrame({ x, y, w, h, title, tone = "neutral" }) {
  const ink = C[tone]?.[1] ?? C.neutral[1]
  return `<g data-alt="${esc(title)}" data-box="${x},${y},${w},${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${ink}" stroke-width="1.4" stroke-dasharray="8 5"/><path d="M${x} ${y + 26}H${x + w}" stroke="${ink}" stroke-width="1.2" stroke-dasharray="8 5"/><text x="${x + 12}" y="${y + 18}" class="altLabel" fill="${ink}">${esc(title)}</text></g>`
}

function lifeline({ x, top, bottom, name, sub, tone = "back" }) {
  const [fill, ink] = C[tone] ?? C.back
  return `<g data-actor="${esc(name)}" data-box="${x - 110},${top},220,${bottom - top}"><rect x="${x - 110}" y="${top}" width="220" height="52" rx="8" fill="${fill}" stroke="${ink}"/><text x="${x}" y="${top + 22}" text-anchor="middle" class="actorTitle">${esc(name)}</text><text x="${x}" y="${top + 40}" text-anchor="middle" class="actorSub">${esc(sub)}</text><path d="M${x} ${top + 52}V${bottom}" stroke="#9eb1c1" stroke-dasharray="5 5"/></g>`
}

function seqRow({ y, fromX, toX, label, tone = "neutral", self = false }) {
  const ink = C[tone]?.[1] ?? C.neutral[1]
  if (self) {
    return `<path d="M${fromX} ${y}h22v24h-18" stroke="${ink}" fill="none" marker-end="url(#arrow-${tone})"/>${text(fromX + 30, y + 16, label, "seqText")}`
  }
  const left = Math.min(fromX, toX), right = Math.max(fromX, toX)
  const width = Math.min(560, Math.max(70, label.length * 6.4 + 16))
  return `<path d="M${fromX} ${y}H${toX + (fromX < toX ? -7 : 7)}" stroke="${ink}" fill="none" marker-end="url(#arrow-${tone})"/><rect x="${(left + right) / 2 - width / 2}" y="${y - 15}" width="${width}" height="20" rx="3" fill="#fff"/><text x="${(left + right) / 2}" y="${y}" text-anchor="middle" class="seqText">${esc(label)}</text>`
}

function legend(items, x = 48, y = 0) {
  return `<g>${items.map(([tone, label], i) => `<rect x="${x + i * 160}" y="${y}" width="12" height="12" fill="${C[tone]?.[0] ?? C.neutral[0]}" stroke="${C[tone]?.[1] ?? C.neutral[1]}"/>${text(x + 19 + i * 160, y + 10, label, "legendText")}`).join("")}</g>`
}

function canvas({ id, title, question, state, note, width = 1320, height = 760, body, legendItems = [], footer = "" }) {
  const lines = wrap(note, 160)
  const footerHeight = 24 + lines.length * 18 + (legendItems.length ? 28 : 0)
  const footerTop = height - 16 - footerHeight
  const styles = `
  text{font-family:Arial,Helvetica,sans-serif;fill:${C.ink}}
  .meta{font-size:11px;font-weight:700;letter-spacing:1.2px;fill:#456177}
  .title{font-size:31px;font-weight:700}
  .question{font-size:16px;fill:${C.muted}}
  .groupLabel{font-size:12px;font-weight:700;letter-spacing:.8px}
  .altLabel{font-size:11px;font-weight:700;letter-spacing:.6px}
  .nodeTag{font-size:9.5px;font-weight:700;letter-spacing:.9px;fill:#3d556b}
  .nodeTitle{font-size:15.5px;font-weight:700}
  .nodeSmall{font-size:11.5px;fill:#344b61}
  .decisionText{font-size:11px;font-weight:700}
  .entityTitle{font-size:15px;font-weight:700}
  .entityField{font-size:12.5px}
  .entityKey{font-size:10px;font-weight:700;fill:#3f6075}
  .entityNote{font-size:10.5px;fill:#587084}
  .edgeText{font-size:10.5px;font-weight:700}
  .seqText{font-size:12px;font-weight:600}
  .actorTitle{font-size:13px;font-weight:700}.actorSub{font-size:10.5px;fill:#3f556a}
  .noteTitle{font-size:12px;font-weight:700}.noteText{font-size:11.5px;fill:#344b61}
  .badgeText{font-size:10px;font-weight:700}.legendText{font-size:10.5px;fill:#40576c}
  .connector{stroke-width:1.6}.dashed{stroke-dasharray:6 4}
  `
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title-${id} desc-${id}" data-diagram="${id}"><title id="title-${id}">${esc(title)}</title><desc id="desc-${id}">${esc(question + " " + note)}</desc><defs>${Object.keys(C).filter(k => Array.isArray(C[k])).map(k => `<marker id="arrow-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C[k][1]}"/></marker>`).join("")}</defs><style>${styles}</style><rect width="${width}" height="${height}" fill="#fff"/><path d="M0 0H${width}V7H0z" fill="#183c5a"/>${text(48,42,`JOVYCANDY 3.0  /  ${id}  /  ${state.toUpperCase()}  /  V3.1`,"meta")}${text(48,88,title,"title")}${text(48,119,question,"question")}<path d="M48 137H${width - 48}" stroke="#cfdae4"/>${body}${legendItems.length ? legend(legendItems, 48, footerTop) : ""}<rect x="48" y="${footerTop + (legendItems.length ? 28 : 0)}" width="${width - 96}" height="${Math.max(36, 24 + lines.length * 18)}" rx="7" fill="#edf2f6"/>${text(62, footerTop + (legendItems.length ? 28 : 0) + 20, "LECTURA Y LÍMITE","noteTitle")}${lines.map((line, i) => text(62, footerTop + (legendItems.length ? 28 : 0) + 40 + i * 18, line, "noteText")).join("")}${footer ? text(48, height - 8, footer, "meta") : ""}</svg>`
}

module.exports = { C, esc, wrap, text, badge, node, group, arrow, arrowBetween, diamond, entity, noteBox, altFrame, lifeline, seqRow, legend, canvas }
