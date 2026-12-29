// Bouwt content/ naar site/data.js. `node build.mjs <vak>` controleert alleen dat vak.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { pathToFileURL } from 'node:url'
import { Marked } from 'marked'; import hljs from 'highlight.js'
const SUBJECTS = [
  { id:'cs', name:'Computersystemen 2', exam:'2027-01-14T11:30', form:'Twee examens: bash (40%) en theorie (30%), gesloten boek, laptop. Blokken om 11:30 en 13:00.', n:25, min:60 },
  { id:'net', name:'Netwerken 2', exam:'2027-01-19T14:30', form:'Gesloten boek met laptop, theorie en toepassing via simulatie of casus.', n:30, min:90 },
  { id:'dotnet', name:'.NET Fundamentals', exam:'2027-01-21T14:30', form:'Open boek met laptop, 120 minuten, zonder netwerk of LLM.', n:20, min:60 },
  { id:'prog', name:'Programmeren 2', exam:'2027-01-25T09:40', form:'Mondeling aan de hand van je groeiproject: code uitleggen, aanpassen, toevoegen.', n:15, min:30 },
  { id:'se', name:'Software Engineering 2', exam:'2027-01-26T08:30', form:'Gesloten boek op papier, 120 minuten, vooral praktische toepassingen (70%).', n:20, min:120 },
]
const esc = s => s.replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]))
const md = new Marked({ gfm:true, renderer:{ code({ text, lang }) {
  lang = (lang || '').split(/\s/)[0]
  if (lang === 'mermaid') return `<pre class="mermaid">${esc(text)}</pre>`
  const h = hljs.getLanguage(lang) ? hljs.highlight(text, { language:lang }).value : esc(text)
  return `<pre tabindex="0" data-lang="${esc(lang)}"><code>${h}</code></pre>`
}}})
const only = process.argv[2], errors = [], out = []
for (const s of SUBJECTS) {
  if (only && s.id !== only) continue
  const dir = path.join('content', s.id), lessons = []
  const files = fs.readdirSync(dir)
  for (const j of files.filter(f => f.endsWith('.json'))) if (!files.includes(j.replace(/json$/, 'md'))) errors.push(`${s.id}/${j}: geen .md`)
  for (const f of files.filter(f => f.endsWith('.md')).sort()) {
    const id = f.slice(0, -3), at = `${s.id}/${id}`, err = m => errors.push(`${at}: ${m}`)
    const m = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
    if (!m) { err('front matter ontbreekt'); continue }
    const meta = Object.fromEntries(m[1].split('\n').map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim().replace(/^"(.*)"$/, '$1')]))
    for (const k of ['title', 'group', 'basis']) if (!meta[k]) err(`${k} ontbreekt`)
    if (!['cursus', 'oefeningen', 'algemeen'].includes(meta.basis)) err(`basis "${meta.basis}" ongeldig`)
    for (const [, src] of m[2].matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) if (!fs.existsSync(path.join('site', src))) err(`afbeelding ${src} bestaat niet`)
    let qs = []
    try { qs = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')) } catch (e) { err('vragen: ' + e.message) }
    const seen = new Set()
    qs = qs.map((q, i) => {
      const bad = t => err(`vraag ${i + 1}: ${t}`)
      if (!q.q) { bad('geen q'); return null }
      const qid = crypto.createHash('sha1').update(at + q.q).digest('hex').slice(0, 10)
      if (seen.has(qid)) bad('dubbel'); seen.add(qid)
      const r = { id:qid, type:q.type, q:md.parse(q.q), why:q.why ? md.parse(q.why) : '' }
      if (q.type === 'mc') {
        if (!(q.options?.length >= 2)) { bad('te weinig opties'); return null }
        if (!q.answer?.length || q.answer.some(a => !Number.isInteger(a) || a < 0 || a >= q.options.length)) bad('answer ongeldig')
        if (!q.why) bad('why ontbreekt')
        r.options = q.options.map(o => md.parse(String(o))); r.answer = q.answer
      } else if (q.type === 'fill') {
        if (!q.accept?.length) bad('accept ontbreekt'); r.accept = q.accept
      } else if (q.type === 'open') {
        if (!q.model) bad('model ontbreekt'); r.model = md.parse(q.model || ''); r.points = (q.points || []).map(p => md.parseInline(p))
      } else bad(`type "${q.type}" onbekend`)
      return r
    }).filter(Boolean)
    lessons.push({ id, title:meta.title, group:meta.group, basis:meta.basis, html:md.parse(m[2]), q:qs })
  }
  // Doe-oefeningen: labs/*.mjs, elk met export default [ ... ]. Zie LABS.md.
  const labs = [], ld = path.join(dir, 'labs')
  for (const f of fs.existsSync(ld) ? fs.readdirSync(ld).filter(f => f.endsWith('.mjs')).sort() : []) {
    const err = m => errors.push(`${s.id}/labs/${f}: ${m}`); let a = []
    try { a = (await import(pathToFileURL(path.resolve(ld, f)).href)).default; if (!Array.isArray(a)) throw new Error('geen lijst als default export') } catch (e) { err(e.message); continue }
    for (const x of a) {
      for (const k of ['id', 'lesson', 'title', 'type', 'q', ...({ bash:['script', 'solution', 'tests'], java:['files', 'solution', 'tests'], csharp:['files', 'solution', 'tests'], gen:['gen'], order:['steps'], sort:['bins', 'items'], uml:['solution'], seq:['parts', 'solution'], ios:['goals'], zone:['origin', 'solution', 'goals'] }[x.type] || ['type onbekend'])]) if (!x[k]) err(`${x.id}: ${k} ontbreekt`)
      if (!lessons.some(l => l.id === x.lesson)) err(`${x.id}: les ${x.lesson} bestaat niet`)
      if (labs.some(y => y.id === x.id)) err(`${x.id}: dubbel id`)
      const il = v => md.parseInline(String(v)); labs.push({ ...x, q:md.parse(x.q || ''), why:x.why ? md.parse(x.why) : '', hints:(x.hints || []).map(il), ...(x.steps && { steps:x.steps.map(il) }), ...(x.items && { items:x.items.map(i => ({ ...i, t:il(i.t), why:i.why && il(i.why) })) }) })
    }
  }
  const pos = x => lessons.findIndex(l => l.id === x.lesson); labs.sort((a, b) => pos(a) - pos(b))
  out.push({ ...s, lessons, labs })
  console.log(`${s.id}: ${labs.length} oefeningen, ${lessons.length} lessen, ${lessons.reduce((a, l) => a + l.q.length, 0)} vragen`)
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
if (!only) {
  fs.writeFileSync('site/data.js', 'window.DATA=' + JSON.stringify(out).replace(/<\//g, '<\\/'))
  fs.copyFileSync('node_modules/mermaid/dist/mermaid.min.js', 'site/mermaid.min.js')
}
