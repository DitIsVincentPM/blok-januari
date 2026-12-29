---
title: Spiekbrief bash
group: Bash examen
basis: cursus
---
## In het kort
Alles van H1 tot H6 in tabellen. Het examen is gesloten boek: gebruik dit om te herhalen en om jezelf te testen. Dek de rechterkolom af en vul ze zelf in.

## Skelet in 10 lijnen
```bash
#!/bin/bash
# Functie: ...   Argumenten: ...   Exit: ...
function fout() { echo "Fout in $(basename "$0"): $1" >&2; exit "$2"; }
[ "$1" = "--help" ] && { echo "Usage: ./$(basename "$0") bestand"; exit 0; }
[ $# -eq 1 ] || fout "geef 1 argument" 1
[ "$(id -u)" = "0" ] || fout "opstarten als root" 2
command -v tar >/dev/null 2>&1 || fout "tar ontbreekt" 3
[ -f "$1" ] || fout "$1 bestaat niet" 4
# werk
exit 0
```

## Speciale variabelen

| Code | Betekenis | Code | Betekenis |
|---|---|---|---|
| `$0` | scriptnaam | `$?` | exit code vorig commando |
| `$1` | eerste argument | `$$` | eigen PID |
| `$#` | aantal argumenten | `$!` | PID achtergrondproces |
| `"$@"` | alle argumenten, apart | `$_` | laatste argument vorig commando |
| `"$*"` | alle argumenten, 1 string | `$RANDOM` | willekeurig getal |

## Quotes en redirects

| Code | Betekenis |
|---|---|
| `"$a"` / `'$a'` | ingevuld / letterlijk |
| `$(cmd)` | uitvoer van een commando |
| `> f` / `>> f` | overschrijven / toevoegen |
| `2> f` / `2>/dev/null` | fouten naar bestand / weg |
| `> f 2>&1` of `&> f` | alles naar bestand |
| `>&2` | naar het foutkanaal |
| `< f` | invoer uit bestand |
| `cmd \| sudo tee -a f` | toevoegen als root |

## Testen

| Bestand | Betekenis | Waarde | Betekenis |
|---|---|---|---|
| `-e` | bestaat | `-z "$s"` | leeg |
| `-f` | gewoon bestand | `-n "$s"` | niet leeg |
| `-d` | directory | `=` `!=` | tekst |
| `-s` | bestaat, niet leeg | `-eq` `-ne` | getal gelijk, verschillend |
| `-r` `-w` `-x` | lezen, schrijven, uitvoeren | `-lt` `-le` `-gt` `-ge` | getal kleiner, groter |

Binnen `[ ]`: `-a` en `-o`. Tussen tests of in `[[ ]]`: `&&` en `||`. Omkeren: `!`.

## Lussen en keuzes
```bash
if [ ... ]; then ...; elif [ ... ]; then ...; else ...; fi
while [ $teller -lt 10 ]; do ...; let teller+=1; done
while IFS= read -r lijn; do ...; done < bestand
for i in {1..10}; do ...; done
for f in *.txt; do [ -f "$f" ] || continue; ...; done
IFS=$'\n'; for lijn in $(cat f); do ...; done; unset IFS
case "$x" in a | b) ...;; *) ...;; esac
```

## Functies en tellen

| Code | Betekenis |
|---|---|
| `function f() { ...; }` | definitie, voor het gebruik |
| `f "$1" "$2"` | oproep; in de functie zijn dit `$1` en `$2` |
| `local x=5` | bestaat enkel in de functie |
| `return 0` / `return 1` | gelukt / niet gelukt: `if f; then` |
| `x=$(f)` | tekst opvangen die de functie met `echo` geeft |
| `$((a+b))`, `let a+=1`, `$(expr $a + 1)` | gehele getallen |
| `echo "scale=2; 7/3" \| bc` | 2.33 (afgekapt) |
| `scale=3; x=17/3; scale=1; (x+0.05)/1` | 5.7 (afgerond) |
| `obase=2; 5` / `ibase=2; 101` | naar binair / van binair |
| `date +'%s%N'` | tijd in nanoseconden |
| `echo -ne "\r$x"` | overschrijf dezelfde lijn |

