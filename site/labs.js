// Motor voor interactieve oefeningen. LABS[type] = { render(el, lab, api), verify?(lab) -> [fouten] }.
// api: { done(), draft, save(waarde), md }. Vakspecifieke types en generatoren staan in labs-<vak>.js.
window.LABS = {}; window.GENS = {}
;(() => {
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]))
const scripts = {}
const load = src => scripts[src] ??= new Promise((r, x) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = () => { delete scripts[src]; x(new Error(src + ' laadt niet')) }; document.body.append(s) })
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
const list = (rows, head) => `<div class="res ${rows.every(r => r.ok) ? 'good' : 'wrong'}"><h3>${head}</h3><ul class="tests">${rows.map(r => `<li class="${r.ok ? 'ok' : 'nok'}"><b>${r.ok ? 'Geslaagd' : 'Mislukt'}</b> ${e(r.name)}${r.info ? `<pre>${e(r.info)}</pre>` : ''}</li>`).join('')}</ul></div>`
const area = (id, v, label, rows = 16) => `<label class="ed"><span>${e(label)}</span><textarea id="${id}" class="code" rows="${rows}" spellcheck="false" autocapitalize="off">${e(v)}</textarea></label>`
// Tab springt in; na Escape verlaat Tab het veld, zodat toetsenbordgebruikers niet vastzitten.
function editor(t, onSave, run) {
  let free = false
  t.addEventListener('keydown', k => {
    if (k.key === 'Escape') { free = true; return }
    if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) { k.preventDefault(); run?.(); return }
    if (k.key === 'Tab' && !free && !k.shiftKey) { k.preventDefault(); t.setRangeText('  ', t.selectionStart, t.selectionEnd, 'end') }
    if (k.key === 'Enter') { const l = t.value.slice(0, t.selectionStart).split('\n').at(-1).match(/^[ \t]*/)[0]; if (l) { k.preventDefault(); t.setRangeText('\n' + l, t.selectionStart, t.selectionEnd, 'end') } }
    free = false; setTimeout(() => onSave(t.value))
  })
  t.addEventListener('input', () => onSave(t.value))
}
function help(el, lab, solution) {
  let n = 0; const h = lab.hints || []
  el.innerHTML = `${h.length ? '<button id="hint">Hint</button>' : ''}<button id="sol">Toon oplossing</button><div id="hs" aria-live="polite"></div>`
  const hb = el.querySelector('#hint'); if (hb) hb.onclick = () => { el.querySelector('#hs').insertAdjacentHTML('beforeend', `<div class="basis">Hint ${n + 1}: ${h[n++]}</div>`); if (n >= h.length) hb.remove() }
  el.querySelector('#sol').onclick = ev => { ev.target.remove(); el.querySelector('#hs').insertAdjacentHTML('beforeend', `<div class="res"><h3>Mogelijke oplossing</h3>${solution}${lab.why || ''}</div>`); window.draw?.(el) }
}

