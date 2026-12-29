// CS-generatoren. Nagerekend door tmp/labs-cs/nareken.mjs, dat elke opgave uit de tekst leest en opnieuw oplost.
;(() => {
const G = window.GENS
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)]
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]] } return a }
const tbl = (head, rows) => `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const hx = (n, w = 1) => '0x' + n.toString(16).toUpperCase().padStart(w, '0'), bin = (n, w) => n.toString(2).padStart(w, '0')
const dec = (x, n = 3) => String(+x.toFixed(n)).replace('.', ','), c = s => `<code>${s}</code>`, sp = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ')
const F = (label, answer, accept = []) => ({ label, answer:String(answer), accept:accept.map(String) })
const FH = (label, n, w) => { const k = n.toString(16), v = k.padStart(w, '0'); return F(label, '0x' + v, ['0x' + k, k, v, k + 'h', v + 'h']) }
const FL = (label, a) => F(label, a.join(','), [a.join(' '), a.join('-'), a.join('->'), a.join(';'), a.join('|')])
const FD = (label, x) => F(label, x.toFixed(2), [String(x), x.toFixed(1)].filter(s => +s === x))
// Herhaalt tot de opgave bruikbaar is: f geeft null bij een gelijke stand of een te makkelijk geval.
const until = f => { for (;;) { const x = f(); if (x) return x } }

// ---- grootheden en adressen ----
G['cs-eenheden'] = () => until(() => {
  const [e, m] = pick([['K', 1], ['M', 2], ['G', 3]]), k = 1000 ** m, b = 1024 ** m, naarBin = pick([true, false]), n = R(2, 960)
  const van = naarBin ? e + 'B' : e + 'iB', naar = naarBin ? e + 'iB' : e + 'B', x = naarBin ? n * k / b : n * b / k
  if (Math.abs(x * 100 % 1 - .5) < 1e-6) return null // precies halverwege: afronden zou dubbelzinnig zijn
  const a = x.toFixed(2), t = String(+a)
  return { q:`<p>Zet <b>${n} ${van}</b> om naar <b>${naar}</b>. Rond af op 2 decimalen.</p>`, fields:[F(`${naar} (getal)`, a, [t, a + naar, t + naar])],
    steps:[`Naar bytes: ${n} x ${naarBin ? 1000 : 1024}${m > 1 ? `<sup>${m}</sup>` : ''} = ${sp(naarBin ? n * k : n * b)} bytes.`, `Deel door ${naarBin ? 1024 : 1000}${m > 1 ? `<sup>${m}</sup>` : ''}: <b>${a.replace('.', ',')} ${naar}</b>.`, `Controle: de binaire eenheid is groter, dus het getal in ${e}iB is altijd kleiner dan het getal in ${e}B.`] }
})
G['cs-8086'] = () => { const cs = R(0x100, 0xEFFF), ip = R(0x10, 0xFFFF), f = cs * 16 + ip
  return { q:`<p>Een 8086 voert een instructie uit met CS = ${c(hx(cs, 4))} en IP = ${c(hx(ip, 4))}. Wat is het fysieke adres (hexadecimaal)?</p>`, fields:[FH('Fysiek adres (hex)', f, 5)],
    steps:['Formule: adres = CS x 16 + IP.', `Maal 16 is in hex een nul achteraan: ${c(hx(cs * 16, 5))}.`, `${c(hx(cs * 16, 5))} + ${c(hx(ip, 4))} = <b>${c(hx(f, 5))}</b>.`] } }

// ---- I/O ----
G['cs-vram'] = () => { const [naam, w, h, b] = pick([['text-mode', 80, 25, 1], ...[[320, 200], [640, 480], [800, 600], [1024, 768]].flatMap(([w, h]) => [['grafisch, indexed', w, h, 1], ['grafisch, true-color', w, h, 3]])])
  const x = R(1, w - 1), y = R(1, h - 1), base = b === 1 && w === 80 ? 0xA0000 : R(0x10, 0x3F) * 0x10000, off = (y * w + x) * b, el = w === 80 ? 'karakter' : 'pixel'
  return { q:`<p>De VRAM begint op ${c(hx(base))}. Mode: <b>${naam}, ${w} x ${h}</b>, ${b} byte${b > 1 ? 's' : ''} per ${el}. Op welk adres begint ${el === 'pixel' ? `pixel (x = ${x}, y = ${y})` : `het karakter op kolom x = ${x}, regel y = ${y}`}? Alles telt vanaf 0.</p>`,
    fields:[F('Offset in bytes (decimaal)', off), FH('RAM-adres (hex)', base + off, 1)],
    steps:[`Offset = (rij x breedte + kolom) x bytes = (${y} x ${w} + ${x}) x ${b} = <b>${off}</b>.`, `Naar hex: ${off} = ${c(hx(off))}.`, `Adres = ${c(hx(base))} + ${c(hx(off))} = <b>${c(hx(base + off))}</b>.`] } }
G['cs-buffer'] = () => { const N = pick([8, 10, 12, 16]), l = R(0, N - 1), n = R(1, N - 2), s = (l + n) % N, vrij = N - 1 - n, k = R(1, vrij)
  return { q:`<p>Een circulaire buffer heeft N = <b>${N}</b> plaatsen (0 t.e.m. ${N - 1}). Nu is lees = <b>${l}</b> en schrijf = <b>${s}</b>. De buffer is leeg als lees = schrijf. Een plaats blijft altijd vrij.</p><p>Daarna schrijft de ISR nog <b>${k}</b> ${k > 1 ? 'tekens' : 'teken'}, zonder dat iemand leest.</p>`,
    fields:[F('Aantal tekens in de buffer, voor het schrijven', n), F('Hoeveel tekens kunnen er dan nog bij?', vrij), F(`Waarde van schrijf na ${k} extra`, (s + k) % N)],
    steps:[`Aantal = (schrijf - lees) modulo N = (${s} - ${l}) mod ${N} = <b>${n}</b>.`, `Maximaal N - 1 = ${N - 1} tekens, dus nog ${N - 1} - ${n} = <b>${vrij}</b>.`, `schrijf = (${s} + ${k}) mod ${N} = <b>${(s + k) % N}</b>.`] } }

// ---- schijven ----
G['cs-raid'] = () => { const [lv, n] = pick([['0', R(2, 6)], ['1', 2 * R(1, 4)], ['3', R(3, 8)], ['5', R(3, 8)], ['6', R(4, 9)], ['10', 2 * R(2, 5)]]), g = pick([1, 2, 4, 8, 12])
  const [m, uitleg, stuk, w] = { 0:[n, 'striping: alle schijven bevatten data', 0, 'elke schijf bevat een stuk dat nergens anders staat'], 1:[n / 2, 'mirroring: alles staat dubbel, dus n / 2', 1, 'de tweede kapotte schijf kan net de kopie van de eerste zijn'], 3:[n - 1, '1 vaste pariteitsschijf, dus n - 1', 1, 'met 1 pariteit reken je 1 schijf terug'], 5:[n - 1, 'de pariteit is verspreid maar neemt samen 1 schijf in, dus n - 1', 1, 'met 1 pariteit reken je 1 schijf terug'], 6:[n - 2, 'dubbele redundantie, dus n - 2', 2, 'RAID-6 overleeft 2 kapotte schijven'], 10:[n / 2, 'eerst spiegelen, dan stripen over de paren, dus n / 2', 1, 'de tweede kapotte schijf kan in hetzelfde paar zitten'] }[lv]
  return { q:`<p>Je bouwt een <b>RAID-${lv}</b> met <b>${n}</b> schijven van <b>${g} TB</b>.${lv === '1' && n > 2 ? ' De schijven vormen spiegelparen.' : ''}</p>`, fields:[F('Bruikbare capaciteit in TB', m * g, [m * g + 'TB']), F('Hoeveel schijven mogen er zeker tegelijk stuk, ook in het slechtste geval?', stuk)],
    steps:[`RAID-${lv}: ${uitleg}. Bruikbaar: ${m} van de ${n} schijven.`, `${m} x ${g} TB = <b>${m * g} TB</b>.`, `Zeker toegelaten: <b>${stuk}</b>, want ${w}.`] } }
G['cs-pariteit'] = () => { const n = R(3, 4), d = Array.from({ length:n }, () => R(1, 254)); d.push(d.reduce((a, b) => a ^ b)); const k = R(0, n), nm = i => i === n ? 'P' : 'b' + i, f = x => bin(x, 8).replace(/(....)/, '$1 ')
  return { q:`<p>RAID met even pariteit (XOR): ${n} dataschijven en pariteit P. Schijf <b>${nm(k)}</b> is stuk. Reconstrueer de byte.</p>${tbl(['Schijf', 'Inhoud'], d.map((x, i) => [nm(i), i === k ? 'stuk' : c(f(x))]))}`, fields:[F(`${nm(k)} (8 bits)`, bin(d[k], 8))],
    steps:[`Neem de XOR van alle overblijvende schijven${k < n ? ', pariteit inbegrepen' : ''}: ${d.map((x, i) => i === k ? '' : c(f(x))).filter(Boolean).join(' XOR ')}.`, 'Per kolom: oneven aantal enen geeft 1, even aantal geeft 0.', `${nm(k)} = <b>${c(f(d[k]))}</b>. Controle: met deze byte erbij heeft elke kolom een even aantal enen.`] } }

// ---- bestandssystemen ----
G['cs-intern'] = () => { const B = pick([512, 1024, 2048, 4096, 8192]), S = R(B + 1, B * 9), n = Math.ceil(S / B), N = R(2, 90) * 1000
  return { q:`<p>Een filesysteem heeft blokken van <b>${B} bytes</b>.</p><p>a) Een bestand is <b>${S} bytes</b> groot.<br>b) Op de schijf staan <b>${N} bestanden</b>. Gemiddeld is het laatste blok half vol.</p>`,
    fields:[F('a) Aantal blokken', n), F('a) Interne fragmentatie in bytes', n * B - S), F('b) Verwacht totaal verlies in bytes', N * B / 2)],
    steps:[`${S} / ${B} = ${dec(S / B)}. Naar boven afronden: <b>${n}</b> blokken.`, `${n} x ${B} = ${n * B}. Verlies: ${n * B} - ${S} = <b>${n * B - S}</b> bytes.`, `${N} x ${B} / 2 = <b>${N * B / 2}</b> bytes.`] } }
G['cs-fat'] = () => { const B = pick([1024, 2048, 4096]), fat = Array(32).fill('0'), vrij = Array.from({ length:28 }, (_, i) => i + 4), namen = mix(['readme.txt', 'myApp.exe', 'foto.jpg', 'notas.doc', 'data.csv'])
  const files = [0, 1, 2].map(i => { const n = R(3, 6), b = mix(vrij).slice(0, n).sort((x, y) => x - y); if (Math.random() < .4) { const j = R(0, n - 2); [b[j], b[j + 1]] = [b[j + 1], b[j]] }
    b.forEach((x, j) => { vrij.splice(vrij.indexOf(x), 1); fat[x] = j < n - 1 ? String(b[j + 1]) : 'FFFF' }); return { naam:namen[i], b, len:n * B - R(1, B - 1) } })
  const f = pick(files), k = R(2, 4), S = k * B - R(1, B - 1), nieuw = vrij.slice(0, k)
  return { q:`<p>Een schijf heeft 32 blokken van <b>${B} bytes</b>. Blok 0 = bootsector, 1 en 2 = de twee FAT's, 3 = root folder. FFFF = laatste blok, 0 = vrij (behalve bij de blokken 0 tot 3).</p>${tbl(['Bestand', 'Start', 'Lengte'], files.map(x => [x.naam, x.b[0], x.len]))}${tbl(Array(4).fill(['Blok', 'FAT']).flat(), Array.from({ length:8 }, (_, r) => [0, 8, 16, 24].flatMap(o => [`<b>${r + o}</b>`, fat[r + o]])))}<p>Je bewaart daarna een nieuw bestand van <b>${S} bytes</b>. Het OS neemt de eerste vrije blokken, van laag naar hoog.</p>`,
    fields:[FL(`Blokken van ${f.naam}, in volgorde (bv. 4, 5, 8)`, f.b), F('Aantal vrije blokken, voor het nieuwe bestand', vrij.length), FL('Blokken van het nieuwe bestand, in volgorde', nieuw), F(`Nieuwe waarde in FAT[${nieuw[0]}]`, nieuw[1])],
    steps:[`Start bij blok ${f.b[0]} en volg de FAT tot FFFF: <b>${f.b.join(', ')}</b>.`, `Nullen tellen: ${vrij.length + 4}, min de 4 systeemblokken = <b>${vrij.length}</b> vrije blokken.`, `${S} / ${B} = ${dec(S / B)}, dus ${k} blokken. De eerste vrije: <b>${nieuw.join(', ')}</b>.`, `${nieuw.map((x, i) => `FAT[${x}] = ${nieuw[i + 1] ?? 'FFFF'}`).join(', ')}. Pas beide FAT-kopieën en de root folder aan.`] } }
