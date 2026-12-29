---
title: Oefenexamen 1, FietsDepot
group: Oefenexamen
basis: algemeen
---
## In het kort
- **Dit is een zelfgemaakt oefenexamen.** Het is geen examen van KdG, en de vragen voorspellen niets over het echte examen.
- De vorm volgt wat de cursus wel zegt: gesloten boek, op papier, vooral praktische toepassingen plus begrips- en redeneervragen.
- Tijd: **120 minuten**, 6 vragen, **20 punten**.
- De vragen met modeloplossing staan onder deze pagina. Los eerst alles op papier op.

## De casus
> **FietsDepot** verhuurt fietsen vanuit meerdere vestigingen. Elke vestiging heeft een naam en een adres. Een fiets heeft een uniek framenummer, staat in één vestiging en is van een bepaald model (merk, naam, dagprijs). Sommige fietsen zijn e-bikes; daarvan houdt men ook de batterijcapaciteit bij.
>
> Een klant (naam, e-mail) reserveert via de website één of meer fietsen voor een periode. Dat is één verhuring. Een fiets kan niet twee keer verhuurd zijn in overlappende periodes. Per fiets onthoudt het systeem de dagprijs op het moment van de reservatie, want de prijs van een model kan later wijzigen.
>
> Bij het terugbrengen registreert een medewerker op een tablet de datum en per fiets eventuele schade (omschrijving en kost).
>
> De klant betaalt online via een externe betaaldienst.
>
> Er zijn kortingen: 15% vanaf 7 dagen, en soms acties zoals 20% in de winter. De marketingafdeling bedenkt regelmatig nieuwe.

## Verdeling
| Vraag | Onderwerp | Punten | Richttijd |
|---|---|---|---|
| 1 | User story en acceptatiecriteria | 3 | 15 min |
| 2 | Domeinmodel | 4 | 25 min |
| 3 | Sequentiediagram in drie lagen | 4 | 25 min |
| 4 | SOLID en pattern | 4 | 25 min |
| 5 | Architectuur | 3 | 15 min |
| 6 | Testen | 2 | 10 min |

Er blijven 5 minuten over om na te lezen.

## Zo pak je het aan
1. Lees de casus twee keer. Onderstreep zelfstandige naamwoorden (kandidaat-klassen) en werkwoorden (acties).
2. Gebruik in elk antwoord **dezelfde namen**. Een methode in vraag 3 hoort bij een klasse uit vraag 2.
3. Schrijf bij elke keuze één zin waarom.
4. Kom je vast te zitten, noteer dan je aanname en ga verder.
5. Verbeter jezelf met de controlepunten. Tel enkel wat er echt staat.

## Valkuilen
- Klassen verzinnen voor schermen, knoppen of de databank in het domeinmodel.
- De dagprijs enkel in het model bewaren, terwijl de casus zegt dat ze kan wijzigen.
- In vraag 4 enkel de naam van een pattern geven.

## Onthoud
- 20 punten in 120 minuten: ongeveer 6 minuten per punt.
- Klassieke volgorde: criterium, domein, interactie, ontwerp, architectuur, test.