// ---- bash ----
async function runBash(lab, src, t) {
  const b = makeBash({ files:{ ...lab.files, ...t.files }, user:t.user || lab.user, mock:lab.mock }), p = '/home/student/' + lab.script
  await b.writeFile(p, src.replace(/\r/g, '')); await b.exec('chmod +x ' + lab.script)
  if (t.setup) await b.exec(t.setup)
  const r = await b.exec(`./${lab.script} ${t.args || ''}`, { stdin:t.stdin || '' }), x = t.expect, bad = []
  const n = s => s.replace(/\r/g, '\n').replace(/[ \t]+$/gm, '').trim()
  if (x.out !== undefined && n(r.stdout) !== n(x.out)) bad.push(`Verwachte uitvoer:\n${x.out}\n\nJouw uitvoer:\n${r.stdout || '(niets)'}`)
  if (x.outRe && !new RegExp(x.outRe, 'm').test(r.stdout)) bad.push(`De uitvoer past niet bij: ${x.outRe}\n\nJouw uitvoer:\n${r.stdout || '(niets)'}`)
  if (x.err === true && !r.stderr.trim()) bad.push('Er moet een foutmelding naar stderr gaan (>&2).')
  if (x.err === false && r.stderr.trim()) bad.push('Onverwachte foutmelding:\n' + r.stderr)
  if (typeof x.err === 'string' && !new RegExp(x.err, 'mi').test(r.stderr)) bad.push(`stderr past niet bij: ${x.err}\n\nJouw stderr:\n${r.stderr || '(niets)'}`)
  if (x.exit !== undefined && (x.exit === 'fout' ? !r.exitCode : r.exitCode !== x.exit)) bad.push(`Exit code is ${r.exitCode}, verwacht ${x.exit === 'fout' ? 'niet 0' : x.exit}.`)
  for (const [f, v] of Object.entries(x.files || {})) { let c = null; try { c = await b.readFile(f[0] === '/' ? f : '/home/student/' + f) } catch {}
    if (v === null ? c !== null : c === null || n(c) !== n(v)) bad.push(v === null ? `${f} mag niet meer bestaan.` : `${f} bevat niet wat verwacht wordt.\n\nVerwacht:\n${v}\n\nGevonden:\n${c ?? '(bestaat niet)'}`) }
  if (bad.length && r.stderr && x.err === undefined) bad.push('stderr:\n' + r.stderr)
  return { ok:!bad.length, name:t.name, info:bad.join('\n\n') }
}
const testBash = async (lab, src) => { await load('bash.min.js'); const o = []; for (const t of lab.tests) try { o.push(await runBash(lab, src, t)) } catch (x) { o.push({ ok:false, name:t.name, info:String(x.message || x) }) } return o }
function terminal(el, opts) {
  el.innerHTML = '<div class="term"><pre tabindex="0" aria-live="polite" aria-label="Terminaluitvoer"></pre><form><label><span class="ps"></span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Commando"></label></form></div>'
  const out = el.querySelector('pre'), inp = el.querySelector('input'), ps = el.querySelector('.ps'); let b, cwd = '/home/student', env, hist = [], at = 0
  const user = opts.user || 'student', prompt = () => ps.textContent = `[${user}@almalinux ${cwd === '/home/student' ? '~' : cwd.split('/').at(-1) || '/'}]${user === 'root' ? '#' : '$'} `
  const put = (s, c) => { const x = document.createElement('span'); x.textContent = s; if (c) x.className = c; out.append(x); out.scrollTop = out.scrollHeight }
  prompt(); const ready = load('bash.min.js').then(() => b = makeBash(opts))
  const exec = async (cmd, stdin) => { await ready; put(ps.textContent + cmd + '\n', 'cmd')
    if (cmd.trim() === 'clear') { out.textContent = ''; return }
    try { const r = await b.exec(cmd, { cwd, env, stdin }); env = r.env || env; cwd = r.env?.PWD || cwd; put(r.stdout); put(r.stderr, 'serr'); if (r.stdout + r.stderr && !(r.stdout + r.stderr).endsWith('\n')) put('\n'); return r } catch (x) { put(String(x.message || x) + '\n', 'serr') } finally { prompt() } }
  el.querySelector('form').onsubmit = ev => { ev.preventDefault(); const c = inp.value; inp.value = ''; if (c.trim()) { hist.push(c); at = hist.length; exec(c) } }
  inp.onkeydown = k => { const d = { ArrowUp:-1, ArrowDown:1 }[k.key]; if (d) { k.preventDefault(); at = Math.max(0, Math.min(hist.length, at + d)); inp.value = hist[at] || '' } }
  out.onclick = () => { if (!String(getSelection())) inp.focus() }
  return { exec, write:async (f, s) => { await ready; await b.writeFile('/home/student/' + f, s); await b.exec('chmod +x ' + f, { cwd:'/home/student' }) } }
}
LABS.bash = {
  async verify(lab) { const r = await testBash(lab, lab.solution), s = await testBash(lab, lab.starter || '#!/bin/bash\n'); return [...r.filter(x => !x.ok).map(x => `oplossing faalt "${x.name}": ${x.info}`), ...(s.every(x => x.ok) ? ['startcode slaagt al'] : [])] },
  render(el, lab, api) {
    const f = Object.entries(lab.files || {})
    el.innerHTML = `${f.length ? `<details><summary>Bestanden in je map (${f.length})</summary>${f.map(([n, c]) => `<h3><code>${e(n)}</code></h3><pre>${e(c)}</pre>`).join('')}</details>` : ''}
    ${area('src', api.draft ?? lab.starter ?? '#!/bin/bash\n\n', lab.script)}<div class="row"><button class="main" id="test">Test mijn script</button><label class="argl">Argumenten <input type="text" id="args" value="${e(lab.tests[0].args || '')}" spellcheck="false"></label><button id="run">Voer uit</button><button id="reset">Begin opnieuw</button></div>
    <p class="sub">Ctrl+Enter test je script. Toetsinvoer voor <code>read</code> typ je hieronder, één antwoord per lijn.</p><label class="ed"><span>Invoer (stdin)</span><textarea id="stdin" class="code" rows="2" spellcheck="false">${e(lab.tests[0].stdin || '')}</textarea></label><div id="out" aria-live="polite"></div><div id="term"></div><div class="row" id="help"></div>`
    const q = s => el.querySelector(s), t = q('#src'), term = terminal(q('#term'), { files:lab.files, user:lab.user, mock:lab.mock })
    const test = async () => { q('#out').innerHTML = '<p>Bezig met testen</p>'; const r = await testBash(lab, t.value); q('#out').innerHTML = list(r, `${r.filter(x => x.ok).length} van ${r.length} tests geslaagd`); if (r.every(x => x.ok)) api.done() }
    editor(t, api.save, test); q('#test').onclick = test
    q('#run').onclick = async () => { await term.write(lab.script, t.value); await term.exec(`./${lab.script} ${q('#args').value}`.trim(), q('#stdin').value ? q('#stdin').value.replace(/\n?$/, '\n') : ''); q('#term').scrollIntoView({ block:'nearest' }) }
    q('#reset').onclick = () => { if (confirm('Je script wissen en opnieuw beginnen?')) { t.value = lab.starter ?? '#!/bin/bash\n\n'; api.save(t.value) } }
    help(q('#help'), lab, `<pre>${e(lab.solution)}</pre>`)
  }
}
// Vrije terminal, ook gebruikt door "Probeer in de terminal" bij bashvoorbeelden.
LABS.terminal = { render(el, lab, api) {
  el.innerHTML = `${area('src', api.draft ?? '#!/bin/bash\nnaam="${1:-wereld}"\necho "Dag $naam"\n', 'script.sh', 12)}<div class="row"><button class="main" id="run">Voer uit</button><label class="argl">Argumenten <input type="text" id="args" spellcheck="false"></label></div><div id="term"></div><p class="sub">Alles draait in je browser met een eigen bestandssysteem. Je kan hier niets op je pc stukmaken. <code>select</code> werkt niet. Netwerkcommando's zijn nagebootst.</p>`
  const q = s => el.querySelector(s), term = terminal(q('#term'), { files:lab.files }), run = async () => { await term.write('script.sh', q('#src').value); term.exec(('./script.sh ' + q('#args').value).trim()) }
  editor(q('#src'), api.save, run); q('#run').onclick = run
} }