G['cs-inode'] = () => { const B = pick([512, 1024, 2048, 4096]), p = B / 4, lim = [13, 13 + p, 13 + p + p * p, 13 + p + p * p + p ** 3], lv = R(0, 2), z = ['indirects', 'double indirects', 'triple indirects'][lv]
  const t = R(0, 3), n = R(t ? lim[t - 1] + 1 : 2, t === 3 ? lim[2] * 3 : lim[t]), S = n * B - R(0, B - 1), w = ['geen', 'single', 'double', 'triple'][t], som = ['13', '13 + p', '13 + p + p<sup>2</sup>'][lv]
  return { q:`<p>Een inode heeft 13 directe pointers, 1 single indirect, 1 double indirect en 1 triple indirect. Een pointer is <b>4 bytes</b>, een blok is <b>${B} bytes</b>.</p><p>Bestand X is <b>${S} bytes</b> groot.</p>`,
    fields:[F('Pointers per blok', p), F(`Maximale bestandsgrootte zonder ${z}, in bytes`, lim[lv] * B), F('Aantal datablokken van X', n), F('Hoogste indirect die X nodig heeft (geen, single, double of triple)', w, [w + 'indirect', w + 'indirects', ...(t ? [] : ['direct'])])],
    steps:[`p = ${B} / 4 = <b>${p}</b>.`, `Zonder ${z}: (${som}) x B = ${lim[lv]} x ${B} = <b>${lim[lv] * B}</b> bytes.`, `${S} / ${B}, naar boven afgerond = <b>${n}</b> blokken.`, `Grenzen in blokken: direct t.e.m. ${lim[0]}, single t.e.m. ${lim[1]}, double t.e.m. ${lim[2]}. Met ${n} blokken: <b>${w}</b>.`] } }

