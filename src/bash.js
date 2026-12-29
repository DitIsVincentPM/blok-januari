// Bash in de browser voor het scriptlab. Commando's die just-bash mist en die de cursus gebruikt, staan hier.
import { Bash, defineCommand } from 'just-bash/browser'
const ok = s => ({ stdout:s, stderr:'', exitCode:0 }), nok = (s, c = 1) => ({ stdout:'', stderr:s, exitCode:c })
// shortcut: bc kent enkel getallen, + - * / % ^, haakjes, scale en variabelen; uitbreiden als een oefening meer vraagt.
function bc(src) {
  const v = { scale:0 }, out = []
  const cut = (x, n) => Math.trunc(+(x * 10 ** n).toFixed(6)) / 10 ** n
  for (const st of src.split(/[;\n]/).map(s => s.replace(/#.*/, '').trim()).filter(Boolean)) {
    const m = st.match(/^([a-z_]\w*)\s*=(?!=)\s*(.+)$/), t = (m ? m[2] : st).match(/\d*\.\d+|\d+\.?|[a-z_]\w*|<=|>=|==|!=|[-+*/%^()<>]/g) || []
    let i = 0, sc = 0
    const dec = s => (s.split('.')[1] || '').length
    const atom = () => { const k = t[i++]
      if (k === '(') { const x = cmp(); if (t[i++] !== ')') throw 0; return x }
      if (k === '-') { const a = atom(); return { n:-a.n, d:a.d } }
      if (/^[\d.]/.test(k || '')) return { n:+k, d:dec(k) }
      if (/^[a-z_]/.test(k || '')) { const x = v[k]; return typeof x === 'object' ? x : { n:x || 0, d:0 } }
      throw 0 }
    const pow = () => { const a = atom(); if (t[i] === '^') { i++; const b = pow(); return { n:a.n ** b.n, d:Math.min(a.d * b.n, Math.max(v.scale, a.d)) } } return a }
    const mul = () => { let a = pow(); while (['*', '/', '%'].includes(t[i])) { const o = t[i++], b = pow()
      if (o !== '*' && !b.n) throw 'Divide by zero'
      const d = o === '*' ? Math.min(a.d + b.d, Math.max(v.scale, a.d, b.d)) : o === '/' ? v.scale : Math.max(v.scale + b.d, a.d)
      a = { n:o === '*' ? cut(a.n * b.n, d) : o === '/' ? cut(a.n / b.n, d) : +(a.n - cut(a.n / b.n, v.scale) * b.n).toFixed(d), d } } return a }
    const add = () => { let a = mul(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], b = mul(), d = Math.max(a.d, b.d); a = { n:+(o === '+' ? a.n + b.n : a.n - b.n).toFixed(d), d } } return a }
    const cmp = () => { const a = add(), o = t[i]; if (/^([<>]=?|==|!=)$/.test(o || '')) { i++; const b = add(); return { n:+({ '<':a.n < b.n, '>':a.n > b.n, '<=':a.n <= b.n, '>=':a.n >= b.n, '==':a.n === b.n, '!=':a.n !== b.n }[o]), d:0 } } return a }
    try { const r = cmp(); if (i < t.length) throw 0
      if (m) v[m[1]] = m[1] === 'scale' ? r.n : r; else out.push(r.n.toFixed(r.d).replace(/^(-?)0\./, '$1.').replace(/^-?\.0+$/, '0')) } catch (e) { return nok(e === 'Divide by zero' ? '(standard_in) 1: Divide by zero\n' : '(standard_in) 1: syntax error\n', 0) }
  }
  return ok(out.length ? out.join('\n') + '\n' : '')
}
const text = s => typeof s === 'string' ? s : new TextDecoder().decode(s)
const uid = e => e.get('USER') === 'root' ? 0 : 1000
const commands = [
  defineCommand('bc', async (a, c) => bc(text(c.stdin))),
  defineCommand('id', async (a, c) => ok(a[0] === '-u' ? uid(c.env) + '\n' : a[0] === '-un' ? c.env.get('USER') + '\n' : `uid=${uid(c.env)}(${c.env.get('USER')}) gid=${uid(c.env)}(${c.env.get('USER')})\n`)),
  defineCommand('df', async a => { const h = a.some(x => /^-\w*h/.test(x)); return ok(`Filesystem     ${h ? ' Size  Used Avail Use%' : '1024-blocks     Used Available Capacity'} Mounted on\n/dev/sda1      ${h ? '  50G   36G   14G  72%' : '   52428800 37748736  14680064      72%'} /\n`) }),
  defineCommand('ping', async a => { const h = a.at(-1); return /^(127\.|localhost$|10\.0\.0\.\d+$|www\.kdg\.be$)/.test(h) ? ok(`PING ${h}\n64 bytes from ${h}: icmp_seq=1 ttl=64 time=0.05 ms\n`) : nok(`ping: ${h}: Name or service not known\n`, 2) }),
  defineCommand('getent', async (a, c) => { const l = (await c.fs.readFile('/etc/passwd')).split('\n').filter(x => x && (!a[1] || x.split(':')[0] === a[1] || x.split(':')[2] === a[1])); return l.length ? ok(l.join('\n') + '\n') : nok('', 2) }),
  defineCommand('useradd', async (a, c) => { if (uid(c.env)) return nok('useradd: Permission denied.\n'); const n = a.at(-1), i = a.indexOf('-c'), p = await c.fs.readFile('/etc/passwd')
    if (p.split('\n').some(l => l.startsWith(n + ':'))) return nok(`useradd: user '${n}' already exists\n`, 9)
    await c.fs.writeFile('/etc/passwd', p + `${n}:x:${1000 + p.split('\n').length}:1000:${i < 0 ? '' : a[i + 1]}:/home/${n}:/bin/bash\n`); return ok('') }),
]
const PASSWD = 'root:x:0:0:root:/root:/bin/bash\nbin:x:1:1:bin:/bin:/sbin/nologin\nsshd:x:74:74::/usr/share/empty.sshd:/usr/sbin/nologin\nstudent:x:1000:1000:Student:/home/student:/bin/bash\njan:x:1001:1001:Jan Celis:/home/jan:/bin/bash\n'
// opts: files (pad relatief aan /home/student of absoluut), user, mock { commando: bashscript }
window.makeBash = ({ files = {}, user = 'student', mock = {} } = {}) => {
  const f = { '/etc/passwd':PASSWD, '/home/student/.keep':'' }
  for (const [k, v] of Object.entries(files)) f[k[0] === '/' ? k : '/home/student/' + k] = v
  const extra = Object.entries(mock).map(([n, s]) => defineCommand(n, async (a, c) => c.exec(s, { cwd:c.cwd, env:Object.fromEntries(c.env), args:a, stdin:c.stdin })))
  return new Bash({ files:f, cwd:'/home/student', env:{ USER:user, LOGNAME:user, HOME:'/home/student', HOSTNAME:'almalinux' }, customCommands:[...commands.filter(c => !mock[c.name]), ...extra], executionLimits:{ maxCommandCount:20000, maxLoopIterations:20000, maxCallDepth:60 } })
}
