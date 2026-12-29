---
title: Proefexamen bash
group: Bash examen
basis: oefeningen
---
## In het kort
- Acht scriptopdrachten en drie korte vragen, zelf gemaakt in de stijl van de cursusoefeningen. Het zijn **geen** echte examenvragen.
- Het echte examen is gesloten boek en verloopt via een Canvas-toets. De cursuspagina's geven geen aantal vragen of puntenverdeling voor bash.
- Oefen onder dezelfde voorwaarden: geen cursus, geen spiekbrief, geen AI.

## Zo werk je
1. Kies drie of vier opdrachten en reken 15 tot 20 minuten per opdracht (eigen richtlijn).
2. Schrijf het script volledig, zonder de modeloplossing te openen.
3. Test het zelf met de voorbeelden uit de opgave.
4. Vergelijk dan pas, en vink de controlepunten af.
5. Miste je een punt? Herhaal de les in de laatste kolom en maak de opdracht een andere dag opnieuw.

| Opdracht | Oefent vooral | Les |
|---|---|---|
| 1 hostcheck | lus, functie, exit code | H2, H3 |
| 2 gemiddelde | `"$@"`, regex, `bc` afronden | H4, H6 |
| 3 hernoem | bestanden, parameter substitutie | H5 |
| 4 schijfalarm | default, pipe, functies | H3, H4 |
| 5 ipcheck | regex groups | H6 |
| 6 logteller | regex groups, tellen, `bc` | H4, H6 |
| 7 maakgebruikers | root, csv, exit codes | H3, H5 |
| 8 instelling | bestand herschrijven, regex | H6 |

## Tijd over of tijd te kort
- **Te kort?** Lever eerst een script dat het gewone geval doet, met usage en argumentcontrole. Vul daarna de andere controles aan.
- **Vast?** Schrijf in commentaar wat de stap moet doen en ga verder met de volgende.
- **Tijd over?** Voer `bash -n` uit, test zonder argumenten en met een naam met spaties, en vergelijk elke foutmelding met de opgave.

## Valkuilen
- Exit codes door elkaar halen. Zet ze bovenaan in commentaar terwijl je de opgave leest.
- Een melding op kanaal 1 terwijl het een fout is.
- `som=$((som+08))`: getallen met een nul vooraan zijn octaal. `$((10#08))` dwingt decimaal af.
- Een bestand lezen en er in dezelfde lus naar schrijven. Schrijf naar een tijdelijk bestand en doe daarna `mv`.

## Onthoud
Lijstje maken, skelet schrijven, 1 geval laten werken, lus errond, fouten testen, opgave herlezen.