// ---- geheugen ----
G['cs-fit'] = () => until(() => { const v = mix(Array.from({ length:20 }, (_, i) => 2 * i + 4)).slice(0, 8), m = R(2, 5), P = R(8, 34), ok = v.filter(x => x >= P), na = v.slice(m).filter(x => x >= P)
  if (!na.length || ok.length < 2) return null
  const first = ok[0], best = Math.min(...ok), next = na[0]; if (new Set([first, best, next]).size < 2) return null
  return { q:`<p>Dynamische partitionering. De vrije blokken, in geheugenvolgorde (MB):</p><p><b>${v.slice(0, m).join(', ')}</b>, <i>(laatste toewijzing)</i>, <b>${v.slice(m).join(', ')}</b></p><p>Een nieuw proces van <b>${P} MB</b> moet geladen worden.</p>`,
    fields:[F('First-fit kiest het blok van (MB)', first), F('Best-fit kiest het blok van (MB)', best), F('Next-fit kiest het blok van (MB)', next), F('Rest bij best-fit (MB)', best - P)],
    steps:[`Groot genoeg: ${ok.join(', ')}.`, `First-fit, van vooraan: <b>${first}</b>.`, `Best-fit, het kleinste dat past: <b>${best}</b>. Rest ${best} - ${P} = <b>${best - P}</b>.`, `Next-fit, start na de laatste toewijzing: <b>${next}</b>.`] } })
