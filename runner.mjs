// Lokale code-runner voor Java- en C#-oefeningen. Luistert enkel op 127.0.0.1 en vraagt een geheim token,
// zodat andere websites geen code op deze pc kunnen uitvoeren. Starten: start.cmd
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url)), cfg = path.join(here, 'site/runner.js'), PORT = 47831
const token = (fs.existsSync(cfg) && fs.readFileSync(cfg, 'utf8').match(/token:'(\w{48})'/)?.[1]) || crypto.randomBytes(24).toString('hex')
fs.writeFileSync(cfg, `window.RUNNER={port:${PORT},token:'${token}'}\n`)
const jdk = [process.env.JAVA_HOME, 'C:/Users/' + os.userInfo().username + '/Coding/.android-build/jdk'].find(d => d && fs.existsSync(path.join(d, 'bin/javac.exe'))), jbin = n => jdk ? path.join(jdk, 'bin', n) : n
const DN = 'C:/Program Files/dotnet', newest = (d, re) => fs.readdirSync(d).filter(x => re.test(x)).sort((a, b) => a.localeCompare(b, 'en', { numeric:true })).at(-1)
const ls = (d, re) => fs.readdirSync(d).filter(x => re.test(x))
const exec = (cmd, args, cwd, ms) => new Promise(res => { let out = '', err = '', timeout = false; const p = spawn(cmd, args, { cwd, windowsHide:true, env:{ ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT:'1' } })
  const t = setTimeout(() => { timeout = true; p.kill() }, ms), cap = s => s.slice(0, 60000)
  p.stdin.end(); p.stdout.on('data', d => out = cap(out + d)); p.stderr.on('data', d => err = cap(err + d)); p.on('error', e => { clearTimeout(t); res({ out, err:e.message, exit:1 }) }); p.on('close', c => { clearTimeout(t); res({ out, err, exit:c ?? 1, timeout }) }) })
const USINGS = ['System', 'System.IO', 'System.Linq', 'System.Collections.Generic', 'System.Threading', 'System.Threading.Tasks'].map(n => `global using ${n};`).join('\n')
// Testhulp voor elke oefening: T.eq(naam, verwacht, () -> waarde), T.ok(naam, () -> bool), T.gooit(naam, type, () -> code).
const TJ = `import java.util.*;import java.util.concurrent.Callable;
public class T { public interface Doe { void doe() throws Throwable; }
  static void p(boolean ok, String n, String i){ System.out.flush(); System.out.println((ok?"OK|":"FOUT|")+n+(ok?"":"|"+String.valueOf(i).replace("\\r","").replace("\\n","\\\\n"))); }
  static String s(Object o){ return o instanceof Object[] a ? Arrays.deepToString(a) : String.valueOf(o); }
  static String f(Throwable e){ return "Uitzondering: "+e+(e.getStackTrace().length>0?" bij "+e.getStackTrace()[0]:""); }
  public static void eq(String n, Object want, Callable<?> c){ try { Object g=c.call(); p(Objects.deepEquals(want,g),n,"Verwacht: "+s(want)+"\\nGekregen: "+s(g)); } catch(Throwable e){ p(false,n,f(e)); } }
  public static void ok(String n, Callable<Boolean> c){ try { p(c.call(),n,"Voorwaarde is niet waar."); } catch(Throwable e){ p(false,n,f(e)); } }
  public static void gooit(String n, Class<? extends Throwable> t, Doe d){ try { d.doe(); p(false,n,"Er kwam geen "+t.getSimpleName()+"."); } catch(Throwable e){ p(t.isInstance(e),n,f(e)); } } }`
const TC = `public static class T {
  static void P(bool ok, string n, string i) => Console.WriteLine((ok?"OK|":"FOUT|")+n+(ok?"":"|"+i.Replace("\\r","").Replace("\\n","\\\\n")));
  static string S(object o) => o is string s ? s : o is System.Collections.IEnumerable e ? "["+string.Join(", ", e.Cast<object>().Select(S))+"]" : o?.ToString() ?? "null";
  static bool E(object a, object b) => a is not string && b is not string && a is System.Collections.IEnumerable x && b is System.Collections.IEnumerable y ? x.Cast<object>().SequenceEqual(y.Cast<object>()) : Equals(a,b);
  public static void Eq(string n, object want, Func<object> f){ try { var g=f(); P(E(want,g),n,"Verwacht: "+S(want)+"\\nGekregen: "+S(g)); } catch(Exception e){ P(false,n,"Uitzondering: "+e.GetType().Name+": "+e.Message); } }
  public static void Ok(string n, Func<bool> f){ try { P(f(),n,"Voorwaarde is niet waar."); } catch(Exception e){ P(false,n,"Uitzondering: "+e.GetType().Name+": "+e.Message); } }
  public static void Gooit<X>(string n, Action a) where X:Exception { try { a(); P(false,n,"Er kwam geen "+typeof(X).Name+"."); } catch(Exception e){ P(e is X,n,"Uitzondering: "+e.GetType().Name+": "+e.Message); } } }`
