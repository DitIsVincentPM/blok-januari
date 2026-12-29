const $ = s => document.querySelector(s), D = window.DATA, main = $('#main'), nav = $('#nav')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]))
// P.done: gelezen lessen. P.q: per vraag het aantal keer juist op rij, 0 = laatst fout.
// P.lab: geslaagde oefeningen. P.d: bewaarde code en diagrammen per oefening.
let P = { done:{}, q:{}, lab:{}, d:{} }
try { P = { ...P, ...JSON.parse(localStorage.getItem('blok') || '{}') } } catch {}
const save = () => { try { localStorage.setItem('blok', JSON.stringify(P)) } catch {} }
const mark = (id, ok) => { P.q[id] = ok ? (P.q[id] || 0) + 1 : 0; save() }
const norm = s => s.trim().toLowerCase().replace(/\s+/g, ' ')
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
const allQ = s => s.lessons.flatMap(l => l.q), wrongQ = s => allQ(s).filter(q => P.q[q.id] === 0)
// Oefenexamenvragen horen bij een casus: niet los mengen, en de casus erbij tonen.
const mixQ = s => s.lessons.filter(l => l.group !== 'Oefenexamen').flatMap(l => l.q)
const casus = (s, q) => { const l = s.lessons.find(l => l.group === 'Oefenexamen' && l.q.includes(q)); return l ? `<details><summary>Toon de casus</summary>${l.html}</details>` : '' }
const from = (s, q) => s.lessons.find(l => l.q.includes(q))
const known = s => allQ(s).filter(q => P.q[q.id] >= 2).length
const labsOf = (s, l) => s.labs.filter(x => !l || x.lesson === l.id), labDone = s => s.labs.filter(x => P.lab[s.id + '/' + x.id]).length
const KIND = { bash:'Script met tests', java:'Java met tests', csharp:'C# met tests', gen:'Rekenen', order:'Volgorde', sort:'Sorteren', uml:'Klassendiagram', seq:'Sequentiediagram', ios:'Cisco-simulator', zone:'Zonefile' }
const labList = (s, a) => `<ul class="labs">${a.map(x => `<li><a href="#/o/${s.id}/${x.id}">${esc(x.title)}</a><span>${KIND[x.type] || 'Oefening'}</span>${P.lab[s.id + '/' + x.id] ? '<b>✓ gelukt</b>' : ''}</li>`).join('')}</ul>`
const days = s => Math.round((new Date(s.exam.slice(0, 10) + 'T00:00') - new Date(new Date().toDateString())) / 864e5)
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x))
mermaid.initialize({ startOnLoad:false, theme:'neutral', securityLevel:'strict', suppressErrorRendering:true })
async function draw(root = main) {
  const bad = []
  for (const n of root.querySelectorAll('pre.mermaid:not([data-processed])')) {
    const src = n.textContent
    try { await mermaid.run({ nodes:[n] }) } catch (e) { n.classList.add('err'); n.textContent = src; bad.push(String(e.message || e).slice(0, 200) + ' || ' + src.slice(0, 80)) }
  }
  return bad
}
function side(s, cur) {
  let g
  nav.innerHTML = D.map(x => `<a data-s="${x.id}" href="#/s/${x.id}" ${s === x && !cur ? 'aria-current="page"' : ''}>${esc(x.name)}</a>`).join('') + `<a href="#/t">Vrije bash-terminal</a>` + (s ? `<div data-s="${s.id}"><a href="#/o/${s.id}" ${cur === 'labs' ? 'aria-current="page"' : ''}>Alle oefeningen (${labDone(s)}/${s.labs.length})</a>` + s.lessons.map(l =>
    (l.group !== g ? `<div class="grp">${esc(g = l.group)}</div>` : '') + `<a class="${P.done[s.id + '/' + l.id] ? 'done' : ''}" href="#/l/${s.id}/${l.id}" ${l === cur ? 'aria-current="page"' : ''}>${esc(l.title)}</a>`).join('') + '</div>' : '')
  nav.classList.remove('open'); $('#menu').setAttribute('aria-expanded', false)
  nav.querySelector('[aria-current]')?.scrollIntoView({ block:'nearest' })
}
const pct = s => { const n = allQ(s).length; return n ? Math.round(known(s) / n * 100) : 0 }
function home() {
  side()
  main.innerHTML = `<h1>Tot het examen</h1><p class="sub">Een vraag telt als gekend zodra je ze twee keer na elkaar juist hebt.</p><div class="wide">` + D.map(s => {
    const d = days(s), w = wrongQ(s).length, r = s.lessons.filter(l => P.done[s.id + '/' + l.id]).length
    return `<section class="exam" data-s="${s.id}"><div class="d">${d < 0 ? '✓' : d}<small>${d < 0 ? 'voorbij' : d === 1 ? 'dag' : 'dagen'}</small></div>
    <div><h2><a href="#/s/${s.id}">${esc(s.name)}</a></h2><p>${new Date(s.exam).toLocaleDateString('nl-BE', { weekday:'long', day:'numeric', month:'long' })}. ${esc(s.form)}</p>
    <p>${r} van ${s.lessons.length} lessen gelezen, ${known(s)} van ${allQ(s).length} vragen gekend, <a href="#/o/${s.id}">${labDone(s)} van ${s.labs.length} oefeningen gelukt</a></p><div class="bar"><i style="width:${pct(s)}%"></i></div></div>
    ${w ? `<a class="btn" href="#/q/${s.id}/fout">${w} fout${w > 1 ? 'en' : ''} herhalen</a>` : `<a class="btn" href="#/q/${s.id}/nieuw">Oefenen</a>`}</section>`
  }).join('') + '</div>'
}
function subject(s) {
  side(s); let g; const w = wrongQ(s).length
  main.innerHTML = `<h1>${esc(s.name)}</h1><p class="sub">${esc(s.form)}</p><div class="row"><a class="btn main" href="#/o/${s.id}">Doe-oefeningen (${labDone(s)}/${s.labs.length})</a><a class="btn" href="#/q/${s.id}/nieuw">Oefen 15 vragen</a><a class="btn" href="#/q/${s.id}/examen">Proefexamen (${Math.min(s.n, mixQ(s).length)} vragen, ${s.min} min)</a>${w ? `<a class="btn" href="#/q/${s.id}/fout">${w} fout${w > 1 ? 'en' : ''} herhalen</a>` : ''}</div>` +
    s.lessons.map(l => (l.group !== g ? `${g ? '</ul>' : ''}<h2>${esc(g = l.group)}</h2><ul>` : '') + `<li><a href="#/l/${s.id}/${l.id}">${esc(l.title)}</a> <span class="sub">${P.done[s.id + '/' + l.id] ? 'gelezen, ' : ''}${l.q.filter(q => P.q[q.id] >= 2).length}/${l.q.length} gekend</span></li>`).join('') + '</ul>'
}
function lesson(s, l) {
  side(s, l); const i = s.lessons.indexOf(l), k = s.id + '/' + l.id, nx = s.lessons[i + 1]
  main.innerHTML = `<p class="sub">${esc(s.name)}, ${esc(l.group)}</p><h1>${esc(l.title)}</h1>${l.basis === 'cursus' ? '' : `<p class="basis">${l.basis === 'oefeningen' ? 'Opgebouwd uit de oefeningen en voorbeelden van de cursus.' + (['se', 'dotnet'].includes(s.id) ? ' De slides zelf zaten achter je KdG-login.' : '') : 'Gebaseerd op algemene vakkennis, niet op jullie slides. Leg dit naast de presentatie op Canvas.'}</p>`}
  <article>${l.html}</article>${labsOf(s, l).length ? `<h2>Zelf doen</h2>${labList(s, labsOf(s, l))}` : ''}<div class="row"><a class="btn main" href="#/q/${s.id}/${l.id}">Test jezelf (${l.q.length} vragen)</a><button id="done"></button>${nx ? `<a class="btn" href="#/l/${s.id}/${nx.id}">Volgende: ${esc(nx.title)}</a>` : ''}</div>`
  const b = $('#done'), t = () => b.textContent = P.done[k] ? 'Gelezen ✓ (ongedaan maken)' : 'Markeer als gelezen'
  t(); b.onclick = () => { P.done[k] ? delete P.done[k] : P.done[k] = 1; save(); t(); side(s, l) }
  // Bashvoorbeelden openen in de terminal, om mee te experimenteren.
  main.querySelectorAll('article pre[data-lang=bash]').forEach(p => { const b = document.createElement('button'); b.className = 'try'; b.textContent = 'Probeer in de terminal'; b.onclick = () => { tryCode = p.textContent; location.hash = '#/t' }; p.after(b) })
  draw()
}
const correct = (q, a) => q.type === 'mc' ? same(a || [], q.answer) : q.accept.some(x => norm(x) === norm(a || ''))
const feedback = (q, a) => {
  if (q.type === 'open') return `<div class="res"><h3>Modeloplossing</h3>${q.model}${q.points.length ? '<h3>Controleer jezelf</h3><ul>' + q.points.map(p => `<li>${p}</li>`).join('') + '</ul>' : ''}${q.why}</div>`
  const ok = correct(q, a)
  return `<div class="res ${ok ? 'good' : 'wrong'}"><h3>${ok ? 'Juist' : 'Niet juist'}</h3>${q.type === 'fill' && !ok ? `<p>Verwacht: <code>${esc(q.accept[0])}</code></p>` : ''}${q.why}</div>`
}
function field(q, order, a, show) {
  if (q.type === 'mc') return `<fieldset style="border:0;padding:0;margin:0"><legend class="sub">${q.answer.length > 1 ? 'Meerdere antwoorden zijn juist.' : 'Kies één antwoord.'}</legend>` + order.map(o => {
    const good = show && q.answer.includes(o), wrong = show && !good && (a || []).includes(o)
    return `<label class="opt ${good ? 'good' : wrong ? 'wrong' : ''}"><input type="${q.answer.length > 1 ? 'checkbox' : 'radio'}" name="a" value="${o}" ${(a || []).includes(o) ? 'checked' : ''} ${show ? 'disabled' : ''}><div>${q.options[o]}</div>${good ? '<span class="tag">juist</span>' : wrong ? '<span class="tag">jouw keuze</span>' : ''}</label>` }).join('') + '</fieldset>'
  return q.type === 'fill' ? `<label>Antwoord<input type="text" name="a" autocomplete="off" spellcheck="false" value="${esc(a || '')}" ${show ? 'disabled' : ''}></label>`
    : `<label>Jouw antwoord (of werk op papier)<textarea name="a" spellcheck="false" ${show ? 'disabled' : ''}>${esc(a || '')}</textarea></label>`
}
let tryCode
function labs(s) { side(s, 'labs'); const g = Object.groupBy(s.labs, x => s.lessons.find(l => l.id === x.lesson).title)
  main.innerHTML = `<h1>${esc(s.name)}: oefeningen</h1><p class="sub">${labDone(s)} van ${s.labs.length} gelukt. Je werk wordt bewaard terwijl je typt.</p>` + Object.entries(g).map(([t, a]) => `<h2>${esc(t)}</h2>${labList(s, a)}`).join('') }