G['cs-segment'] = () => { const s = pick([2, 4]), o = 16 - s, max = 2 ** o, nrs = mix(Array.from({ length:2 ** s }, (_, i) => i)).slice(0, 4).sort((a, b) => a - b)
  let at = R(1, 0x20) * 0x100; const start = {}, len = {}; for (const n of mix(nrs)) { len[n] = R(2, max / 0x100 - 2) * 0x100; start[n] = at; at += len[n] + R(1, 0x20) * 0x100 }
  const n = pick(nrs), fout = Math.random() < .35, off = fout ? R(len[n] + 16, max - 1) : R(1, len[n] - 16), adr = n * max + off, b = bin(adr, 16), fys = start[n] + off, last = FH('Fysiek adres (hex), of "segmentation fault"', fys, 5)
  return { q:`<p>Logische adressen zijn 16 bits. De eerste <b>${s} bits</b> zijn het segmentnummer. Een deel van de segment table:</p>${tbl(['Segment', 'Start', 'Lengte'], nrs.map(x => [x, c(hx(start[x], 5)), c(hx(len[x], 4))]))}<p>De processor gebruikt logisch adres <b>${c(hx(adr, 4))}</b>.</p>`,
    fields:[F('Segmentnummer (decimaal)', n), FH('Offset (hex)', off, 4), fout ? F(last.label, 'segmentation fault', ['segfault', 'fault', 'segmentatiefout']) : last],
    steps:[`Binair: ${c(b.replace(/(....)(?=.)/g, '$1 '))}. Eerste ${s} bits: ${c(b.slice(0, s))} = segment <b>${n}</b>.`, `De andere ${o} bits zijn de offset: <b>${c(hx(off, 4))}</b>.`, `Lengtecontrole: ${c(hx(off, 4))} is ${fout ? 'niet ' : ''}kleiner dan ${c(hx(len[n], 4))}.`, fout ? '<b>Segmentation fault</b>: de offset valt buiten het segment.' : `Start + offset = ${c(hx(start[n], 5))} + ${c(hx(off, 4))} = <b>${c(hx(fys, 5))}</b>.`] } }
