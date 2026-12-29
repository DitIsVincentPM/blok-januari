---
title: Softwareprocessen: waterfall, UP en Scrum
group: M01-M02 Proces en start
basis: algemeen
---
## In het kort
- Een **softwareproces** legt vast wie wat wanneer doet om van een behoefte tot werkende software te komen.
- **Waterfall** doet elke fase één keer, na elkaar. Een fout in de analyse ontdek je pas bij het testen, dus laat en duur.
- **Iteratief en incrementeel** werken betekent: in korte rondes telkens een beetje analyseren, ontwerpen, bouwen en testen. Elke ronde levert een groter, werkend geheel op.
- **UP** (Unified Process) is iteratief, met vier fasen en veel aandacht voor risico, architectuur en UML.
- **Scrum** is een licht agile raamwerk: vaste sprints, drie rollen, vijf events, drie artefacten.
- Een proces kies je op basis van de context: hoe zeker zijn de behoeften, hoe duur is een wijziging, hoe betrokken is de klant?

> De slides van dit vak waren niet beschikbaar. Deze les steunt op algemene vakkennis (Larman, Scrum Guide). Leg ze naast de slides van M01.

## Waterfall
```mermaid
flowchart LR
A[Analyse] --> B[Ontwerp] --> C[Bouwen] --> D[Testen] --> E[Uitrol]
```
Elke fase eindigt met een goedgekeurd document. Dat geeft vooraf een duidelijk plan, budget en contract. Het probleem: je veronderstelt dat de behoeften vooraf volledig en juist zijn. De klant ziet pas op het einde software.

Waterfall is verdedigbaar als de behoeften vastliggen, de techniek bekend is en wijzigen heel duur is, bijvoorbeeld software voor een toestel waarvan de hardware al gemaakt is.

## Unified Process
| Fase | Vraag | Resultaat |
|---|---|---|
| **Inception** | Is het de moeite waard? | visie, belangrijkste behoeften, ruwe schatting |
| **Elaboration** | Hoe pakken we de grootste risico's aan? | werkende kern van de architectuur, meeste behoeften bekend |
| **Construction** | Hoe bouwen we de rest? | product klaar voor testgebruik |
| **Transition** | Hoe krijgen we het bij de gebruiker? | uitgerold product, opleiding, bugfixes |

Elke fase bestaat uit één of meer **iteraties**. In elke iteratie komen meerdere **disciplines** (soorten werk) aan bod: behoeften, ontwerp, implementatie, testen, projectbeheer. Alleen de verhouding verschuift: in elaboration veel ontwerp, in construction veel implementatie.

**Let op:** inception is niet "de analysefase" en construction is niet "nu pas programmeren". Ook in elaboration schrijf en test je echte code. Wie UP-fasen gelijkstelt aan waterfall-fasen, heeft UP niet begrepen.

## Scrum
```mermaid
flowchart LR
PB[Product backlog] --> SP[Sprint planning] --> SB[Sprint backlog] --> S[Sprint met daily scrum] --> I[Increment] --> R[Review] --> RE[Retrospective]
RE --> SP
R --> PB
```
**Rollen**
- **Product owner**: bepaalt wat het meeste waarde heeft en ordent de product backlog. Eén persoon.
- **Developers**: bouwen het increment, schatten het werk en beslissen zelf hoeveel ze in een sprint nemen.
- **Scrum master**: bewaakt het proces en ruimt hindernissen op. Geen projectleider die taken uitdeelt.

**Events**
- **Sprint**: vaste duur van hoogstens een maand, waarin al het andere gebeurt.
- **Sprint planning**: waarom is deze sprint waardevol (sprint goal), wat nemen we op, hoe doen we het?
- **Daily scrum**: 15 minuten, voor de developers, om het plan voor vandaag bij te sturen.
- **Sprint review**: het **product** tonen aan belanghebbenden en feedback verzamelen. Die feedback verandert de product backlog.
- **Sprint retrospective**: het team bekijkt zijn eigen **werkwijze** en kiest een verbetering.

**Artefacten**
- **Product backlog**: geordende lijst van alles wat het product nog nodig heeft. Nooit af.
- **Sprint backlog**: sprint goal, gekozen items en het plan om ze te maken.
- **Increment**: werkend, bruikbaar resultaat dat aan de Definition of Done voldoet.

### DoR en DoD
- **Definition of Ready**: wanneer mag een user story een sprint **in**? Bijvoorbeeld: prioriteit, schatting mogelijk, acceptatiecriteria en testdata aanwezig. (De officiële Scrum Guide kent geen DoR; het vak gebruikt ze wel, zie les 03.)
- **Definition of Done**: wanneer is een item echt **af**? Bijvoorbeeld: code gereviewd, alle tests slagen, geïntegreerd, documentatie bijgewerkt. Geldt voor alle items.

Acceptatiecriteria zijn iets anders: die gelden voor **één** story.

### Velocity
**Velocity** is het aantal storypoints dat het hele team gemiddeld per sprint afwerkt. Met velocity 40 plan je ongeveer 40 punten per sprint. Je vermenigvuldigt dat **niet** nog eens met het aantal mensen of weken: die zitten er al in.

## Vergelijken
| | Waterfall | UP | Scrum |
|---|---|---|---|
| Levering | één keer, op het einde | per iteratie, na elaboration steeds bruikbaarder | elke sprint een increment |
| Behoeften | vooraf vast | grotendeels bekend na elaboration | groeien mee in de backlog |
| Wijziging | duur, via formele procedure | verwacht, vooral vroeg | normaal, vanaf de volgende sprint |
| Documentatie | veel | zoveel als nuttig, met UML | licht |
| Klant | begin en einde | regelmatig | elke sprint |

## Zo pak je het aan: "welk proces past hier?"
1. Zoek feiten in de opgave: zekerheid van de behoeften, technisch risico, prijs van een fout, teamgrootte, regelgeving, beschikbaarheid van de klant.
2. Kies één proces.
3. Koppel elk argument aan een feit: "De klant weet nog niet welke schermen hij wil, **dus** korte sprints met een review."
4. Noem één nadeel en hoe je het opvangt.

**Voorbeeld.** Een startup maakt een app voor buurtdiensten; niemand weet of gebruikers betalen. Keuze: Scrum. De behoeften zijn onzeker, dus je wil na elke sprint feedback. Fouten zijn goedkoop, want een app update je snel. Nadeel: je kan geen vaste eindprijs beloven. Dat vang je op met een MVP en een budget per sprint.

## Valkuilen
- Review en retrospective verwisselen: product tegenover werkwijze.
- DoD en acceptatiecriteria verwisselen: voor alles tegenover voor één story.
- Zeggen dat agile "zonder planning" of "zonder documentatie" is.
- Een proces kiezen zonder argument uit de casus.

## Onthoud
- UP: inception, elaboration, construction, transition. Risico's eerst.
- Scrum: 3 rollen, 5 events, 3 artefacten.
- De product owner ordent, de developers schatten en kiezen de hoeveelheid.
- Velocity geldt voor het hele team per sprint.
- DoR is de ingang van de sprint, DoD de uitgang.
