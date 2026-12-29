---
title: H3 Best practices
group: Bash H1 tot H6
basis: cursus
---
## In het kort
Een goed script volgt de checklist van de slides:
1. Juiste eerste lijn (`#!/bin/bash`).
2. Help of usage.
3. Input validatie.
4. Exit code 0 bij succes, niet 0 bij een fout.
5. Eigen variabelen in kleine letters.
6. Commentaar bovenaan.
7. Controle op rootrechten als die nodig zijn.
8. Fouten naar STDERR (kanaal 2), met de nodige info.

Elk punt hieronder is een blokje dat je zo kan overnemen. De les Scriptskelet zet ze in 1 sjabloon.

## Commentaar bovenaan
```bash
#!/bin/bash
# Functie:    Zoekt naar grote bestanden in een bepaalde directory
# Argumenten: $1 is een directory
# Auteur:     voornaam.naam@student.kdg.be
# Versie:     0.1
# Requires:   find
```
"Requires" noemt de programma's die het script nodig heeft. Welk pakket bij een commando hoort, vind je met `dnf provides /usr/bin/ab` of, als het al geïnstalleerd is, `rpm -qf /usr/bin/ssh`.

## Usage en help
```bash
if [ $# -lt 1 -o "$1" = "--help" ]; then
  echo "Usage: $(basename "$0") arg1"
  echo "Ex.:   $(basename "$0") Hallo"
  exit 1
fi
```
`$#` telt de argumenten, `-o` is "of". `$(basename "$0")` toont de naam zonder pad, en blijft juist als je het script hernoemt. In de modeloplossingen eindigt `--help` met `exit 0`: help vragen is geen fout. De slide geeft voor beide gevallen `exit 1`.

## Input validatie

| Wat controleer je | Hoe |
|---|---|
| Argument meegegeven | `[ -z "$1" ]` of `[ $# -ne 1 ]` |
| Geheel getal | `[ "$getal" -eq "$getal" ] 2>/dev/null` |
| Bestand bestaat en is niet leeg | `[ -s "$bestand" ]` |
| Directory bestaat | `[ -d "$map" ]` |

De getaltest is een trucje: `-eq` geeft een fout bij tekst. Die fout verberg je, en de test is dan niet waar.

## Exit codes en foutkanaal
```bash
mkdir "$directory"
if [ $? -ne 0 ]; then
  echo "$directory aanmaken niet gelukt" >&2
  exit 1
fi
```
Korter: `if ! mkdir "$directory"; then ...`. Exit codes gaan van 0 tot 255. Geef elke soort fout een eigen nummer, dan weet de oproeper wat er misging. `>&2` zorgt dat fouten niet in een pipe of in een uitvoerbestand belanden.

Een goede foutmelding noemt het script en het probleem: `echo "Fout in $0: $bestand bestaat niet" >&2`.

**In een pipe is `$?` de exit code van het laatste commando.** Na `grep "fout" weg.log 2>/dev/null | wc -l` krijg je de 0 van `wc`, ook als `grep` mislukte.

## Namen van variabelen
Omgevingsvariabelen (zie `env`) staan in HOOFDLETTERS: `HOME`, `USER`, `PATH`. Je eigen variabelen in kleine letters. Overschrijf je `USER` of `PATH`, dan krijgen ook de programma's die je start de foute waarde.

## Root en programma's controleren
```bash
if [ "$(id -u)" != "0" ]; then
  echo "Dit moet je als root uitvoeren" >&2
  exit 1
fi

command -v ab >/dev/null 2>&1 || { echo "ab ontbreekt. Installeer: sudo dnf install httpd-tools" >&2; exit 1; }
```
Root heeft altijd user ID 0. `command -v` zoekt een commando. `A || B` voert B enkel uit als A mislukt.

**Let op de accolades.** De slide gebruikt ronde haken: `|| (echo "..." >&2 && exit 1)`. Ronde haken starten een subshell. Die `exit` stopt enkel de subshell en je script loopt gewoon door. Met `{ ...; }` stopt het script wel. Vergeet de spatie na `{` en de `;` voor `}` niet.

Is een url bereikbaar?
```bash
curl -o /dev/null --silent --head --connect-timeout 1 "$url"
if [ $? -ne 0 ]; then echo "De url is niet bereikbaar" >&2; exit 2; fi
```

## Uitvoer ontleden met een pipe
```bash
df / | tr -s ' ' | cut -d' ' -f5 | tail -n1
```
1. `df /` geeft een tabel met veel spaties.
2. `tr -s ' '` perst opeenvolgende spaties samen tot 1. Dat is nodig, want `cut` telt elke spatie als scheiding.
3. `cut -d' ' -f5` neemt kolom 5: `Use%` en `17%`.
4. `tail -n1` laat de titel weg: `17%`.

## Een bestand laten schrijven door je script
```bash
cat > "$bestand" <<END
set timeout 20
set username $naam
END
```
Alles tot `END` gaat naar het bestand. Variabelen worden ingevuld. Wil je een letterlijke `$`, schrijf dan `\$`. De afsluitende `END` staat helemaal vooraan op de lijn.

## Zo pak je het aan
1. Lees de opgave en noteer elke foutmelding en exit code.
2. Schrijf hoofding en controles: usage, root, programma's, argumenten.
3. Schrijf pas dan het echte werk.
4. Test elke fout apart en kijk met `echo $?`.

Uitgewerkt: bij oefening 1 (`httpdtest.sh`) geeft de opgave drie controles: ab ontbreekt (`exit 1`), geen url (default gebruiken, geen fout), url onbereikbaar (`exit 2`). Daarna blijft er 1 lijn werk over: `ab` starten.

## Valkuilen
- `exit` tussen ronde haken: het script stopt niet.
- `$?` testen na een pipe of na een `echo`.
- `$?` na een lus: je ziet enkel het resultaat van de laatste ronde.
- Foutmelding zonder `>&2` of zonder `exit`.
- `USER`, `PATH` of `HOME` als eigen variabele gebruiken.

## Onthoud
- `[ "$(id -u)" != "0" ]` is de rootcontrole.
- `command -v prog >/dev/null 2>&1 || { echo "..." >&2; exit 1; }`
- `[ "$g" -eq "$g" ] 2>/dev/null` is de getaltest.
- Elke fout: melding naar `>&2` en een `exit` verschillend van 0.
