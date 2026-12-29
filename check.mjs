// Zelftest in een echte browser: `node check.mjs`. Schermafbeeldingen: `node check.mjs "#/route" naam.png breedte [dark]` (herhaalbaar per 4 args, gebruik - voor geen).
process.env.PLAYWRIGHT_BROWSERS_PATH = new URL('./tmp/pw', import.meta.url).pathname.slice(1)
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1'
const { chromium } = await import('playwright'); const { pathToFileURL } = await import('node:url')
const b = await chromium.launch(), url = h => pathToFileURL('site/index.html').href + h, a = process.argv.slice(2); let bad = 0
const open = async (h, w, c) => { const p = await b.newPage({ viewport:{ width:+w, height:950 }, colorScheme:c === 'dark' ? 'dark' : 'light' }); p.on('pageerror', e => { bad++; console.log('JS-fout', h, e.message) }); await p.goto(url(h)); return p }
if (a[0] === 'labs') { // node check.mjs labs [vak]: elke modeloplossing slaagt, elke startcode faalt
  const p = await open('#/', 1300), r = await p.evaluate(v => labCheck(v), a[1]); r.bad.forEach(x => console.log(x)); bad += r.bad.length
  const { run } = await import('./runner.mjs'), c = await p.evaluate(v => window.DATA.filter(s => !v || s.id === v).flatMap(s => s.labs.filter(x => x.type === 'java' || x.type === 'csharp').map(x => ({ ...x, id:s.id + '/' + x.id }))), a[1])
  const pass = async (x, f) => { const o = await run({ lang:x.type, files:{ ...x.support, ...f, [x.type === 'java' ? 'Tests.java' : 'Tests.cs']:x.tests } }); return { ok:o.phase === 'run' && !o.exit && /^OK\|/m.test(o.out) && !/^FOUT\|/m.test(o.out), o } }
  const one = async x => { const [g, s] = await Promise.all([pass(x, x.solution), pass(x, x.files)]); if (!g.ok) { bad++; console.log(x.id, 'oplossing faalt', g.o.phase, (g.o.out + g.o.err).slice(0, 1500)) } if (s.ok) { bad++; console.log(x.id, 'startcode slaagt al') } }
  await Promise.all([0, 1, 2, 3].map(async () => { while (c.length) await one(c.shift()) }))
  console.log(r.n, 'oefeningen,', bad, 'fouten')
} else if (!a.length) {
  const p = await open('#/check', 1300); await p.waitForFunction(() => document.querySelector('#out')?.textContent.startsWith('KLAAR'), null, { timeout:100000 })
  const o = await p.textContent('#out'); console.log(o); if (!/, 0 fouten/.test(o)) bad++
} else for (let i = 0; i < a.length; i += 4) {
  const p = await open(a[i], a[i + 2], a[i + 3]); await p.waitForTimeout(700)
  console.log(a[i + 1], 'overloop:', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path:'tmp/' + a[i + 1] })
}
await b.close(); process.exit(bad ? 1 : 0)