## Parameter substitutie
Met `s="ABC123abc123"`:

| Code | Resultaat | Betekenis |
|---|---|---|
| `${1:-10}` | | default |
| `${1:?melding}` | | verplicht, anders stoppen |
| `${#s}` | `12` | lengte |
| `${s^^}` / `${s,,}` | `ABC123ABC123` / `abc123abc123` | hoofdletters / kleine letters |
| `${s:0:4}` | `ABC1` | eerste 4 |
| `${s:7}` | `bc123` | eerste 7 weg |
| `${s: -4}` | `c123` | laatste 4 |
| `${s::-4}` | `ABC123ab` | laatste 4 weg |
| `${s/123/x}` / `${s//123/x}` | `ABCxabc123` / `ABCxabcx` | eerste / alle |
| `${s/#ABC/x}` / `${s/%123/x}` | `x123abc123` / `ABC123abcx` | begin / einde |
| `${s#A*12}` / `${s##A*12}` | `3abc123` / `3` | vooraan kortste / langste weg |
| `${s%123*}` / `${s%%123*}` | `ABC123abc` / `ABC` | achteraan kortste / langste weg |

Vaste combinaties: naam `${pad##*/}`, directory `${pad%/*}`, extensie `${f##*.}`, zonder extensie `${f%.*}`, spaties weg `${f// /_}`.

## Regex

| Code | Betekenis |
|---|---|
| `[[ $x =~ $regex ]]` | test, regex zonder quotes |
| `${BASH_REMATCH[0]}`, `[1]` | hele match, eerste groep |
| `^` `$` `.` `\.` | begin, einde, 1 karakter, echte punt |
| `?` `*` `+` `{2,3}` | 0-1, 0 of meer, 1 of meer, 2 tot 3 keer |
| `[abc]` `[^abc]` `(a\|b)` | 1 uit de lijst, geen uit de lijst, of |
| `[[:digit:]]` `[[:alpha:]]` `[[:space:]]` | cijfer, letter, witruimte |
| `shopt -s extglob`, `+(...)` | 1 of meer keer in `${ }` |
| `grep -E` `-i` `-q` `-o` `-x` | ERE, hoofdletters negeren, stil, enkel match, hele lijn |

Kant-en-klaar: getal `^[0-9]+$`, postnummer `B-[0-9]{4}`, datum `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.

## Pipes die vaak terugkomen

| Code | Resultaat |
|---|---|
| `cut -d: -f1 /etc/passwd` | alle logins |
| `df / \| tr -s ' ' \| cut -d' ' -f5 \| tail -n1` | percentage schijfgebruik |
| `wc -l < f` | aantal lijnen, enkel het getal |
| `find . -maxdepth 1 -type f -iname "*.jpg"` | jpg's in deze directory |
| `find / -type f -size +10M` | bestanden groter dan 10 MB |
| `curl -o /dev/null --silent --head --connect-timeout 1 "$url"` | exit code 0 als de url antwoordt |

## Valkuilen
- `a = 5`, `[$a -eq 5]`, `[ $a > 5 ]`: alle drie fout.
- `2>&1 > f` in plaats van `> f 2>&1`.
- `$?` na een pipe, een `echo` of een lus.
- `|| ( ...; exit 1)`: stopt het script niet. Gebruik `{ ...; }`.
- `"$regex"` tussen quotes bij `=~`.
- `${s:-4}` zonder spatie is een default waarde.

## Onthoud
Tekst `=`, getal `-eq`. `#` vooraan, `%` achteraan. Fout is `>&2` plus `exit`. Quotes rond elke variabele, behalve rond een regex.
