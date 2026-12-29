// Netwerken: Cisco-simulator (LABS.ios), zonefile-editor (LABS.zone) en rekengeneratoren.
// De rekenkern gebruikt geen DOM en staat op window.NET, zodat tmp/labs-net/test.mjs ze in node kan testen.
(() => {
const clone = x => JSON.parse(JSON.stringify(x))
// ---- IPv4 ----
const num = s => { const p = String(s).split('.'); return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && +x < 256) ? p.reduce((a, x) => a * 256 + +x, 0) : null }
const str = n => [24, 16, 8, 0].map(b => n >>> b & 255).join('.')
const mask = l => l ? (0xffffffff << 32 - l) >>> 0 : 0
const plen = m => { for (let l = 0; l <= 32; l++) if (mask(l) === m) return l; return -1 }
const and = (a, b) => (a & b) >>> 0, inv = m => ~m >>> 0
const cidr = s => { const [a, l] = s.split('/'); return { ip:num(a), len:+l, net:and(num(a), mask(+l)) } }
const inNet = (ip, r) => and(ip, mask(r.len)) === r.net

// ---- interfacenamen ----
const TYPES = { gigabitethernet:'GigabitEthernet', fastethernet:'FastEthernet', serial:'Serial', ethernet:'Ethernet' }
const KBPS = { GigabitEthernet:1e6, FastEthernet:1e5, Ethernet:1e4, Serial:1544 }
const full = s => { const m = /^([a-z]+)(\d+(?:\/\d+)*)$/i.exec(s), t = m && Object.keys(TYPES).find(k => k.startsWith(m[1].toLowerCase())); return t ? TYPES[t] + m[2] : null }
const short = s => s.replace(/^([A-Z])[A-Za-z]+/, '$1')

// ---- commando's: 'woorden <parameter>' per modus. Afkortingen, ? en foutmeldingen volgen uit deze lijst. ----
const PAR = {
  '<ip>':[num, 'A.B.C.D  IP-adres of netwerk'], '<mask>':[num, 'A.B.C.D  subnetmasker'], '<wc>':[num, 'A.B.C.D  wildcardmasker'],
  '<n>':[s => /^\d+$/.test(s) ? +s : null, '<0-4294967295>  getal'], '<if>':[full, 'interface, bv. g0/1'], '<word>':[s => s, 'WORD  één woord'], '<rest>':[s => s, 'LINE  tekst'],
}
const UITLEG = { show:'toestand tonen', configure:'naar configuratiemodus', enable:'naar privileged EXEC (#)', disable:'terug naar user EXEC (>)', ping:'bereikbaarheid testen', traceroute:'pad tonen', copy:'configuratie kopiëren', write:'configuratie bewaren', erase:'startup-config wissen', reload:'herstarten vanaf de startup-config', exit:'één niveau terug', end:'meteen naar #', do:'EXEC-commando vanuit configuratiemodus', no:'instelling verwijderen', hostname:'naam van het toestel', interface:'interface kiezen of tonen', router:'routingprotocol instellen', address:'IP-adres instellen', route:'route of routingtabel', shutdown:'interface uitzetten', description:'label', network:'OSPF aanzetten op passende interfaces', 'router-id':'unieke OSPF-naam', 'passive-interface':'geen Hello\'s op deze interface', brief:'kort overzicht', neighbor:'OSPF-buren', protocols:'routingprotocollen', 'running-config':'actieve configuratie', 'startup-config':'bewaarde configuratie', ospf:'OSPF', static:'alleen statische routes', connected:'alleen verbonden netwerken', interfaces:'details per interface', area:'OSPF-area', cost:'OSPF-kost', bandwidth:'bandbreedte in kbps', ip:'IP-instellingen', line:'console- of vty-lijn', clock:'klok van een seriële link' }
const EXEC = [
  'enable', 'disable', 'exit', 'logout', 'ping <ip>', 'ping <ip> source <if>', 'ping <ip> source <ip>', 'traceroute <ip>',
  'show ip route', 'show ip route <ip>', 'show ip route static', 'show ip route ospf', 'show ip route connected', 'show ip interface brief', 'show ip ospf neighbor', 'show ip protocols', 'show interfaces', 'show interfaces <if>',
]
const PRIV = [...EXEC, 'configure terminal', 'show running-config', 'show startup-config', 'copy running-config startup-config', 'write', 'write memory', 'erase startup-config', 'reload', 'clear ip ospf process']
const SUB = ['exit', 'end', 'do <rest>']
const ROUTE = ['<ip>', '<ip> <n>', '<if>', '<if> <n>', '<if> <ip>', '<if> <ip> <n>'].map(t => 'ip route <ip> <mask> ' + t)
const MODES = {
  user:EXEC, priv:PRIV,
  config:[...SUB, 'hostname <word>', 'interface <if>', ...ROUTE, 'no ip route <ip> <mask>', ...ROUTE.map(r => 'no ' + r), 'router ospf <n>', 'no router ospf <n>', 'ip domain-lookup', 'no ip domain-lookup', 'enable secret <word>', 'enable password <word>', 'service password-encryption', 'banner motd <rest>', 'line console <n>', 'line vty <n> <n>'],
  if:[...SUB, 'ip address <ip> <mask>', 'no ip address', 'no ip address <ip> <mask>', 'shutdown', 'no shutdown', 'description <rest>', 'no description', 'clock rate <n>', 'no clock rate', 'bandwidth <n>', 'no bandwidth', 'ip ospf cost <n>', 'no ip ospf cost'],
  router:[...SUB, 'router-id <ip>', 'no router-id', 'network <ip> <wc> area <n>', 'no network <ip> <wc> area <n>', 'passive-interface <if>', 'no passive-interface <if>', 'passive-interface default', 'no passive-interface default'],
  line:[...SUB, 'password <word>', 'login', 'logging synchronous', 'exec-timeout <n> <n>'],
}
const PROMPT = { user:'>', priv:'#', config:'(config)#', if:'(config-if)#', router:'(config-router)#', line:'(config-line)#' }
const tokens = line => { const t = [...line.matchAll(/\S+/g)].map(m => ({ s:m[0], at:m.index })), o = []
  for (let i = 0; i < t.length; i++) { const l = t[i].s.toLowerCase(), n = t[i + 1]?.s // "g 0/1" is hetzelfde als "g0/1"
    if (n && /^\d+(\/\d+)+$/.test(n) && Object.keys(TYPES).some(k => k.startsWith(l))) { o.push({ s:t[i].s + n, at:t[i].at }); i++ } else o.push(t[i]) } return o }
// Loopt de woorden af en houdt over wat nog past: { hit, args } | { err:'bad'|'amb'|'inc', i, at } en left = wat nu kan volgen.
function match(pats, toks, line) {
  let set = pats.map(p => ({ p, w:p.split(' '), a:[] }))
  for (let i = 0; i < toks.length; i++) {
    const { s, at } = toks[i], low = s.toLowerCase(), cur = set.filter(x => x.w[i])
    const lits = [...new Set(cur.map(x => x.w[i]).filter(w => w[0] !== '<' && w.startsWith(low)))], lit = lits.includes(low) ? low : lits[0]
    if (lits.length > 1 && lit !== low) return { err:'amb', i, at }
    const next = lit ? cur.filter(x => x.w[i] === lit) : cur.flatMap(x => { const v = PAR[x.w[i]]?.[0](s) ?? null; return v === null ? [] : [{ ...x, a:[...x.a, v] }] })
    if (!next.length) return { err:'bad', i, at }
    if (next[0].w[i] === '<rest>') return { hit:next[0].p, args:[line.slice(at)] }
    set = next
  }
  const h = set.find(x => x.w.length === toks.length)
  return h ? { hit:h.p, args:h.a, left:set } : { err:'inc', i:toks.length, left:set }
}

// ---- simulator ----
const newRouter = (host, ifs) => ({ host, ifs:Object.fromEntries(ifs.map(i => [full(i), { up:false }])), st:[], ospf:{}, extra:[], line:{}, lookup:true })
function makeSim(lab, saved) {
  const names = Object.keys(lab.devices), segs = lab.links.map(l => l.map(x => { const [d, i] = x.split(' '); return { d, i:i ? full(i) : 'eth0' } }))
  const S = { dev:{}, start:{} }, ses = Object.fromEntries(names.map(d => [d, { mode:'user', cur:null }])), arped = new Set(), async = Object.fromEntries(names.map(d => [d, '']))
  let memo = null
  const isPc = d => !!lab.devices[d].pc
  const seg = (d, i) => segs.find(s => s.some(e => e.d === d && e.i === i)) || []
  const adminUp = (d, i) => isPc(d) || !!S.dev[d].ifs[i]?.up
  // Verbinding tussen twee toestellen: beide kanten aan. Drie of meer toestellen: er staat een switch tussen.
  const operUp = (d, i) => { const s = seg(d, i); return adminUp(d, i) && s.length > 1 && (s.length > 2 || s.every(e => adminUp(e.d, e.i))) }
  const addr = (d, i) => isPc(d) ? S.dev[d] : S.dev[d].ifs[i]
  const upIfs = d => Object.entries(S.dev[d].ifs).filter(([i, x]) => x.ip != null && operUp(d, i)).map(([ifn, x]) => ({ ifn, ip:x.ip, len:x.len, net:and(x.ip, mask(x.len)) }))
  const costOf = (d, i) => S.dev[d].ifs[i].cost ?? Math.max(1, Math.floor(1e5 / (S.dev[d].ifs[i].bw ?? KBPS[i.match(/^[A-Za-z]+/)[0]])))
  const ridOf = (d, pid) => S.dev[d].ospf[pid].rid ?? upIfs(d).map(x => x.ip).sort((a, b) => b - a)[0] ?? null
  const isPassive = (p, i) => p.pd ? !p.act.includes(i) : p.pas.includes(i)

  function ospf() {
    const nodes = {}, D = {} // nodes['R1|1'] = { d, pid, rid, act:[interfaces met OSPF], nb:[buren] }
    for (const d of names) if (!isPc(d)) { const used = new Set()
      for (const pid of Object.keys(S.dev[d].ospf)) { const p = S.dev[d].ospf[pid], act = []
        for (const x of upIfs(d)) { const n = p.nets.filter(n => and(x.ip, inv(n.wc)) === n.ip).sort((a, b) => a.wc - b.wc)[0]
          if (n && !used.has(x.ifn)) { used.add(x.ifn); act.push({ ...x, area:n.area, passive:isPassive(p, x.ifn), cost:costOf(d, x.ifn) }) } }
        const rid = ridOf(d, pid); if (rid !== null) nodes[d + '|' + pid] = { d, pid, rid, act, nb:[] } } }
    for (const [k, n] of Object.entries(nodes)) for (const a of n.act) if (!a.passive) {
      const all = Object.entries(nodes).flatMap(([k2, m]) => m.d === n.d ? [] : m.act.filter(b => !b.passive && seg(n.d, a.ifn).some(e => e.d === m.d && e.i === b.ifn) && b.area === a.area && b.net === a.net && b.len === a.len && m.rid !== n.rid).map(b => ({ k:k2, d:m.d, rid:m.rid, ip:b.ip, ifn:a.ifn, area:a.area, cost:a.cost })))
      const rank = [n.rid, ...all.map(x => x.rid)].sort((x, y) => y - x), role = r => ['DR', 'BDR'][rank.indexOf(r)] || 'DROTHER'
      for (const x of all) n.nb.push({ ...x, state:a.ifn.startsWith('Serial') ? 'FULL/  -' : `${role(x.rid) === 'DROTHER' && role(n.rid) === 'DROTHER' ? '2WAY' : 'FULL'}/${role(x.rid)}` }) }
    const areas = n => [...new Set(n.act.map(a => a.area))], abr = n => areas(n).length > 1 && areas(n).includes(0), T = x => x.net + '/' + x.len
    // Laagste kost per area, tot niets meer verandert. '@R1|1' is de kost tot een grensrouter (ABR).
    for (const area of new Set(Object.values(nodes).flatMap(areas))) { const A = D[area] = {}; let ch = true
      for (const [k, n] of Object.entries(nodes)) if (areas(n).includes(area)) { A[k] = {}; for (const a of n.act) if (a.area === area) A[k][T(a)] = Math.min(a.cost, A[k][T(a)] ?? 1 / 0); if (abr(n)) A[k]['@' + k] = 0 }
      while (ch) { ch = false; for (const k in A) for (const b of nodes[k].nb) if (b.area === area) for (const t in A[b.k]) if (A[b.k][t] + b.cost < (A[k][t] ?? 1 / 0)) { A[k][t] = A[b.k][t] + b.cost; ch = true } } }
    const via = (k, area, t) => nodes[k].nb.filter(b => b.area === area && D[area][b.k]?.[t] + b.cost === D[area][k][t]).map(b => ({ ip:b.ip, ifn:b.ifn }))
    const R = {}, put = (k, t, metric, nh, ia) => { const o = R[k][t]; if (!nh.length || o && (o.ia < ia || o.metric < metric)) return; if (o && o.ia === ia && o.metric === metric) o.nh.push(...nh.filter(x => !o.nh.some(y => y.ip === x.ip && y.ifn === x.ifn))); else R[k][t] = { metric, nh, ia } }
    for (const k in nodes) { R[k] = {}; for (const a of areas(nodes[k])) for (const t in D[a][k]) if (t[0] !== '@') put(k, t, D[a][k][t], via(k, a, t), 0) }
    const own = (b, not) => { const o = {}; for (const a of areas(nodes[b])) if (a !== not) for (const t in D[a][b]) if (t[0] !== '@') o[t] = Math.min(D[a][b][t], o[t] ?? 1 / 0); return o }
    const local = (k, t) => nodes[k].act.some(a => T(a) === t)
    // Tussen areas: eerst de backbone, daarna de andere areas via hun ABR.
    for (const back of [true, false]) for (const k in nodes) if (areas(nodes[k]).includes(0) === back) for (const a of areas(nodes[k])) if (!back || a === 0) for (const x in D[a][k]) if (x[0] === '@' && x.slice(1) !== k) {
      const b = x.slice(1), o = own(b, a); if (!back) for (const t in R[b]) o[t] = Math.min(o[t] ?? 1 / 0, R[b][t].metric)
      for (const t in o) if (!local(k, t)) put(k, t, D[a][k][x] + o[t], via(k, a, x), 1) }
    return { nodes, R }
  }
  const best = c => { const o = {}; for (const r of c) { const k = r.code === 'L' ? 'L' + r.net : r.net + '/' + r.len, x = o[k]; if (!x || r.ad < x.ad) o[k] = { ...r, nh:[...r.nh] }; else if (r.ad === x.ad && r.code === x.code) x.nh.push(...r.nh) } return Object.values(o) }
  const longest = (t, ip) => t.filter(r => inNet(ip, r)).sort((a, b) => b.len - a.len)[0]
  // Zoekt bij een next hop de uitgaande interface. De standaardroute telt daarvoor niet mee.
  function resolve(t, nh, self, n = 0) { const r = longest(t.filter(r => r.len && !(self && r.code === 'S' && r.net === self.net && r.len === self.len)), nh); if (!r || n > 8) return null; const h = r.nh[0]
    return r.code === 'C' ? { ifn:h.ifn, arp:nh } : r.code === 'L' ? null : h.ifn ? { ifn:h.ifn, arp:h.ip ?? nh, proxy:h.ip == null } : resolve(t, h.ip, null, n + 1) }
  function ribOf(d, o) {
    const base = upIfs(d).flatMap(x => [{ code:'C', net:x.net, len:x.len, ad:0, metric:0, nh:[{ ifn:x.ifn }] }, { code:'L', net:x.ip, len:32, ad:0, metric:0, nh:[{ ifn:x.ifn }] }])
    for (const k in o.nodes) if (o.nodes[k].d === d) for (const [t, r] of Object.entries(o.R[k])) { const [net, len] = t.split('/').map(Number); base.push({ code:'O', ia:r.ia, net, len, ad:110, metric:r.metric, nh:r.nh }) }
    let t = best(base), sig
    for (let i = 0; i < 10; i++) { t = best([...base, ...S.dev[d].st.filter(r => r.ifn ? operUp(d, r.ifn) : resolve(t, r.nh, r)).map(r => ({ code:'S', net:r.net, len:r.len, ad:r.ad, metric:0, nh:[{ ip:r.nh, ifn:r.ifn }] }))]); const s = JSON.stringify(t); if (s === sig) break; sig = s }
    return t.sort((a, b) => a.net - b.net || a.len - b.len)
  }
  const calc = () => { if (!memo) { const o = ospf(); memo = { o, rib:Object.fromEntries(names.filter(d => !isPc(d)).map(d => [d, ribOf(d, o)])) } } return memo }
  const rib = d => calc().rib[d], nbs = d => Object.values(calc().o.nodes).filter(n => n.d === d).flatMap(n => n.nb.map(b => ({ ...b, pid:n.pid })))
  const owns = (d, ip) => isPc(d) ? S.dev[d].ip === ip : upIfs(d).some(x => x.ip === ip)
  const arp = (d, i, ip) => seg(d, i).find(e => e.d !== d && operUp(e.d, e.i) && addr(e.d, e.i)?.ip === ip)

  // Volgt één pakket: { ok, at, why, hops:[{ d, ip }], src }. src is het bronadres dat het eerste toestel gebruikt.
  function walk(from, dst) {
    let d = from, src = null; const hops = [], stop = why => ({ ok:false, why, at:d, hops, src })
    for (let ttl = 0; ttl < 30; ttl++) {
      if (owns(d, dst)) return { ok:true, at:d, hops, src:src ?? dst }
      let e
      if (isPc(d)) { if (d !== from) return stop('arp'); const p = S.dev[d]; src = p.ip; const near = x => and(x, mask(p.len)) === and(p.ip, mask(p.len)), t = near(dst) ? dst : p.gw
        if (t == null || !near(t)) return stop('nogw'); e = arp(d, 'eth0', t) }
      else { const r = longest(rib(d), dst); if (!r) return stop('noroute'); const n = r.nh[0], h = r.code === 'C' ? { ifn:n.ifn, arp:dst } : n.ifn ? { ifn:n.ifn, arp:n.ip ?? dst, proxy:n.ip == null } : resolve(rib(d), n.ip, r)
        if (!h) return stop('noroute'); src ??= S.dev[d].ifs[h.ifn].ip ?? null; e = arp(d, h.ifn, h.arp)
        // Route met alleen een interface: op een seriële link kan het maar één kant op, op Ethernet antwoordt de buur met proxy ARP als hij zelf een route heeft.
        if (!e && h.proxy) e = seg(d, h.ifn).find(x => x.d !== d && !isPc(x.d) && operUp(x.d, x.i) && (h.ifn.startsWith('Serial') || longest(rib(x.d), dst)?.nh.some(q => q.ifn !== x.i))) }
      if (!e) return stop('arp')
      d = e.d; hops.push({ d, ip:addr(e.d, e.i).ip })
    }
    return stop('ttl')
  }
  const back = (at, src, from) => { const b = src == null ? null : walk(at, src); return !!b?.ok && b.at === from }
  function ping(from, dst, src) { const f = walk(from, dst), s = src ?? f.src; return { ...f, src:s, ok:f.ok && back(f.at, s, from), heard:!f.ok && f.at !== from && back(f.at, s, from) } }

  // ---- uitvoer ----
  const pad = (s, n) => String(s).padEnd(n), AGE = '00:01:12'
  const stat = (d, i) => !adminUp(d, i) ? ['administratively down', 'down'] : operUp(d, i) ? ['up', 'up'] : ['down', 'down']
  function running(c) { const o = ['!', 'hostname ' + c.host, '!', ...(c.lookup ? [] : ['no ip domain-lookup', '!']), ...c.extra.flatMap(x => [x, '!'])]
    for (const [i, x] of Object.entries(c.ifs)) o.push('interface ' + i, ...(x.desc ? [' description ' + x.desc] : []), ...(x.bw ? [' bandwidth ' + x.bw] : []), x.ip == null ? ' no ip address' : ` ip address ${str(x.ip)} ${str(mask(x.len))}`, ...(x.cost ? [' ip ospf cost ' + x.cost] : []), ...(x.clock ? [' clock rate ' + x.clock] : []), ...(x.up ? [] : [' shutdown']), '!')
    for (const [pid, p] of Object.entries(c.ospf)) o.push('router ospf ' + pid, ...(p.rid != null ? [' router-id ' + str(p.rid)] : []), ...(p.pd ? [' passive-interface default', ...p.act.map(i => ' no passive-interface ' + i)] : p.pas.map(i => ' passive-interface ' + i)), ...p.nets.map(n => ` network ${str(n.ip)} ${str(n.wc)} area ${n.area}`), '!')
    for (const r of c.st) o.push(`ip route ${str(r.net)} ${str(mask(r.len))} ${[r.ifn, r.nh != null && str(r.nh), r.ad !== 1 && r.ad].filter(Boolean).join(' ')}`)
    for (const [l, a] of Object.entries(c.line)) o.push('!', 'line ' + l, ...a.map(x => ' ' + x))
    return o.concat('!', 'end').join('\n') + '\n' }
  function showRoute(d, only, ip) {
    const all = rib(d), rows = all.filter(r => !only || only.includes(r.code)), dflt = all.find(r => !r.len)
    const nh = (r, h) => h.ip == null && r.code === 'S' ? `is directly connected, ${h.ifn}` : `[${r.ad}/${r.metric}] via ${str(h.ip)}${r.code === 'O' ? ', ' + AGE : ''}${h.ifn ? ', ' + h.ifn : ''}`
    const line = (r, sub) => { const c = pad(r.code + (r.ia ? ' IA' : '') + (r.len ? '' : '*'), sub ? 9 : 6) + str(r.net) + '/' + r.len + ' '
      return r.code === 'C' || r.code === 'L' ? `${c}is directly connected, ${r.nh[0].ifn}` : r.nh.map((h, i) => (i ? ' '.repeat(c.length) : c) + nh(r, h)).join('\n') }
    if (ip !== undefined) { const r = longest(all, ip); return !r ? '% Network not in table\n' : `Routing entry for ${str(r.net)}/${r.len}\n  Known via "${{ C:'connected', L:'connected', S:'static', O:'ospf' }[r.code]}", distance ${r.ad}, metric ${r.metric}\n  Routing Descriptor Blocks:\n${r.nh.map(h => '  * ' + [h.ip != null && str(h.ip), h.ifn && (h.ip != null ? 'via ' : 'directly connected, via ') + h.ifn].filter(Boolean).join(', ')).join('\n')}\n` }
    const g = {}; for (const r of rows) { const a = r.net >>> 24, cl = !r.len ? 0 : a < 128 ? 8 : a < 192 ? 16 : 24, k = r.len >= cl && r.len ? str(and(r.net, mask(cl))) + '/' + cl : 'x' + str(r.net) + r.len; (g[k] ??= []).push(r) }
    const body = Object.entries(g).flatMap(([k, a]) => { if (a.length === 1 && (k[0] === 'x' || a[0].len === +k.split('/')[1])) return [line(a[0])]
      const l = new Set(a.map(r => r.len)); return [`      ${l.size > 1 ? k + ' is variably subnetted' : k.split('/')[0] + '/' + a[0].len + ' is subnetted'}, ${a.length} subnets${l.size > 1 ? `, ${l.size} masks` : ''}`, ...a.map(r => line(r, true))] })
    const h = dflt?.nh[0]
    return (only ? '' : `Codes: L - local, C - connected, S - static, O - OSPF\n       IA - OSPF inter area, * - candidate default\n\nGateway of last resort is ${dflt ? `${h.ip == null ? '0.0.0.0' : str(h.ip)} to network 0.0.0.0` : 'not set'}\n\n`) + body.map(x => x + '\n').join('')
  }
  function show(d, what, a) {
    const c = S.dev[d]
    if (what === 'ip interface brief') return 'Interface              IP-Address      OK? Method Status                Protocol\n' + Object.entries(c.ifs).map(([i, x]) => { const [s, p] = stat(d, i); return `${pad(i, 23)}${pad(x.ip == null ? 'unassigned' : str(x.ip), 16)}YES ${pad(x.ip == null ? 'unset' : 'manual', 7)}${pad(s, 22)}${p}\n` }).join('')
    if (what.startsWith('ip route')) { const w = what.split(' ')[2]; return w === '<ip>' ? showRoute(d, null, a[0]) : showRoute(d, { static:['S'], ospf:['O'], connected:['C', 'L'] }[w]) }
    if (what === 'ip ospf neighbor') { const n = nbs(d); return n.length ? 'Neighbor ID     Pri   State           Dead Time   Address         Interface\n' + n.map(x => `${pad(str(x.rid), 16)}${pad(x.ifn.startsWith('Serial') ? '  0' : '  1', 6)}${pad(x.state, 16)}00:00:35    ${pad(str(x.ip), 16)}${x.ifn}\n`).join('') : '' }
    if (what === 'ip protocols') return Object.entries(c.ospf).map(([pid, p]) => { const n = calc().o.nodes[d + '|' + pid], ar = new Set((n?.act || []).map(x => x.area)).size, pas = Object.keys(c.ifs).filter(i => isPassive(p, i)), rid = ridOf(d, pid)
      return `Routing Protocol is "ospf ${pid}"\n  Router ID ${rid === null ? '0.0.0.0' : str(rid)}\n  Number of areas in this router is ${ar}. ${ar} normal 0 stub 0 nssa\n  Maximum path: 4\n  Routing for Networks:\n${p.nets.map(x => `    ${str(x.ip)} ${str(x.wc)} area ${x.area}\n`).join('')}${pas.length ? `  Passive Interface(s):\n${pas.map(i => `    ${i}\n`).join('')}` : ''}  Routing Information Sources:\n    Gateway         Distance      Last Update\n${(n?.nb || []).map(b => `    ${pad(str(b.rid), 16)}     110      ${AGE}\n`).join('')}  Distance: (default is 110)\n` }).join('\n')
    if (what === 'running-config') return 'Building configuration...\n\nCurrent configuration:\n' + running(c)
    if (what === 'startup-config') return S.start[d] ? running(S.start[d]) : 'startup-config is not present\n'
    return Object.entries(c.ifs).filter(([i]) => !a[0] || i === a[0]).map(([i, x]) => { const [s, p] = stat(d, i); return `${i} is ${s}, line protocol is ${p}\n${x.desc ? `  Description: ${x.desc}\n` : ''}${x.ip == null ? '' : `  Internet address is ${str(x.ip)}/${x.len}\n`}  MTU 1500 bytes, BW ${x.bw ?? KBPS[i.match(/^[A-Za-z]+/)[0]]} Kbit/sec\n` }).join('') || '% Invalid interface\n'
  }
  const filter = (txt, f) => { const m = /^\s*(\S+)\s+(.+?)\s*$/.exec(f), k = m && ['include', 'exclude', 'begin', 'section'].find(x => x.startsWith(m[1].toLowerCase())); if (!k) return '% Gebruik: | include, exclude, begin of section, gevolgd door tekst\n'
    const l = txt.split('\n').slice(0, -1), has = x => x.includes(m[2]); let on = false
    const o = k === 'include' ? l.filter(has) : k === 'exclude' ? l.filter(x => !has(x)) : k === 'begin' ? l.slice(l.findIndex(has) < 0 ? l.length : l.findIndex(has)) : l.filter(x => on = /^\s/.test(x) ? on || has(x) : has(x))
    return o.map(x => x + '\n').join('') }

  // ---- uitvoeren ----
  const why4 = { noroute:'U', ttl:'&' }
  function iosPing(d, ip, src) { const r = ping(d, ip, src), k = d + '>' + ip, first = r.ok && r.hops.length && !arped.has(k); if (r.ok) arped.add(k)
    const m = r.ok ? first ? '.!!!!' : '!!!!!' : r.heard && why4[r.why] ? r.why === 'noroute' ? 'U.U.U' : '&&&&&' : '.....', n = r.ok ? first ? 4 : 5 : 0
    return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${str(ip)}, timeout is 2 seconds:\n${src != null ? `Packet sent with a source address of ${str(src)}\n` : ''}${m}\nSuccess rate is ${n * 20} percent (${n}/5)${n ? ', round-trip min/avg/max = 1/1/4 ms' : ''}\n` }
  function trace(d, ip, win) { const r = ping(d, ip), o = [], t = win ? '  <1 ms    <1 ms    <1 ms  ' : ' 1 msec 0 msec 1 msec', star = win ? '    *        *        *     Request timed out.' : ' *  *  *'
    for (const h of r.hops) { const last = h === r.hops.at(-1) && r.at === h.d && owns(h.d, ip), ans = back(h.d, r.src, d); o.push(!ans ? star : win ? t + str(last ? ip : h.ip) : ` ${str(last ? ip : h.ip)}${t}`); if (o.length > 7 && r.why === 'ttl') break }
    if (!r.ok) o.push(...(r.heard && r.why === 'noroute' ? [win ? `  ${str(r.hops.at(-1).ip)}  reports: Destination host unreachable.` : ` ${str(r.hops.at(-1).ip)} !H  *  !H`] : r.why === 'ttl' ? [] : [star, star]), `(afgebroken${r.why === 'ttl' ? ': het pakket blijft rondgaan' : ''})`)
    return o.map((x, i) => x[0] === '(' ? x : `${String(i + 1).padStart(3)} ${x}`).join('\n') + '\n' }
  function pcExec(d, line) {
    const p = S.dev[d], w = line.trim().split(/\s+/), c = w[0].toLowerCase()
    if (c === '?' || c === 'help') return 'ipconfig                               adressen tonen\nipconfig <ip> <masker> <gateway>       adressen instellen\nping <ip>                              bereikbaarheid testen\ntracert <ip>                           pad tonen\n'
    if (c === 'ipconfig' && (w.length === 1 || w[1] === '/all')) return `\nEthernet adapter Ethernet0:\n\n   IPv4 Address. . . . . . . . . . . : ${str(p.ip)}\n   Subnet Mask . . . . . . . . . . . : ${str(mask(p.len))}\n   Default Gateway . . . . . . . . . : ${p.gw == null ? '' : str(p.gw)}\n\n`
    if (c === 'ipconfig') { const [i, m, g] = [num(w[1]), num(w[2] ?? ''), num(w[3] ?? '')], l = m === null ? -1 : plen(m); if (w.length !== 4 || i === null || l < 1 || g === null) return 'Gebruik: ipconfig <ip> <masker> <gateway>\n'; Object.assign(p, { ip:i, len:l, gw:g }); return '' }
    if (c === 'ping' || c === 'tracert') { const ip = num(w[1] ?? ''); if (ip === null) return w[1] ? `Ping request could not find host ${w[1]}. Please check the name and try again.\n` : `Gebruik: ${c} <ip-adres>\n`
      if (c === 'tracert') return `\nTracing route to ${str(ip)} over a maximum of 30 hops:\n\n${trace(d, ip, true)}\n`
      const r = ping(d, ip), local = !r.ok && r.at === d, l = r.ok ? `Reply from ${str(ip)}: bytes=32 time<1ms TTL=${isPc(r.at) ? 129 - Math.max(1, r.hops.length) : 256 - Math.max(1, r.hops.length)}` : local ? r.why === 'nogw' ? 'PING: transmit failed. General failure.' : `Reply from ${str(p.ip)}: Destination host unreachable.` : r.heard && r.why === 'noroute' ? `Reply from ${str(r.hops.at(-1).ip)}: Destination host unreachable.` : r.heard && r.why === 'ttl' ? `Reply from ${str(r.hops.at(-1).ip)}: TTL expired in transit.` : 'Request timed out.'
      return `\nPinging ${str(ip)} with 32 bytes of data:\n${(l + '\n').repeat(4)}\nPackets: Sent = 4, Received = ${r.ok ? 4 : 0}, Lost = ${r.ok ? 0 : 4} (${r.ok ? 0 : 100}% loss)\n` }
    return `'${w[0]}' is not recognized as an internal or external command.\nTyp ? voor de commando's van deze pc.\n`
  }
  function run(d, hit, a, no) { // no: hit begon met "no "
    const c = S.dev[d], s = ses[d], x = c.ifs[s.cur], p = c.ospf[s.cur], k = hit.split(' ')
    if (hit === 'enable') { s.mode = 'priv'; return '' } if (hit === 'disable' || hit === 'logout') { s.mode = 'user'; return '' }
    if (hit === 'exit') { s.mode = { if:'config', router:'config', line:'config', config:'priv' }[s.mode] || 'user'; return '' }
    if (hit === 'end') { s.mode = 'priv'; return '' }
    if (hit === 'configure terminal') { s.mode = 'config'; return 'Enter configuration commands, one per line.  End with CNTL/Z.\n' }
    if (k[0] === 'ping') { let src = a[1]; if (typeof src === 'string') src = c.ifs[src]?.ip ?? null; if (k[2] && (src === null || !owns(d, src))) return '% Invalid source address- IP address not on any of our up interfaces\n'; return iosPing(d, a[0], src) }
    if (k[0] === 'traceroute') return `Type escape sequence to abort.\nTracing the route to ${str(a[0])}\n\n${trace(d, a[0])}`
    if (k[0] === 'show') return show(d, k.slice(1).join(' '), a)
    if (k[0] === 'copy' || k[0] === 'write') { S.start[d] = clone(c); return (k[0] === 'copy' ? 'Destination filename [startup-config]? startup-config\n' : '') + 'Building configuration...\n[OK]\n' }
    if (k[0] === 'erase') { S.start[d] = null; return '[OK]\nErase of nvram: complete\n' }
    if (hit === 'reload') { S.dev[d] = S.start[d] ? clone(S.start[d]) : newRouter('Router', Object.keys(c.ifs)); s.mode = 'user'; return 'Proceed with reload? [confirm]\nSystem Bootstrap ... configuratie geladen uit de startup-config.\n' }
    if (hit === 'hostname <word>') { if (!/^[a-z][a-z0-9-]*$/i.test(a[0])) return '% Hostname contains one or more illegal characters.\n'; c.host = a[0]; return '' }
    if (hit === 'interface <if>') { if (!c.ifs[a[0]]) return `%Invalid interface type and number\n! Tip: ${d} heeft ${Object.keys(c.ifs).map(short).join(', ')}.\n`; s.mode = 'if'; s.cur = a[0]; return '' }
    if (hit === 'router ospf <n>') { if (no) { delete c.ospf[a[0]]; return '' } if (!a[0] || a[0] > 65535) return '% Process ID moet tussen 1 en 65535 liggen\n'; c.ospf[a[0]] ??= { rid:null, nets:[], pas:[], act:[], pd:false }; s.mode = 'router'; s.cur = a[0]; return '' }
    if (hit.startsWith('ip route')) { const [net, m, ...r] = a, len = plen(m); if (len < 0 || and(net, m) !== net) return `%Inconsistent address and mask\n${len < 0 && plen(inv(m)) >= 0 ? '! Tip: ip route gebruikt een subnetmasker, geen wildcard.\n' : ''}`
      const T = k.slice(4), ifn = T.includes('<if>') ? r.shift() : null, nh = T.includes('<ip>') ? r.shift() : null, ad = T.includes('<n>') ? r.shift() : 1
      if (no) { const n = c.st.length; c.st = c.st.filter(q => !(q.net === net && q.len === len && (!T.length || q.ifn === ifn && q.nh === nh))); return c.st.length === n ? '%No matching route to delete\n' : '' }
      if (ifn && !c.ifs[ifn]) return '%Invalid interface type and number\n'
      if (nh !== null && Object.values(c.ifs).some(q => q.ip === nh)) return `%Invalid next hop address (it's this router)\n`
      if (ad < 1 || ad > 255) return '% Administratieve afstand moet tussen 1 en 255 liggen\n'
      c.st = c.st.filter(q => !(q.net === net && q.len === len && q.ifn === ifn && q.nh === nh)); c.st.push({ net, len, nh, ifn, ad })
      return ifn && nh === null && !ifn.startsWith('Serial') ? '%Default route without gateway, if not a point-to-point interface, may impact performance\n' : '' }
    if (k[1] === 'domain-lookup') { c.lookup = !no; return '' }
    if (k[0] === 'line') { s.mode = 'line'; s.cur = `${k[1]} ${a.join(' ')}`; c.line[s.cur] ??= []; return '' }
    if (s.mode === 'line') { const t = hit.replace(/<.*/, '').trim(), v = [t, ...a].join(' '); c.line[s.cur] = c.line[s.cur].filter(q => !q.startsWith(t)).concat(v); return '' }
    if (/^(enable|service|banner)/.test(hit)) { const t = hit.replace(/ <.*/, ''), v = t === 'enable secret' ? '5 $1$gesimuleerd' : a[0]; c.extra = c.extra.filter(q => !q.startsWith(t)).concat([t, v].filter(Boolean).join(' ')); return '' }
    if (s.mode === 'if') {
      if (hit === 'shutdown') x.up = no
      else if (k[0] === 'description') x.desc = no ? undefined : a[0]
      else if (k[0] === 'clock') x.clock = no ? undefined : a[0]
      else if (k[0] === 'bandwidth') x.bw = no ? undefined : a[0] || 1
      else if (k[1] === 'ospf') x.cost = no ? undefined : Math.min(65535, a[0] || 1)
      else if (no) { delete x.ip; delete x.len }
      else { const [ip, m] = a, len = plen(m)
        if (len < 1) return `Bad mask 0x${m.toString(16).toUpperCase().padStart(8, '0')} for address ${str(ip)}\n${plen(inv(m)) > 0 ? '! Tip: ip address gebruikt een subnetmasker, geen wildcard.\n' : ''}`
        if (len < 31 && (and(ip, m) === ip || (ip | m) >>> 0 === 0xffffffff)) return `Bad mask /${len} for address ${str(ip)}\n! Tip: dit is het netwerk- of broadcastadres, geen hostadres.\n`
        const o = Object.entries(c.ifs).find(([i, q]) => i !== s.cur && q.ip != null && (inNet(ip, { net:and(q.ip, mask(q.len)), len:q.len }) || inNet(q.ip, { net:and(ip, m), len })))
        if (o) return `% ${str(and(ip, m))} overlaps with ${o[0]}\n`; x.ip = ip; x.len = len }
      return '' }
    if (s.mode === 'router') { const rm = (l, v) => l.filter(q => q !== v)
      if (k[0] === 'router-id') { if (no) p.rid = null; else { if (!a[0]) return '% OSPF: router-id 0.0.0.0 is niet toegestaan\n'; p.rid = a[0] } }
      else if (hit === 'passive-interface default') { p.pd = !no; p.pas = []; p.act = [] }
      else if (k[0] === 'passive-interface') { const i = a[0]; if (!c.ifs[i]) return '%Invalid interface type and number\n'; p.pas = rm(p.pas, i); p.act = rm(p.act, i); if (no && p.pd) p.act.push(i); if (!no && !p.pd) p.pas.push(i) }
      else if (k[0] === 'network') { const [ip, wc, area] = a, n = and(ip, inv(wc))
        if (no) { const l = p.nets.length; p.nets = p.nets.filter(q => !(q.ip === n && q.wc === wc && q.area === area)); return p.nets.length === l ? '% Deze network-regel bestaat niet. Kijk met show running-config.\n' : '' }
        const q = p.nets.find(q => q.ip === n && q.wc === wc); if (q) q.area = area; else p.nets.push({ ip:n, wc, area })
        return wc && plen(wc) > 0 ? `! Tip: ${str(wc)} is een subnetmasker. OSPF leest het als wildcard: gebruik ${str(inv(wc))}.\n` : '' }
      return '' }
    return ''
  }
  // Meldingen die IOS zelf op de console zet: interface- en OSPF-wijzigingen.
  const snap = () => { const o = {}; for (const d of names) if (!isPc(d)) { o[d] = {}; for (const i in S.dev[d].ifs) { const [s, p] = stat(d, i); o[d][i] = s; o[d][i + ' p'] = p } for (const n of nbs(d)) o[d][`Process ${n.pid}, Nbr ${str(n.rid)} on ${n.ifn}`] = 'FULL' } return o }
  const news = (a, b) => { let o = ''; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) o += k.startsWith('Process') ? `%OSPF-5-ADJCHG: ${k} from ${b[k] ? 'LOADING to FULL, Loading Done' : 'FULL to DOWN, Neighbor Down'}\n` : k.endsWith(' p') ? `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${k.slice(0, -2)}, changed state to ${b[k]}\n` : b[k] ? `%LINK-5-CHANGED: Interface ${k}, changed state to ${b[k]}\n` : ''; return o }
  const prompt = d => isPc(d) ? 'C:\\> ' : S.dev[d].host + PROMPT[ses[d].mode]
  const parse = (mode, line) => { const t = tokens(line), r = match(MODES[mode], t, line); if (r.err !== 'bad' || !['if', 'router', 'line'].includes(mode)) return { ...r, mode }
    const g = match(MODES.config, t, line); return g.err === 'bad' ? { ...(g.i > r.i ? g : r), mode } : { ...g, mode:'config' } }
  function execute(d, line, mode, at) { // at: kolom waar het commando op de regel begint, voor het ^-teken
    const [cmd, ...pipe] = mode === 'user' || mode === 'priv' ? line.split('|') : [line], r = parse(mode, cmd), txt = cmd.trim(), isExec = mode === 'user' || mode === 'priv'
    if (r.err === 'amb') return `% Ambiguous command:  "${txt}"\n`
    if (r.err === 'inc') return '% Incomplete command.\n'
    if (r.err) { const tip = !isExec && /^(sh|show|ping|trace|copy|wr)/i.test(txt) ? '! Tip: dit is een EXEC-commando. Zet er do voor, of ga terug met end.\n' : mode === 'user' && match(PRIV, tokens(cmd), cmd).hit ? '! Tip: dit mag pas in privileged EXEC. Typ eerst enable.\n' : isExec && ['config', 'if', 'router'].some(m => match(MODES[m], tokens(cmd), cmd).hit) ? '! Tip: dit is een configuratiecommando. Ga eerst naar de juiste modus (configure terminal).\n' : ''
      if (!tip && isExec && r.i === 0 && tokens(cmd).length === 1) return `${S.dev[d].lookup ? `Translating "${txt}"...domain server (255.255.255.255)\n` : ''}% Unknown command or computer name, or unable to find computer address\n`
      return ' '.repeat(prompt(d).length + at + r.at) + `^\n% Invalid input detected at '^' marker.\n${tip}` }
    if (r.hit === 'do <rest>') return execute(d, r.args[0], 'priv', at + cmd.length - r.args[0].length)
    if (r.mode !== mode) ses[d].mode = r.mode // globaal commando vanuit een submodus
    const no = r.hit.startsWith('no '), out = run(d, no ? r.hit.slice(3) : r.hit, r.args, no)
    return pipe.length && r.hit.startsWith('show') ? filter(out, pipe.join('|')) : out
  }
  function exec(d, line) {
    if (!line.trim()) return ''
    if (isPc(d)) { memo = null; const o = pcExec(d, line); memo = null; return o }
    if (/\?\s*$/.test(line)) return help(d, line.replace(/\?\s*$/, ''))
    if (line.trim()[0] === '!') return ''
    const a = snap(); let out
    try { out = execute(d, line, ses[d].mode, 0) } finally { memo = null }
    const b = snap(); for (const n of names) if (n !== d && a[n]) async[n] += news(a[n], b[n])
    return out + news(a[d], b[d])
  }
  const options = (d, line) => { let mode = ses[d].mode; const m = /^\s*do\s+/i.exec(line); if (m && !['user', 'priv'].includes(mode)) { line = line.slice(m[0].length); mode = 'priv' }
    const t = tokens(line), part = /\S$/.test(line) ? t.pop() : null, modes = ['if', 'router', 'line'].includes(mode) ? [mode, 'config'] : [mode]
    for (const m of modes) { const r = match(MODES[m], t, line), w = r.left && [...new Set(r.left.map(x => x.w[t.length]).filter(w => w && (!part || (w[0] === '<' ? PAR[w][0](part.s) !== null : w.startsWith(part.s.toLowerCase())))))]; if (w?.length || r.hit) return { w, part, cr:r.hit && !part } } return { w:[], part } }
  function help(d, line) { if (isPc(d)) return pcExec(d, '?'); const { w, cr } = options(d, line); return (w.length || cr ? [...w.sort().map(x => '  ' + (PAR[x]?.[1] ?? (UITLEG[x] ? x.padEnd(20) + UITLEG[x] : x))), ...(cr ? ['  <cr>'] : [])].join('\n') : '% Unrecognized command') + '\n' }
  // Tab: vult het laatste woord aan als er maar één mogelijkheid is, anders null.
  const complete = (d, line) => { if (isPc(d)) return null; const { w, part } = options(d, line), l = w.filter(x => x[0] !== '<'); return part && l.length === 1 && l[0] !== part.s ? line.slice(0, line.length - part.s.length) + l[0] + ' ' : null }

  // ---- doelen ----
  const ipOf = x => num(x) ?? S.dev[x].ip
  const same = (r, g) => { const n = cidr(g.net); return r.net === n.net && r.len === n.len && (!g.code || r.code === g.code) && (!g.ad || r.ad === g.ad) && (!g.via || r.nh.some(h => h.ip === num(g.via))) && (!g.only || r.nh.length === 1) }
  const GOAL = {
    ping:g => ping(g.from, ipOf(g.to)).ok,
    path:g => { const r = ping(g.from, ipOf(g.to)); return r.ok && g.via.every(d => r.hops.some(h => h.d === d)) && !(g.not || []).some(d => r.hops.some(h => h.d === d)) },
    route:g => rib(g.on).some(r => r.code !== 'C' && r.code !== 'L' && same(r, g)), noroute:g => !rib(g.on).some(r => same(r, g)),
    neighbor:g => nbs(g.a).some(n => n.d === g.b && n.state.startsWith('FULL')),
    if:g => { const i = full(g.if), x = S.dev[g.on].ifs[i], n = cidr(g.ip); return operUp(g.on, i) && x.ip === n.ip && x.len === n.len },
    passive:g => Object.values(calc().o.nodes).some(n => n.d === g.on && n.act.some(a => a.ifn === full(g.if) && a.passive)),
    rid:g => Object.values(S.dev[g.on].ospf).some(p => p.rid === num(g.id)), host:g => S.dev[g.on].host === g.name,
    maxstatic:g => S.dev[g.on].st.length <= g.n && (g.n === 0 || S.dev[g.on].st.length > 0),
    pc:g => { const n = cidr(g.ip), p = S.dev[g.on]; return p.ip === n.ip && p.len === n.len && p.gw === num(g.gw) },
    saved:g => (g.on ? [g.on] : names.filter(d => !isPc(d))).every(d => S.start[d] && running(S.start[d]) === running(S.dev[d])),
  }
  // down:'R1 g0/1' rekent het doel uit op een kopie waarin die interface uit staat.
  const goal = g => { if (!g.down) return GOAL[g.t](g); const s = makeSim(lab, state()), [d, i] = g.down.split(' '); s.S.dev[d].ifs[full(i)].up = false; return s.goal({ ...g, down:undefined }) }
  const state = () => clone(S)

  for (const d of names) { const x = lab.devices[d]
    if (x.pc) { const n = cidr(x.pc[0]); S.dev[d] = { ip:n.ip, len:n.len, gw:x.pc[1] ? num(x.pc[1]) : null } } else S.dev[d] = newRouter('Router', x.ifs) }
  const boot = [], play = (d, cmds) => cmds.map(l => [l, exec(d, l)]).filter(([, o]) => /^\s*\^|^%(?!LINK|LINEPROTO|OSPF-5|Default route)|^Bad mask|^Gebruik|not recognized/m.test(o)).map(([l, o]) => `${d}: "${l}" geeft ${o.trim()}`)
  if (saved?.dev && names.every(d => saved.dev[d])) Object.assign(S, clone(saved))
  else for (const d of names) if (lab.devices[d].start) { boot.push(...play(d, ['enable', 'configure terminal', ...lab.devices[d].start])); S.start[d] = clone(S.dev[d]) }
  memo = null; for (const d of names) { ses[d] = { mode:'user', cur:null }; async[d] = '' }
  return { S, names, isPc, exec, prompt, help, complete, goal, state, rib, nbs, walk, ping, play, boot, stat, async, linkUp:s => segs[s].every(e => operUp(e.d, e.i)) }
}
const goalText = g => g.text || ({
  ping:() => `Ping van ${g.from} naar ${g.to} lukt${g.down ? `, ook als ${g.down} uitvalt` : ''}`, path:() => `Verkeer van ${g.from} naar ${g.to} loopt via ${g.via.join(' en ')}${g.down ? ` als ${g.down} uitvalt` : ''}`,
  route:() => `${g.on} heeft een ${{ S:'statische route', O:'OSPF-route' }[g.code] || 'route'} naar ${g.net}${g.via ? ' via ' + g.via : ''}`, noroute:() => `${g.on} heeft geen route naar ${g.net}${g.via ? ' via ' + g.via : ''}`,
  neighbor:() => `${g.a} en ${g.b} zijn OSPF-buren (FULL)`, if:() => `${g.on} ${g.if.toUpperCase()} is up/up met ${g.ip}`, passive:() => `${g.on} ${g.if.toUpperCase()} doet mee aan OSPF maar is passive`,
  rid:() => `${g.on} heeft router-id ${g.id}`, host:() => `De hostname is ${g.name}`, maxstatic:() => `${g.on} gebruikt ${g.n ? `hoogstens ${g.n} statische route${g.n > 1 ? 's' : ''}` : 'geen statische routes'}`,
  pc:() => `${g.on} heeft de instellingen uit de adrestabel`, saved:() => g.on ? `De configuratie van ${g.on} is bewaard` : 'De configuratie is op elke router bewaard',
}[g.t] || (() => 'onbekend doel ' + g.t))()

