// Sin dependencias: SVG con texto nativo, trazos etiquetados y lienzo calculado.
const fs = require("node:fs")
const path = require("node:path")
const diagramas = require("./diagramas.cjs")
const output = path.join(__dirname, "svg")
fs.mkdirSync(output, { recursive: true })
const colors = {
  front: ["#eaf3fc", "#24598b", "Interfaz"],
  back: ["#f0edfa", "#58427f", "Aplicación"],
  data: ["#e7f4ed", "#285f4c", "Datos"],
  neutral: ["#ecf0f4", "#42566a", "Infraestructura / actor"],
  pending: ["#fff3d9", "#78510d", "Pendiente"],
  bad: ["#fcebec", "#9d3443", "Fallo observado"],
  ok: ["#e7f4ed", "#285f4c", "Resultado favorable"],
}
const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
function wrap(value, limit) {
  const lines = [""]
  for (const word of value.split(" ")) {
    const last = lines.at(-1)
    if (last && last.length + word.length + 1 > limit) lines.push(word)
    else lines[lines.length - 1] = `${last} ${word}`.trim()
  }
  return lines
}
function text(x, y, content, cls, anchor = "start") {
  return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(content)}</text>`
}
function fig(d) {
  const W = 1280
  const bodyTop = 178
  let bottom
  let body = ""
  if (d.cols) {
    const width = d.cols.length === 4 ? 238 : 286
    const gap = (W - 96 - width * d.cols.length) / (d.cols.length - 1)
    const height = 118
    const stride = 171
    const n = Math.max(...d.cols.map(c => c.length))
    const nodes = new Map()
    d.cols.forEach((col, i) => col.forEach(([id,title,primary,secondary,role], j) => {
      const x = 48 + i * (width + gap), y = bodyTop + j * stride
      nodes.set(id, { x, y, i, j, title, primary, secondary, role })
    }))
    bottom = bodyTop + (n - 1) * stride + height + 28
    for (const [from, to, label, dashed] of d.links) {
      const a = nodes.get(from), b = nodes.get(to)
      if (a.i === b.i) {
        const x = a.x + width / 2, upper = a.y + height, lower = b.y - 8
        body += `<path d="M${x} ${upper}V${lower}" class="connector${dashed ? " dashed" : ""}" marker-end="url(#arrow)"/>${text(x+12,(upper+lower)/2+4,label,"edge")}`
        continue
      }
      const x1 = a.x + width, y1 = a.y + height / 2, x2 = b.x, y2 = b.y + height / 2
      const mid = (x1 + x2) / 2
      const p = y1 === y2 ? `M${x1} ${y1}H${x2 - 8}` : `M${x1} ${y1}H${mid}V${y2}H${x2 - 8}`
      body += `<path d="${p}" class="connector${dashed ? " dashed" : ""}" marker-end="url(#arrow)"/>`
      const size = label.length * 6.8 + 10
      const ly = y1 === y2 ? y1 - 9 : (y1 + y2) / 2
      body += `<rect x="${mid-size/2}" y="${ly-13}" width="${size}" height="19" rx="3" fill="#fff"/>${text(mid,ly+1,label,"edge","middle")}`
    }
    for (const {x,y,title,primary,secondary,role} of nodes.values()) {
      const [fill, ink, type] = colors[role]
      body += `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${fill}" stroke="${ink}" stroke-width="1.3"/><rect x="${x+9}" y="${y+12}" width="4" height="${height-24}" rx="2" fill="${ink}"/>`
      body += text(x+23,y+24,type.toUpperCase(),"tag")
      const titles = wrap(title, width === 238 ? 23 : 29)
      titles.forEach((s,k)=> body += text(x+23,y+48+k*19,s,"node"))
      const lines = [primary,secondary].flatMap(s => wrap(s,width === 238 ? 31 : 36))
      const start = y + 69 + (titles.length - 1) * 16
      lines.forEach((s,k)=> body += text(x+23,start+k*15,s,"small"))
      // Signal crowded authoring before export instead of silently truncating.
      if (start + (lines.length-1)*15 > y+112) {
        console.warn(`${d.id} · revisar densidad de «${title}»`)
      }
    }
  } else {
    const pos = [140, 470, 800, 1130]
    const rowY = bodyTop + 88
    bottom = rowY + 51*d.rows.length + 15
    d.actors.forEach((name,i)=>{
      const [fill,ink] = colors[i===0?"front":i===3?"neutral":"back"]
      body += `<rect x="${pos[i]-119}" y="${bodyTop}" width="238" height="52" rx="9" fill="${fill}" stroke="${ink}"/>${text(pos[i],bodyTop+32,name,"node","middle")}<path d="M${pos[i]} ${bodyTop+52}V${bottom-11}" stroke="#a6b5c2" stroke-dasharray="5 5"/>`
    })
    d.rows.forEach(([from,to,label,kind],i)=>{
      const y = rowY + i*51, a=pos[from], b=pos[to], color = colors[kind]?.[1] ?? "#42566a"
      body += text(24,y+5,String(i+1).padStart(2,"0"),"tag")
      if (a === b) {
        const side = from===3 ? -1 : 1
        const labelX = a+side*22
        body += `<path d="M${a} ${y}h${side*16}v20h${-side*13}" stroke="${color}" fill="none" stroke-width="1.6" marker-end="url(#arrow)"/>`
        body += text(labelX,y+13,label,"message",side===1?"start":"end")
      } else {
        const x = (a+b)/2, labelWidth = Math.min(W-100, label.length*7.3+18)
        body += `<path d="M${a} ${y+10}H${b+(a<b?-5:5)}" stroke="${color}" stroke-width="1.7" ${kind==="bad"||kind==="pending"?'stroke-dasharray="6 4"':""} marker-end="url(#arrow)"/>`
        body += `<rect x="${x-labelWidth/2}" y="${y-15}" width="${labelWidth}" height="21" rx="3" fill="${colors[kind]?.[0]??"#fff"}"/>${text(x,y,label,"message","middle")}`
      }
    })
  }
  const foot = wrap(d.note,126)
  const H = bottom + 65 + foot.length * 20
  const styles = `text{font-family:Arial,Helvetica,sans-serif;fill:#182b3e}.meta,.tag{font-weight:700;letter-spacing:1.15px;font-size:11px;fill:#40556a}.title{font-size:35px;font-weight:700}.question{font-size:18px;fill:#42566a}.node{font-size:17px;font-weight:700}.small{font-size:12.5px;fill:#294156}.edge{font-size:12px;fill:#33485e}.message{font-size:14px;font-weight:600}.connector{stroke:#536b80;stroke-width:1.65;fill:none}.dashed{stroke-dasharray:6 4}.note{font-size:14px;fill:#33485e}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">${esc(d.title)}</title><desc id="desc">${esc(d.question+" "+d.note)}</desc><defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#536b80"/></marker></defs><style>${styles}</style><rect width="${W}" height="${H}" fill="#fff"/><path d="M0 0H1280V7H0z" fill="#214867"/>${text(48,43,`JOVYCANDY 3.0   /   ${d.id}   /   ${d.state.toUpperCase()}   /   V2`,"meta")}${text(48,97,d.title,"title")}${text(48,133,d.question,"question")}<path d="M48 151H1232" stroke="#cfdae4"/>${body}<rect x="48" y="${bottom}" width="1184" height="${foot.length*20+44}" rx="9" fill="#edf2f7"/>${text(65,bottom+22,"LECTURA Y LÍMITE","meta")}${foot.map((line,i)=>text(65,bottom+45+i*20,line,"note")).join("")}</svg>\n`
}
for (const d of diagramas) fs.writeFileSync(path.join(output, `${d.id}.svg`), fig(d), "utf8")