function lab(s, x) {
  const l = s.lessons.find(l => l.id === x.lesson), k = s.id + '/' + x.id, i = s.labs.indexOf(x), nx = s.labs[i + 1]; side(s, l)
  main.innerHTML = `<p class="sub">${KIND[x.type] || 'Oefening'} bij <a href="#/l/${s.id}/${l.id}">${esc(l.title)}</a></p><h1>${esc(x.title)}</h1><article>${x.q}</article><p id="gelukt" class="basis" role="status" hidden>Gelukt ✓</p><div id="lab" class="wide"></div><div class="row"><a class="btn" href="#/o/${s.id}">Alle oefeningen</a>${nx ? `<a class="btn" href="#/o/${s.id}/${nx.id}">Volgende: ${esc(nx.title)}</a>` : ''}</div>`
  const seen = () => { $('#gelukt').hidden = !P.lab[k] }; seen()
  LABS[x.type].render($('#lab'), x, { draft:structuredClone(P.d[k]), save:v => { if (v == null) delete P.d[k]; else P.d[k] = v; save() }, done:() => { P.lab[k] = 1; save(); seen() } }); draw()
}
function term() { side(); main.innerHTML = '<h1>Bash-terminal</h1><p class="sub">Schrijf een script, voer het uit en probeer commando\'s.</p><div id="lab" class="wide"></div>'; LABS.terminal.render($('#lab'), {}, { draft:tryCode ?? P.d.vrij, save:v => { P.d.vrij = v; save() } }); tryCode = undefined }
async function labCheck(only) { const bad = []; let n = 0
  for (const s of D) for (const x of s.labs) if (!only || only === s.id) { n++; const f = m => bad.push(`${s.id}/${x.id}: ${m}`)
    try { const o = document.createElement('div'); LABS[x.type].render(o, x, { save() {}, done() {} }); if (!o.innerHTML) f('leeg'); for (const m of await LABS[x.type].verify?.(x) || []) f(m) } catch (e) { f(e.message || e) } }
  return { n, bad } }
