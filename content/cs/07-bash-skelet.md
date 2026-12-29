---
title: Scriptskelet en stappenplan
group: Bash examen
basis: cursus
---
## In het kort
- Bijna elk script heeft dezelfde bouw: hoofding, functies, help, controles, werk, resultaat.
- Leer 1 skelet uit het hoofd en schrap wat de opgave niet vraagt.
- Controles staan altijd voor het echte werk. Elke fout: melding naar `>&2` en een eigen exit code.
- Het skelet is opgebouwd uit de best practices van H3 en de functies van H4.

## Het volledige skelet
Dit script werkt echt: het telt sh-bestanden in een directory. Enkel deel 6, 7 en 8 zijn eigen aan de opgave. De rest is telkens hetzelfde.

```bash
#!/bin/bash
# Functie:    Telt de sh bestanden in een directory
# Naam:       skelet.sh
# Argumenten: $1 directory (verplicht), $2 minimum aantal (default 1)
# Requires:   find
# Auteur:     voornaam.naam@student.kdg.be
# Versie:     0.1
# Exit:       1 = fout gebruik, 2 = geen root, 3 = programma ontbreekt,
#             4 = geen directory, 5 = geen getal, 6 = te weinig bestanden

# 1. Functies
function toon_usage() {
  echo "Usage: sudo ./$(basename "$0") directory [minimum]"
  echo "Ex.:   sudo ./$(basename "$0") /home 5"
}

function fout() {
  # $1 = foutmelding, $2 = exit code
  echo "Fout in $(basename "$0"): $1" >&2
  exit "$2"
}

# 2. Help
if [ "$1" = "-h" -o "$1" = "--help" ]; then
  toon_usage
  exit 0
fi

# 3. Aantal argumenten
if [ $# -lt 1 -o $# -gt 2 ]; then
  toon_usage >&2
  exit 1
fi

# 4. Root (enkel als de opgave het vraagt)
if [ "$(id -u)" != "0" ]; then
  fout "opstarten als root: sudo ./$(basename "$0") $*" 2
fi

# 5. Benodigde programma's
command -v find >/dev/null 2>&1 || fout "find ontbreekt. Installeer: sudo dnf install findutils" 3

# 6. Argumenten in variabelen, daarna controleren
directory="$1"
minimum="${2:-1}"
[ -d "$directory" ] || fout "$directory is geen directory" 4
[ "$minimum" -ge 0 ] 2>/dev/null || fout "$minimum is geen getal" 5

# 7. Het eigenlijke werk
aantal=$(find "$directory" -type f -name "*.sh" 2>/dev/null | wc -l)

# 8. Resultaat en exit code
if [ "$aantal" -lt "$minimum" ]; then
  fout "$aantal bestanden gevonden, minstens $minimum verwacht" 6
fi
echo "$aantal sh bestanden in $directory"
exit 0
```

## Elk deel uitgelegd

| Deel | Waarom hier | Wanneer schrappen |
|---|---|---|
| Hoofding | zegt wat het script doet en welke exit codes bestaan | nooit |
| 1 Functies | moeten boven hun eerste gebruik staan | nooit, `fout` spaart veel typwerk |
| 2 Help | voor de rootcontrole: iedereen mag help vragen | als de opgave geen `--help` vraagt |
| 3 Aantal argumenten | `$#` voor je `$1` gebruikt | als alle argumenten optioneel zijn |
| 4 Root | voor je iets wijzigt | als er geen rootrechten nodig zijn |
| 5 Programma's | melding met het pakket om te installeren | bij enkel basiscommando's |
| 6 Waarden | eerst een duidelijke naam, dan controleren | nooit |
| 7 Werk | alles is nu gecontroleerd | nooit |
| 8 Resultaat | `exit 0` bij succes | `exit 0` mag weg als het laatste commando slaagt |

