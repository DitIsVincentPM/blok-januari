---
title: Visie, woordenlijst en contextdiagram
group: M01-M02 Proces en start
basis: algemeen
---
## In het kort
- De **visie** zegt kort waarom het project bestaat, voor wie, en wat er wel en niet in zit.
- De **woordenlijst** (glossary) geeft elk belangrijk begrip één betekenis. Ze is de bron voor klassenamen in je domeinmodel.
- Het **contextdiagram** toont het systeem als één blok, met de actoren en externe systemen errond.
- De drie horen bij elkaar: dezelfde woorden, dezelfde grenzen.

> De template van de visie en de beschrijving van de Drill-minicase staan achter login. De opbouw hieronder is de gangbare. Het contextdiagram komt uit een klasoplossing.

## De Drill-minicase
Veel oefeningen gebruiken het **Drill oefenexamensysteem**. Dit weten we uit de oefeningen en klasoplossingen:
- Een student vraagt zijn vakken met examens op, start een oefenexamen, beantwoordt vragen en krijgt een resultaat.
- Het systeem kiest vragen uit de **pool** van het examen.
- Docenten en alumni beheren de oefenexamens.
- De KdG-administratie levert studentgegevens en authenticeert studenten.

**Aannames in deze cursus** (niet te controleren in de bestanden): vragen zijn meerkeuze, elk examen legt vast hoeveel vragen je krijgt, een student mag een examen opnieuw doen. Lees op je examen altijd de casus die je zelf krijgt.

## Visie
| Onderdeel | Voor Drill |
|---|---|
| Probleem | Studenten weten voor het examen niet of ze de stof beheersen. |
| Doelgroep en belanghebbenden | studenten, docenten, alumni, KdG-administratie |
| Doel, meetbaar | 60% van de studenten doet minstens één oefenexamen per vak. |
| Belangrijkste functies | oefenexamen afleggen, resultaat zien, vragen beheren |
| Buiten scope | echte examens quoteren, puntenadministratie |
| Randvoorwaarden | aanmelden via KdG, bruikbaar in de browser |

Schrijf in de taal van de klant. "We gebruiken een Postgres-databank" is geen visie maar een ontwerpkeuze.

## Woordenlijst
Per begrip: naam, definitie, eventueel synoniemen en een voorbeeld.

| Begrip | Definitie |
|---|---|
| Examen | Reeks instellingen en een pool van vragen waarmee een student een vak kan oefenen. |
| Pool | Alle vragen waaruit het systeem voor een examen kan kiezen. |
| Deelname | Eén poging van één student voor één examen, met de gekozen vragen en antwoorden. |
| Resultaat | Aantal juiste antwoorden van een deelname, zonder invloed op het echte rapport. |

Waarom de moeite? Als "examen" voor de ene de vragenlijst is en voor de andere de poging van een student, bouw je de verkeerde klassen. In Domain Driven Design heet die gedeelde taal de **ubiquitous language**: dezelfde woorden in gesprekken, diagrammen en code.

## Contextdiagram
Het systeem staat centraal als één doos. Je tekent geen klassen of schermen. Een pijl betekent "gebruikt"; de externe partij die gebruikt wordt, staat aan de pijlpunt.

```mermaid
flowchart LR
S((Student)) -->|legt oefenexamen af| D[«system» Drill]
DO((Docent)) -->|beheert examens| D
A((Alumnus)) -->|helpt vragen beheren| D
D -->|haalt studentgegevens op, authenticeert| K[«system» KdG Administratie]
```
Op papier teken je mensen als stokventjes en systemen als rechthoek met «system». Dit is de inhoud van de klasoplossing.

## Zo pak je het aan
1. Onderstreep in de casus alle personen en andere software.
2. Vraag bij elk: praat dit **rechtstreeks** met ons systeem? Zo niet, laat het weg.
3. Teken het systeem centraal, mensen links, externe systemen rechts.
4. Zet op elke pijl kort waarvoor die dient.
5. Onderstreep de vaktermen, schrap synoniemen en definieer wat overblijft.

## Valkuilen
- De databank van je eigen systeem als extern systeem tekenen. Die zit binnen de doos.
- Een definitie die het woord zelf gebruikt: "Een deelname is wanneer iemand deelneemt".
- "Buiten scope" vergeten in de visie.
- Actoren die nergens in de user stories voorkomen, of omgekeerd.

## Onthoud
- Visie = waarom, voor wie, wat wel en wat niet.
- Woordenlijst = één woord, één betekenis, en die woorden keren terug in het domeinmodel.
- Contextdiagram = systeem als zwarte doos met directe buren.
