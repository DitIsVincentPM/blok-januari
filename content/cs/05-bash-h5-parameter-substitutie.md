---
title: H5 Parameter substitutie
group: Bash H1 tot H6
basis: cursus
---
## In het kort
Met `${var...}` bewerk je een string in bash zelf, zonder `cut`, `tr` of `basename`:
- Default of verplicht: `${1:-default}` en `${1:?melding}`.
- Vervangen: `${var/zoek/vervang}` (1 keer), `${var//zoek/vervang}` (overal).
- Knippen op patroon: `#` vooraan, `%` achteraan. Dubbel (`##`, `%%`) is de langste match.
- Knippen op positie: `${var:positie:lengte}`, tellen vanaf 0.
- Lengte `${#var}`, hoofdletters `${var^^}`, kleine letters `${var,,}`.

De variabele zelf verandert niet. Bewaar het resultaat: `naam="${naam// /_}"`.

## Default en verplicht argument
```bash
size=${1:-10}                                    # leeg? neem 10
size=${1:?"Usage: $(basename "$0") ARGUMENT"}    # leeg? melding en stoppen
```
De tweede vorm schrijft de melding naar kanaal 2 en stopt het script met een exit code verschillend van 0. Met dubbelpunt (`:-`, `:?`) geldt "leeg" ook als "ontbreekt". Zonder dubbelpunt (`?`) krijg je de fout enkel als de variabele helemaal niet bestaat.

## Replace
Met `url="http://www.kdg.be/index.html"`:

| Schrijfwijze | Betekenis | Resultaat |
|---|---|---|
| `${url/kdg/student}` | eerste keer | `http://www.student.be/index.html` |
| `${url//ht/f}` | alle keren | `ftp://www.kdg.be/index.fml` |
| `${url/#http/ftp}` | enkel aan het begin | `ftp://www.kdg.be/index.html` |
| `${url/%html/aspx}` | enkel aan het einde | `http://www.kdg.be/index.aspx` |
| `${url/kdg}` | verwijderen | `http://www..be/index.html` |

## Trim: knippen op patroon
Ezelsbrug: op een qwerty-toetsenbord staat `#` (3) links van `%` (5): `#` knipt links, `%` knipt rechts. Enkel teken = kortste stuk (ungreedy), dubbel teken = langste stuk (greedy).

| Schrijfwijze | Knipt | Resultaat |
|---|---|---|
| `${url#http://}` | kortste vooraan | `www.kdg.be/index.html` |
| `${url##http*.}` | langste vooraan | `html` |
| `${url%.*}` | kortste achteraan | `http://www.kdg.be/index` |
| `${url%%.*}` | langste achteraan | `http://www` |

De `*` betekent hier "eender wat". Je beschrijft dus **wat weg moet**, niet wat je wil houden. Vooraan staat de `*` links van het scheidingsteken (`#*:`), achteraan rechts (`%:*`).

Deze vier heb je het vaakst nodig, met `pad="/home/jan/foto.tar.gz"`:

| Wat | Hoe | Resultaat |
|---|---|---|
| bestandsnaam zonder pad | `${pad##*/}` | `foto.tar.gz` |
| directory | `${pad%/*}` | `/home/jan` |
| laatste extensie | `${pad##*.}` | `gz` |
| zonder laatste extensie | `${pad%.*}` | `/home/jan/foto.tar` |

## Substring: knippen op positie

| Schrijfwijze | Resultaat met `s="ABC123abc123"` |
|---|---|
| `${s:0:4}` | `ABC1` (4 karakters vanaf het begin) |
| `${s:7}` | `bc123` (vanaf positie 7) |
| `${s:3:6}` | `123abc` |
| `${s: -4}` | `c123` (laatste 4, spatie verplicht) |
| `${s::-4}` | `ABC123ab` (laatste 4 weg) |

Zonder de spatie is `${s:-4}` een default waarde. `${s:(-4)}` mag ook. Het echte `cut -c` telt vanaf 1, bash vanaf 0.

## Lengte en hoofdletters
`${#url}` is 28. `${url^^}` zet alles in hoofdletters, `${url,,}` in kleine letters, `${letter^}` enkel het eerste karakter.

## Zo pak je het aan: een stuk uit een lijn halen
Haal de poort `111` uit deze lijn:
```
tcp   0   0 0.0.0.0:111   0.0.0.0:*   LISTEN
```
1. **Welk teken staat net voor en net na** wat je zoekt? Voor: `:`. Na: een spatie.
2. Er zijn twee `:`. Knip eerst de tweede weg, achteraan en zo kort mogelijk: `${lijn%:*}` geeft `tcp   0   0 0.0.0.0:111   0.0.0.0`.
3. Knip vooraan tot en met de `:`: `${poort#*:}` geeft `111   0.0.0.0`.
4. Knip vanaf de eerste spatie, dus zo lang mogelijk: `${poort%% *}` geeft `111`.

Werk in stappen met een tussenvariabele en zet er tijdens het testen telkens `echo` bij.

## Valkuilen
- `#` en `%` verwisselen, of `#` en `##`. Test met een string waarin het teken twee keer voorkomt.
- `${s:-4}` in plaats van `${s: -4}`.
- Denken dat de variabele zelf wijzigt.
- `/#` en `/%` (replace aan begin of einde) verwarren met `#` en `%` (trim).
- Bestandsnamen met spaties zonder quotes doorgeven aan `mv` of `convert`.

## Onthoud
- `#` vooraan, `%` achteraan, dubbel is langst.
- `/` eerste, `//` alle.
- `${1:-x}` default, `${1:?x}` verplicht.
- `${pad##*/}` naam, `${naam%.*}` zonder extensie, `${naam##*.}` extensie.