G['cs-paging'] = () => { const o = pick([10, 11, 12]), z = 2 ** o, np = 2 ** (16 - o), first = R(0, np - 6), pages = Array.from({ length:6 }, (_, i) => first + i), fr = mix(Array.from({ length:np }, (_, i) => i)).slice(0, 6), weg = R(0, 5)
  const i = Math.random() < .2 ? weg : R(0, 5), fault = i === weg, p = pages[i], off = R(1, z - 1), adr = p * z + off, b = bin(adr, 16), fys = fr[i] * z + off, last = FH('Fysiek adres (hex), of "page fault"', fys, 4)
  return { q:`<p>Paging met 16-bitadressen en pages van <b>${z / 1024} KiB</b>. Een deel van de page table (decimaal):</p>${tbl(['Page', 'Frame'], pages.map((x, j) => [x, j === weg ? 'niet in RAM' : fr[j]]))}<p>De processor gebruikt logisch adres <b>${c(hx(adr, 4))}</b>.</p>`,
    fields:[F('Paginanummer (decimaal)', p), F('Offset (decimaal)', off), fault ? F(last.label, 'page fault', ['pagefault', 'fault']) : last],
    steps:[`${z / 1024} KiB = 2<sup>${o}</sup>, dus ${o} offsetbits en ${16 - o} paginabits.`, `${c(hx(adr, 4))} = ${c(b.slice(0, 16 - o) + ' ' + b.slice(16 - o))}. Page <b>${p}</b>, offset <b>${off}</b>.`, fault ? `Page ${p} staat niet in RAM: <b>page fault</b>. Het OS laadt de page en het proces gaat verder.` : `Page ${p} zit in frame ${fr[i]}. Plak frame en offset: ${c(bin(fr[i], 16 - o) + ' ' + b.slice(16 - o))}.`, ...(fault ? [] : [`Fysiek: ${fr[i]} x ${z} + ${off} = ${fys} = <b>${c(hx(fys, 4))}</b>.`])] } }
