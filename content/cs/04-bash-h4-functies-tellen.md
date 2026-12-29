---
title: H4 Functies en tellen
group: Bash H1 tot H6
basis: cursus
---
## In het kort
- Een functie schrijf je **voor** je ze oproept. Ze mag niet leeg zijn.
- `$1`, `$2` in een functie zijn de argumenten van de **functie**, niet van het script.
- `return` geeft enkel een getal van 0 tot 255 (0 = gelukt). Tekst geef je terug met `echo` en vang je op met `$( )`.
- Tellen met gehele getallen: `$((a+b))`. Kommagetallen: `bc`.
- `scale` in `bc` kapt af, rondt niet af, en werkt enkel bij een deling.

## Functies
```bash
function groet() {
  echo "Hallo $1"
}
groet "Jan"            # oproepen zonder haakjes, argumenten met spaties ertussen
```
Het woord `function` mag je weglaten: `groet() { ... }`. Bash leest van boven naar onder, dus een oproep boven de definitie geeft `command not found`.

### Argumenten
```bash
function log() {
  echo "Melding: $1"
}
log Server is gestart      # Melding: Server
log "Server is gestart"    # Melding: Server is gestart
```
Zonder quotes zijn dat drie argumenten en toont de functie enkel `$1`. Wil je in een functie het eerste argument van het script, geef het dan door: `mijnfunctie "$1"`.

### Lokale variabelen
Variabelen in een functie zijn globaal, tenzij je `local` schrijft. Zonder `local` kan een functie per ongeluk een variabele van je script overschrijven.

### Iets teruggeven

| Wat | Hoe | Opvangen |
|---|---|---|
| gelukt of niet | `return 0` of `return 1` | `if mijnfunctie "$x"; then` |
| tekst of een groot getal | `echo "$resultaat"` | `resultaat=$(mijnfunctie "$x")` |

```bash
function checkexist() {
  if [ -f "$1" ]; then
    return 0
  else
    return 1
  fi
}
if checkexist "/etc/passwd"; then echo "passwd ok"; fi
```
Geen vierkante haken rond de functie: die horen bij het commando `test`. Zonder `return` is de return waarde de exit code van het laatste commando, dus `function checkexist() { [ -f "$1" ]; }` doet hetzelfde.

`exit` in een functie stopt het hele script, `return` enkel de functie.

### Kleuren
```bash
rood='\e[0;31m'
reset='\e[0m'                          # altijd resetten, anders blijft alles rood
function tooninkleur() { echo -e "${rood}$1${reset}"; }
tooninkleur "Hallo"
```
`echo -e` is nodig om `\e` te begrijpen. Voorgrond: 31 rood, 32 groen, 34 blauw. Achtergrond: +10. Opmaak: 0 reset, 1 vet, 4 onderlijnd.

## Tellen met gehele getallen
```bash
a=1; b=2
som=$(expr $a + $b)     # oud, spaties verplicht
let "som=$a+$b"         # let
som=$((a+b))            # voorkeur, $a en $b mag ook
```
Operatoren: `+ - * / % **`. `$((3/2))` geeft 1: bash kent enkel gehele getallen. `$((7%5))` is de rest: 2. Eentje bijtellen: `let teller+=1` of `teller=$((teller+1))`.

## Kommagetallen met bc
`bc` leest zijn berekening van de invoer:
```bash
echo "scale=2; 7/2" | bc          # 3.50
echo "1/2" | bc                   # 0, want scale is standaard 0
echo "obase=2; 256" | bc          # 100000000 (decimaal naar binair)
echo "ibase=2; 10101100" | bc     # 172 (binair naar decimaal)
echo "obase=16; ibase=2; 11111111" | bc   # FF
```
Zet `obase` voor `ibase`: na `ibase=2` leest bc ook de waarde van `obase` als binair getal. `bc` schrijft een getal onder 1 zonder nul: `.50`.

**scale kapt af.** `17/3` = 5.666...
```bash
echo "scale=1; 17/3" | bc                               # 5.6 (fout afgerond)
echo "scale=3; x=17/3; scale=1; (x+0.05)/1" | bc        # 5.7 (juist)
```
Reken eerst met extra decimalen. Tel dan een halve eenheid van de laatste decimaal op (0.05 voor 1 decimaal, 0.005 voor 2). Deel tot slot door 1, zodat `scale` afkapt.

**scale werkt enkel bij een deling.** `scale=2; 3.14159*2` geeft `6.28318`. Deel door 1: `scale=2; 3.14159*2/1` geeft `6.28`.

`bc -l` kent ook `s()` sinus, `c()` cosinus, `a()` arctangens en `l()` natuurlijke logaritme. Pi is `4*a(1)`.

## Tijd meten en overschrijven op 1 lijn
- `date +'%s%N'` geeft de tijd in nanoseconden. Noteer voor en na, en trek af. Delen door 1000000 geeft milliseconden.
- `echo -ne "\r$teller"`: `\r` gaat terug naar het begin van de lijn, `-n` blijft op dezelfde lijn.

## Zo pak je het aan: een script met functies
1. Schrijf voor elke deeltaak 1 functie met een werkwoord als naam: `toon_usage`, `fout`, `test_server`.
2. Noteer in commentaar wat `$1`, `$2` zijn.
3. Kies: ja/nee-antwoord is `return`, tekst is `echo`.
4. Zet onder alle functies het hoofdprogramma. Dat leest als een samenvatting:
```bash
check_ssh || fout "ssh ontbreekt"
test_server "$1" || fout "De ssh service op $1 reageert niet"
start_expect "$1" "$2" "$3"
```

## Valkuilen
- Functie oproepen voor ze gedefinieerd is.
- `if [ checkexist "$f" ]`: geen haken rond een functie.
- `return 300` geeft 44: waarden boven 255 beginnen opnieuw te tellen. Gebruik `echo`.
- `$1` van het script verwachten binnen een functie.
- `$((08+1))` geeft een fout: een nul vooraan betekent octaal.

## Onthoud
- Definitie eerst, `local` voor variabelen in een functie.
- `return` = gelukt of niet, `echo` + `$( )` = tekst.
- `$((...))` voor gehele getallen, `bc` voor komma's.
- Afronden op 1 decimaal: `(x+0.05)/1` met `scale=1`.
