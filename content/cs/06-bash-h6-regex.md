---
title: H6 Regex
group: Bash H1 tot H6
basis: cursus
---
## In het kort
- Een reguliere expressie (regex) beschrijft een patroon in tekst.
- Testen doe je met `[[ $tekst =~ $regex ]]`: **dubbele** haken en de regex **zonder quotes**.
- `${BASH_REMATCH[0]}` is de hele match, `[1]`, `[2]`... zijn de groepen tussen ronde haken.
- `^` en `$` leggen begin en einde vast. Zonder die twee is "komt erin voor" genoeg.
- Bash gebruikt Extended Regex (ERE). Gewone `grep` gebruikt Basic Regex, `grep -E` gebruikt ERE.

## Bouwstenen

| Teken | Betekenis | Voorbeeld |
|---|---|---|
| `.` | 1 willekeurig karakter | `ka.` past op kat, kap |
| `[ab]`, `[a-z]` | 1 karakter uit de lijst | `[kK]at` |
| `[^k]` | 1 karakter dat er NIET in zit | `[^k]at` past op nat |
| `?` | 0 of 1 keer het vorige | `ka?` past op k, ka |
| `*` | 0 of meer keer | `ka*` past op k, kaa |
| `+` | 1 of meer keer | `ka+` past op ka, kaa |
| `{4}`, `{1,4}`, `{2,}` | precies 4, 1 tot 4, minstens 2 keer | `[0-9]{4}` |
| `^`, `$` | begin, einde | `^kat$` past enkel op kat |
| `(a\|b)` | a of b | `(k\|c)at` |
| `\.` | een echte punt | `kdg\.be` |

POSIX-klassen schrijf je met **dubbele** haken: `[[:digit:]]` cijfer, `[[:alpha:]]` letter, `[[:alnum:]]` letter of cijfer, `[[:space:]]` spatie, tab of newline, `[[:upper:]]` en `[[:lower:]]`. De korte vorm `\d` werkt niet in bash.

Let op het verschil met bestandspatronen: bij `ls *.txt` betekent `*` "eender wat". In een regex is dat `.*`.

## De operator =~
```bash
content="Karel de Grote-Hogeschool, Nationalestraat 5,B-2000 Antwerpen"
regex="B-[0-9]{4}"
if [[ $content =~ $regex ]]
  then
    echo "gevonden: ${BASH_REMATCH[0]}"      # gevonden: B-2000
  else
    echo "postnummer niet gevonden" >&2 ; exit 1
fi
```
Zet de regex in een variabele. Dat is leesbaar en je hebt geen last van spaties. Schrijf je `"$regex"` met quotes, dan zoekt bash naar de letterlijke tekst `B-[0-9]{4}`.

## Groepen
Ronde haken bewaren een deel van de match:
```bash
regex="([- a-zA-Z]+), ([[:alpha:]]+) ([[:digit:]]+),(.*) (.*)"
[[ $content =~ $regex ]]
echo "Naam: ${BASH_REMATCH[1]}"        # Karel de Grote-Hogeschool
echo "Straat: ${BASH_REMATCH[2]}"      # Nationalestraat
echo "Postcode: ${BASH_REMATCH[4]}"    # B-2000
```
Je telt de openingshaken van links naar rechts. Lees `BASH_REMATCH` meteen uit: de volgende `=~` overschrijft hem.

Regex in bash is **greedy**: `.*` neemt zoveel mogelijk. Wil je stoppen bij het eerste scheidingsteken, gebruik dan "alles behalve": `[^,]+` in plaats van `.*`.

## Stap voor stap: een e-mailadres
1. `[[:alnum:]]+@[[:alnum:]]+\.[[:alpha:]]+` past op `jancelis@kdg.be`.
2. Punten vooraan toelaten: `([[:alnum:]]+\.){0,2}` ervoor. Nu past ook `jan.celis@kdg.be`.
3. Subdomeinen toelaten: `(\.[[:alnum:]]+){0,2}` na het domein. Nu past ook `jan.celis@student.kdg.be`.
4. Het laatste deel is 2 of 3 letters: `\.[[:alpha:]]{2,3}`.

```bash
regex="([[:alnum:]]+\.){0,2}[[:alnum:]]+@[[:alnum:]]+(\.[[:alnum:]]+){0,2}\.[[:alpha:]]{2,3}"
```
Op de slide staat soms `.` zonder backslash. Die past op eender welk karakter, dus schrijf `\.`.

## extglob: herhaling in parameter substitutie
In `${var#...}` werken gewone bestandspatronen, geen regex. Met `shopt -s extglob` krijg je er `+(...)` bij: 1 of meer keer.
```bash
shopt -q -s extglob
content2=${content#*+([[:digit:]])}    # kortste: ,B-2000 Antwerpen
content3=${content##*+([[:digit:]])}   # langste:  Antwerpen
shopt -q -u extglob                    # terug uitschakelen
```
Bij `+(...)` staat de `+` dus **voor** de haken, bij een regex erachter.

## grep
```bash
grep -E "groen|rood" bestand.txt      # extended: geen backslash
grep 'groen\|rood' bestand.txt        # basic: ? + { | ( ) escapen
```
Handige opties: `-i` hoofdletters negeren, `-q` geen uitvoer (enkel exit code), `-o` enkel de match tonen, `-x` de hele lijn moet passen. Exit code 1 betekent: niets gevonden.

## Zo pak je het aan: een regex schrijven
Opgave: haal de foutcode en het pad uit `ERROR 404 /index.html`.
1. **Schrijf het voorbeeld op en verdeel het**: woord, spatie, getal, spatie, rest.
2. **Vervang elk stuk**: `[A-Z]+`, spatie, `[0-9]+`, spatie, `.*`.
3. **Moet de hele lijn kloppen?** Zet `^` vooraan en `$` achteraan.
4. **Zet haken rond wat je nodig hebt**: `^([A-Z]+) ([0-9]+) (.*)$`.
5. **Test met een juiste en met een foute waarde.**
```bash
lijn="ERROR 404 /index.html"
regex="^([A-Z]+) ([0-9]+) (.*)$"
if [[ $lijn =~ $regex ]]; then
  echo "code ${BASH_REMATCH[2]}, pad ${BASH_REMATCH[3]}"   # code 404, pad /index.html
fi
```

## Valkuilen
- `[ $x =~ ... ]` met enkele haken geeft een fout.
- Quotes rond de regex: geen match.
- `[:digit:]` met enkele haken in plaats van `[[:digit:]]`.
- `^` en `$` vergeten bij validatie: `abc1234567xyz` telt dan ook als geldig.
- `.` in plaats van `\.` voor een punt.
- Een regex controleert vorm, geen waarde: `9999-99-99` past op een datumpatroon.

## Onthoud
- `if [[ $x =~ $regex ]]`, nooit `"$regex"`.
- `BASH_REMATCH[0]` alles, `[1]` eerste haakjes.
- Valideren is `^...$`.
- `+(...)` hoort bij extglob, `(...)+` bij regex.
