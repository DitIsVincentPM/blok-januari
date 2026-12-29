// sh`...`: backslashes blijven staan, en §{x} wordt de bash-schrijfwijze met een dollarteken.
const sh = s => String.raw(s).replaceAll('§{', '${')
const q = (...l) => l.join('\n')
const verbied = (...n) => Object.fromEntries(n.map(c => [c, `echo "${c} mag je hier niet gebruiken:" >&2; exit 1`]))

export default [
  {
    id:'linecount', lesson:'04-bash-h4-functies-tellen', title:'Lijnen tellen zonder wc', type:'bash', script:'linecount.sh',
    q:q('Schrijf `linecount.sh bestand`. Het telt de lijnen met een lus en een teller en toont het aantal en de naam, zoals `wc -l`:', '```', '4 namen.txt', '```', '- `wc` gebruiken mag niet.', '- Lege lijnen tellen mee. Een leeg bestand geeft `0`.', '- Geen argument of geen bestaand bestand: `Usage: linecount.sh bestand` op stderr en exit code 1.'),
    hints:['`while IFS= read -r lijn ... done < "$1"` leest ook lege lijnen.', 'Eentje bijtellen: `teller=$((teller+1))`.', 'Schrijf je `cat bestand | while ...`, dan loopt de lus in een subshell en is de teller erna weer 0.'],
    files:{ 'namen.txt':'jan\n\nan\npiet de boedt\n', 'leeg.txt':'', 'mijn lijst.txt':'a\nb\n' }, mock:verbied('wc'),
    solution:sh`#!/bin/bash
# Functie:    telt het aantal lijnen in een bestand
# Argumenten: $1 bestand
if ! [ -f "$1" ]; then
  echo "Usage: linecount.sh bestand" >&2
  exit 1
fi
teller=0
while IFS= read -r lijn
do
  teller=$((teller+1))
done < "$1"
echo "$teller $1"
`,
    why:'De modeloplossing van de cursus gebruikt `for` met `cat -n`. Dat werkt ook: door het nummer vooraan is geen enkele lijn nog leeg.',
    tests:[
      { name:'bestand met een lege lijn', args:'namen.txt', expect:{ out:'4 namen.txt', exit:0 } },
      { name:'leeg bestand', args:'leeg.txt', expect:{ out:'0 leeg.txt', exit:0 } },
      { name:'naam met een spatie', args:'"mijn lijst.txt"', expect:{ out:'2 mijn lijst.txt' } },
      { name:'bestand bestaat niet', args:'weg.txt', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Usage', exit:1 } },
    ],
  },
  {
    id:'procent', lesson:'04-bash-h4-functies-tellen', title:'Functies en juist afronden met bc', type:'bash', script:'procent.sh',
    q:q('Schrijf `procent.sh deel totaal`. `./procent.sh 2 3` toont:', '```', '2 van 3 is 66.7%', '```', '- Rond juist af op **1 decimaal** (niet afkappen). Gebruik `bc`. Toon altijd 1 decimaal, bv. `50.0%`.', '- Niet precies 2 argumenten: `Usage: procent.sh deel totaal` op stderr, exit code 1.', '- Een argument dat geen geheel getal is: `<argument> is geen getal` op stderr, exit code 2.', '- Totaal is 0: `Totaal mag niet 0 zijn` op stderr, exit code 3.', '', 'Oefen met functies: `fout` (melding en exit code) en `procent` (geeft het resultaat terug met `echo`). De tests kijken enkel naar het resultaat. Je mag ervan uitgaan dat het percentage minstens 1 is.'),
    hints:['Vermenigvuldig eerst met 100 en deel dan.', 'De getaltest: `[ "$1" -eq "$1" ] 2>/dev/null`', '`echo "scale=3; x=$1*100/$2; scale=1; (x+0.05)/1" | bc`'],
    solution:sh`#!/bin/bash
# Functie:    berekent een percentage, afgerond op 1 decimaal
# Argumenten: $1 deel, $2 totaal
# Requires:   bc
# Exit:       1 = fout gebruik, 2 = geen getal, 3 = totaal is 0

function fout() {
  # $1 = melding, $2 = exit code
  echo "$1" >&2
  exit "$2"
}

function procent() {
  # $1 = deel, $2 = totaal
  echo "scale=3; x=$1*100/$2; scale=1; (x+0.05)/1" | bc
}

[ $# -eq 2 ] || fout "Usage: procent.sh deel totaal" 1
for getal in "$1" "$2"
do
  [ "$getal" -eq "$getal" ] 2>/dev/null || fout "$getal is geen getal" 2
done
[ "$2" -ne 0 ] || fout "Totaal mag niet 0 zijn" 3

echo "$1 van $2 is $(procent "$1" "$2")%"
`,
    why:'`fout` staat hier rechtstreeks in het hoofdprogramma. Roep je een functie met `exit` op binnen `$( )`, dan stopt enkel die subshell.',
    tests:[
      { name:'2 van 3, naar boven afronden', args:'2 3', expect:{ out:'2 van 3 is 66.7%', exit:0 } },
      { name:'1 van 3, naar beneden afronden', args:'1 3', expect:{ out:'1 van 3 is 33.3%' } },
      { name:'1 van 2, toch 1 decimaal', args:'1 2', expect:{ out:'1 van 2 is 50.0%' } },
      { name:'7 van 7', args:'7 7', expect:{ out:'7 van 7 is 100.0%' } },
      { name:'1 argument', args:'5', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'tekst als totaal', args:'5 tien', expect:{ out:'', err:'tien is geen getal', exit:2 } },
      { name:'totaal 0', args:'5 0', expect:{ out:'', err:'Totaal mag niet 0 zijn', exit:3 } },
    ],
  },
  {
    id:'padinfo', lesson:'05-bash-h5-parameter-substitutie', title:'Een pad ontleden met # en %', type:'bash', script:'padinfo.sh',
    q:q('Schrijf `padinfo.sh pad`. `./padinfo.sh /home/jan/foto.tar.gz` toont:', '```', 'map: /home/jan', 'naam: foto.tar.gz', 'zonder extensie: foto.tar', 'extensie: gz', '```', '- Gebruik enkel parameter substitutie. `basename`, `dirname`, `cut`, `sed`, `awk` en `grep` mogen niet.', '- Het pad heeft altijd minstens 1 `/` en de naam heeft altijd een extensie. Het bestand hoeft niet te bestaan.', '- Zonder argument: `Usage: padinfo.sh pad` op stderr en een exit code verschillend van 0. Dat kan in 1 lijn met `${1:?...}`.'),
    hints:['`#` knipt vooraan, `%` achteraan. Dubbel is het langste stuk.', 'Je beschrijft wat **weg** moet. Voor de naam: alles tot en met de laatste `/`, dus `##*/`.', 'Bereken eerst `naam`, en haal daaruit de extensie.'],
    mock:verbied('basename', 'dirname', 'cut', 'sed', 'awk', 'grep'),
    solution:sh`#!/bin/bash
# Functie:    ontleedt een pad met parameter substitutie
# Argumenten: $1 pad
pad=§{1:?"Usage: padinfo.sh pad"}
naam="§{pad##*/}"
echo "map: §{pad%/*}"
echo "naam: $naam"
echo "zonder extensie: §{naam%.*}"
echo "extensie: §{naam##*.}"
`,
    tests:[
      { name:'dubbele extensie', args:'/home/jan/foto.tar.gz', expect:{ out:'map: /home/jan\nnaam: foto.tar.gz\nzonder extensie: foto.tar\nextensie: gz', exit:0 } },
      { name:'spatie in de naam en punt in de map', args:'"/home/jan.celis/mijn foto.jpg"', expect:{ out:'map: /home/jan.celis\nnaam: mijn foto.jpg\nzonder extensie: mijn foto\nextensie: jpg' } },
      { name:'relatief pad', args:'./a/b.txt', expect:{ out:'map: ./a\nnaam: b.txt\nzonder extensie: b\nextensie: txt' } },
      { name:'zonder argument', args:'', expect:{ out:'', err:'Usage', exit:'fout' } },
    ],
  },
  {
    id:'cutspace', lesson:'05-bash-h5-parameter-substitutie', title:'Spaties uit bestandsnamen halen', type:'bash', script:'cutspace.sh',
    q:q('Schrijf `cutspace.sh [directory]`. Het vervangt in alle bestandsnamen van een directory **elke** spatie door een underscore. Toon per bestand:', '```', 'mijn oude foto.jpg -> mijn_oude_foto.jpg', '```', '- Geen argument: gebruik de huidige directory.', '- Geen bestaande directory: `<argument> is geen directory` op stderr, exit code 1.', '- Enkel gewone bestanden. Subdirectories en hun inhoud blijven ongemoeid.', '- Bestaat de nieuwe naam al, overschrijf dan niets: toon `<nieuwe naam> bestaat al` op stderr en ga verder.', '- Namen zonder spatie toon je niet.'),
    hints:['`directory="${1:-.}"`', '`for pad in "$directory"/*" "*` geeft enkel namen met een spatie. De `*` staat buiten de quotes.', 'Haal eerst de naam uit het pad (`${pad##*/}`) en vervang dan: `${naam// /_}`. Anders verander je ook een spatie in de naam van de directory.'],
    files:{ 'fotos/mijn oude foto.jpg':'1\n', 'fotos/a b.txt':'2\n', 'fotos/ok.txt':'3\n', 'fotos/sub map/c d.txt':'4\n', 'dubbel/x y.txt':'nieuw\n', 'dubbel/x_y.txt':'oud\n', 'mijn map/p q.txt':'5\n' },
    solution:sh`#!/bin/bash
# Functie:    vervangt spaties in bestandsnamen door underscores
# Argumenten: $1 directory (optioneel, default de huidige)
# Exit:       1 = geen directory
directory="§{1:-.}"
if ! [ -d "$directory" ]; then
  echo "$directory is geen directory" >&2
  exit 1
fi

for pad in "$directory"/*" "*
do
  [ -f "$pad" ] || continue
  naam="§{pad##*/}"
  nieuw="§{naam// /_}"
  if [ -e "$directory/$nieuw" ]; then
    echo "$nieuw bestaat al" >&2
  else
    mv "$pad" "$directory/$nieuw"
    echo "$naam -> $nieuw"
  fi
done
`,
    tests:[
      { name:'twee bestanden met spaties', args:'fotos', expect:{ out:'a b.txt -> a_b.txt\nmijn oude foto.jpg -> mijn_oude_foto.jpg', files:{ 'fotos/a_b.txt':'2', 'fotos/mijn_oude_foto.jpg':'1', 'fotos/a b.txt':null, 'fotos/ok.txt':'3', 'fotos/sub map/c d.txt':'4' } } },
      { name:'nieuwe naam bestaat al', args:'dubbel', expect:{ out:'', err:'x_y\\.txt bestaat al', files:{ 'dubbel/x_y.txt':'oud', 'dubbel/x y.txt':'nieuw' } } },
      { name:'spatie in de naam van de directory', args:'"mijn map"', expect:{ out:'p q.txt -> p_q.txt', files:{ 'mijn map/p_q.txt':'5' } } },
      { name:'default is de huidige directory', args:'', files:{ 'los bestand.txt':'6\n' }, expect:{ out:'los bestand.txt -> los_bestand.txt', files:{ 'los_bestand.txt':'6' } } },
      { name:'geen directory', args:'weg', expect:{ out:'', err:'weg is geen directory', exit:1 } },
    ],
  },
  {
    id:'poorten', lesson:'05-bash-h5-parameter-substitutie', title:'Luisterende poorten uit netstat halen', type:'bash', script:'poorten.sh',
    q:q('Het commando `netstat -tulpn` geeft onder andere:', '```', 'Proto Recv-Q Send-Q Local Address    Foreign Address   State', 'tcp        0      0 0.0.0.0:111      0.0.0.0:*         LISTEN', 'tcp        0      0 10.0.0.5:22      10.0.0.9:50112    ESTABLISHED', 'tcp6       0      0 :::80            :::*              LISTEN', 'udp        0      0 0.0.0.0:53       0.0.0.0:*', '```', 'Schrijf `poorten.sh`. Het toont `TCP poorten:` en daarna per lijn de lokale poort van elke verbinding met protocol `tcp` (dus **niet** `tcp6`) in de toestand `LISTEN`. Voor het voorbeeld is dat enkel `111`.', '', 'Naast `netstat` gebruik je enkel bash: geen `cut`, `awk`, `sed`, `grep` of `tr`.'),
    hints:['Loop over de lijnen met `IFS=$\'\\n\'` en `for lijn in $(netstat -tulpn)`.', 'Is het tcp en geen tcp6? Test de eerste 4 karakters: `"${lijn:0:4}" = "tcp "`. Staat LISTEN erin? Dan verandert `${lijn/LISTEN}` de lijn.', 'Knip in drie stappen: `${lijn%:*}`, dan `${poort#*:}`, dan `${poort%% *}`.'],
    mock:{ netstat:q('set -- "$@"', 'if [ -f netstat.txt ]; then cat netstat.txt; exit 0; fi', 'echo "Proto Recv-Q Send-Q Local Address    Foreign Address   State"', 'echo "tcp        0      0 0.0.0.0:111      0.0.0.0:*         LISTEN"', 'echo "tcp        0      0 10.0.0.5:22      10.0.0.9:50112    ESTABLISHED"', 'echo "tcp        0      0 127.0.0.1:631    0.0.0.0:*         LISTEN"', 'echo "tcp6       0      0 :::80            :::*              LISTEN"', 'echo "udp        0      0 0.0.0.0:53       0.0.0.0:*"'), ...verbied('cut', 'awk', 'sed', 'grep', 'tr') },
    solution:sh`#!/bin/bash
# Functie:  toont de luisterende tcp poorten
# Requires: netstat
echo "TCP poorten:"
IFS=$'\n'
for lijn in $(netstat -tulpn)
do
  if [ "§{lijn:0:4}" = "tcp " -a "$lijn" != "§{lijn/LISTEN}" ]; then
    poort="§{lijn%:*}"        # laatste : en alles erna weg
    poort="§{poort#*:}"       # alles tot en met de eerste : weg
    echo "§{poort%% *}"       # vanaf de eerste spatie weg
  fi
done
unset IFS
`,
    why:'Met een regex group (H6) kan het ook in 1 keer: `^tcp[[:space:]].*:([0-9]+)[[:space:]].*LISTEN`.',
    tests:[
      { name:'twee luisterende poorten', expect:{ out:'TCP poorten:\n111\n631', err:false } },
      { name:'andere poorten', files:{ 'netstat.txt':'Proto Recv-Q Send-Q Local Address  Foreign Address  State\ntcp    0   0 0.0.0.0:8080   0.0.0.0:*   LISTEN\ntcp6   0   0 :::443   :::*   LISTEN\ntcp    0   0 192.168.1.10:21   0.0.0.0:*   LISTEN\n' }, expect:{ out:'TCP poorten:\n8080\n21' } },
    ],
  },
  {
    id:'checkpassword', lesson:'06-bash-h6-regex', title:'Een paswoord valideren met een regex', type:'bash', script:'checkpassword.sh',
    q:q('Schrijf `checkpassword.sh`. Het leest een paswoord met `read` en toont `Paswoord geldig` (exit code 0) of `Paswoord ongeldig` (exit code 1), allebei op gewone uitvoer.', '', 'Een geldig paswoord:', '- begint met een hoofdletter;', '- telt minstens 8 karakters;', '- eindigt met minstens twee cijfers.', '', 'Doe de controle met `[[ ... =~ $regex ]]`.'),
    hints:['Valideren betekent: `^` vooraan en `$` achteraan.', 'Verdeel de 8 karakters: 1 hoofdletter, minstens 5 willekeurige, 2 cijfers.', '`regex="^[[:upper:]].{5,}[[:digit:]]{2}$"`'],
    solution:sh`#!/bin/bash
# Functie: kijkt na of een paswoord complex genoeg is
# Exit:    0 = geldig, 1 = ongeldig
read -r -s -p "Geef een paswoord: " paswoord
echo
regex="^[[:upper:]].{5,}[[:digit:]]{2}$"
if [[ $paswoord =~ $regex ]]; then
  echo "Paswoord geldig"
else
  echo "Paswoord ongeldig"
  exit 1
fi
`,
    tests:[
      { name:'precies 8 karakters', stdin:'Abcdef12\n', expect:{ outRe:'Paswoord geldig', exit:0 } },
      { name:'lang, met spatie en leesteken', stdin:'Mijn hond! 2026\n', expect:{ outRe:'Paswoord geldig', exit:0 } },
      { name:'7 karakters', stdin:'Abcde12\n', expect:{ outRe:'Paswoord ongeldig', exit:1 } },
      { name:'geen hoofdletter vooraan', stdin:'abCdefgh12\n', expect:{ outRe:'Paswoord ongeldig', exit:1 } },
      { name:'maar 1 cijfer achteraan', stdin:'Abcdefgh1\n', expect:{ outRe:'Paswoord ongeldig', exit:1 } },
      { name:'cijfers niet achteraan', stdin:'Abcdef12x\n', expect:{ outRe:'Paswoord ongeldig', exit:1 } },
    ],
  },
  {
    id:'bug-datum', lesson:'06-bash-h6-regex', title:'Zoek de fouten: datum omzetten', type:'bash', script:'datum.sh',
    q:q('`datum.sh 28-12-2026` moet `2026-12-28` tonen. Er zitten **vier soorten fouten** in de regex en het gebruik ervan. Verbeter het script:', '', '- Geldige vorm: precies `dd-mm-jjjj`, met streepjes en niets ervoor of erna. Toon `jjjj-mm-dd`, exit code 0.', '- Al de rest: `<argument> is geen datum` op stderr, exit code 1.', '', 'Je controleert enkel de vorm, dus `99-99-2026` is hier geldig.'),
    hints:['Wat doet bash met een regex tussen quotes na `=~`?', 'Welk karakter past er allemaal op `.`?', '`BASH_REMATCH[1]` bestaat enkel als er ronde haken in de regex staan. Wat zit er in `[0]`?', '`x28-12-20261` mag niet geldig zijn. Wat ontbreekt er vooraan en achteraan?'],
    starter:sh`#!/bin/bash
# Functie:    zet dd-mm-jjjj om naar jjjj-mm-dd
# Argumenten: $1 datum
regex="[0-9]{2}.[0-9]{2}.[0-9]{4}"
if [[ $1 =~ "$regex" ]]; then
  echo "§{BASH_REMATCH[2]}-§{BASH_REMATCH[1]}-§{BASH_REMATCH[0]}"
else
  echo "$1 is geen datum" >&2
  exit 1
fi
`,
    solution:sh`#!/bin/bash
# Functie:    zet dd-mm-jjjj om naar jjjj-mm-dd
# Argumenten: $1 datum
regex="^([0-9]{2})-([0-9]{2})-([0-9]{4})$"
if [[ $1 =~ $regex ]]; then
  echo "§{BASH_REMATCH[3]}-§{BASH_REMATCH[2]}-§{BASH_REMATCH[1]}"
else
  echo "$1 is geen datum" >&2
  exit 1
fi
`,
    why:'De vier fouten: quotes rond `$regex` (letterlijke tekst), geen `^` en `$`, een `.` waar een streepje moet staan, en geen groepen terwijl `BASH_REMATCH` wel uitgelezen wordt. De groepen tellen vanaf 1, `[0]` is de hele match.',
    tests:[
      { name:'geldige datum', args:'28-12-2026', expect:{ out:'2026-12-28', exit:0 } },
      { name:'nog een geldige datum', args:'01-02-1999', expect:{ out:'1999-02-01', exit:0 } },
      { name:'schuine strepen', args:'28/12/2026', expect:{ out:'', err:'28/12/2026 is geen datum', exit:1 } },
      { name:'tekst ervoor', args:'x28-12-2026', expect:{ out:'', err:'geen datum', exit:1 } },
      { name:'cijfer te veel', args:'28-12-20261', expect:{ out:'', err:'geen datum', exit:1 } },
    ],
  },
  {
    id:'cutregex', lesson:'06-bash-h6-regex', title:'cut -c nabouwen met regex groups', type:'bash', script:'cutregex.sh',
    q:q('Schrijf `cutregex.sh -cVAN-TOT [bestand]`. Het doet hetzelfde als `cut -c`: van elke lijn toont het karakter VAN tot en met TOT. Het eerste karakter is nummer 1.', '', '`./cutregex.sh -c2-4 letters.txt` toont van de lijn `abcdef` de tekst `bcd`.', '', '- Zonder bestand leest het script van stdin: `cat letters.txt | ./cutregex.sh -c2-4`. Lees de invoer met `cat`, want `/dev/stdin` werkt niet betrouwbaar in dit lab.', '- Lees VAN en TOT uit de optie met een regex en `BASH_REMATCH`.', '- Past de optie niet bij de vorm, of is TOT kleiner dan VAN: `Usage: cutregex.sh -cVAN-TOT [bestand]` op stderr, exit code 1.', '- Spaties vooraan in een lijn tellen mee als karakters.', '- `cut` zelf mag niet.'),
    hints:['De optie: `^-c([0-9]+)-([0-9]+)$`', 'Bash telt vanaf 0 en wil een lengte: `${lijn:$((van-1)):$((tot-van+1))}`.', 'Na `shift` is het bestand het enige argument dat overblijft. `cat "$@"` leest dan het bestand, of stdin als er niets overblijft.', '`while IFS= read -r lijn` bewaart de spaties vooraan.'],
    files:{ 'letters.txt':'abcdef\n  xyz\nkl\n' }, mock:verbied('cut'),
    solution:sh`#!/bin/bash
# Functie:    emuleert cut -c met regex groups
# Argumenten: $1 -cVAN-TOT, $2 bestand (optioneel, anders stdin)
# Exit:       1 = foute optie
usage="Usage: cutregex.sh -cVAN-TOT [bestand]"
regex="^-c([0-9]+)-([0-9]+)$"
if ! [[ $1 =~ $regex ]]; then
  echo "$usage" >&2
  exit 1
fi
van="§{BASH_REMATCH[1]}"
tot="§{BASH_REMATCH[2]}"
if [ "$van" -lt 1 -o "$tot" -lt "$van" ]; then
  echo "$usage" >&2
  exit 1
fi
shift

lengte=$((tot-van+1))
cat "$@" | while IFS= read -r lijn
do
  echo "§{lijn:$((van-1)):$lengte}"
done
`,
    tests:[
      { name:'uit een bestand', args:'-c2-4 letters.txt', expect:{ out:'bcd\n xy\nl', exit:0 } },
      { name:'uit stdin', args:'-c1-3', stdin:'student\njan\n', expect:{ out:'stu\njan', exit:0 } },
      { name:'1 karakter', args:'-c3-3 letters.txt', expect:{ outRe:'^c\\nx', exit:0 } },
      { name:'getallen van 2 cijfers', args:'-c10-12', stdin:'abcdefghijklmnop\n', expect:{ out:'jkl' } },
      { name:'foute optie', args:'-c5 letters.txt', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'TOT kleiner dan VAN', args:'-c5-2 letters.txt', expect:{ out:'', err:'Usage', exit:1 } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Usage', exit:1 } },
    ],
  },
]
