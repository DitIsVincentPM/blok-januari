// Klikt de doe-oefeningen na: bash, terminal, Java via de runner, klassen- en sequentiediagram, bewaard werk. `node labflow.mjs`
process.env.PLAYWRIGHT_BROWSERS_PATH = new URL('./tmp/pw', import.meta.url).pathname.slice(1); process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1'
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url'; const { chromium } = await import('playwright')
const srv = spawn('node', ['runner.mjs', '--stil'], { stdio:['ignore', 'pipe', 'inherit'] }); await new Promise(r => srv.stdout.once('data', r))
const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); p.setDefaultTimeout(8000); p.setDefaultNavigationTimeout(25000)
const go = async h => { await p.goto(pathToFileURL('site/index.html').href + h); await p.reload() }, shot = n => p.screenshot({ path:'tmp/' + n, fullPage:true })
const sol = (s, id) => p.evaluate(([s, id]) => { const x = window.DATA.find(x => x.id === s).labs.find(x => x.id === id); return x.solution }, [s, id]), head = t => p.waitForFunction(t => document.querySelector('#out h3')?.textContent.includes(t), t)
try {
  // bash: fout, oneindige lus, juist, bewaard na herladen
  await go('#/o/cs/gemiddelde'); await p.fill('#src', '#!/bin/bash\necho 5'); await p.click('#test'); await head('0 van 3'); await shot('lab-bash.png')
  await p.fill('#src', '#!/bin/bash\nwhile true; do :; done'); await p.click('#test'); await head('0 van 3')
  await p.fill('#src', await sol('cs', 'gemiddelde')); await p.press('#src', 'Control+Enter'); await head('3 van 3'); assert.ok(await p.isVisible('#gelukt'))
  await p.click('#run'); await p.waitForFunction(() => document.querySelector('.term pre').textContent.includes('11.66'))
  await p.reload(); assert.match(await p.inputValue('#src'), /scale=2/); assert.ok(await p.isVisible('#gelukt'))
  // vrije terminal: cd en variabelen blijven bestaan, root bestaat niet
  await go('#/t'); for (const c of ['mkdir map', 'cd map', 'x=7', 'echo $((x*6)) > a', 'cat a', 'pwd', 'echo "scale=3; 10/4 - 1" | bc', 'id -u']) { await p.fill('.term input', c); await p.press('.term input', 'Enter'); await p.waitForTimeout(150) }
  const t = await p.textContent('.term pre'); for (const x of ['42', '/home/student/map', '1.500', '1000']) assert.ok(t.includes('\n' + x + '\n'), x + ' ontbreekt in ' + t); await shot('lab-term.png')
  await go('#/l/cs/01-bash-h1-scripting'); await p.locator('.try').first().click(); await p.waitForSelector('.term')
  // Java: compileerfout, juist
  await go('#/o/prog/generic-paar'); await p.click('#test'); await head('0 van 1'); await shot('lab-java.png')
  await p.fill('#f0', (await sol('prog', 'generic-paar'))['Paar.java']); await p.click('#test'); await head('2 van 2')
  // klassendiagram met de hand bouwen
  await go('#/o/se/domein-bib'); const m = await sol('se', 'domein-bib')
  for (const c of m.classes) { await p.fill('#addc input', c.name); await p.click('#addc button'); await p.waitForFunction(n => document.querySelector('.canvas svg')?.textContent.includes(n), c.name); const a = p.locator('[data-k=attrs]').last(); await a.fill(c.attrs.map(x => '- ' + x + ' : String').join('\n')); await a.dispatchEvent('change') }
  const rel = async r => { await p.selectOption('#addr [name=from]', r.from); await p.fill('#addr [name=fm]', r.fm); await p.selectOption('#addr [name=type]', r.type); await p.selectOption('#addr [name=to]', r.to); await p.fill('#addr [name=tm]', r.tm); await p.click('#addr button') }
  await rel({ from:m.rels[0].to, to:m.rels[0].from, type:'assoc', fm:'0..*', tm:'1' }); await rel(m.rels[1]); await rel({ ...m.rels[2], tm:'*' })
  await p.click('#ck'); await head('6 van 7'); await shot('lab-uml.png'); await p.click('[data-delr="2"]'); await rel(m.rels[2]); await p.click('#ck'); await head('7 van 7')
  // sequentiediagram
  await go('#/o/se/seq-ontleen'); for (const s of await sol('se', 'seq-ontleen')) { await p.selectOption('#add [name=kind]', s.kind || 'call'); if (s.from) { await p.selectOption('#add [name=from]', s.from); await p.selectOption('#add [name=to]', s.to) } await p.fill('#add [name=msg]', s.msg || ''); await p.click('#add button') }
  await p.click('#ck'); await head('6 van 6'); await shot('lab-seq.png')
  await go('#/'); assert.match(await p.textContent('[data-s=se].exam'), /2 van \d+ oefeningen gelukt/)
  // de runner weigert vreemden
  const post = h => fetch('http://127.0.0.1:47831/run', { method:'POST', headers:h, body:'{}' }).then(r => r.status), tok = fs.readFileSync('site/runner.js', 'utf8').match(/token:'(\w+)'/)[1]
  assert.equal(await post({}), 403); assert.equal(await post({ 'X-Token':'x'.repeat(48) }), 403); assert.equal(await post({ 'X-Token':tok, Origin:'https://evil.example' }), 403)
  srv.kill(); await new Promise(r => setTimeout(r, 500)); await go('#/o/prog/generic-paar'); await p.click('#test'); await head('runner draait niet')
  assert.deepEqual(errs, []); console.log('labflow ok')
} catch (e) { await shot('lab-fout.png'); console.log(e.message, errs); process.exitCode = 1 } finally { srv.kill(); await b.close() }
process.exit()