let timer
function quiz(s, mode) {
  side(s, s.lessons.find(l => l.id === mode))
  const exam = mode === 'examen', les = s.lessons.find(l => l.id === mode)
  // Minst gekende vragen eerst, zodat oefenen niet blijft hangen op wat je al kan.
  const qs = les ? les.q : mode === 'fout' ? shuffle(wrongQ(s)) : exam ? shuffle(mixQ(s)).slice(0, s.n) : shuffle(mixQ(s)).sort((a, b) => (P.q[a.id] ?? .5) - (P.q[b.id] ?? .5)).slice(0, 15)
  const orders = qs.map(q => q.type === 'mc' ? shuffle(q.options.map((_, i) => i)) : null), ans = [], ok = [], end = Date.now() + s.min * 6e4
  const title = les ? les.title : { fout:'Fouten herhalen', examen:'Proefexamen', nieuw:'Oefenen' }[mode]
  if (!qs.length) { main.innerHTML = `<h1>${esc(title)}</h1><p>Geen vragen om te herhalen.</p><a class="btn" href="#/s/${s.id}">Terug naar ${esc(s.name)}</a>`; return }
  const read = q => { const f = new FormData($('form')); return q.type === 'mc' ? f.getAll('a').map(Number) : f.get('a') }
  const step = i => {
    if (i >= qs.length) return finish()
    const q = qs[i]
    main.innerHTML = `<div class="meta"><span>${esc(title)}, vraag ${i + 1} van ${qs.length}</span><span id="clock" role="timer"></span></div><div class="bar" style="max-width:none"><i style="width:${i / qs.length * 100}%"></i></div>
    <form>${casus(s, q)}<div class="q">${q.q}</div><div id="f">${field(q, orders[i], ans[i])}</div><div id="r" aria-live="polite"></div><div class="row" id="b">${exam ? `${i ? '<button type="button" id="prev">Vorige</button>' : ''}<button class="main">${i + 1 < qs.length ? 'Volgende' : 'Indienen'}</button>` : `<button class="main">${q.type === 'open' ? 'Toon oplossing' : 'Controleer'}</button><button type="button" id="skip">Overslaan</button>`}</div></form><p class="sub">Uit de les <a target="_blank" href="#/l/${s.id}/${from(s, q).id}">${esc(from(s, q).title)}</a></p>`
    const form = $('form'), next = () => step(i + 1)
    if (exam && i) $('#prev').onclick = () => { ans[i] = read(q); step(i - 1) }
    if (!exam) $('#skip').onclick = next
    form.onsubmit = e => {
      e.preventDefault(); ans[i] = read(q); if (exam) return next()
      $('#f').innerHTML = field(q, orders[i], ans[i], true); $('#r').innerHTML = feedback(q, ans[i])
      if (q.type === 'open') { $('#b').innerHTML = '<button type="button" class="main" data-ok="1">Ik had het juist</button><button type="button" data-ok="">Nog niet</button>'
        $('#b').querySelectorAll('button').forEach(b => b.onclick = () => { mark(q.id, ok[i] = !!b.dataset.ok); next() })
      } else { mark(q.id, ok[i] = correct(q, ans[i])); $('#b').innerHTML = '<button type="button" class="main">Volgende</button>'; $('#b button').onclick = next }
      $('#b button').focus({ preventScroll:true }); form.onsubmit = e => e.preventDefault(); draw()
    }
    form.querySelector('input,textarea')?.focus({ preventScroll:true }); scrollTo(0, 0); draw()
  }
  const finish = () => {
    clearInterval(timer)
    if (exam) qs.forEach((q, i) => { if (q.type !== 'open') mark(q.id, ok[i] = correct(q, ans[i])) })
    main.innerHTML = `<h1>${esc(title)}: resultaat</h1><div class="score"></div><p class="sub" id="note"></p><div class="row"><a class="btn main" href="#/s/${s.id}">Terug naar ${esc(s.name)}</a><button id="again">Opnieuw</button></div>` + (exam ? qs.map((q, i) =>
      `<section><h2>Vraag ${i + 1}</h2>${q.q}${field(q, orders[i], ans[i], true)}${feedback(q, ans[i])}${q.type === 'open' ? `<div class="row" data-i="${i}"><button data-ok="1" aria-pressed="false">Ik had het juist</button><button data-ok="" aria-pressed="false">Nog niet</button></div>` : ''}</section>`).join('') : '')
    const score = () => { const g = ok.filter(x => x !== undefined), left = exam ? qs.length - g.length : 0
      $('.score').textContent = `${g.filter(Boolean).length} / ${exam ? qs.length : g.length}`; $('#note').textContent = left ? `Nog ${left} open vragen zelf te beoordelen, hieronder.` : 'Foute vragen komen terug onder Fouten herhalen.' }
    score(); $('#again').onclick = () => quiz(s, mode)
    main.querySelectorAll('[data-i] button').forEach(b => b.onclick = () => { const i = +b.parentNode.dataset.i; mark(qs[i].id, ok[i] = !!b.dataset.ok); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('main', x === b)); score() })
    scrollTo(0, 0); draw()
  }
  step(0)
  if (exam) { const tick = () => { const r = Math.max(0, end - Date.now()), c = $('#clock'); if (c) c.textContent = `${r / 6e4 | 0}:${String((r / 1e3 | 0) % 60).padStart(2, '0')}`
      if (!r) { const n = +main.querySelector('.meta span').textContent.match(/vraag (\d+)/)[1] - 1; ans[n] = read(qs[n]); finish() } }
    tick(); timer = setInterval(tick, 500) }
}
const text = D.flatMap(s => s.lessons.map(l => ({ s, l, t:new DOMParser().parseFromString(l.html, 'text/html').body.textContent })))
function search(q) {
  side(); const n = q.toLowerCase(), hits = text.filter(x => (x.l.title + x.t).toLowerCase().includes(n))
  main.innerHTML = `<h1>${hits.length} lessen met “${esc(q)}”</h1>` + hits.map(({ s, l, t }) => { const i = Math.max(0, t.toLowerCase().indexOf(n))
    return `<section data-s="${s.id}"><h3><a href="#/l/${s.id}/${l.id}">${esc(l.title)}</a></h3><p class="sub">${esc(s.name)}. …${esc(t.slice(Math.max(0, i - 60), i))}<mark>${esc(t.slice(i, i + n.length))}</mark>${esc(t.slice(i + n.length, i + 120))}…</p></section>` }).join('')
}
// Zelftest: tekent elk diagram en speelt elke quizlogica na. Open #/check.
async function check() {
  side(); const bad = []; let n = 0; main.innerHTML = '<h1>Zelftest</h1><pre id="out">bezig</pre><div id="box"></div>'
  for (const s of D) for (const l of s.lessons) {
    $('#box').innerHTML = l.html + l.q.map(q => q.q + q.why + (q.model || '') + (q.options || []).join('')).join('')
    n += $('#box').querySelectorAll('pre.mermaid').length; (await draw($('#box'))).forEach(b => bad.push(`${s.id}/${l.id}: ${b}`))
    for (const q of l.q) if (q.type !== 'open' && !correct(q, q.type === 'mc' ? [...q.answer].reverse() : `  ${q.accept[0].toUpperCase()} `)) bad.push(`${s.id}/${l.id}: antwoordcontrole ${q.id}`)
  }
  if (correct({ type:'mc', answer:[1, 2] }, [1]) || correct({ type:'mc', answer:[1] }, [])) bad.push('onvolledig mc-antwoord telt als juist')
  $('#box').innerHTML = ''; $('#out').textContent = `KLAAR ${n} diagrammen, ${bad.length} fouten\n` + bad.join('\n')
}
function route() {
  clearInterval(timer); const [, v, a, b] = decodeURIComponent(location.hash).split('/'), s = D.find(x => x.id === a), l = s?.lessons.find(x => x.id === b)
  document.body.dataset.s = s?.id || ''
  v === 'check' ? check() : v === 't' ? term() : v === 'o' && s ? s.labs.some(x => x.id === b) ? lab(s, s.labs.find(x => x.id === b)) : labs(s) : v === 'zoek' && a ? search(a) : v === 'q' && s && (l || ['fout', 'examen', 'nieuw'].includes(b)) ? quiz(s, b) : v === 'l' && l ? lesson(s, l) : s ? subject(s) : home()
  document.title = (main.querySelector('h1')?.textContent || 'Oefenen') + ' | Blok januari'; scrollTo(0, 0)
}
addEventListener('hashchange', route)
$('#menu').onclick = e => e.target.setAttribute('aria-expanded', nav.classList.toggle('open'))
$('#find').onchange = e => { if (e.target.value.trim()) location.hash = '#/zoek/' + encodeURIComponent(e.target.value.trim().replace(/\//g, ' ')) }
route()
