# Doe-oefeningen schrijven

Lees eerst `BRIEF.md` (context, regels, juistheid). Bestanden: `content/<vak>/labs/<nn>-<slug>.mjs` met `export default [ {...}, ... ]`. Voorbeelden staan er al, de motor is `site/labs.js`.
Gebruik `String.raw` voor code met backslashes (let op `${` in template literals: schrijf bash-`${x}` dan in een gewone string of als `\${x}` zonder String.raw).

Elke oefening: `id` (kort, uniek per vak, daarna niet meer wijzigen: voortgang hangt eraan), `lesson` (bestandsnaam van de les zonder .md), `title`, `type`, `q` (Markdown, volledige opgave zodat elke geteste eis erin staat), `hints` (van vaag naar concreet, optioneel), `why` (Markdown na de oplossing, optioneel).

| type | extra velden |
|---|---|
| `bash` | `script` (bestandsnaam), `solution`, `tests:[{ name, args, stdin, user, setup, files, expect:{ out, outRe, err, exit, files } }]`, optioneel `starter`, `files:{ 'pad':'inhoud' }`, `user:'root'`, `mock:{ commando:'bashcode die $1 $2 krijgt' }` |
| `java` / `csharp` | `files` (startcode die de student aanpast), `solution` (zelfde bestandsnamen), `support` (gegeven bestanden, niet aanpasbaar), `tests` (volledige `Tests.java` met main, of top-level statements van `Tests.cs`) |
| `gen` | `gen` (naam in `window.GENS`), optioneel `need` (aantal juist op rij, standaard 3) |
| `order` | `steps` (in juiste volgorde; identieke tekst mag wisselen). Enkel als de volgorde ondubbelzinnig is |
| `sort` | `bins:['A','B']`, `items:[{ t, bin, why }]` |
| `uml` | `solution:{ classes:[{ name, alt, attrs, methods, stereo, hint }], rels:[{ from, to, type, alt, fm, tm, hint }] }`, optioneel `extraOk` op solution, `start` (vooraf gegeven diagram). Types: assoc nav agg comp inherit impl dep |
| `seq` | `parts`, `solution:[{ from, to, msg, kind, alt, hint } of { kind:'loop'/'alt'/'opt'/'else'/'end', msg }]`, `returns:true` als antwoordpijlen moeten |

`expect.err`: `true` = er moet iets op stderr, `false` = niets, tekst = regex. `exit`: getal of `'fout'` (niet 0). `expect.files`: pad naar inhoud, `null` = mag niet bestaan.
Bash draait in just-bash (geen `select`, geen geneste `$(( n * $(f) ))`); extra commando's staan in `src/bash.js`, andere maak je na met `mock`.
Testhulp in Java: `T.eq(naam, verwacht, () -> waarde)`, `T.ok(naam, () -> bool)`, `T.gooit(naam, X.class, () -> code)`. In C#: `T.Eq`, `T.Ok`, `T.Gooit<X>(naam, () => code)`. Java is JDK 17 zonder externe jars, C# is .NET 10 met ASP.NET Core maar zonder EF Core. Tests mogen geen `|` in hun naam hebben.
Generatoren: `GENS['naam'] = () => ({ q:html, fields:[{ label, answer, accept }], steps:[html] })` in `site/labs-<vak>.js`. Vermeld in de opgave het verwachte formaat. Antwoorden worden vergeleken zonder spaties, hoofdletters en met komma = punt.

Goede oefening: klein begin, één duidelijke vaardigheid, foutmelding die iets leert, moeilijkheid loopt op binnen het vak. Tests keuren elke juiste aanpak goed, niet enkel de modeloplossing. Test ook randgevallen die in de opgave staan. Bij `uml`/`seq`: beschrijf de casus zo dat er maar één verdedigbaar antwoord is, en zet redelijke namen in `alt`.

Controle: `node build.mjs <vak>` (vorm). Daarna `node check.mjs labs <vak>`: elke modeloplossing moet slagen en elke startcode falen. Let op: check gebruikt `site/data.js`, dus draai eerst `node build.mjs` zonder vak; geeft dat fouten van een ander vak, negeer die, data.js wordt toch geschreven.