export async function run({ lang, files }) {
  files = { ...files, ...(lang === 'java' ? { 'T.java':TJ } : { 'T.cs':TC }) }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blok-run-'))
  try {
    for (const [n, c] of Object.entries(files)) { if (!/^[\w.-]+(\/[\w.-]+)*$/.test(n) || n.split('/').includes('..')) return { phase:'compile', out:'', err:'Ongeldige bestandsnaam ' + n, exit:1 }; const f = path.join(dir, n); fs.mkdirSync(path.dirname(f), { recursive:true }); fs.writeFileSync(f, c) }
    const src = x => Object.keys(files).filter(n => n.endsWith(x))
    if (lang === 'java') {
      const c = await exec(jbin('javac.exe'), ['-encoding', 'UTF-8', '-parameters', '-d', 'out', ...src('.java')], dir, 30000); if (c.exit) return { phase:'compile', ...c }
      return { phase:'run', ...await exec(jbin('java.exe'), ['-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Xmx256m', '-cp', 'out', 'Tests'], dir, 10000) }
    }
    if (lang === 'csharp') {
      const ref = ['Microsoft.NETCore.App.Ref', 'Microsoft.AspNetCore.App.Ref'].flatMap(p => { const b = path.join(DN, 'packs', p), v = path.join(b, newest(b, /^10\./), 'ref/net10.0'); return ls(v, /\.dll$/).map(d => '-r:' + path.join(v, d)) })
      fs.writeFileSync(path.join(dir, 'g.cs'), USINGS); fs.writeFileSync(path.join(dir, 'a.rsp'), ref.map(r => `"${r}"`).join('\n'))
      const c = await exec('dotnet', [path.join(DN, 'sdk', newest(path.join(DN, 'sdk'), /^10\./), 'Roslyn/bincore/csc.dll'), '-nologo', '-utf8output', '-langversion:latest', '-nowarn:CS1701,CS1702', '-out:app.dll', '@a.rsp', 'g.cs', ...src('.cs')], dir, 30000); if (c.exit) return { phase:'compile', ...c }
      fs.writeFileSync(path.join(dir, 'app.runtimeconfig.json'), JSON.stringify({ runtimeOptions:{ tfm:'net10.0', frameworks:[{ name:'Microsoft.NETCore.App', version:'10.0.0' }, { name:'Microsoft.AspNetCore.App', version:'10.0.0' }] } }))
      return { phase:'run', ...await exec('dotnet', ['app.dll'], dir, 10000) }
    }
    return { phase:'compile', out:'', err:'Onbekende taal', exit:1 }
  } finally { fs.rm(dir, { recursive:true, force:true, maxRetries:4 }, () => {}) }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const same = t => { const a = Buffer.from(String(t || '')), b = Buffer.from(token); return a.length === b.length && crypto.timingSafeEqual(a, b) }
  http.createServer((q, r) => {
    // Enkel de lokale pagina (file:// stuurt Origin "null") krijgt CORS-toegang; het token is de echte sleutel.
    if (q.headers.host !== `127.0.0.1:${PORT}` || (q.headers.origin && q.headers.origin !== 'null')) { r.writeHead(403).end(); return }
    r.setHeader('Access-Control-Allow-Origin', 'null'); r.setHeader('Access-Control-Allow-Headers', 'content-type,x-token'); r.setHeader('Access-Control-Allow-Private-Network', 'true')
    if (q.method === 'OPTIONS') { r.writeHead(204).end(); return }
    if (q.method !== 'POST' || q.url !== '/run' || !same(q.headers['x-token'])) { r.writeHead(403).end(); return }
    let b = ''; q.on('data', d => { b += d; if (b.length > 1e6) q.destroy() }); q.on('end', async () => { try { const x = await run(JSON.parse(b)); r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(x)) } catch (e) { r.writeHead(400).end(String(e.message)) } })
  }).on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'De runner draait al in een ander venster.' : e.message); open(); setTimeout(() => process.exit(), 1500) })
    .listen(PORT, '127.0.0.1', () => { console.log('Code-runner klaar. Laat dit venster open tijdens het oefenen.'); open() })
  function open() { if (!process.argv.includes('--stil')) spawn('cmd', ['/c', 'start', '', path.join(here, 'site/index.html')], { windowsHide:true }) }
}