// ---- tekening en scherm ----
const css = `.ios table{margin:0;font-size:.9rem;font-variant-numeric:tabular-nums}.ios th,.ios td{padding:5px 12px}
.topo{overflow:auto;border:1px solid var(--line);border-radius:10px;background:var(--card)}.topo svg{display:block;width:100%;min-width:min(var(--mw),620px);max-width:var(--mw);height:auto;margin:auto}.topo text{fill:var(--ink);font:13px "Segoe UI",system-ui,sans-serif;paint-order:stroke;stroke:var(--card);stroke-width:4px;stroke-linejoin:round}.topo .nm{font-weight:700;font-size:15px;stroke:none}.topo .nt{fill:var(--soft);font-size:12.5px}
.topo line{stroke:var(--ok);stroke-width:3}.topo line.off{stroke:var(--bad);stroke-dasharray:7 6}.topo .nd{fill:var(--tint);stroke:var(--acc);stroke-width:2}.topo .on .nd{stroke-width:4}.topo g[data-d]{cursor:pointer}
.goals{list-style:none;padding:0;margin:0 0 18px;font-size:.92rem;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));column-gap:22px}.goals li{display:grid;grid-template-columns:24px 1fr;gap:6px;padding:7px 0;border-top:1px solid var(--line)}.goals i{font-style:normal;font-weight:700;color:var(--soft)}.goals .ok i{color:var(--ok)}.goals .ok{color:var(--soft)}
.tabs{display:flex;flex-wrap:wrap;gap:6px}.tabs button{border-radius:8px 8px 0 0;border-bottom:0;padding:6px 16px}.tabs [aria-selected=true]{background:#0d1513;color:#d9e6e1;border-color:var(--acc);box-shadow:inset 0 3px 0 var(--acc)}.ios .term{margin:0;border-top-left-radius:0}.ios .term pre{white-space:pre;overflow:auto;overflow-wrap:normal;height:400px;max-height:60vh;font-variant-ligatures:none}.ios .term .tip{color:#f0c987;white-space:pre-wrap}.ios .term label{gap:0}.ios .term input{padding-left:0}
.zq{display:grid;grid-template-columns:minmax(0,1fr) 120px auto;gap:10px;align-items:end;margin:10px 0}.zq label{font-size:.92rem}.zwarn{border-color:var(--n)}
@media(max-width:860px){.ios .term pre{height:320px}.zq{grid-template-columns:minmax(0,1fr) 110px}.zq button{grid-column:1/-1;justify-self:start}}`
const style = () => { if (document.getElementById('css-net')) return; const s = document.createElement('style'); s.id = 'css-net'; s.textContent = css; document.head.append(s) }
const DX = 200, DY = 130, MX = 60, MY = 46
function topo(lab, sim, cur) {
  const e = LAB.e, P = Object.fromEntries(Object.entries(lab.pos).map(([d, [x, y]]) => [d, [MX + x * DX, MY + y * DY]])), xs = Object.values(P), W = Math.max(...xs.map(p => p[0])) + MX, H = Math.max(...xs.map(p => p[1])) + MY
  const planned = (d, i) => lab.plan.find(r => r[0] === d && (r[1] || '') === (i || ''))?.[2], label = (x, y, t, c, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${e(t)}</text>`, desc = []
  const lines = lab.links.map((l, n) => { const [a, b] = l.map(x => x.split(' ')), [x1, y1] = P[a[0]], [x2, y2] = P[b[0]], L = Math.hypot(x2 - x1, y2 - y1), [ux, uy] = [(x2 - x1) / L, (y2 - y1) / L], flat = Math.abs(ux) > .9, diag = !flat && Math.abs(ux) > .2, up = sim.linkUp(n)
    const c = planned(a[0], a[1]) || planned(b[0], b[1]), net = c ? (q => str(q.net) + '/' + q.len)(cidr(c)) : ''; desc.push(`${a.join(' ')} met ${b.join(' ')}${net ? ', netwerk ' + net : ''}, link ${up ? 'actief' : 'niet actief'}`)
    // Schuine lijn: netwerk aan de buitenkant, interfaces bovenaan aan de binnenkant.
    const side = uy * (W / 2 - (x1 + x2) / 2) - ux * (H / 2 - (y1 + y2) / 2) > 0 ? 1 : -1, nx = uy * side, ny = -ux * side, beside = (x, y, t, c, k) => label(x + nx * k * 11, y + ny * k * 11 + 5, t, c, nx * k > 0 ? 'start' : 'end')
    const near = ([d, i], x, y, s) => { const p = planned(d, i), t = [i?.toUpperCase(), p && '.' + p.split('/')[0].split('.')[3]].filter(Boolean).join(' '); return diag ? beside(x + s * ux * 46, y + s * uy * 46, t, 'if', y > H / 2 ? -1 : 1) : flat ? label(x + s * 38, y - 9, t, 'if', s * ux > 0 ? 'start' : 'end') : label(x + 9, y + s * uy * 38 + 5, t, 'if', 'start') }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${up ? '' : 'off'}"/>${near(a, x1, y1, 1)}${near(b, x2, y2, -1)}${diag ? beside(mx, my, net, 'nt', -1) : flat ? label(mx, my + 20, net, 'nt') : label(mx + 9, my + 5, net, 'nt', 'start')}` }).join('')
  const nodes = Object.entries(P).map(([d, [x, y]]) => `<g data-d="${e(d)}" class="${d === cur ? 'on' : ''}">${sim.isPc(d) ? `<rect class="nd" x="${x - 34}" y="${y - 18}" width="68" height="36" rx="5"/>` : `<rect class="nd" x="${x - 32}" y="${y - 22}" width="64" height="44" rx="22"/>`}${label(x, y + 5, d, 'nm')}</g>`).join('')
  return `<svg viewBox="0 0 ${W} ${H}" style="--mw:${W * 1.15 | 0}px" role="img" aria-label="${e('Topologie. ' + desc.join('. '))}">${lines}${nodes}</svg>`
}
LABS.ios = {
  verify(lab) {
    const bad = [], s = makeSim(lab); bad.push(...s.boot.map(x => 'startconfig: ' + x)); if (!lab.plan || !lab.pos || !lab.solution) return ['plan, pos of solution ontbreekt']
    if (lab.goals.every(g => s.goal(g))) bad.push('alle doelen lukken al bij de start')
    for (const [d, c] of Object.entries(lab.solution)) bad.push(...s.play(d, c).map(x => 'oplossing: ' + x))
    return [...bad, ...lab.goals.filter(g => !s.goal(g)).map(g => 'oplossing haalt niet: ' + goalText(g)), ...makeSim(lab, s.state()).S.dev ? [] : ['bewaren faalt']]
  },
  render(el, lab, api) {
    style(); const { e } = LAB; let sim = makeSim(lab, api.draft), cur = sim.names[0], won = false
    const log = {}, hist = {}, pos = {}; const fresh = () => sim.names.forEach(d => { log[d] = [['tip', sim.isPc(d) ? `! ${d}: typ ? voor de commando's.\n` : `! Console van ${d}. Typ ? voor hulp, Tab vult aan, pijltje omhoog herhaalt.\n`]]; hist[d] ??= []; pos[d] = hist[d].length }); fresh()
    el.innerHTML = `<div class="ios"><div class="topo" tabindex="0" role="group" aria-label="Topologie"></div><p class="sub" style="margin:.4rem 0 0;font-size:.88rem">Volle groene lijn: link actief. Rode streepjeslijn: link niet actief. Achter de interface staat het laatste getal van het adres.</p>
      <h3 id="ghead" aria-live="polite"></h3><ul class="goals"></ul>
      <div class="tabs" role="tablist" aria-label="Toestellen">${sim.names.map((d, i) => `<button type="button" role="tab" id="tab-${e(d)}" data-tab="${e(d)}" aria-controls="ios-term">${e(d)}</button>`).join('')}</div>
      <div class="term" id="ios-term" role="tabpanel"><pre tabindex="0" role="log" aria-live="polite" aria-label="Uitvoer van de console"></pre><form><label><span class="ps"></span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"></label></form></div>
      <div id="won" aria-live="polite"></div><div class="row"><button id="reset">Begin opnieuw</button></div><div class="row" id="help"></div><h3>Adrestabel</h3><table><thead><tr><th>Toestel</th><th>Interface</th><th>Adres</th><th>Gateway</th></tr></thead><tbody>${lab.plan.map(r => `<tr><td>${e(r[0])}</td><td>${e((r[1] || 'netwerkkaart').replace(/^[a-z]/, c => c.toUpperCase()))}</td><td>${e(r[2])}</td><td>${e(r[3] || '')}</td></tr>`).join('')}</tbody></table></div>`
    const q = s => el.querySelector(s), out = q('.term pre'), inp = q('.term input')
    const flush = () => sim.names.forEach(d => { if (sim.async[d]) { log[d].push(['', sim.async[d]]); sim.async[d] = '' } })
    const line = ([c, t]) => t.split(/(?<=\n)/).map(x => `<span class="${c || (x[0] === '!' && /^! Tip/.test(x) ? 'tip' : /^%|^\s*\^/.test(x) && !/^%(LINK|LINEPROTO|OSPF)/.test(x) ? 'serr' : '')}">${e(x)}</span>`).join('')
    const goals = () => { const ok = lab.goals.map(g => sim.goal(g)), n = ok.filter(Boolean).length, all = n === ok.length
      const h = `Doelen: ${n} van ${ok.length}`; if (q('#ghead').textContent !== h) q('#ghead').textContent = h
      q('.goals').innerHTML = lab.goals.map((g, i) => `<li class="${ok[i] ? 'ok' : ''}"><i aria-hidden="true">${ok[i] ? '✓' : '○'}</i><span>${e(goalText(g))}<span class="sr">${ok[i] ? ', gelukt' : ', nog niet'}</span></span></li>`).join('')
      if (all && !won) { q('#won').innerHTML = `<div class="res good"><h3>Alle doelen gehaald</h3>${lab.why || ''}</div>`; api.done() } if (!all) q('#won').innerHTML = ''; won = all }
    const draw = () => { q('.topo').innerHTML = topo(lab, sim, cur); q('.topo').querySelectorAll('[data-d]').forEach(g => g.onclick = () => pick(g.dataset.d, true)) }
    const paint = () => { out.innerHTML = log[cur].map(line).join(''); q('.ps').textContent = sim.prompt(cur); inp.setAttribute('aria-label', 'Commando voor ' + cur); out.scrollTop = out.scrollHeight }
    const pick = (d, focus) => { cur = d; el.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === d; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1 }); q('#ios-term').setAttribute('aria-labelledby', 'tab-' + d); inp.value = ''; draw(); paint(); if (focus && window.matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll:true }) }
    const run = c => { log[cur].push(['cmd', sim.prompt(cur) + c + '\n'], ['', sim.exec(cur, c)]); if (log[cur].length > 400) log[cur].splice(0, 100); if (c.trim() && hist[cur].at(-1) !== c) hist[cur].push(c); pos[cur] = hist[cur].length; flush() }
    const after = () => { api.save(sim.state()); draw(); paint(); goals() }
    el.querySelectorAll('[data-tab]').forEach((b, i, all) => { b.onclick = () => pick(b.dataset.tab, true); b.onkeydown = k => { const n = { ArrowRight:i + 1, ArrowLeft:i - 1, Home:0, End:all.length - 1 }[k.key]; if (n === undefined) return; k.preventDefault(); const t = all[(n + all.length) % all.length]; pick(t.dataset.tab); t.focus() } })
    q('.term form').onsubmit = ev => { ev.preventDefault(); const c = inp.value; inp.value = ''; run(c); after() }
    let free = false // na Escape verlaat Tab het veld
    inp.onkeydown = k => {
      if (k.key === 'Escape') { free = true; return }
      if (k.key === 'ArrowUp' || k.key === 'ArrowDown') { k.preventDefault(); pos[cur] = Math.max(0, Math.min(hist[cur].length, pos[cur] + (k.key === 'ArrowUp' ? -1 : 1))); inp.value = hist[cur][pos[cur]] || '' }
      else if (k.key === '?' && !sim.isPc(cur)) { k.preventDefault(); log[cur].push(['cmd', sim.prompt(cur) + inp.value + '?\n'], ['', sim.help(cur, inp.value)]); paint() }
      else if (k.key === 'Tab' && !k.shiftKey && !free) { const c = sim.complete(cur, inp.value); if (c) { k.preventDefault(); inp.value = c } }
      else if (k.key.toLowerCase() === 'z' && k.ctrlKey && /\(config/.test(sim.prompt(cur))) { k.preventDefault(); inp.value = ''; run('end'); after() }
      free = false }
    inp.onpaste = ev => { const t = ev.clipboardData.getData('text'); if (!/\n/.test(t.trim())) return; ev.preventDefault(); t.trim().split(/\r?\n/).forEach(run); after() }
    out.onclick = () => { if (!String(getSelection())) inp.focus({ preventScroll:true }) }
    q('#reset').onclick = () => { if (confirm('Alle configuratie wissen en opnieuw beginnen?')) { sim = makeSim(lab); fresh(); api.save(null); goals(); pick(cur) } }
    LAB.help(q('#help'), lab, Object.entries(lab.solution).map(([d, c]) => `<h3>${e(d)}</h3><pre>${e(c.join('\n'))}</pre>`).join('')); pick(cur); goals()
  }
}

