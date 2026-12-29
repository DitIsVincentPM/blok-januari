// sh`...`: backslashes blijven staan, en §{x} wordt de bash-schrijfwijze met een dollarteken.
const sh = s => String.raw(s).replaceAll('§{', '${')
const q = (...l) => l.join('\n')

export default [
  {
    id:'systeem', lesson:'01-bash-h1-scripting', title:'Uitvoer van commando\'s invullen', type:'bash', script:'systeem.sh',
    q:q('Schrijf `systeem.sh`. Het toont twee lijnen, in deze vorm:', '```', 'Dit toestel draait AlmaLinux 9.8 (Olive Jaguar)', 'Er zijn 5 lijnen in /etc/passwd', '```', '- De naam haal je uit de lijn `PRETTY_NAME="..."` van `/etc/os-release`, zonder de quotes.', '- Het aantal lijnen tel je met een commando. Niets mag vast in je script staan: de tests gebruiken andere bestanden.'),
    hints:['`$(commando)` vult de uitvoer van een commando in.', '`grep PRETTY` houdt 1 lijn over. `cut -d\\" -f2` neemt wat tussen de quotes staat.', '`wc -l < bestand` toont enkel het getal, `wc -l bestand` ook de naam.'],
    files:{ '/etc/os-release':'NAME="AlmaLinux"\nVERSION="9.8 (Olive Jaguar)"\nID="almalinux"\nPRETTY_NAME="AlmaLinux 9.8 (Olive Jaguar)"\nHOME_URL="https://almalinux.org/"\n' },
    solution:sh`#!/bin/bash
# Functie: toont het OS en het aantal lijnen in /etc/passwd
osversie=$(grep 'PRETTY' /etc/os-release | cut -d\" -f2)
aantal=$(wc -l < /etc/passwd)
echo "Dit toestel draait $osversie"
echo "Er zijn $aantal lijnen in /etc/passwd"
`,
    why:'Bij `wc -l < /etc/passwd` opent de shell het bestand. `wc` kent de naam dan niet en toont enkel het getal.',
    tests:[
      { name:'AlmaLinux met 5 lijnen', expect:{ out:'Dit toestel draait AlmaLinux 9.8 (Olive Jaguar)\nEr zijn 5 lijnen in /etc/passwd', exit:0 } },
      { name:'ander systeem met 2 lijnen', files:{ '/etc/os-release':'PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\n', '/etc/passwd':'root:x:0:0:root:/root:/bin/bash\nan:x:1000:1000:An:/home/an:/bin/bash\n' }, expect:{ out:'Dit toestel draait Ubuntu 24.04 LTS\nEr zijn 2 lijnen in /etc/passwd' } },
    ],
  },
  {
    id:'loglijn', lesson:'01-bash-h1-scripting', title:'Redirection: een lijn in een logbestand', type:'bash', script:'loglijn.sh',
    q:q('Schrijf `loglijn.sh`. Het voegt alle argumenten samen als **1 lijn** toe aan `log.txt` in de huidige directory.', '', '`./loglijn.sh server is gestart` voegt de lijn `server is gestart` toe.', '', '- De oude inhoud van `log.txt` blijft staan. Bestaat het bestand niet, dan wordt het gemaakt.', '- Meerdere spaties binnen een argument tussen quotes blijven bewaard.', '- Toon op het scherm `Bewaard`.', '- Zonder argumenten: toon `Geen bericht` op **stderr**, verander niets en stop met exit code 1.'),
    hints:['`>` overschrijft, `>>` voegt toe.', '`"$*"` maakt van alle argumenten 1 string.', '`echo "Geen bericht" >&2` schrijft naar het foutkanaal.'],
    files:{ 'log.txt':'eerste lijn\n' },
    solution:sh`#!/bin/bash
# Functie:    voegt een bericht toe aan log.txt
# Argumenten: het bericht
if [ $# -eq 0 ]; then
  echo "Geen bericht" >&2
  exit 1
fi
echo "$*" >> log.txt
echo "Bewaard"
`,
    tests:[
      { name:'drie woorden', args:'server is gestart', expect:{ out:'Bewaard', exit:0, files:{ 'log.txt':'eerste lijn\nserver is gestart' } } },
      { name:'dubbele spatie tussen quotes', args:'"code  404" gezien', expect:{ files:{ 'log.txt':'eerste lijn\ncode  404 gezien' } } },
      { name:'log.txt bestaat nog niet', args:'start', setup:'rm log.txt', expect:{ out:'Bewaard', files:{ 'log.txt':'start' } } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Geen bericht', exit:1, files:{ 'log.txt':'eerste lijn' } } },
    ],
  },
  {
    id:'soort', lesson:'02-bash-h2-loops', title:'Bestanden testen in een lus', type:'bash', script:'soort.sh',
    q:q('Schrijf `soort.sh`. Het krijgt 1 of meer namen en toont per naam 1 lijn:', '', '| Situatie | Uitvoer |', '|---|---|', '| directory | `naam: directory` |', '| bestand van 0 bytes | `naam: leeg bestand` |', '| bestand met inhoud | `naam: gewoon bestand` |', '| bestaat niet | `naam bestaat niet` op **stderr** |', '', '- Het script loopt altijd alle namen af. Namen met spaties moeten werken.', '- Exit code 1 als minstens 1 naam niet bestaat, anders 0.', '- Zonder argumenten: `Usage: soort.sh naam...` op stderr en exit code 2.'),
    hints:['`for naam in "$@"` houdt een naam met spaties in 1 stuk.', 'Test eerst `-d`, dan `-s`, dan `-f`. Zo kom je bij `-f` enkel nog met een leeg bestand.', 'Onthoud in een variabele dat er iets ontbrak en gebruik die na de lus bij `exit`.'],
    files:{ 'map/a.txt':'a\n', 'notas.txt':'hallo\n', 'leeg.txt':'', 'mijn notas.txt':'x\n' },
    solution:sh`#!/bin/bash
# Functie:    toont welk soort bestand elk argument is
# Argumenten: 1 of meer namen
# Exit:       1 = minstens 1 naam bestaat niet, 2 = geen argumenten
if [ $# -eq 0 ]; then
  echo "Usage: soort.sh naam..." >&2
  exit 2
fi
status=0
for naam in "$@"
do
  if [ -d "$naam" ]; then
    echo "$naam: directory"
  elif [ -s "$naam" ]; then
    echo "$naam: gewoon bestand"
  elif [ -f "$naam" ]; then
    echo "$naam: leeg bestand"
  else
    echo "$naam bestaat niet" >&2
    status=1
  fi
done
exit $status
`,
    tests:[
      { name:'directory, bestand en leeg bestand', args:'map notas.txt leeg.txt', expect:{ out:'map: directory\nnotas.txt: gewoon bestand\nleeg.txt: leeg bestand', err:false, exit:0 } },
      { name:'naam met een spatie', args:'"mijn notas.txt"', expect:{ out:'mijn notas.txt: gewoon bestand', exit:0 } },
      { name:'ontbrekend bestand vooraan, lus loopt door', args:'weg.txt notas.txt', expect:{ out:'notas.txt: gewoon bestand', err:'weg\\.txt bestaat niet', exit:1 } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Usage', exit:2 } },
    ],
  },
  {
    id:'gebruikers', lesson:'02-bash-h2-loops', title:'Gewone gebruikers zoeken', type:'bash', script:'gebruikers.sh',
    q:q('Schrijf `gebruikers.sh`. Het doorloopt `/etc/passwd` lijn per lijn en toont de naam van elke gebruiker met een user ID (derde veld) van **1000 of hoger**:', '```', 'Gewone gebruikers op het systeem:', 'student', 'jan', '```', 'Een lijn waar het derde veld geen getal is, sla je over. Er mag daarbij geen foutmelding op het scherm komen.'),
    hints:['`IFS=$\'\\n\'` voor de `for`, zodat `Jan Celis` geen twee rondes geeft. Of gebruik `while IFS= read -r lijn`.', '`nummer=$(echo "$lijn" | cut -d: -f3)`', '`[ "$nummer" -ge 1000 ] 2>/dev/null` vangt een foute waarde op.'],
    solution:sh`#!/bin/bash
# Functie: toont alle gewone gebruikers (user ID vanaf 1000)
echo "Gewone gebruikers op het systeem:"
IFS=$'\n'
for lijn in $(cat /etc/passwd)
do
  nummer=$(echo "$lijn" | cut -d: -f3)
  if [ "$nummer" -ge 1000 ] 2>/dev/null; then
    echo "$lijn" | cut -d: -f1
  fi
done
unset IFS
`,
    tests:[
      { name:'standaardsysteem', expect:{ out:'Gewone gebruikers op het systeem:\nstudent\njan', err:false } },
      { name:'grens 999 en 1000, foute lijn', files:{ '/etc/passwd':'root:x:0:0:root:/root:/bin/bash\nnet:x:999:999:Zaal 2000 Gent:/:/sbin/nologin\neen:x:1000:1000:Eerste Gebruiker:/home/een:/bin/bash\nstuk:x:abc:5000:Kapotte lijn:/:/bin/bash\nlaat:x:20001:20001::/home/laat:/bin/bash\n' }, expect:{ out:'Gewone gebruikers op het systeem:\neen\nlaat', err:false } },
    ],
  },
  {
    id:'bug-namen', lesson:'02-bash-h2-loops', title:'Zoek de fouten: genummerde namen', type:'bash', script:'nummer.sh',
    q:q('Dit script bevat **vier fouten**. Verbeter het zodat het dit doet:', '', '- Elke lijn uit `namen.txt` verschijnt met een nummer: `1. Jan Celis`, `2. An`, ...', '- Is het bestand leeg, dan verschijnt enkel `Geen namen` op **stderr** en is de exit code 1.', '', 'Voer het script eerst uit en lees de foutmeldingen. `namen.txt` heeft geen lege lijnen.'),
    hints:['Start met `bash -n nummer.sh` in je hoofd: welke spaties horen er rond `[` en `]`?', 'Bij een toekenning hoort geen `$` voor de naam.', 'Waarop knipt `for` de uitvoer van `cat`? Denk aan `IFS`.', 'De vierde fout: waar gaat de melding naartoe en welke exit code volgt er?'],
    files:{ 'namen.txt':'Jan Celis\nAn\nPiet De Boedt\n' },
    starter:sh`#!/bin/bash
# Functie: toont elke naam uit namen.txt met een nummer
nr=0
for naam in $(cat namen.txt)
do
  $nr=$((nr+1))
  echo "$nr. $naam"
done
if [ $nr -eq 0]; then
  echo "Geen namen"
fi
`,
    solution:sh`#!/bin/bash
# Functie: toont elke naam uit namen.txt met een nummer
nr=0
IFS=$'\n'
for naam in $(cat namen.txt)
do
  nr=$((nr+1))
  echo "$nr. $naam"
done
unset IFS
if [ $nr -eq 0 ]; then
  echo "Geen namen" >&2
  exit 1
fi
`,
    why:q('1. Zonder `IFS=$\'\\n\'` knipt `for` ook op spaties: `Jan Celis` wordt 2 rondes.', '2. `$nr=...`: bash vult `$nr` in en zoekt een commando `0=1`.', '3. `0]` is 1 woord, dus `[` vindt zijn sluitende haak niet.', '4. Een fout hoort op `>&2` met een `exit` verschillend van 0.'),
    tests:[
      { name:'namen met spaties', expect:{ out:'1. Jan Celis\n2. An\n3. Piet De Boedt', err:false, exit:0 } },
      { name:'leeg bestand', files:{ 'namen.txt':'' }, expect:{ out:'', err:'Geen namen', exit:1 } },
    ],
  },
  {
    id:'bug-kopie', lesson:'03-bash-h3-best-practices', title:'Zoek de fouten: exit codes', type:'bash', script:'kopie.sh',
    q:q('`kopie.sh bestand` kopieert een bestand naar de directory `backup`. Het lijkt te werken, maar meldt succes als het mislukt. Verbeter het:', '', '- Niet precies 1 argument: `Usage: kopie.sh bestand` op **stderr**, exit code 1. Er mag dan geen directory `backup` gemaakt worden.', '- Gelukt: `Kopie klaar` en exit code 0.', '- Kopiëren mislukt: `Kopie mislukt` op **stderr**, exit code 2, en geen `Kopie klaar`.'),
    hints:['Wat stopt `exit` als het tussen ronde haken staat?', 'Van welk commando is `$?` de exit code op het moment dat je hem test?', 'Gebruik `{ ...; }` in plaats van `( ... )`, en `if ! cp ...; then`.'],
    files:{ 'verslag.txt':'mijn verslag\n', 'mijn verslag.txt':'met spatie\n' },
    starter:sh`#!/bin/bash
# Functie:    kopieert een bestand naar de directory backup
# Argumenten: $1 bestand
[ $# -eq 1 ] || (echo "Usage: kopie.sh bestand" && exit 1)

mkdir -p backup
cp $1 backup/ 2>/dev/null
echo "Kopie klaar"
if [ $? -ne 0 ]; then
  echo "Kopie mislukt"
  exit 2
fi
`,
    solution:sh`#!/bin/bash
# Functie:    kopieert een bestand naar de directory backup
# Argumenten: $1 bestand
# Exit:       1 = fout gebruik, 2 = kopie mislukt
[ $# -eq 1 ] || { echo "Usage: kopie.sh bestand" >&2; exit 1; }

mkdir -p backup
if ! cp "$1" backup/ 2>/dev/null; then
  echo "Kopie mislukt" >&2
  exit 2
fi
echo "Kopie klaar"
`,
    why:'Ronde haken starten een subshell: `exit` stopt enkel die subshell. `$?` na een `echo` is altijd de exit code van die `echo`, dus 0. En zonder quotes rond `$1` valt een naam met een spatie in stukken.',
    tests:[
      { name:'gewoon bestand', args:'verslag.txt', expect:{ out:'Kopie klaar', exit:0, files:{ 'backup/verslag.txt':'mijn verslag' } } },
      { name:'naam met een spatie', args:'"mijn verslag.txt"', expect:{ out:'Kopie klaar', exit:0, files:{ 'backup/mijn verslag.txt':'met spatie' } } },
      { name:'bestand bestaat niet', args:'weg.txt', expect:{ out:'', err:'Kopie mislukt', exit:2 } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'twee argumenten, niets gekopieerd', args:'verslag.txt "mijn verslag.txt"', expect:{ out:'', err:'Usage', exit:1, files:{ 'backup/verslag.txt':null, 'backup/mijn verslag.txt':null } } },
    ],
  },
  {
    id:'maakcron', lesson:'03-bash-h3-best-practices', title:'Best practices: een crontaak maken als root', type:'bash', script:'maakcron.sh', user:'root',
    q:q('Schrijf `maakcron.sh commando`. Het maakt een crontaak die elke minuut een commando uitvoert. Controleer in **deze volgorde**:', '', '1. Eerste argument is `-h` of `--help`: toon `Usage: sudo ./maakcron.sh commando` op gewone uitvoer, exit code 0. Dit mag iedereen vragen.', '2. Niet als root uitgevoerd (test met `id -u`): `Opstarten als root gebruiker` op stderr, exit code 1.', '3. Geen argument: dezelfde usage, maar op stderr, exit code 2.', '4. Het argument is geen gewoon bestand of niet uitvoerbaar: `<argument> is geen uitvoerbaar bestand` op stderr, exit code 3.', '', 'Is alles in orde, dan schrijf je naar `/etc/cron.d/<naam>.cron` precies deze lijn, met het argument zoals het gegeven werd:', '```', '* * * * * root /home/student/backup.sh', '```', '`<naam>` is de bestandsnaam zonder pad, hier `backup.sh`. Toon daarna `/etc/cron.d/backup.sh.cron is aangemaakt`.'),
    hints:['Schrijf eerst de vier controles, elk met een eigen `if ... exit ... fi`.', '`[ "$(id -u)" != "0" ]` is de rootcontrole. `$(basename "$1")` geeft de naam zonder pad.', 'Zet de sterretjes tussen dubbele quotes, anders vult bash er bestandsnamen in: `echo "* * * * * root $1" > "$cronfile"`.'],
    files:{ 'backup.sh':'#!/bin/bash\necho backup\n', 'notas.txt':'geen script\n', 'map/x.txt':'x\n' },
    solution:sh`#!/bin/bash
# Functie:    maakt een crontaak die elke minuut loopt
# Naam:       maakcron.sh
# Argumenten: $1 uitvoerbaar bestand, of -h, --help
# Exit:       1 = geen root, 2 = geen argument, 3 = geen uitvoerbaar bestand
usage="Usage: sudo ./maakcron.sh commando"

if [ "$1" = "-h" -o "$1" = "--help" ]; then
  echo "$usage"
  exit 0
fi
if [ "$(id -u)" != "0" ]; then
  echo "Opstarten als root gebruiker" >&2
  exit 1
fi
if [ $# -lt 1 ]; then
  echo "$usage" >&2
  exit 2
fi
if ! [ -f "$1" -a -x "$1" ]; then
  echo "$1 is geen uitvoerbaar bestand" >&2
  exit 3
fi

cronfile="/etc/cron.d/$(basename "$1").cron"
echo "* * * * * root $1" > "$cronfile"
echo "$cronfile is aangemaakt"
`,
    tests:[
      { name:'taak aanmaken', args:'/home/student/backup.sh', setup:'chmod +x backup.sh', expect:{ out:'/etc/cron.d/backup.sh.cron is aangemaakt', exit:0, files:{ '/etc/cron.d/backup.sh.cron':'* * * * * root /home/student/backup.sh' } } },
      { name:'--help zonder root', args:'--help', user:'student', expect:{ out:'Usage: sudo ./maakcron.sh commando', err:false, exit:0 } },
      { name:'-h', args:'-h', expect:{ out:'Usage: sudo ./maakcron.sh commando', exit:0 } },
      { name:'geen root', args:'/home/student/backup.sh', user:'student', setup:'chmod +x backup.sh', expect:{ out:'', err:'root', exit:1, files:{ '/etc/cron.d/backup.sh.cron':null } } },
      { name:'geen root en geen argument: root eerst', args:'', user:'student', expect:{ out:'', exit:1 } },
      { name:'geen argument', args:'', expect:{ out:'', err:'Usage', exit:2 } },
      { name:'bestand niet uitvoerbaar', args:'notas.txt', expect:{ out:'', err:'notas\\.txt is geen uitvoerbaar bestand', exit:3, files:{ '/etc/cron.d/notas.txt.cron':null } } },
      { name:'directory', args:'map', expect:{ out:'', err:'geen uitvoerbaar bestand', exit:3 } },
    ],
  },
]
