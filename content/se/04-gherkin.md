---
title: Acceptatiecriteria in Gherkin
group: M03 User stories
basis: oefeningen
---
## In het kort
- **Acceptatiecriteria** zeggen wanneer een user story goed werkt. In dit vak schrijf je ze in **Gherkin**, met testdata.
- Een **Scenario** heeft drie delen: **Given** (beginsituatie), **When** (één actie), **Then** (controleerbaar resultaat).
- **Background** bevat Givens die voor élk scenario in het bestand gelden.
- Een **Scenario Outline** voert hetzelfde scenario uit met elke rij uit **Examples**.
- Een **DataTable** geeft een tabel met gegevens aan **één stap**.
- Cucumber kan dezelfde tekst later als automatische test uitvoeren.

## Een eerste feature
```gherkin
Feature: Producten ingeven
  Als kassier
  wil ik producten ingeven
  zodat het te betalen saldo correct berekend wordt

  Scenario: Eén product ingeven
    Given een nieuwe verkoop
    And een product "Mattentaart" met prijs 3.50 euro
    When ik 2 stuks van "Mattentaart" ingeef
    Then is het totaal 7.00 euro
```
- `Feature` is de user story met haar tekst.
- `And` en `But` zetten de vorige stap verder. Een `And` na `Given` is dus ook een Given.
- Een **concreet voorbeeld met getallen** is beter dan een regel als "het totaal klopt". Het is ook meteen een test.

## Given, When, Then goed kiezen
| Deel | Wat | Tijd | Fout |
|---|---|---|---|
| Given | toestand vóór de actie | al gebeurd | een klik beschrijven |
| When | de ene actie waar het om gaat | nu | drie acties na elkaar |
| Then | wat de gebruiker ziet of wat veranderd is | gevolg | "dan is alles in orde" |

Schrijf **wat** er gebeurt en niet hoe het scherm eruitziet. "When ik het examen start" blijft kloppen als de knop verhuist. "When ik op de groene knop rechtsonder klik" niet.

## Background en DataTables
```gherkin
Feature: Producten ingeven

  Background:
    Given de volgende producten:
      | id | naam        | prijs |
      | 1  | Mattentaart | 3.50  |
      | 2  | Koffie      | 2.20  |
    And een nieuwe verkoop

  Scenario: Verschillende producten
    When ik de volgende producten ingeef:
      | id | aantal |
      | 1  | 2      |
      | 2  | 1      |
    Then is het totaal 9.20 euro

  Scenario: Onbekend product
    When ik product 99 ingeef
    Then krijg ik de melding "Onbekend product"
    And is het totaal 0.00 euro
```
De Background loopt **opnieuw** vóór elk scenario. Het tweede scenario begint dus met een lege verkoop en merkt niets van het eerste.

## Scenario Outline
Zelfde stappen, andere waarden? Gebruik parameters tussen `<` en `>` en een tabel `Examples`.
```gherkin
  Scenario Outline: Ticketprijs volgens leeftijd
    Given een bezoeker van <leeftijd> jaar
    When hij een ticket koopt
    Then betaalt hij <prijs> euro

    Examples:
      | leeftijd | prijs |
      | 11       | 8     |
      | 12       | 12    |
      | 64       | 12    |
      | 65       | 10    |
```
Dit wordt vier keer uitgevoerd, één keer per rij. De rijen kiezen de **grenzen**: 11 en 12, 64 en 65. Fouten zoals `>` in plaats van `>=` zitten net daar.

| | DataTable | Examples |
|---|---|---|
| Hoort bij | één stap | een hele Scenario Outline |
| Aantal uitvoeringen | één keer, met alle rijen samen | één keer per rij |
| Verwijzen | de stap krijgt de tabel | met `<kolomnaam>` |

## Welke scenario's heb je nodig?
1. **Normaal verloop**: alles gaat goed.
2. **Alternatief**: een andere geldige weg.
3. **Fout**: ongeldige invoer of verboden actie. Controleer ook dat er niets veranderde.
4. **Grenzen**: net wel en net niet.

## Zo pak je het aan
Story: "Als student wil ik een examen starten zodat ik een nieuwe reeks vragen krijg."
1. Zoek de regels: juiste aantal vragen, uit de juiste pool, geen dubbels.
2. Zoek wat kan mislopen: te weinig vragen in de pool.
3. Kies kleine testdata die je uit het hoofd kan nakijken.
4. Zet gemeenschappelijke data in de Background.
5. Schrijf per regel één scenario met één When.
6. Controleer elke Then: kan een computer hier ja of nee op zeggen?

```gherkin
Feature: Examen starten
  Als student
  wil ik een examen starten
  zodat ik een nieuwe reeks vragen krijg

  Background:
    Given de student "An" is aangemeld
    And de volgende examens:
      | examen      | vak | aantal vragen |
      | Domeinmodel | SE2 | 2             |
      | Ontwerp     | SE2 | 5             |
    And de volgende vragen in de pool:
      | examen      | vraag |
      | Domeinmodel | V1    |
      | Domeinmodel | V2    |
      | Domeinmodel | V3    |
      | Ontwerp     | V4    |

  Scenario: Examen starten met genoeg vragen
    When An het examen "Domeinmodel" start
    Then krijgt An een deelname met 2 verschillende vragen
    And komen alle vragen uit de pool van "Domeinmodel"

  Scenario: Te weinig vragen in de pool
    When An het examen "Ontwerp" start
    Then krijgt An de melding "Dit examen is nog niet beschikbaar"
    And heeft An geen deelname voor "Ontwerp"
```
De keuze van vragen is willekeurig. Daarom controleer je eigenschappen (aantal, geen dubbels, juiste pool) en niet "An krijgt V1 en V3".

## Valkuilen
- Meerdere When-stappen in één scenario. Meestal zijn dat twee scenario's.
- Een Then zonder concrete waarde.
- `Examples` gebruiken bij een gewoon `Scenario`: dat hoort bij een `Scenario Outline`.
- Een Background met data die maar één scenario nodig heeft.
- Verwachte uitkomsten niet narekenen met je eigen testdata.

## Onthoud
- Given = toestand, When = één actie, Then = controleerbaar gevolg.
- Background loopt voor elk scenario opnieuw.
- DataTable = data voor één stap. Examples = één uitvoering per rij.
- Altijd: normaal, fout, grenzen.