// ---- zone files ----
const dur = s => /^(\d+[smhdw]?)+$/i.test(s) ? [...s.toLowerCase().matchAll(/(\d+)([smhdw]?)/g)].reduce((a, [, n, u]) => a + n * ({ m:60, h:3600, d:86400, w:604800 }[u] || 1), 0) : null
const v6 = s => { try { return s.includes(':') ? new URL(`http://[${s}]/`).hostname.slice(1, -1) : null } catch { return null } }
const NAAM = { CNAME:0, NS:0, PTR:0, MX:1 }
function parseZone(src, origin) {
  const errs = [], warns = [], recs = [], root = origin; let ttl = null, last = null, cur = null, depth = 0, open = 0; const rows = []
  src.replace(/\r/g, '').split('\n').forEach((raw, i) => {
    for (const m of raw.matchAll(/"((?:[^"\\]|\\.)*)"|;.*$|[()]|[^\s();"]+|"/g)) { const t = m[0]
      if (t[0] === ';') break
      if (t === '(') { depth++; open = i + 1 } else if (t === ')') { if (--depth < 0) { errs.push([i + 1, 'Er staat een ) zonder bijbehorende (.']); depth = 0 } }
      else if (t === '"') errs.push([i + 1, 'Een aanhalingsteken wordt niet gesloten.'])
      else (cur ??= { n:i + 1, lead:/^\s/.test(raw), t:[] }).t.push(m[1] !== undefined ? { s:m[1], q:true } : { s:t }) }
    if (!depth && cur) { rows.push(cur); cur = null } })
  if (depth) { errs.push([open, 'Het haakje ( wordt niet gesloten. Alles erna hoort nu bij dit record.']); if (cur) rows.push(cur) }
  const bare = origin.slice(0, -1), arpa = bare.endsWith('.arpa')
  const fq = (s, n, data) => { if (s === '@') return origin; const l = s.toLowerCase(); if (!/^(\.|[a-z0-9_*-]+(\.[a-z0-9_*-]+)*\.?)$/.test(l)) { errs.push([n, `"${s}" is geen geldige naam.`]); return l }
    if (l.endsWith('.')) return l; const f = `${l}.${origin}`
    if (data && num(s) !== null) return f
    if (l === bare || l.endsWith('.' + bare) || data && (l.includes('.') || arpa)) warns.push([n, `Punt vergeten? "${s}" eindigt niet op een punt, dus de zone komt erachter: ${f}`]); return f }
  for (const { n, lead, t } of rows) { const bad = m => errs.push([n, m]), w = t.map(x => x.s)
    if (w[0][0] === '$') { if (w[0].toUpperCase() === '$TTL') { ttl = dur(w[1] ?? ''); if (ttl === null) bad('$TTL verwacht een aantal seconden, bv. $TTL 3600.') } else if (w[0].toUpperCase() === '$ORIGIN') { if (!w[1]?.endsWith('.')) bad('$ORIGIN moet eindigen op een punt.'); else origin = w[1].toLowerCase() } else bad(`Onbekende instructie ${w[0]}.`); continue }
    let name, own = null, type
    if (lead) { name = last; if (w[0] === '@' || /^IN$/i.test(w[1] || '') && dur(w[0]) === null) { bad('Deze regel begint met een spatie. Dan geldt de naam van het vorige record. Zet de naam helemaal vooraan.'); continue } if (!name) { bad('Deze regel begint met een spatie, maar er is nog geen vorige naam.'); continue } }
    else { if (/^IN$/i.test(w[0])) { bad('De naam ontbreekt vooraan. Gebruik @ voor de zone zelf.'); continue } name = last = fq(w.shift(), n); t.shift() }
    while (w.length) { if (dur(w[0]) !== null) own = dur(w[0]); else if (!/^IN$/i.test(w[0])) break; w.shift(); t.shift() }
    type = (w.shift() || '').toUpperCase(); t.shift(); const need = k => w.length === k || (bad(`${type} verwacht ${k} ${k === 1 ? 'waarde' : 'waarden'}, hier staan er ${w.length}.`), false)
    if (name !== root && !name.endsWith('.' + root)) { bad(`${name} ligt buiten de zone ${root}`); continue }
    let data
    if (type === 'A') { if (!need(1)) continue; if (num(w[0]) === null) { bad(`"${w[0]}" is geen geldig IPv4-adres. BIND laadt dan de hele zone niet.`); continue } data = str(num(w[0])) }
    else if (type === 'AAAA') { if (!need(1)) continue; data = v6(w[0]); if (!data) { bad(`"${w[0]}" is geen geldig IPv6-adres.`); continue } }
    else if (type in NAAM) { const k = NAAM[type]; if (!need(k + 1)) { if (type === 'MX') bad('Een MX-record heeft een prioriteit en een naam: @ IN MX 10 mail'); continue }
      if (k && !/^\d+$/.test(w[0])) { bad(`"${w[0]}" is geen prioriteit. Schrijf bv. MX 10 mail`); continue }
      if (num(w[k].replace(/\.$/, '')) !== null) { bad(`${type} wijst naar een naam, nooit naar een IP-adres. Maak een A-record en verwijs naar die naam.`); continue } data = (k ? +w[0] + ' ' : '') + fq(w[k], n, true) }
    else if (type === 'TXT') { if (!w.length) { bad('TXT verwacht tekst tussen aanhalingstekens.'); continue } if (t.some(x => !x.q) && w.length > 1) warns.push([n, 'Zet de tekst van een TXT-record tussen aanhalingstekens, anders worden het losse stukken.']); data = w.join('') }
    else if (type === 'SOA') { if (w.length !== 7) { bad(`SOA verwacht 7 waarden (name server, mailadres, serial, refresh, retry, expire, negative TTL), hier staan er ${w.length}.`); continue }
      if (!/^\d+$/.test(w[2]) || +w[2] > 4294967295) { bad(`Serial "${w[2]}" moet een getal van hoogstens 4294967295 zijn.`); continue } if (w.slice(3).some(x => dur(x) === null)) { bad('Refresh, retry, expire en negative TTL zijn getallen.'); continue }
      if (w[1].includes('@')) { bad('In het SOA-record schrijf je het mailadres met een punt in plaats van @.'); continue } data = [fq(w[0], n, true), fq(w[1], n, true), +w[2], ...w.slice(3).map(dur)].join(' ') }
    else { bad(type ? `Recordtype "${type}" is onbekend of zit niet in deze oefening.` : 'Het recordtype ontbreekt.'); continue }
    if (own === null && ttl === null && type !== 'SOA') bad('Geen TTL bekend. Begin de zone met $TTL.')
    recs.push({ n, name, ttl:own ?? ttl ?? 0, type, data }) }
  const at = (name, ...ty) => recs.filter(r => r.name === name && ty.includes(r.type)), soa = recs.filter(r => r.type === 'SOA')
  if (soa.length !== 1 || soa[0].name !== root) errs.push([soa[1]?.n ?? 1, soa.length > 1 ? 'Een zone heeft precies één SOA-record.' : 'Het SOA-record van de zone (@) ontbreekt.']); else if (recs[0] !== soa[0]) errs.push([soa[0].n, 'Het SOA-record moet het eerste record zijn.'])
  if (!at(root, 'NS').length) errs.push([1, 'De zone heeft geen NS-record.'])
  for (const r of recs.filter(r => r.type === 'CNAME')) { const o = recs.filter(x => x.name === r.name && x !== r); if (o.length) errs.push([r.n, `${r.name} heeft een CNAME en ook ${o.map(x => x.type).join(', ')}. Naast een CNAME mag niets anders staan.`]) }
  for (const r of recs.filter(r => r.type === 'NS' || r.type === 'MX')) { const h = r.data.split(' ').at(-1); if (h.endsWith('.' + root) && !at(h, 'A', 'AAAA').length) errs.push([r.n, `${r.type} wijst naar ${h}, maar die naam heeft geen ${at(h, 'CNAME').length ? 'eigen adres (een alias mag hier niet)' : 'A-record'}.`]) }
  return { origin:root, recs, errs:errs.sort((a, b) => a[0] - b[0]), warns, serial:soa[0] ? +soa[0].data.split(' ')[2] : null }
}
function query(z, name, type) {
  if (z.errs.length) return { status:'SERVFAIL', ans:[] }; let n = name.toLowerCase().replace(/\.?$/, '.'); const ans = []
  for (let i = 0; i < 9; i++) {
    if (n !== z.origin && !n.endsWith('.' + z.origin)) return { status:ans.length ? 'NOERROR' : 'REFUSED', ans }
    const h = z.recs.filter(r => r.name === n), m = h.filter(r => r.type === type); ans.push(...m); if (m.length) return { status:'NOERROR', ans }
    const c = h.find(r => r.type === 'CNAME'); if (!c) return { status:h.length || z.recs.some(r => r.name.endsWith('.' + n)) ? 'NOERROR' : 'NXDOMAIN', ans }; ans.push(c); n = c.data }
  return { status:'SERVFAIL', ans:[] }
}
const Z = { // elk doel geeft '' als het lukt, anders wat er nu uitkomt
  q:(z, g) => { const r = query(z, g.name, g.type), d = r.ans.filter(x => x.type === g.type).map(x => x.data).sort(), w = [].concat(g.data).sort(); return d.join() === w.join() ? '' : `${g.type} van ${g.name} geeft nu: ${d.join(', ') || (r.ans.length ? 'een alias naar ' + r.ans.at(-1).data : r.status === 'NOERROR' ? 'geen antwoord van dit type' : r.status)}` },
  serial:(z, g) => z.serial > g.gt ? '' : `De serial is nu ${z.serial ?? 'onbekend'} en moet hoger zijn dan ${g.gt}.`,
  ttl:(z, g) => { const r = z.recs.filter(r => r.name === g.name && r.type === g.type); return r.length && r.every(x => x.ttl === g.ttl) ? '' : `TTL is nu ${r[0]?.ttl ?? 'onbekend'}` },
}
const zText = g => g.text || (g.t === 'serial' ? 'Secondary servers nemen de wijziging over' : g.t === 'ttl' ? `TTL van ${g.name} (${g.type}) is ${g.ttl}` : `${g.name} ${g.type} geeft ${[].concat(g.data).join(' en ')}`)
const gradeZone = (lab, src) => { const z = parseZone(src, lab.origin); return { z, rows:[{ ok:!z.errs.length, name:'De zone laadt zonder fouten', info:z.errs.map(([n, m]) => `Regel ${n}: ${m}`).join('\n') }, ...(z.errs.length ? [] : lab.goals.map(g => { const m = Z[g.t](z, g); return { ok:!m, name:zText(g), info:m } }))] } }
LABS.zone = {
  verify(lab) { const s = gradeZone(lab, lab.solution); return [...s.rows.filter(r => !r.ok).map(r => `oplossing faalt "${r.name}": ${r.info}`), ...s.z.warns.map(w => 'oplossing geeft waarschuwing: ' + w[1]), ...gradeZone(lab, lab.starter || '').rows.every(r => r.ok) ? ['startzone slaagt al'] : []] },
  render(el, lab, api) {
    style(); const { e } = LAB, begin = lab.starter || ''
    el.innerHTML = `${LAB.area('src', api.draft ?? begin, `db.${lab.origin.slice(0, -1)} (@ is ${lab.origin})`, 18)}<div class="row"><button class="main" id="test">Controleer de zone</button><button id="reset">Begin opnieuw</button></div><p class="sub">Ctrl+Enter controleert. De naam van een record staat helemaal vooraan op de regel.</p><div id="out" aria-live="polite"></div>
      <h3>Bevraag je name server</h3><form class="zq"><label>Naam <input type="text" name="n" value="${e(lab.ask || lab.origin)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>Type <select name="t">${['A', 'AAAA', 'CNAME', 'MX', 'NS', 'PTR', 'SOA', 'TXT'].map(t => `<option>${t}</option>`).join('')}</select></label><button>Vraag op</button></form><pre id="ans" aria-live="polite" hidden></pre><div class="row" id="help"></div>`
    const q = s => el.querySelector(s), t = q('#src')
    const test = () => { const { z, rows } = gradeZone(lab, t.value), n = rows.filter(r => r.ok).length, total = lab.goals.length + 1, all = n === total
      q('#out').innerHTML = LAB.list(rows, `${n} van ${total} controles geslaagd`) + (z.warns.length ? `<div class="res zwarn"><h3>Let op</h3><ul>${z.warns.map(([l, m]) => `<li>Regel ${l}: ${e(m)}</li>`).join('')}</ul></div>` : '') + (all ? lab.why || '' : ''); if (all) api.done() }
    t.oninput = () => api.save(t.value); t.onkeydown = k => { if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) { k.preventDefault(); test() } }; q('#test').onclick = test
    q('#reset').onclick = () => { if (confirm('Je zone wissen en opnieuw beginnen?')) { t.value = begin; api.save(null); q('#out').innerHTML = '' } }
    q('.zq').onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target), n = f.get('n').trim(); if (!n) return; const r = query(parseZone(t.value, lab.origin), n, f.get('t')); q('#ans').hidden = false
      q('#ans').textContent = `;; status: ${r.status}, ANSWER: ${r.ans.length}\n` + r.ans.map(x => `${x.name.padEnd(28)} ${String(x.ttl).padEnd(7)} IN  ${x.type.padEnd(6)} ${x.type === 'TXT' ? `"${x.data}"` : x.data}`).join('\n') + (r.status === 'SERVFAIL' ? '\nDe server kan de zone niet laden. Kijk naar de fouten bij Controleer de zone.' : r.status === 'NOERROR' && !r.ans.length ? '\nDe naam bestaat, maar heeft geen record van dit type.' : r.status === 'REFUSED' ? '\nDeze server kent alleen zijn eigen zone.' : '') }
    LAB.help(q('#help'), lab, `<pre>${e(lab.solution)}</pre>`)
  }
}