## Korte versie voor een kleine opgave
```bash
#!/bin/bash
# Functie:    ...
# Argumenten: $1 bestand

if [ $# -ne 1 ]; then
  echo "Usage: ./$(basename "$0") bestand" >&2
  exit 1
fi
if ! [ -f "$1" ]; then
  echo "$1 bestaat niet" >&2
  exit 2
fi

# werk
```

## Welke controle hoort bij welke zin?

| In de opgave staat | Jij schrijft |
|---|---|
| "moet als root" | `[ "$(id -u)" != "0" ]` |
| "als het argument ontbreekt, fout" | `[ $# -lt 1 ]` of `${1:?melding}` |
| "default is X" | `var="${1:-X}"` |
| "bestaand bestand / directory" | `[ -f "$1" ]` / `[ -d "$1" ]` |
| "bestaat en is niet leeg" | `[ -s "$1" ]` |
| "leesbaar en uitvoerbaar" | `[ -r "$1" -a -x "$1" ]` |
| "een getal" | `[ "$1" -eq "$1" ] 2>/dev/null` |
| "programma geïnstalleerd" | `command -v prog >/dev/null 2>&1` |
| "voldoet aan een vorm" | `[[ $1 =~ $regex ]]` |
| "enkel als het lukt" | `if commando; then` |

## Zo pak je het aan
1. **Lees twee keer en maak een lijstje**: argumenten, controles, foutmeldingen (letterlijk), exit codes, uitvoer.
2. **Schrijf het skelet** met enkel de delen uit je lijstje.
3. **Doe het werk eerst voor 1 geval** op de commandline, bv. 1 bestand of 1 lijn.
4. **Zet er de lus rond.** Kies `for f in *.ext`, `while IFS= read -r lijn` of `{1..10}`.
5. **Controleer de syntax**: `bash -n script.sh` geeft enkel syntaxfouten en voert niets uit.
6. **Test**: gewoon geval, geen argument, fout argument, naam met een spatie. Kijk telkens naar `echo $?`.
7. **Lees de opgave nog eens** en vink je lijstje af.

### Uitgewerkt voorbeeld
Opgave: *"Schrijf `leeg.sh`. Het krijgt een directory (default de huidige) en toont alle lege bestanden erin. Bestaat de directory niet, dan exit 1. Zijn er geen lege bestanden, dan een melding en exit 2."*

Lijstje: 1 optioneel argument; controle `-d`; exit 1 en 2; uitvoer is een lijst namen. Geen root, geen speciale programma's.
```bash
#!/bin/bash
# Functie:    Toont lege bestanden in een directory
# Naam:       leeg.sh
# Argumenten: $1 directory (optioneel, default de huidige)
# Exit:       1 = geen directory, 2 = geen lege bestanden

directory="${1:-.}"
if ! [ -d "$directory" ]; then
  echo "$directory is geen directory" >&2
  exit 1
fi

teller=0
for bestand in "$directory"/*
do
  if [ -f "$bestand" ] && ! [ -s "$bestand" ]; then
    echo "${bestand##*/}"
    teller=$((teller+1))
  fi
done

if [ $teller -eq 0 ]; then
  echo "Geen lege bestanden in $directory" >&2
  exit 2
fi
```
`-s` is waar als een bestand niet leeg is, dus `! -s` is leeg. De extra `-f` sluit directories uit.

## Valkuilen
- Aan het werk beginnen en de controles vergeten. Schrijf ze eerst.
- Eigen foutmelding verzinnen terwijl de opgave er een geeft. Neem ze letterlijk over.
- `fout "..." >&2` en in de functie geen `exit`: het script loopt door.
- In een functie `$1` van het script verwachten.
- Vergeten te testen zonder argumenten.

## Onthoud
- Volgorde: hoofding, functies, help, `$#`, root, programma's, waarden, werk, exit.
- `echo "melding" >&2` en `exit nummer` horen altijd samen.
- `bash -n` voor syntax, `bash -x` om te volgen, `echo $?` voor de exit code.