G['cs-lru'] = () => until(() => { const n = pick([3, 4]), refs = []; while (refs.length < 10) { const x = R(1, n + 2); if (x !== refs.at(-1)) refs.push(x) }
  let f = [], faults = 0, eerst = 0; const rows = refs.map(x => { let wat = 'treffer', uit = ''; if (f.includes(x)) f = f.filter(y => y !== x); else { faults++; wat = 'page fault'; if (f.length === n) { uit = f.shift(); eerst ||= uit } } f.push(x); return [x, wat, uit || '-', f.join(', ')] })
  if (faults === 10 || faults < n + 2) return null
  const eind = [...f].sort((a, b) => a - b)
  return { q:`<p>Virtueel geheugen met <b>${n} frames</b>, in het begin leeg. Is er geen vrij frame, dan gaat de page weg die het <b>langst niet gebruikt</b> is (LRU). Ook het eerste gebruik van een page is een page fault.</p><p>Opgevraagde pages: <b>${refs.join(', ')}</b></p>`,
    fields:[F('Aantal page faults', faults), F('Welke page wordt als eerste verwijderd?', eerst), FL('Pages in RAM op het einde, van klein naar groot', eind)],
    steps:[`Houd de pages bij van langst niet gebruikt (links) naar laatst gebruikt (rechts):${tbl(['Page', 'Resultaat', 'Weg', 'In RAM'], rows)}`, `Page faults: <b>${faults}</b>. Eerst verwijderd: <b>${eerst}</b>.`, `Op het einde in RAM: <b>${eind.join(', ')}</b>.`] } })