// ---- java en csharp via de lokale runner (start.cmd) ----
window.runCode = async (lang, files) => {
  const R = window.RUNNER; if (!R) throw new Error('geen runner')
  const r = await fetch(`http://127.0.0.1:${R.port}/run`, { method:'POST', headers:{ 'Content-Type':'application/json', 'X-Token':R.token }, body:JSON.stringify({ lang, files }) })
  if (!r.ok) throw new Error('runner antwoordt ' + r.status); return r.json()
}
const parse = r => { const rows = [...r.out.matchAll(/^(OK|FOUT)\|([^|\r\n]*)\|?([^\r\n]*)$/gm)].map(m => ({ ok:m[1] === 'OK', name:m[2], info:m[3].replace(/\\n/g, '\n') })), rest = r.out.replace(/^(OK|FOUT)\|.*\r?\n?/gm, '').trim()
  if (r.phase === 'compile') return { rows:[{ ok:false, name:'Compileren', info:r.err || r.out }], rest:'' }
  if (r.exit || !rows.length) rows.push({ ok:false, name:r.timeout ? 'Gestopt na 10 seconden' : 'Programma eindigt normaal', info:r.err || 'Er kwam geen testresultaat.' }); return { rows, rest } }
window.testCode = async (lab, files) => parse(await runCode(lab.type, { ...lab.support, ...files, [lab.type === 'java' ? 'Tests.java' : 'Tests.cs']:lab.tests }))
const code = { render(el, lab, api) {
  const names = Object.keys(lab.files), cur = { ...lab.files, ...api.draft }, sup = Object.entries(lab.support || {})
  el.innerHTML = `${sup.length ? `<details><summary>Gegeven bestanden (${sup.length})</summary>${sup.map(([n, c]) => `<h3><code>${e(n)}</code></h3><pre>${e(c)}</pre>`).join('')}</details>` : ''}${names.map((n, i) => area('f' + i, cur[n], n, Math.min(26, Math.max(10, cur[n].split('\n').length + 2)))).join('')}
  <div class="row"><button class="main" id="test">Compileer en test</button><button id="reset">Begin opnieuw</button></div><details><summary>Bekijk de tests</summary><pre>${e(lab.tests)}</pre></details><div id="out" aria-live="polite"></div><div class="row" id="help"></div>`
  const q = s => el.querySelector(s), out = q('#out')
  const test = async () => { out.innerHTML = '<p>Bezig met compileren</p>'; try { const { rows, rest } = await testCode(lab, cur); out.innerHTML = list(rows, `${rows.filter(x => x.ok).length} van ${rows.length} tests geslaagd`) + (rest ? `<h3>Uitvoer van je programma</h3><pre>${e(rest)}</pre>` : ''); if (rows.every(x => x.ok)) api.done() }
    catch { out.innerHTML = '<div class="res wrong"><h3>De code-runner draait niet</h3><p>Dubbelklik <code>start.cmd</code> in de map <code>platform</code>, laat dat venster open en herlaad deze pagina. Je code blijft bewaard.</p></div>' } }
  names.forEach((n, i) => editor(q('#f' + i), v => { cur[n] = v; api.save(Object.fromEntries(names.map(k => [k, cur[k]]))) }, test)); q('#test').onclick = test
  q('#reset').onclick = () => { if (confirm('Je code wissen en opnieuw beginnen?')) { names.forEach((n, i) => q('#f' + i).value = cur[n] = lab.files[n]); api.save(null) } }
  help(q('#help'), lab, Object.entries(lab.solution).map(([n, c]) => `<h3><code>${e(n)}</code></h3><pre>${e(c)}</pre>`).join(''))
} }
LABS.java = LABS.csharp = code

