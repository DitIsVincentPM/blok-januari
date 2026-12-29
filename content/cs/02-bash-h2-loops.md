---
title: H2 Loops en testen
group: Bash H1 tot H6
basis: cursus
---
## In het kort
- `[ ... ]` is het commando `test`. Daarom is een spatie na `[` en voor `]` verplicht.
- `if` kijkt naar een exit code: 0 is waar, al de rest is niet waar.
- Getallen vergelijk je met `-eq -ne -lt -le -gt -ge`, strings met `=` en `!=`.
- `for` doorloopt een lijst woorden. Bash knipt die lijst op spatie, tab en newline (de IFS).
- Lijn per lijn lezen: `IFS=$'\n'` met `for`, of `while read lijn ... done < bestand`.

## if
```bash
if [ -f "/etc/passwd" ]
  then
    cat /etc/passwd
  else
    echo "Geen gewoon bestand" >&2
fi
```
Op 1 regel zet je puntkomma's: `if [ $a -eq $b ] ; then echo "equal" ; else echo "not equal" ; fi`. Meer gevallen doe je met `elif [ ... ]; then`.

`if` werkt met elk commando, niet enkel met `[ ]`: `if grep -q root /etc/passwd; then ...`. Dan laat je de vierkante haken weg.

## Testen

| Bestanden | Waar als | Strings en getallen | Waar als |
|---|---|---|---|
| `-e f` | bestaat | `-z "$s"` | string is leeg |
| `-f f` | gewoon bestand | `-n "$s"` | string is niet leeg |
| `-d f` | directory | `"$a" = "$b"` | strings gelijk |
| `-s f` | bestaat en is niet leeg | `"$a" != "$b"` | strings verschillend |
| `-r f` | leesbaar | `$a -eq $b` | getallen gelijk |
| `-w f` | schrijfbaar | `$a -lt $b`, `-le` | kleiner, kleiner of gelijk |
| `-x f` | uitvoerbaar | `$a -gt $b`, `-ge` | groter, groter of gelijk |

Combineren en omkeren:
- Binnen `[ ]`: `-a` (en), `-o` (of).
- Tussen twee tests of binnen `[[ ]]`: `&&` en `||`.
- Niet: `if ! [ -d "$map" ]` of `if [ ! -d "$map" ]`.

**Tekst of getal?** `"007" = "7"` is niet waar: andere tekst. `"007" -eq "7"` is wel waar: hetzelfde getal.

`[[ ]]` is de uitgebreide bash-versie. Je hebt ze nodig voor regex (`=~`, H6) en voor hoofdletterongevoelig vergelijken met `shopt -s nocasematch`.

## while
```bash
teller=0
while [ $teller -lt 10 ]
do
  echo -n "$teller "
  let teller+=1          # eentje bijtellen
done
echo -e "\nEinde"
```
De lus loopt zolang de test waar is. Vergeet je de teller aan te passen, dan stopt ze nooit. `echo -n` geeft geen nieuwe lijn, `echo -e` begrijpt codes zoals `\n`.

Een bestand lijn per lijn lezen:
```bash
while read lijn
do
  echo "$lijn"
done < /etc/passwd
```
`read` geeft een exit code verschillend van 0 als het bestand op is, en dan stopt de lus. Schrijf je `while IFS= read -r lijn`, dan blijven ook spaties vooraan en backslashes bewaard.

## for
```bash
for teller in {1..5}; do echo "$teller"; done       # getallen
for bestand in *.txt; do echo "$bestand"; done      # bestanden
for woord in $(ls /tmp); do echo "$woord"; done     # uitvoer van een commando
```
`*.txt` is veiliger dan `$(ls *.txt)`: een naam met spaties blijft 1 stuk. Is er geen enkel `.txt`-bestand, dan krijg je 1 ronde met de letterlijke tekst `*.txt`. Test dus met `[ -f "$bestand" ]`.

## IFS: waarop knipt for?
IFS betekent Internal Field Separator. Standaard zijn dat spatie, tab en newline. Een lijn `Jan Celis` wordt zo 2 rondes.
```bash
IFS=$'\n'                       # enkel knippen op een newline
for lijn in $(cat "$bestand")
do
  echo "$lijn"
done
unset IFS                       # terug naar normaal
```
Met `namen.txt` = `a`, `b c`, `d` (3 lijnen):

| Lus | Rondes |
|---|---|
| `for l in $(cat namen.txt)` | 4 (knipt `b c`) |
| zelfde met `IFS=$'\n'` | 3 |
| `for l in "$(cat namen.txt)"` | 1 (quotes verhinderen knippen) |

Lege lijnen slaat zo'n `for` over. Tellen ze mee, gebruik dan `while read`.

## case
```bash
case "$antwoord" in
  y | Y) echo "ja";;
  n | N) echo "nee";;
  *)     echo "onbekend";;      # al de rest
esac
```

## Zo pak je het aan: "doe iets met elke ..."
1. **Waarover loop je?** Bestanden: `for f in *.txt`. Lijnen: `IFS=$'\n'` met `for`, of `while read`. Getallen: `{1..100}` of een teller.
2. **Schrijf de lege lus** met `do` en `done`, en enkel een `echo` erin. Test.
3. **Haal het nodige stuk uit elke ronde**, bv. `cut -d: -f3`.
4. **Zet de test errond** en denk aan het randgeval: leeg, geen getal, geen bestanden.

Oefening 3 (gewone gebruikers) volgt dit precies: lijnen van `/etc/passwd`, veld 3, test `-ge 1000`, foute waarden opvangen met `2>/dev/null`.

## Valkuilen
- `[$a -eq 1]` of `[ $a -eq 1]`: spaties vergeten.
- `[ 3 > 5 ]` is waar! `>` is hier een redirect en maakt een bestand `5`. Gebruik `-gt`.
- `-eq` met tekst geeft `integer expression expected`. Opvangen met `2>/dev/null`.
- `$(cat bestand)` tussen quotes in een `for`: maar 1 ronde.
- `IFS` niet terugzetten: latere lussen gedragen zich anders.

## Onthoud
- Spaties in `[ ... ]`, quotes rond `"$var"`.
- Tekst: `=`; getal: `-eq`.
- `if ... then ... fi`, `while ... do ... done`, `case ... esac`.
- `IFS=$'\n'` voor de lus, `unset IFS` erna.