// ---- scheduling ----
// Geeft balken [naam, van, tot] of null bij een gelijke stand, een lege processor of (RR) een aankomst net op het einde van een slice.
const uniek = (a, v) => { const m = Math.min(...a.map(v)), w = a.filter(x => v(x) === m); return w.length === 1 ? w[0] : null }
const KIES = { FCFS:() => p => p.a, SPN:() => p => p.s, HRRN:t => p => -(t - p.a + p.s) / p.s }
function plan(alg, ps, q) {
  const r = ps.map(p => ({ ...p, rest:p.s })), bars = [], log = [], push = (n, a, b) => { const l = bars.at(-1); if (l?.[0] === n) l[2] = b; else bars.push([n, a, b]) }; let t = 0
  if (alg === 'RR') { const rij = [], in_ = [...r]; while (rij.length || in_.length) { while (in_[0]?.a <= t) rij.push(in_.shift()); const p = rij.shift(); if (!p) return null
    const d = Math.min(q, p.rest); push(p.n, t, t + d); t += d; p.rest -= d; if (p.rest && in_.some(x => x.a === t)) return null; while (in_[0]?.a <= t) rij.push(in_.shift()); if (p.rest) rij.push(p) } return { bars, log } }
  while (r.some(p => p.rest)) { const k = r.filter(p => p.rest && p.a <= t); if (!k.length) return null
    const v = alg === 'SRT' ? p => p.rest : KIES[alg](t), p = uniek(k, v); if (!p) return null
    if (k.length > 1) log.push(`t = ${t}: ${k.map(x => alg === 'HRRN' ? `${x.n} = (${t - x.a}+${x.s})/${x.s} = ${dec(-v(x), 2)}` : `${x.n} ${alg === 'FCFS' ? 'kwam aan op ' + x.a : alg === 'SRT' ? 'nog ' + x.rest : 's = ' + x.s}`).join('; ')}. Kies ${p.n}.`)
    const klaar = t + p.rest, nxt = alg === 'SRT' ? Math.min(klaar, ...r.filter(x => x.a > t).map(x => x.a)) : klaar; push(p.n, t, nxt); p.rest -= nxt - t; t = nxt }
  return { bars, log }
}
const REGEL = { FCFS:'First come first served: het proces dat het langst wacht, non pre-emptive.', SPN:'Shortest Process Next: de kleinste s, non pre-emptive.', HRRN:'Highest Response Ratio Next: de grootste (w+s)/s, non pre-emptive.', SRT:'Shortest Remaining Time: de kleinste resterende tijd (s-e), pre-emptive bij een aankomst.' }
const sched = algs => () => until(() => {
  const alg = pick(algs), n = pick([4, 5]), q = R(2, 4); let a = 0; const ps = Array.from({ length:n }, (_, i) => ({ n:'ABCDE'[i], a:i ? a += R(1, 3) : 0, s:R(1, 8) })), x = plan(alg, ps, q); if (!x) return null
  const vol = x.bars.map(b => b[0]), plat = ps.map(p => p.n).join()
  if (alg !== 'FCFS' && vol.join() === plat) return null // zonder verschil met FCFS leer je het algoritme niet
  if ((alg === 'SRT' || alg === 'RR') && vol.length === n) return null
  const rij = ps.map(p => { const eind = x.bars.findLast(b => b[0] === p.n)[2], d = eind - p.a; return [p.n, eind, d, d - p.s] }), som = k => rij.reduce((s, r) => s + r[k], 0), gem = k => som(k) / n, z = pick(rij.slice(1))
  return { q:`<p><b>${alg === 'RR' ? `Round-robin met time-slice ${q}.` : alg + '.'}</b> ${alg === 'RR' ? 'Een nieuw proces sluit achteraan in de queue aan. Een onderbroken proces ook.' : REGEL[alg]} Een context switch kost geen tijd.</p>${tbl(['Proces', 'Aankomst', 's (uitvoeringstijd)'], ps.map(p => [p.n, p.a, p.s]))}`,
    fields:[FL('Volgorde op de processor (bv. A, B, A). Loopt een proces gewoon door, schrijf het dan 1 keer', vol), F(`Wachttijd van ${z[0]}`, z[3]), FD('Gemiddelde wachttijd', gem(3)), FD('Gemiddelde doorlooptijd (omlooptijd)', gem(2))],
    steps:[...x.log, `Schema: ${c(x.bars.map(b => `${b[0]} ${b[1]}-${b[2]}`).join(' | '))}`, `Doorlooptijd = einde - aankomst. Wachttijd = doorlooptijd - s.${tbl(['Proces', 'Einde', 'Doorlooptijd', 'Wachttijd'], rij)}`, `Gemiddelde wachttijd: ${rij.map(r => r[3]).join(' + ')} = ${som(3)}, gedeeld door ${n} = <b>${dec(gem(3))}</b>.`, `Gemiddelde doorlooptijd: ${som(2)} / ${n} = <b>${dec(gem(2))}</b>.`] }
})
G['cs-sched-np'] = sched(['FCFS', 'SPN', 'HRRN']); G['cs-srt'] = sched(['SRT']); G['cs-rr'] = sched(['RR'])
})()
