// sh`...`: backslashes blijven staan, en §{x} wordt de bash-schrijfwijze met een dollarteken.
const sh = s => String.raw(s).replaceAll('§{', '${')
const q = (...l) => l.join('\n')

export default [
  {
    id:'archiveer', lesson:'07-bash-skelet', title:'Volledig skelet: bestanden archiveren', type:'bash', script:'archiveer.sh',
    q:q('Schrijf `archiveer.sh directory [extensie]` volgens het skelet. Het verplaatst alle bestanden met een extensie (default `log`) naar de subdirectory `archief` van die directory. Een subdirectory met zo een naam, bv. `oud.log`, laat je staan.', '', '- `-h` of `--help` als eerste argument: `Usage: archiveer.sh directory [extensie]` op gewone uitvoer, exit code 0.', '- Geen argument of meer dan 2: dezelfde usage op stderr, exit code 1.', '- Geen bestaande directory: `<directory> is geen directory` op stderr, exit code 2.', '- Geen enkel bestand met die extensie: `Niets te archiveren` op stderr, exit code 3. Er mag dan geen `archief` gemaakt worden.', '- Toon per bestand `Verplaatst: naam` (zonder pad) en op het einde `2 bestanden verplaatst`. Gebruik altijd het woord "bestanden", ook bij 1.', '', 'Namen met spaties moeten werken.'),
    hints:['Volgorde: hoofding, functies, help, `$#`, waarden, werk, resultaat.', '`for bestand in "$directory"/*."$extensie"`, met `[ -f "$bestand" ] || continue` voor het geval er niets past.', 'Maak `archief` pas in de lus, met `mkdir -p`, of tel eerst.'],
    files:{ 'data/a.log':'A\n', 'data/b c.log':'B\n', 'data/d.txt':'D\n', 'data/log':'geen extensie\n', 'data/oud.log/x.txt':'X\n' },
    solution:sh`#!/bin/bash
# Functie:    verplaatst bestanden met een extensie naar archief
# Naam:       archiveer.sh
# Argumenten: $1 directory, $2 extensie (default log)
# Exit:       1 = fout gebruik, 2 = geen directory, 3 = niets gevonden

function toon_usage() {
  echo "Usage: archiveer.sh directory [extensie]"
}

function fout() {
  # $1 = melding, $2 = exit code
  echo "$1" >&2
  exit "$2"
}

if [ "$1" = "-h" -o "$1" = "--help" ]; then
  toon_usage
  exit 0
fi
if [ $# -lt 1 -o $# -gt 2 ]; then
  toon_usage >&2
  exit 1
fi

directory="$1"
extensie="§{2:-log}"
[ -d "$directory" ] || fout "$directory is geen directory" 2

teller=0
for bestand in "$directory"/*."$extensie"
do
  [ -f "$bestand" ] || continue
  mkdir -p "$directory/archief"
  if mv "$bestand" "$directory/archief/"; then
    echo "Verplaatst: §{bestand##*/}"
    teller=$((teller+1))
  fi
done

[ $teller -gt 0 ] || fout "Niets te archiveren" 3
echo "$teller bestanden verplaatst"
`,
    tests:[
      { name:'default extensie log', args:'data', expect:{ out:'Verplaatst: a.log\nVerplaatst: b c.log\n2 bestanden verplaatst', exit:0, files:{ 'data/archief/a.log':'A', 'data/archief/b c.log':'B', 'data/a.log':null, 'data/d.txt':'D', 'data/log':'geen extensie', 'data/oud.log/x.txt':'X' } } },
      { name:'andere extensie', args:'data txt', expect:{ out:'Verplaatst: d.txt\n1 bestanden verplaatst', files:{ 'data/archief/d.txt':'D', 'data/a.log':'A' } } },
      { name:'niets gevonden', args:'data pdf', expect:{ out:'', err:'Niets te archiveren', exit:3 } },
      { name:'help', args:'--help', expect:{ out:'Usage: archiveer.sh directory [extensie]', err:false, exit:0 } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'drie argumenten', args:'data log txt', expect:{ out:'', err:'Usage', exit:1, files:{ 'data/a.log':'A' } } },
      { name:'geen directory', args:'weg', expect:{ out:'', err:'weg is geen directory', exit:2 } },
    ],
  },
  {
    id:'hostcheck', lesson:'09-bash-proefexamen', title:'Proefexamen: hostcheck', type:'bash', script:'hostcheck.sh',
    q:q('Richttijd: 15 tot 20 minuten, zonder cursus. Schrijf `hostcheck.sh [bestand]` (default `hosts.txt`). Het bestand heeft 1 host per lijn. Lege lijnen en lijnen die met `#` beginnen tellen niet mee.', '', '- Bestaat het bestand niet of is het leeg: `Fout in hostcheck.sh: <bestand> bestaat niet of is leeg` op stderr, exit code 2.', '- Test elke host met 1 ping (`ping -c 1 host`). De uitvoer van `ping` zelf mag nergens verschijnen.', '- Toon per host `<host> ok` op gewone uitvoer, of `<host> onbereikbaar` op stderr. Loop altijd alle hosts af.', '- Alles bereikbaar: `Alle hosts bereikbaar`, exit code 0.', '- Anders: `<aantal> hosts onbereikbaar` op stderr, exit code 1.', '', 'In dit lab antwoorden `localhost`, `www.kdg.be`, `10.0.0.x` en `127.x.x.x`. Al de rest is onbereikbaar.'),
    hints:['Lijstje: 1 optioneel argument, controle `-s`, functie `is_bereikbaar`, teller, twee exit codes.', 'Een regel met `# mijn servers` bevat spaties: lees met `while IFS= read -r host`.', 'Overslaan kan met `[[ -z $host || $host =~ ^# ]] && continue`.', 'In een functie is de exit code van `ping -c 1 "$1" >/dev/null 2>&1` meteen de return waarde.'],
    files:{ 'hosts.txt':'# mijn servers\nlocalhost\n\nwww.kdg.be\n10.0.0.5\n', 'gemengd.txt':'weg.lokaal\nlocalhost\n# test\nnas.lokaal\n127.0.0.1\n', 'leeg.txt':'' },
    solution:sh`#!/bin/bash
# Functie:    kijkt na of alle hosts uit een bestand bereikbaar zijn
# Naam:       hostcheck.sh
# Argumenten: $1 bestand met 1 host per lijn (default hosts.txt)
# Exit:       1 = minstens 1 host onbereikbaar, 2 = bestand ontbreekt

bestand="§{1:-hosts.txt}"
if ! [ -s "$bestand" ]; then
  echo "Fout in $(basename "$0"): $bestand bestaat niet of is leeg" >&2
  exit 2
fi

function is_bereikbaar() {
  # $1 = host; de exit code van ping is de return waarde
  ping -c 1 "$1" >/dev/null 2>&1
}

mislukt=0
while IFS= read -r host
do
  [[ -z $host || $host =~ ^# ]] && continue
  if is_bereikbaar "$host"; then
    echo "$host ok"
  else
    echo "$host onbereikbaar" >&2
    mislukt=$((mislukt+1))
  fi
done < "$bestand"

if [ $mislukt -gt 0 ]; then
  echo "$mislukt hosts onbereikbaar" >&2
  exit 1
fi
echo "Alle hosts bereikbaar"
`,
    why:'De teller onthoudt mislukkingen over alle rondes. `$?` na de lus zou enkel iets zeggen over de laatste ronde.',
    tests:[
      { name:'default bestand, alles bereikbaar', args:'', expect:{ out:'localhost ok\nwww.kdg.be ok\n10.0.0.5 ok\nAlle hosts bereikbaar', err:false, exit:0 } },
      { name:'twee onbereikbaar, laatste wel bereikbaar', args:'gemengd.txt', expect:{ out:'localhost ok\n127.0.0.1 ok', err:'^2 hosts onbereikbaar', exit:1 } },
      { name:'onbereikbare host op stderr', args:'gemengd.txt', expect:{ err:'^nas\\.lokaal onbereikbaar' } },
      { name:'leeg bestand', args:'leeg.txt', expect:{ out:'', err:'Fout in hostcheck\\.sh: leeg\\.txt', exit:2 } },
      { name:'bestand ontbreekt', args:'weg.txt', expect:{ out:'', err:'weg\\.txt bestaat niet', exit:2 } },
    ],
  },
  {
    id:'logteller', lesson:'09-bash-proefexamen', title:'Proefexamen: logteller met filter', type:'bash', script:'logteller.sh',
    q:q('Richttijd: 20 minuten, zonder cursus. Schrijf `logteller.sh logbestand [code]`. Een logbestand ziet er zo uit:', '```', 'INFO start', 'ERROR 404 /index.html', 'ERROR 500 /api/a b', 'INFO ERROR 404 gezien', '```', 'Enkel lijnen die **beginnen** met `ERROR`, een code van 3 cijfers en een pad tellen als fout.', '', '- Toon per fout `Code 404: /index.html`. Het pad kan spaties bevatten.', '- Met een tweede argument tellen en tonen enkel fouten met die code.', '- Toon op het einde `2 van 4 lijnen zijn fouten (50.0%)`, met 1 decimaal. Alle lijnen van het bestand tellen mee in het totaal. Rekenen doe je met `bc`; afronden of afkappen maakt in de tests niets uit.', '- Geen enkele fout gevonden: toon enkel `Geen fouten`, exit code 0.', '- Logbestand ontbreekt, bestaat niet of is leeg: `Usage: logteller.sh logbestand [code]` op stderr, exit code 1.', '- De code is niet precies 3 cijfers: `<code> is geen geldige code` op stderr, exit code 2.'),
    hints:['Regex met 2 groepen: `^ERROR ([0-9]{3}) (.*)$`', 'Lees `BASH_REMATCH` uit in variabelen voor je een andere `=~` doet.', 'Bij de filter: tel enkel als `[ -z "$filter" -o "$code" = "$filter" ]`.', 'Eerst maal 100, dan delen: `scale=1; $fouten*100/$totaal`.'],
    files:{ 'web.log':'INFO start\nERROR 404 /index.html\nERROR 500 /api/a b\nINFO ERROR 404 gezien\n', 'groot.log':'ERROR 404 /a\nINFO x\nERROR 500 /b\nERROR 404 /c d\nWARN 404 /e\nERROR 40 /f\nINFO y\nINFO z\n', 'goed.log':'INFO start\nINFO stop\n', 'leeg.log':'' },
    solution:sh`#!/bin/bash
# Functie:    telt en toont de ERROR lijnen in een logbestand
# Naam:       logteller.sh
# Argumenten: $1 logbestand, $2 code (optioneel)
# Requires:   bc
# Exit:       1 = bestand ontbreekt of leeg, 2 = foute code

if ! [ -s "$1" ]; then
  echo "Usage: logteller.sh logbestand [code]" >&2
  exit 1
fi
filter="$2"
regex="^[0-9]{3}$"
if [ $# -gt 1 ] && ! [[ $filter =~ $regex ]]; then
  echo "$filter is geen geldige code" >&2
  exit 2
fi

regex="^ERROR ([0-9]{3}) (.*)$"
totaal=0
fouten=0
while IFS= read -r lijn
do
  totaal=$((totaal+1))
  if [[ $lijn =~ $regex ]]; then
    code="§{BASH_REMATCH[1]}"
    pad="§{BASH_REMATCH[2]}"
    if [ -z "$filter" -o "$code" = "$filter" ]; then
      fouten=$((fouten+1))
      echo "Code $code: $pad"
    fi
  fi
done < "$1"

if [ $fouten -eq 0 ]; then
  echo "Geen fouten"
  exit 0
fi
procent=$(echo "scale=1; $fouten*100/$totaal" | bc)
echo "$fouten van $totaal lijnen zijn fouten ($procent%)"
`,
    tests:[
      { name:'alle fouten', args:'web.log', expect:{ out:'Code 404: /index.html\nCode 500: /api/a b\n2 van 4 lijnen zijn fouten (50.0%)', exit:0 } },
      { name:'fout percentage met decimaal', args:'groot.log', expect:{ out:'Code 404: /a\nCode 500: /b\nCode 404: /c d\n3 van 8 lijnen zijn fouten (37.5%)' } },
      { name:'filter op 404', args:'groot.log 404', expect:{ out:'Code 404: /a\nCode 404: /c d\n2 van 8 lijnen zijn fouten (25.0%)' } },
      { name:'filter zonder treffers', args:'groot.log 403', expect:{ out:'Geen fouten', exit:0 } },
      { name:'log zonder fouten', args:'goed.log', expect:{ out:'Geen fouten', exit:0 } },
      { name:'code van 4 cijfers', args:'web.log 4040', expect:{ out:'', err:'4040 is geen geldige code', exit:2 } },
      { name:'leeg bestand', args:'leeg.log', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Usage', exit:1 } },
    ],
  },
  {
    id:'maakgebruikers', lesson:'09-bash-proefexamen', title:'Proefexamen: gebruikers aanmaken uit csv', type:'bash', script:'maakgebruikers.sh', user:'root',
    q:q('Richttijd: 20 minuten, zonder cursus. Schrijf `maakgebruikers.sh bestand.csv`. Elke lijn is `login,Volledige Naam`.', '', 'Controleer in deze volgorde, telkens met een melding op stderr:', '1. Niet precies 1 argument: `Usage: sudo ./maakgebruikers.sh bestand.csv`, exit code 1.', '2. Geen root (test met `id -u`): `Opstarten als root gebruiker`, exit code 2.', '3. Bestand ontbreekt of is leeg: `<bestand> bestaat niet of is leeg`, exit code 3.', '', 'Daarna per lijn:', '- Zonder komma: `Ongeldige lijn: <lijn>` op stderr, en ga verder.', '- Bestaat de login al (`getent passwd login` lukt): `<login> bestaat al` op stderr, en ga verder.', '- Anders maak je de gebruiker met `useradd -c "Volledige Naam" login`. Lukt dat, toon dan `<login> aangemaakt (Volledige Naam)`. Lukt het niet, toon `<login> aanmaken mislukt` op stderr.', '', 'Toon op het einde `<aantal> gebruikers aangemaakt`, exit code 0.'),
    hints:['Skelet: `$#`, root, bestand, dan de lus met `while IFS= read -r lijn`.', '`${lijn%%,*}` is alles voor de eerste komma, `${lijn#*,}` alles erna.', 'Is er een komma? Dan verschilt `${lijn/,}` van `$lijn`. Een regex `^([^,]+),(.+)$` kan ook.', 'Gebruik geen `exit` in de lus.'],
    files:{ 'nieuw.csv':'an,An Peeters\njan,Jan Celis\npiet,Piet De Boedt\n', 'fout.csv':'geenkomma\nroot,Baas\ntom,Tom Maes\n', 'leeg.csv':'', '/etc/passwd':'root:x:0:0:root:/root:/bin/bash\njan:x:1001:1001:Jan Celis:/home/jan:/bin/bash\n' },
    solution:sh`#!/bin/bash
# Functie:    maakt gebruikers aan uit een csv bestand (login,volledige naam)
# Naam:       maakgebruikers.sh
# Argumenten: $1 csv bestand
# Exit:       1 = fout gebruik, 2 = geen root, 3 = bestand ontbreekt of leeg

function fout() {
  # $1 = melding, $2 = exit code
  echo "$1" >&2
  exit "$2"
}

[ $# -eq 1 ] || fout "Usage: sudo ./maakgebruikers.sh bestand.csv" 1
[ "$(id -u)" = "0" ] || fout "Opstarten als root gebruiker" 2
[ -s "$1" ] || fout "$1 bestaat niet of is leeg" 3

teller=0
while IFS= read -r lijn
do
  login="§{lijn%%,*}"          # alles voor de eerste komma
  naam="§{lijn#*,}"            # alles na de eerste komma
  if [ "$lijn" = "§{lijn/,}" ]; then
    echo "Ongeldige lijn: $lijn" >&2
  elif getent passwd "$login" >/dev/null; then
    echo "$login bestaat al" >&2
  elif useradd -c "$naam" "$login"; then
    echo "$login aangemaakt ($naam)"
    teller=$((teller+1))
  else
    echo "$login aanmaken mislukt" >&2
  fi
done < "$1"
echo "$teller gebruikers aangemaakt"
`,
    tests:[
      { name:'twee nieuwe, 1 bestaat al', args:'nieuw.csv', expect:{ out:'an aangemaakt (An Peeters)\npiet aangemaakt (Piet De Boedt)\n2 gebruikers aangemaakt', err:'^jan bestaat al', exit:0, files:{ '/etc/passwd':'root:x:0:0:root:/root:/bin/bash\njan:x:1001:1001:Jan Celis:/home/jan:/bin/bash\nan:x:1003:1000:An Peeters:/home/an:/bin/bash\npiet:x:1004:1000:Piet De Boedt:/home/piet:/bin/bash' } } },
      { name:'lijn zonder komma, lus loopt door', args:'fout.csv', expect:{ out:'tom aangemaakt (Tom Maes)\n1 gebruikers aangemaakt', err:'^Ongeldige lijn: geenkomma', exit:0 } },
      { name:'geen root', args:'nieuw.csv', user:'student', expect:{ out:'', err:'root', exit:2 } },
      { name:'geen root en geen argument: usage eerst', args:'', user:'student', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'leeg bestand', args:'leeg.csv', expect:{ out:'', err:'leeg\\.csv bestaat niet of is leeg', exit:3 } },
    ],
  },
  {
    id:'instelling', lesson:'09-bash-proefexamen', title:'Proefexamen: configuratiebestand lezen en wijzigen', type:'bash', script:'instelling.sh',
    q:q('Richttijd: 20 minuten, zonder cursus. Schrijf `instelling.sh bestand sleutel [waarde]`. Het bestand heeft lijnen `sleutel=waarde`.', '', '- Minder dan 2 of meer dan 3 argumenten: `Usage: instelling.sh bestand sleutel [waarde]` op stderr, exit code 1.', '- Bestand bestaat niet: `<bestand> bestaat niet` op stderr, exit code 2.', '- Zonder waarde: toon de huidige waarde. Het bestand verandert niet.', '- Met waarde: vervang de waarde op dezelfde plaats in het bestand en toon niets. Alle andere lijnen, ook commentaar en lege lijnen, blijven gelijk.', '- Sleutel niet gevonden: `<sleutel> niet gevonden` op stderr, exit code 3. Het bestand verandert niet.', '', 'De sleutel moet volledig kloppen: `port` is niet hetzelfde als `portaal`, en `#port=1` is commentaar. Een waarde mag spaties, `/` en `=` bevatten. Elke sleutel komt hoogstens 1 keer voor en bestaat enkel uit letters.'),
    hints:['Regex: `^${sleutel}=(.*)$`, tussen dubbele quotes bij de toekenning zodat de sleutel ingevuld wordt.', 'Schrijf nooit naar het bestand dat je aan het lezen bent. Schrijf naar `"$bestand.tmp"` en doe op het einde `mv`.', 'Bepaal met `$#` of er een waarde gegeven is.'],
    files:{ 'app.conf':'# instellingen\nportaal=intern\nport=8080\n\n#titel=oud\ntitel=Mijn site = top\nmap=/var/www\n' },
    solution:sh`#!/bin/bash
# Functie:    leest of wijzigt een instelling (sleutel=waarde)
# Naam:       instelling.sh
# Argumenten: $1 bestand, $2 sleutel, $3 nieuwe waarde (optioneel)
# Exit:       1 = fout gebruik, 2 = bestand ontbreekt, 3 = sleutel niet gevonden

if [ $# -lt 2 -o $# -gt 3 ]; then
  echo "Usage: instelling.sh bestand sleutel [waarde]" >&2
  exit 1
fi
bestand="$1"
sleutel="$2"
if ! [ -f "$bestand" ]; then
  echo "$bestand bestaat niet" >&2
  exit 2
fi

regex="^§{sleutel}=(.*)$"
gevonden="nee"
tmpbestand="$bestand.$$"       # $$ maakt de naam uniek
: > "$tmpbestand"

while IFS= read -r lijn
do
  if [[ $lijn =~ $regex ]]; then
    gevonden="ja"
    if [ $# -eq 3 ]; then
      lijn="$sleutel=$3"
    else
      echo "§{BASH_REMATCH[1]}"
    fi
  fi
  echo "$lijn" >> "$tmpbestand"
done < "$bestand"

if [ $# -eq 3 -a "$gevonden" = "ja" ]; then
  mv "$tmpbestand" "$bestand"
else
  rm "$tmpbestand"
fi

if [ "$gevonden" = "nee" ]; then
  echo "$sleutel niet gevonden" >&2
  exit 3
fi
`,
    tests:[
      { name:'waarde lezen, niet verwarren met portaal', args:'app.conf port', expect:{ out:'8080', exit:0, files:{ 'app.conf':'# instellingen\nportaal=intern\nport=8080\n\n#titel=oud\ntitel=Mijn site = top\nmap=/var/www' } } },
      { name:'waarde met spaties en =', args:'app.conf titel', expect:{ out:'Mijn site = top', exit:0 } },
      { name:'waarde wijzigen', args:'app.conf port 9090', expect:{ out:'', exit:0, files:{ 'app.conf':'# instellingen\nportaal=intern\nport=9090\n\n#titel=oud\ntitel=Mijn site = top\nmap=/var/www' } } },
      { name:'nieuwe waarde met / en spatie', args:'app.conf map "/srv/mijn site"', expect:{ out:'', exit:0, files:{ 'app.conf':'# instellingen\nportaal=intern\nport=8080\n\n#titel=oud\ntitel=Mijn site = top\nmap=/srv/mijn site' } } },
      { name:'sleutel niet gevonden, bestand blijft gelijk', args:'app.conf kleur rood', expect:{ out:'', err:'kleur niet gevonden', exit:3, files:{ 'app.conf':'# instellingen\nportaal=intern\nport=8080\n\n#titel=oud\ntitel=Mijn site = top\nmap=/var/www' } } },
      { name:'bestand bestaat niet', args:'weg.conf port', expect:{ out:'', err:'weg\\.conf bestaat niet', exit:2 } },
      { name:'1 argument', args:'app.conf', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'vier argumenten', args:'app.conf titel nieuwe site', expect:{ out:'', err:'Usage', exit:1 } },
    ].map(t => ({ setup:'mkdir -p /tmp', ...t })), // mktemp heeft /tmp nodig
  },
]