// ---- volgorde ----
LABS.order = { verify:l => l.steps.length < 3 ? ['te weinig stappen'] : [], render(el, lab, api) {
  let a = mix(lab.steps.map((s, i) => i)); while (a.every((x, i) => x === i)) a = mix(a)
  const show = (marks, focus) => { el.innerHTML = `<ol class="order">${a.map((x, i) => `<li class="${marks ? lab.steps[a[i]] === lab.steps[i] ? 'ok' : 'nok' : ''}" draggable="true" data-i="${i}"><div>${lab.steps[x]}</div><button data-d="-1" aria-label="Omhoog" ${i ? '' : 'disabled'}>↑</button><button data-d="1" aria-label="Omlaag" ${i < a.length - 1 ? '' : 'disabled'}>↓</button></li>`).join('')}</ol><div class="row"><button class="main" id="ck">Controleer</button></div><div id="out" aria-live="polite">${marks ? marks : ''}</div>`
    const move = (i, j) => { a.splice(j, 0, a.splice(i, 1)[0]) }
    el.querySelectorAll('li').forEach(li => { const i = +li.dataset.i
      li.querySelectorAll('button').forEach(b => b.onclick = () => { move(i, i + +b.dataset.d); show('', [i + +b.dataset.d, b.dataset.d]) })
      li.ondragstart = ev => ev.dataTransfer.setData('text', i); li.ondragover = ev => ev.preventDefault(); li.ondrop = ev => { ev.preventDefault(); move(+ev.dataTransfer.getData('text'), i); show() } })
    if (focus) { const l = el.querySelector(`li[data-i="${focus[0]}"]`); (l.querySelector(`[data-d="${focus[1]}"]:not(:disabled)`) || l.querySelector('button:not(:disabled)')).focus() }
    el.querySelector('#ck').onclick = () => { const n = a.filter((x, i) => lab.steps[x] === lab.steps[i]).length, ok = n === a.length; show(`<div class="res ${ok ? 'good' : 'wrong'}"><h3>${n} van ${a.length} op de juiste plaats</h3>${ok ? lab.why || '' : ''}</div>`); if (ok) api.done() } }
  show()
} }
// ---- sorteren in vakken ----
LABS.sort = { verify:l => l.items.filter(x => !l.bins.includes(x.bin)).map(x => `vak "${x.bin}" bestaat niet`), render(el, lab, api) {
  const it = mix(lab.items); el.innerHTML = `<form class="sort">${it.map((x, i) => `<fieldset data-i="${i}"><legend>${x.t}</legend>${lab.bins.map(b => `<label class="chip"><input type="radio" name="i${i}" value="${e(b)}">${e(b)}</label>`).join('')}<div class="why"></div></fieldset>`).join('')}<div class="row"><button class="main">Controleer</button></div><div id="out" aria-live="polite"></div></form>`
  el.querySelector('form').onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target); let n = 0
    it.forEach((x, i) => { const v = f.get('i' + i), ok = v === x.bin, fs = el.querySelector(`[data-i="${i}"]`); n += ok; fs.className = v ? ok ? 'ok' : 'nok' : ''; fs.querySelector('.why').innerHTML = v ? ok ? x.why || 'Juist.' : 'Nog niet juist. Probeer opnieuw.' : 'Nog niet ingevuld.' })
    el.querySelector('#out').innerHTML = `<div class="res ${n === it.length ? 'good' : 'wrong'}"><h3>${n} van ${it.length} juist</h3>${n === it.length ? lab.why || '' : ''}</div>`; if (n === it.length) api.done() }
} }
// ---- rekengenerator: GENS[naam] = () => ({ q, fields:[{ label, answer, accept? }], steps:[html] }) ----
const nrm = s => String(s).toLowerCase().replace(/[\s_]/g, '').replace(/,/g, '.')
LABS.gen = { verify(l) { const g = GENS[l.gen]; if (!g) return [`generator ${l.gen} bestaat niet`]; const bad = new Set(); for (let i = 0; i < 300; i++) { const x = g(); if (!x.q || !x.fields?.length || !x.steps?.length || x.fields.some(f => !f.label || f.answer === undefined || /NaN|undefined|null|Infinity/.test(f.answer)) || /NaN|undefined|Infinity/.test(x.q + x.steps.join())) bad.add('ongeldige opgave: ' + JSON.stringify(x).slice(0, 300)) } return [...bad].slice(0, 2) },
render(el, lab, api) {
  let run = 0; const need = lab.need || 3
  const show = () => { const x = GENS[lab.gen](); el.innerHTML = `<p class="sub">Juist op rij: ${run} van ${need}</p><form><div>${x.q}</div>${x.fields.map((f, i) => `<label class="fld"><span>${f.label}</span><input type="text" name="f${i}" autocomplete="off" spellcheck="false"><span class="mk"></span></label>`).join('')}<div class="row"><button class="main">Controleer</button><button type="button" id="st">Toon uitwerking</button><button type="button" id="nx">Nieuwe opgave</button></div><div id="out" aria-live="polite"></div></form>`
    const q = s => el.querySelector(s); let first = true
    const steps = () => q('#out').insertAdjacentHTML('beforeend', `<div class="res"><h3>Uitwerking</h3><ol>${x.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`)
    q('form').onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target); let ok = true
      x.fields.forEach((d, i) => { const g = [d.answer, ...(d.accept || [])].some(a => nrm(a) === nrm(f.get('f' + i))); ok &&= g; el.querySelectorAll('.mk')[i].textContent = g ? 'juist' : 'niet juist' })
      if (first) { run = ok ? run + 1 : 0; first = false; if (run >= need) api.done() }
      el.querySelector('p.sub').textContent = `Juist op rij: ${run} van ${need}`
      q('#out').innerHTML = `<div class="res ${ok ? 'good' : 'wrong'}"><h3>${ok ? 'Juist' : 'Niet alles is juist'}</h3></div>`; if (ok) { steps(); q('#st').disabled = true; q('#nx').focus() } }
    q('#st').onclick = ev => { ev.target.disabled = true; if (first) { run = 0; first = false } steps() }; q('#nx').onclick = show; q('input').focus({ preventScroll:true }); window.draw?.(el) }
  show()
} }