// ---- generatoren ----
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)], c = s => `<code>${s}</code>`
const tab = (h, rows) => `<table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const priv = () => pick([[10, R(0, 254), R(0, 254)], [172, R(16, 31), R(0, 254)], [192, 168, R(0, 254)]]).join('.')
GENS.subnet = () => { const len = R(25, 30), b = 2 ** (32 - len), base = priv(), h = R(0, 256 / b - 1) * b + R(1, b - 2), n = h - h % b
  return { q:`<p>Een pc heeft adres ${c(`${base}.${h}/${len}`)}. Geef het netwerkadres, het broadcastadres en het aantal bruikbare hosts.</p>`, fields:[{ label:'Netwerkadres', answer:`${base}.${n}` }, { label:'Broadcastadres', answer:`${base}.${n + b - 1}` }, { label:'Bruikbare hosts', answer:b - 2 }],
    steps:[`/${len} is masker ${c(str(mask(len)))}. Blokgrootte: 256 - ${256 - b} = ${b}.`, `Blokken beginnen op veelvouden van ${b}. ${h} valt in het blok van ${n}, dus netwerk ${c(`${base}.${n}`)}.`, `Het volgende blok begint op ${n + b}. Eén ervoor is de broadcast: ${c(`${base}.${n + b - 1}`)}.`, `Hosts: ${b} adressen min netwerk en broadcast = ${b - 2}.`] } }
GENS.wildcard = () => { const len = pick([16, 24, 25, 26, 27, 28, 29, 30]), base = len === 16 ? `172.${R(16, 31)}` : priv(), ip = len === 16 ? num(`${base}.${R(0, 254)}.${R(1, 254)}`) : (() => { const b = 2 ** (32 - len); return num(`${base}.${R(0, 256 / b - 1) * b + R(1, b - 2)}`) })(), m = mask(len), o = len === 16 ? 3 : 4, last = +str(m).split('.')[3]
  return { q:`<p>Een routerinterface heeft ${c(`ip address ${str(ip)} ${str(m)}`)}. Vul de OSPF-regel in: ${c('network &lt;netwerkadres&gt; &lt;wildcard&gt; area 0')}.</p>`, fields:[{ label:'Netwerkadres', answer:str(and(ip, m)) }, { label:'Wildcard', answer:str(inv(m)) }],
    steps:[`Wildcard = 255.255.255.255 - ${str(m)} = ${c(str(inv(m)))}.`, o === 3 || last === 0 ? `Het masker stopt op een punt: zet de hostbytes op 0. Netwerk ${c(str(and(ip, m)))}.` : `Blokgrootte ${256 - last}. ${ip & 255} valt in het blok van ${ip & last}. Netwerk ${c(str(and(ip, m)))}.`, `Volledig: ${c(`network ${str(and(ip, m))} ${str(inv(m))} area 0`)}`] } }
GENS.lpm = () => { const a = R(1, 200), b = R(1, 250), len = pick([25, 26, 27]), size = 2 ** (32 - len), blk = R(0, 256 / size - 1) * size, hop = LAB_mix([1, 2, 3, 4]).map(x => `10.0.${x}.2`)
  const t = [['S*', 0, 0, '[1/0]'], ['O', num(`10.${a}.0.0`), 16, `[110/${R(2, 30)}]`], ['S', num(`10.${a}.${b}.0`), 24, '[1/0]'], ['O', num(`10.${a}.${b}.${blk}`), len, `[110/${R(2, 30)}]`]].map(([k, net, l, m], i) => ({ k, net, len:l, m, hop:hop[i] }))
  const out = R(0, 256 / size - 2) * size, dst = pick([() => num(`10.${a}.${b}.${blk + R(1, size - 2)}`), () => num(`10.${a}.${b}.${(out >= blk ? out + size : out) + R(1, size - 2)}`), () => num(`10.${a}.${(b + R(1, 5)) % 256}.${R(1, 254)}`), () => num(`10.${a + R(1, 50)}.${b}.${R(1, 254)}`)])(), w = t.filter(r => inNet(dst, r)).sort((x, y) => y.len - x.len)[0], p = r => `${str(r.net)}/${r.len}`
  return { q:`<p>Een router heeft deze routes:</p>${tab(['Code', 'Netwerk', '[AD/metric]', 'Next hop'], [...t].sort((x, y) => x.net - y.net || x.len - y.len).map(r => [r.k, c(p(r)), r.m, c(r.hop)]))}<p>Er komt een pakket aan voor ${c(str(dst))}. Welke prefixlengte wint, en naar welke next hop gaat het?</p>`, fields:[{ label:'Prefixlengte (bv. /24)', answer:'/' + w.len, accept:[w.len] }, { label:'Next hop', answer:w.hop }],
    steps:[...t.map(r => `${c(p(r))} loopt van ${str(r.net)} tot ${str((r.net | inv(mask(r.len))) >>> 0)}: ${inNet(dst, r) ? 'past' : 'past niet'}.`), `De langste passende prefix is /${w.len}, dus next hop ${c(w.hop)}. De AD speelt hier geen rol: die telt enkel tussen routes naar exact hetzelfde netwerk.`] } }
GENS.ospfkost = () => { const sp = [[1000, 1], [100, 1], [50, 2], [20, 5], [10, 10], [5, 20], [2, 50]], path = v => [...v, 'R4'].map((r, i) => ({ r, s:i === v.length ? sp[0] : pick(sp) })), sum = x => x.reduce((a, y) => a + y.s[1], 0); let A, B; do { A = path(['R1', 'R2']); B = path(['R1', 'R3']) } while (sum(A) === sum(B))
  const via = sum(A) < sum(B) ? 'R2' : 'R3', row = (n, p) => p.map((x, i) => [i ? '' : n, `${x.r} naar ${p[i + 1]?.r ?? 'het LAN'}`, `${x.s[0]} Mbps`]), sm = (n, p) => `Via ${n}: ${p.map(x => `${x.s[0]} Mbps kost ${x.s[1]}`).join(', ')}. Samen ${sum(p)}.`
  return { q:`<p>R1 kan het LAN achter R4 bereiken via R2 of via R3. Dit zijn de uitgaande interfaces op elk pad:</p>${tab(['Pad', 'Uitgaande interface', 'Bandbreedte'], [...row('via R2', A), ...row('via R3', B)])}<p>Bereken met cost = 100 Mbps / bandbreedte, minimaal 1.</p>`, fields:[{ label:'Cost via R2', answer:sum(A) }, { label:'Cost via R3', answer:sum(B) }, { label:'In de routingtabel van R1: [AD/metric]', answer:`[110/${Math.min(sum(A), sum(B))}]`, accept:[`110/${Math.min(sum(A), sum(B))}`] }],
    steps:[sm('R2', A), sm('R3', B), `De laagste cost wint, dus R1 kiest via ${via}. OSPF heeft AD 110: ${c(`[110/${Math.min(sum(A), sum(B))}]`)}.`] } }
GENS.cacheversheid = () => { const M = pick([60, 120, 300, 600, 1800, 3600, 86400]), A = R(1, M - 10), rest = M - A, t = Math.random() < .5 ? R(1, rest - 1) : rest + R(1, 200)
  return { q:`<p>Je browser krijgt dit antwoord van een CDN en bewaart het:</p><pre>HTTP/1.1 200 OK\nCache-Control: public, max-age=${M}\nAge: ${A}\nETag: "v${R(2, 40)}"</pre><p>Je opent dezelfde URL opnieuw na ${t} seconden, zonder te herladen.</p>`, fields:[{ label:'Hoeveel seconden is de kopie bij ontvangst nog vers?', answer:rest }, { label:`Gaat er na ${t} s een request naar buiten? (ja/nee)`, answer:t < rest ? 'nee' : 'ja' }],
    steps:[`<code>Age</code> zegt hoelang de kopie al in de CDN zat: ${A} s. Die tijd telt mee.`, `Nog vers: ${M} - ${A} = ${rest} s.`, t < rest ? `${t} is kleiner dan ${rest}: de kopie is nog vers, dus geen request.` : `${t} is groter dan ${rest}: de kopie is oud. De browser stuurt een request met <code>If-None-Match</code>.`] } }
GENS.dnsttl = () => { const T = pick([300, 900, 3600, 7200, 14400, 86400]), r = R(5, T - 5), d = R(2, 27), now = R(0, 1) ? d : d + 1, n = R(1, 8), p = x => String(x).padStart(2, '0'), s = `202612${p(d)}${p(n)}`, nw = now === d ? `202612${p(d)}${p(n + 1)}` : `202612${p(now)}01`
  return { q:`<p>De zone heeft voor <code>www.firma.example</code> een TTL van ${T} s en serial ${c(s)} (datum + volgnummer). Je resolver antwoordt:</p><pre>;; ANSWER SECTION:\nwww.firma.example.   ${r}   IN   A   198.51.100.${R(10, 200)}</pre><p>Op ${now} december 2026 wijzigt de beheerder het adres in de zone.</p>`, fields:[{ label:'Hoeveel seconden zat het antwoord al in de cache?', answer:T - r }, { label:'Hoeveel seconden kan deze resolver het oude adres nog geven?', answer:r }, { label:'Eerstvolgende serial volgens de afspraak', answer:nw }],
    steps:[`De resolver telt de TTL af: ${T} - ${r} = ${T - r} s in de cache.`, `Hij geeft het oude adres hoogstens nog ${r} s, tot de teller op 0 staat.`, now === d ? `De serial is al van vandaag, dus verhoog het volgnummer: ${c(nw)}.` : `Nieuwe dag, dus datum van vandaag en volgnummer 01: ${c(nw)}. Dat is hoger dan ${s}.`] } }
function LAB_mix(a) { return a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]) }
window.NET = { makeSim, goalText, parseZone, query, gradeZone, num, str, full }
})()
