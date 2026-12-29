---
title: H1 Scripting
group: Bash H1 tot H6
basis: cursus
---
## In het kort
- Een script is een uitvoerbaar tekstbestand waarvan de eerste lijn `#!/bin/bash` is.
- Zonder `$` geef je een variabele een waarde, met `$` lees je ze. Nooit spaties rond `=`.
- Dubbele quotes vullen variabelen in, enkele quotes niet. `$(commando)` vult de uitvoer van een commando in.
- `$1`, `$2` zijn de argumenten, `$#` is hun aantal, `$?` is de exit code van het vorige commando.
- Kanaal 0 is invoer, 1 is gewone uitvoer, 2 is foutmeldingen. Alles naar één bestand: `> log.txt 2>&1`.

Zo wordt dit deel getoetst: gesloten boek, via een Canvas-toets, 40% van het vak (evaluatiepagina). De slides tonen per hoofdstuk voorbeeldvragen in vier vormen: multiple choice, multiple answer, fill in the blank en open vragen. Die voorbeeldvragen zitten allemaal in deze lessen.

## Een script maken en uitvoeren
```bash
#!/bin/bash
# Functie: toont wie het script uitvoert
gebruiker=$(whoami)
echo "Dit script wordt uitgevoerd door $gebruiker"
```
1. Bewaar het als `wie.sh`.
2. Maak het uitvoerbaar: `chmod +x wie.sh`.
3. Start het: `./wie.sh`.

`#!/bin/bash` (de shebang) zegt welk programma het script moet uitvoeren. Je typt `./` omdat de huidige directory niet in `$PATH` staat. Dat is bewust: anders kan iemand een kwaadaardig bestand `ls` in je map zetten dat voorrang krijgt op het echte `ls`.

## Variabelen en quotes
```bash
mijnvar="hello"          # zonder $, zonder spaties rond =
read mijnvar             # invoer van de gebruiker, zonder $
echo "$mijnvarworld"     # leeg: bash zoekt de variabele mijnvarworld
echo "${mijnvar}world"   # juist: accolades tonen waar de naam stopt
```

| Schrijfwijze | Wat gebeurt er | Uitvoer als `a=5` |
|---|---|---|
| `echo "$a"` | variabele wordt ingevuld | `5` |
| `echo '$a'` | alles letterlijk | `$a` |
| `echo "\$a"` | backslash schakelt het speciale karakter uit | `$a` |
| `echo "$(whoami)"` | commando uitvoeren, uitvoer invullen | je login |

Backquotes `` `whoami` `` doen hetzelfde als `$(whoami)`, maar de cursus verkiest `$( )`: beter leesbaar.

**Zet variabelen altijd tussen dubbele quotes.** Zonder quotes knipt bash de waarde in stukken op spaties. Met `a="mijn bestand"` krijgt `[ -f $a ]` twee woorden en dus een fout. `[ -f "$a" ]` werkt wel.

## Speciale variabelen

| Variabele | Betekenis |
|---|---|
| `$0` | naam van het script (mooier: `$(basename "$0")`, zonder pad) |
| `$1`, `$2` | eerste, tweede argument |
| `$#` | aantal argumenten |
| `$@` | alle argumenten; `"$@"` houdt elk argument apart |
| `$*` | alle argumenten; `"$*"` maakt er 1 string van |
| `$?` | exit code van het laatste commando (0 = gelukt) |
| `$$` | proces ID van dit script |
| `$!` | proces ID van het laatste achtergrondproces |
| `$_` | laatste argument van het vorige commando |

## Basiscommando's in een pipe
Een pipe `|` stuurt de uitvoer (kanaal 1) van het ene commando naar de invoer van het volgende.

| Commando | Doet | Voorbeeld |
|---|---|---|
| `cut` | knipt velden of karakters | `cut -d: -f1 /etc/passwd` |
| `tr` | vervangt, verwijdert (`-d`) of perst samen (`-s`) | `tr -s ' '` |
| `grep` | toont lijnen met een patroon | `grep "PRETTY" /etc/os-release` |
| `sort`, `uniq` | sorteren, dubbele opeenvolgende lijnen weg | `sort namen.txt \| uniq` |
| `head`, `tail` | eerste of laatste lijnen | `tail -n 1` |
| `wc -l` | telt lijnen | `wc -l < /etc/passwd` |
| `find` | zoekt bestanden | `find . -name "*.sh"` |
| `tee` | schrijft naar scherm en bestand | `ls \| tee -a lijst.txt` |

Voorbeeld uit de slides, stap voor stap van buiten naar binnen gelezen:
```bash
osversie=$(cat /etc/os-release | grep 'PRETTY' | cut -d\" -f 2)
echo "Dit toestel draait ${osversie}"
```
`grep` houdt de lijn `PRETTY_NAME="AlmaLinux 9.8 (Olive Jaguar)"` over. `cut` knipt op het dubbele quote en neemt veld 2.

`wc -l /etc/passwd` toont ook de bestandsnaam. `wc -l < /etc/passwd` toont enkel het getal, want `wc` kent de naam dan niet.

## Redirection

| Schrijfwijze | Effect |
|---|---|
| `> f` | kanaal 1 naar `f`, bestand wordt overschreven |
| `>> f` | kanaal 1 toevoegen aan `f` |
| `2> f` | kanaal 2 naar `f` |
| `2>/dev/null` | foutmeldingen weggooien |
| `> f 2>&1` | allebei naar `f` |
| `&> f` | hetzelfde, korter |
| `>&2` | deze uitvoer naar het foutkanaal |
| `< f` | invoer uit `f` |

**De volgorde telt.** Bash leest van links naar rechts. `2>&1` betekent: stuur kanaal 2 naar waar kanaal 1 *nu* naartoe wijst.
- `> f 2>&1`: kanaal 1 gaat naar `f`, daarna volgt kanaal 2. Goed.
- `2>&1 > f`: kanaal 2 gaat naar het scherm, pas daarna gaat kanaal 1 naar `f`. Fouten blijven op het scherm.

**De shell doet de redirect, niet het commando.** Daarom helpt `sudo echo "x" >> /etc/hosts` niet: `sudo` geldt enkel voor `echo`. Je eigen shell opent `/etc/hosts` en mag dat niet. Oplossing: `echo "x" | sudo tee -a /etc/hosts`.

## Debuggen
- `bash -x ./script.sh` toont elke lijn (met `+` ervoor) zoals bash ze uitvoert.
- `set -x` in het script zet dat aan vanaf die lijn.
- `set -x` samen met `trap read debug` loopt stap voor stap: je drukt telkens op enter.
- `shellcheck script.sh` leest het script zonder het uit te voeren en toont fouten zoals `[ $a -gt 0]` (spatie vergeten voor `]`).

## Valkuilen
- `var = "x"` met spaties: bash denkt dat `var` een commando is.
- `$var="x"` bij een toekenning: de `$` hoort er niet.
- `2>1` in plaats van `2>&1`: dat maakt een bestand met de naam `1`.
- `$?` te laat lezen: elk commando, ook `echo`, overschrijft `$?`.

## Onthoud
- `#!/bin/bash`, `chmod +x`, `./script.sh`.
- `"$var"` vult in, `'$var'` niet, `$(cmd)` voert uit.
- `$#` aantal, `$?` exit code, `$$` eigen PID, `$!` PID achtergrondproces.
- Eerst `> bestand`, dan `2>&1`.
- Schrijven naar een rootbestand: `| sudo tee -a`.
