---
title: User stories, backlog en story map
group: M03 User stories
basis: oefeningen
---
## In het kort
- Een **user story** beschrijft één behoefte vanuit de gebruiker: **Als** rol **wil ik** doel **zodat** waarde.
- Een goede story voldoet aan **INVEST**.
- Een te grote story heet een **epic**. Die splits je in kleinere stories die elk zelf waarde hebben.
- De **product backlog** ordent stories op prioriteit. De **story map** toont ze langs de reis van de gebruiker en maakt de MVP zichtbaar.
- Via **backlog grooming** (refinement) maak je de bovenste stories klaar tot ze aan de **Definition of Ready** voldoen.

## De vorm
```text
User story: producten ingeven voor verkoop
Als kassier
Wil ik producten ingeven
Zodat het te betalen saldo correct berekend wordt
```
- **Als**: een concrete rol, niet "als gebruiker" en niet "als systeem".
- **Wil ik**: wat je wil bereiken, niet op welke knop je drukt.
- **Zodat**: de waarde. Kan je die niet invullen, dan is de story misschien overbodig.

Een story bestaat uit drie delen, de **drie C's**: Card (de korte tekst), Conversation (het gesprek), Confirmation (de acceptatiecriteria).

## INVEST
| Letter | Betekenis | Vraag om te testen |
|---|---|---|
| **I**ndependent | onafhankelijk | Kan ik dit bouwen zonder een andere story uit dezelfde sprint? |
| **N**egotiable | bespreekbaar | Is het hoe nog open? |
| **V**aluable | waardevol | Heeft een gebruiker of klant hier iets aan? |
| **E**stimable | schatbaar | Weet het team genoeg om te schatten? |
| **S**mall | klein | Past het ruim in één sprint? |
| **T**estable | testbaar | Kan ik ja of nee zeggen of het werkt? |

"Als ontwikkelaar wil ik een tabel Product" faalt op Valuable: het is een taak. "Als klant wil ik een snelle site" faalt op Testable. Beter: "zoekresultaten verschijnen binnen 2 seconden bij 500 gelijktijdige gebruikers".

## Niet-functionele behoeften
Snelheid, veiligheid, beschikbaarheid of taal gaan over **hoe goed** het systeem werkt. Je hebt drie plaatsen:
1. als acceptatiecriterium bij de story waar het over gaat;
2. in de Definition of Done als het voor alles geldt;
3. als aparte story als er echt apart werk voor nodig is, met een meetbaar criterium.

## Epics splitsen
Splits **verticaal**: elk stuk gaat door scherm, logica en opslag en is zelf bruikbaar. Splits niet horizontaal in "eerst de databank, dan het scherm": dan heeft geen enkel stuk waarde.

Manieren om te splitsen: per stap in de werkstroom, per variant van de gegevens, eerst het eenvoudige geval en dan de uitzonderingen, of per bewerking (tonen, toevoegen, wijzigen).

## Prioriteit en backlog
Elke story krijgt een unieke plaats. Je weegt waarde, risico, afhankelijkheden en kost. Bij je project moest de volgorde voor de klant exact zichtbaar zijn: nummer dus door, geef niet overal "hoog". **MoSCoW** (must, should, could, won't) helpt als eerste ruwe indeling.

## Story map
Horizontaal staan de activiteiten van de gebruiker in volgorde van gebruik. Daaronder hang je de stories, belangrijkste bovenaan. Horizontale lijnen verdelen de map in releases.

| | Vak kiezen | Examen afleggen | Resultaat bekijken | Examens beheren |
|---|---|---|---|---|
| **MVP** | vakken met examens tonen | examen starten, vraag beantwoorden, examen stoppen | score zien | vraag toevoegen |
| **Release 2** | zoeken op vak | verder na onderbreking | juiste antwoorden zien | vraag wijzigen, instellingen |
| **Later** | favorieten | tijdslimiet | evolutie over deelnames | bijdragen van alumni nakijken |

Een **MVP** (minimum viable product) is de kleinste versie waarmee een gebruiker de hele weg kan afleggen. Lees de MVP-rij van links naar rechts: ontbreekt een activiteit die nodig is, dan is het geen MVP. Een map voorkomt dat je één activiteit perfect uitwerkt terwijl de rest ontbreekt.

## Schatten
**Storypoints** zijn relatief: je vergelijkt met een bekende referentiestory. Ze combineren hoeveelheid werk, complexiteit en onzekerheid. Vaak gebruikt men 1, 2, 3, 5, 8, 13, 20: hoe groter, hoe onzekerder, dus hoe grover de schaal.

**Planning poker**: iedereen kiest in stilte, iedereen toont tegelijk, de hoogste en de laagste leggen uit waarom, daarna stem je opnieuw. Tegelijk tonen voorkomt dat iedereen de eerste schatter volgt.

**Taken** binnen een story schat je vaak in uren. Acceptatiecriteria en wireframes helpen je geen taak te vergeten.

## Wireframes
Een **wireframe** is een schets van een scherm: welke velden en knoppen, zonder kleuren of afwerking. Je bespreekt er de inhoud mee vóór je bouwt.

```text
+--------------------------------------------+
| Oefenexamen starten                        |
| Vak:     [ Software Engineering 2      v ] |
| Examen:  ( ) Domeinmodel   20 vragen       |
|          ( ) Ontwerp       15 vragen       |
|                        [ Start examen ]    |
+--------------------------------------------+
```

## Definition of Ready in dit vak
De oefening op Drill gebruikt deze lijst:
1. De user story heeft een prioriteit.
2. Een correcte schatting van de effort is mogelijk.
3. De belanghebbenden begrijpen de uitwerking en gaan akkoord.
4. Alle acceptatiecriteria zijn beschreven.
5. Er zijn testdata beschikbaar.
6. Alle technische en functionele elementen waarvan de story afhangt, zijn gerealiseerd.

## Zo pak je het aan
1. Neem een actor uit het contextdiagram. Wat wil die **bereiken**?
2. Schrijf per doel één story in de vaste vorm.
3. Test met INVEST. Te groot? Maak een epic en splits verticaal.
4. Zet de stories op een story map in volgorde van gebruik.
5. Trek de MVP-lijn. Loop de rij af: kan de gebruiker de hele weg afleggen?
6. Nummer de prioriteiten.
7. Werk alleen de bovenste stories uit met acceptatiecriteria, testdata en een schatting.

## Valkuilen
- Een oplossing in de story: "wil ik op een blauwe knop klikken".
- "Zodat" herhaalt "wil ik": "wil ik zoeken zodat ik kan zoeken".
- Alles in detail uitwerken. De projectopdracht waarschuwt uitdrukkelijk voor onnodig werk.
- "Voldoet aan INVEST" zonder motivering per letter.
- Een MVP die alleen uit beheerschermen bestaat.

## Onthoud
- Als, wil ik, zodat. De waarde is verplicht.
- INVEST per letter motiveren.
- Verticaal splitsen, nooit per technische laag.
- Story map: horizontaal de tijd, verticaal de prioriteit.
- Storypoints zijn relatief, taken schat je in uren.