// ---- UML: klassendiagram bouwen ----
const REL = { assoc:['associatie', '--'], nav:['associatie met pijl', '-->'], agg:['aggregatie (from is het geheel)', 'o--'], comp:['compositie (from is het geheel)', '*--'], inherit:['overerving (from is de subklasse)', '--|>'], impl:['implementeert (from is de klasse)', '..|>'], dep:['afhankelijkheid (from gebruikt to)', '..>'] }
const key = s => String(s || '').toLowerCase().replace(/[^a-z0-9*]/g, ''), member = s => key(String(s).split(/[(:]/)[0].replace(/^[-+#~\s]*(\w+(<.*?>)?\s+)?(?=\w+$)/, ''))
const safe = s => String(s).replace(/[^\p{L}\p{N}_]/gu, '_'), lbl = s => String(s).replace(/[<>;#"{}]/g, ' ').trim()
const mc = m => 'classDiagram\n' + m.classes.map(c => !c.stereo && !c.attrs?.length && !c.methods?.length ? 'class ' + safe(c.name) : `class ${safe(c.name)} {\n${c.stereo ? `<<${lbl(c.stereo)}>>\n` : ''}${[...(c.attrs || []), ...(c.methods || [])].map(x => String(x).replace(/[<>]/g, '~').replace(/[;{}]/g, ' ')).join('\n')}\n}`).join('\n') + '\n' + m.rels.map(r => `${safe(r.from)} ${r.fm ? `"${lbl(r.fm)}" ` : ''}${REL[r.type][1]} ${r.tm ? `"${lbl(r.tm)}" ` : ''}${safe(r.to)}${r.label ? ' : ' + lbl(r.label) : ''}`).join('\n')
const names = c => [c.name, ...(c.alt || [])].map(key)
function gradeClass(sol, m) {
  const map = {}, rows = []
  for (const c of sol.classes) { const u = m.classes.find(x => names(c).includes(key(x.name))); if (u) map[key(u.name)] = c.name
    const miss = u ? [...(c.attrs || []), ...(c.methods || [])].filter(a => ![...(u.attrs || []), ...(u.methods || [])].some(b => member(a) === member(b))) : []
    rows.push({ ok:!!u && !miss.length, name:`Klasse ${u ? c.name : '(ontbreekt)'}`, info:!u ? c.hint || 'Er ontbreekt nog een begrip uit de opgave.' : miss.length ? `Er ontbreken nog ${miss.length} attributen of methoden.` : '' }) }
  const mult = s => ({ '0..*':'*', 'n':'*', '0..n':'*', '1..n':'1..*', '1..1':'1' }[key(s) === '*' ? '*' : String(s || '').replace(/\s/g, '')] ?? String(s || '').replace(/\s/g, '')), sym = ['assoc']
  const used = new Set()
  for (const r of sol.rels) {
    const f = m.rels.map(u => [u, map[key(u.from)] === r.from && map[key(u.to)] === r.to, map[key(u.from)] === r.to && map[key(u.to)] === r.from]).filter(x => (x[1] || x[2]) && !used.has(x[0]))
    const types = [r.type, ...(r.alt || [])], good = f.find(([u, s, t]) => types.includes(u.type) && (s || (t && sym.includes(u.type)))), hit = good || f[0]
    if (hit) used.add(hit[0]); const [u, straight] = hit || [], bad = []
    if (!u) bad.push('Deze relatie ontbreekt.'); else { if (!good) bad.push('Het soort relatie of de richting klopt niet.'); const [a, b] = straight ? [u.fm, u.tm] : [u.tm, u.fm]; if (r.fm !== undefined && mult(a) !== mult(r.fm)) bad.push(`Multipliciteit aan de kant van ${r.from} klopt niet.`); if (r.tm !== undefined && mult(b) !== mult(r.tm)) bad.push(`Multipliciteit aan de kant van ${r.to} klopt niet.`) }
    rows.push({ ok:!bad.length, name:u ? `Relatie ${r.from} en ${r.to}` : 'Relatie', info:bad.join('\n') + (bad.length && r.hint ? '\n' + r.hint : '') }) }
  const ex = m.classes.filter(c => !map[key(c.name)]).map(c => c.name); if (ex.length) rows.push({ ok:!!sol.extraOk, name:'Extra klassen: ' + ex.join(', '), info:'Staan niet in de modeloplossing. Heb je ze echt nodig?' })
  const er = m.rels.filter(u => !used.has(u)); if (er.length) rows.push({ ok:!!sol.extraOk, name:'Extra relaties: ' + er.map(u => `${u.from} en ${u.to}`).join(', '), info:'Staan niet in de modeloplossing. Zijn ze afleidbaar of overbodig?' })
  return rows
}
const parseMc = async s => { try { await mermaid.parse(s); return [] } catch (x) { return ['diagram: ' + String(x.message).slice(0, 160)] } }
let nr = 0; const paint = async (el, src) => { try { el.innerHTML = (await mermaid.render('uml' + ++nr, src)).svg } catch (x) { el.innerHTML = '<p class="sub">Voorbeeld kan nu niet getekend worden. Kijk je laatste invoer na.</p>' } }
LABS.uml = {
  async verify(l) { const b = gradeClass(l.solution, l.solution).filter(x => !x.ok).map(x => `modeloplossing keurt zichzelf af: ${x.name} ${x.info}`), k = l.solution.classes.map(c => c.name); for (const r of l.solution.rels) if (!k.includes(r.from) || !k.includes(r.to) || !REL[r.type]) b.push(`relatie ${r.from}-${r.to} ongeldig`); return [...b, ...await parseMc(mc(l.solution))] },
  render(el, lab, api) {
    const m = api.draft || structuredClone(lab.start || { classes:[], rels:[] })
    const show = f => { el.innerHTML = `<div class="uml"><div><h3>Klassen</h3>${m.classes.map((c, i) => `<div class="cls"><label>Naam <input type="text" data-c="${i}" data-k="name" value="${e(c.name)}"></label><label>Stereotype <input type="text" data-c="${i}" data-k="stereo" value="${e(c.stereo || '')}" placeholder="bv. interface"></label><label>Attributen, één per lijn<textarea rows="2" data-c="${i}" data-k="attrs">${e((c.attrs || []).join('\n'))}</textarea></label><label>Methoden, één per lijn<textarea rows="2" data-c="${i}" data-k="methods">${e((c.methods || []).join('\n'))}</textarea></label><button data-delc="${i}">Verwijder ${e(c.name)}</button></div>`).join('')}
      <form id="addc" class="row"><input type="text" name="n" aria-label="Naam van de nieuwe klasse" placeholder="Nieuwe klasse" required><button>Voeg klasse toe</button></form>
      <h3>Relaties</h3><ul class="rels">${m.rels.map((r, i) => `<li>${e(r.from)} ${e(r.fm || '')} <b>${e(REL[r.type][0].split(' (')[0])}</b> ${e(r.tm || '')} ${e(r.to)} <button data-delr="${i}" aria-label="Verwijder relatie ${e(r.from)} ${e(r.to)}">Verwijder</button></li>`).join('')}</ul>
      ${m.classes.length ? `<form id="addr" class="cls"><label>Van (from) <select name="from">${m.classes.map(c => `<option>${e(c.name)}</option>`).join('')}</select></label><label>Multipliciteit bij from <input type="text" name="fm" placeholder="1, 0..1, *, 1..*"></label><label>Soort <select name="type">${Object.entries(REL).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label><label>Naar (to) <select name="to">${m.classes.map(c => `<option>${e(c.name)}</option>`).join('')}</select></label><label>Multipliciteit bij to <input type="text" name="tm" placeholder="1, 0..1, *, 1..*"></label><button>Voeg relatie toe</button></form>` : ''}</div>
      <div class="prev"><h3>Jouw diagram</h3><div class="canvas"></div><div class="row"><button class="main" id="ck">Controleer</button><button id="reset">Begin opnieuw</button></div><div id="out" aria-live="polite"></div><div class="row" id="help"></div></div></div>`
      const q = s => el.querySelector(s), upd = () => { api.save(m); if (m.classes.length) paint(q('.canvas'), mc(m)); else q('.canvas').innerHTML = '<p class="sub">Voeg je eerste klasse toe.</p>' }
      el.querySelectorAll('[data-c]').forEach(x => x.onchange = () => { const c = m.classes[x.dataset.c], k = x.dataset.k, v = x.value.trim(); if (k === 'name') { if (!v) { x.value = c.name; return } m.rels.forEach(r => { if (r.from === c.name) r.from = v; if (r.to === c.name) r.to = v }); c.name = v; show() } else { c[k] = k === 'stereo' ? v : v.split('\n').map(s => s.trim()).filter(Boolean); upd() } })
      q('#addc').onsubmit = ev => { ev.preventDefault(); const n = ev.target.n.value.trim(); if (n && !m.classes.some(c => key(c.name) === key(n))) m.classes.push({ name:n, attrs:[], methods:[] }); show('#addc input') }
      if (q('#addr')) q('#addr').onsubmit = ev => { ev.preventDefault(); m.rels.push(Object.fromEntries(new FormData(ev.target))); show('#addr select') }
      el.querySelectorAll('[data-delc]').forEach(b => b.onclick = () => { const c = m.classes.splice(b.dataset.delc, 1)[0]; m.rels = m.rels.filter(r => r.from !== c.name && r.to !== c.name); show('#addc input') })
      el.querySelectorAll('[data-delr]').forEach(b => b.onclick = () => { m.rels.splice(b.dataset.delr, 1); show('#addr select') })
      q('#ck').onclick = () => { const r = gradeClass(lab.solution, m); q('#out').innerHTML = list(r, `${r.filter(x => x.ok).length} van ${r.length} onderdelen juist`); if (r.every(x => x.ok)) api.done() }
      q('#reset').onclick = () => { if (confirm('Je diagram wissen?')) { const s = structuredClone(lab.start || { classes:[], rels:[] }); m.classes = s.classes; m.rels = s.rels; show() } }
      help(q('#help'), lab, `<pre class="mermaid">${e(mc(lab.solution))}</pre>`); upd(); if (f) q(f)?.focus() }
    show()
  }
}
// ---- UML: sequentiediagram bouwen. Stap: { from, to, msg, kind:'call'|'return'|'create' } of { kind:'loop'|'alt'|'opt'|'else'|'end', msg } ----
const sq = (p, s) => { let d = 0; const o = ['sequenceDiagram', ...p.map((x, i) => `participant p${i} as ${lbl(x)}`)]; const id = n => 'p' + p.indexOf(n)
  for (const x of s) { const t = lbl(x.msg || '') || ' '; if (['loop', 'alt', 'opt'].includes(x.kind)) { d++; o.push(`${x.kind} ${t}`) } else if (x.kind === 'else') { if (d) o.push('else ' + t) } else if (x.kind === 'end') { if (d) { d--; o.push('end') } } else o.push(`${id(x.from)}${x.kind === 'return' ? '-->>' : '->>'}${id(x.to)}: ${x.kind === 'create' ? 'create ' : ''}${t}`) }
  while (d--) o.push('end'); return o.join('\n') }
const call = s => key(String(s || '').split('(')[0].replace(/^.*?[:=]\s*(?=\w+\s*\()/, ''))
function gradeSeq(lab, s) {
  const rows = [], ret = !!lab.returns, want = lab.solution.filter(x => ret || x.kind !== 'return'), got = s.filter(x => ret || x.kind !== 'return')
  want.forEach((w, i) => { const g = got[i], bad = []; if (!g) bad.push('Deze stap ontbreekt nog.'); else { const K = x => x.kind || 'call'; if (K(g) !== K(w)) bad.push('Het soort stap klopt niet.'); else if (w.from) { if (g.from !== w.from) bad.push('De afzender klopt niet: in wiens code staat deze aanroep?'); if (g.to !== w.to) bad.push('De ontvanger klopt niet: van welke klasse is deze methode?'); if (K(w) !== 'return' && ![w.msg, ...(w.alt || [])].some(m => call(m) === call(g.msg))) bad.push('De naam van het bericht klopt niet.') } }
    rows.push({ ok:!bad.length, name:`Stap ${i + 1}${g ? ': ' + (g.msg || g.kind) : ''}`, info:bad.join('\n') + (bad.length && w.hint ? '\n' + w.hint : '') }) })
  if (got.length > want.length) rows.push({ ok:false, name:`${got.length - want.length} stappen te veel` }); return rows }
LABS.seq = {
  async verify(l) { const b = gradeSeq(l, l.solution).filter(x => !x.ok).map(x => x.name + x.info); for (const s of l.solution) if (s.from && (!l.parts.includes(s.from) || !l.parts.includes(s.to))) b.push(`onbekende deelnemer in ${s.msg}`); return [...b, ...await parseMc(sq(l.parts, l.solution))] },
  render(el, lab, api) {
    const s = api.draft || [], K = { call:'aanroep', create:'maakt object', return:'antwoord', loop:'begin loop', opt:'begin opt', alt:'begin alt', else:'else', end:'einde kader' }
    const show = (f, last) => { el.innerHTML = `<div class="uml"><div><ol class="steps">${s.map((x, i) => `<li>${x.from ? `${e(x.from)} naar ${e(x.to)}: ` : ''}<b>${e(K[x.kind])}</b> ${e(x.msg || '')} <button data-up="${i}" aria-label="Stap ${i + 1} omhoog" ${i ? '' : 'disabled'}>↑</button><button data-del="${i}" aria-label="Verwijder stap ${i + 1}">Verwijder</button></li>`).join('')}</ol>
      <form class="cls" id="add"><label>Soort <select name="kind">${Object.entries(K).filter(([k]) => lab.returns || k !== 'return').map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label class="ft">Van <select name="from">${lab.parts.map(p => `<option ${last?.to === p ? 'selected' : ''}>${e(p)}</option>`).join('')}</select></label><label class="ft">Naar <select name="to">${lab.parts.map(p => `<option>${e(p)}</option>`).join('')}</select></label><label>Bericht of voorwaarde <input type="text" name="msg" placeholder="methode(parameter)"></label><button>Voeg stap toe</button></form>${lab.returns ? '' : '<p class="sub">Antwoordpijlen hoef je hier niet te tekenen.</p>'}</div>
      <div class="prev"><h3>Jouw diagram</h3><div class="canvas"></div><div class="row"><button class="main" id="ck">Controleer</button><button id="reset">Begin opnieuw</button></div><div id="out" aria-live="polite"></div><div class="row" id="help"></div></div></div>`
      const q = x => el.querySelector(x), fm = q('#add'); api.save(s); paint(q('.canvas'), sq(lab.parts, s))
      const vis = () => el.querySelectorAll('.ft').forEach(x => x.hidden = !['call', 'create', 'return'].includes(fm.kind.value)); fm.kind.onchange = vis; vis()
      fm.onsubmit = ev => { ev.preventDefault(); const x = Object.fromEntries(new FormData(fm)); if (!['call', 'create', 'return'].includes(x.kind)) { delete x.from; delete x.to } s.push(x); show(true, x) }
      el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { s.splice(b.dataset.del, 1); show(true) }); el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [s[i - 1], s[i]] = [s[i], s[i - 1]]; show() })
      q('#ck').onclick = () => { const r = gradeSeq(lab, s); q('#out').innerHTML = list(r, `${r.filter(x => x.ok).length} van ${r.length} stappen juist`); if (r.every(x => x.ok)) api.done() }
      q('#reset').onclick = () => { if (confirm('Je diagram wissen?')) { s.length = 0; show() } }
      help(q('#help'), lab, `<pre class="mermaid">${e(sq(lab.parts, lab.solution))}</pre>`); if (f) fm.msg.focus() }
    show()
  }
}
window.LAB = { e, mix, list, area, editor, help, load, terminal, testBash }
})()
