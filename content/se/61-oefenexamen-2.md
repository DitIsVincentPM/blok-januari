---
title: Oefenexamen 2, HerstelPunt
group: Oefenexamen
basis: algemeen
---
## In het kort
- **Dit is een zelfgemaakt oefenexamen**, geen examen van KdG. Het voorspelt niets over het echte examen.
- 120 minuten, 6 vragen, 20 punten, gesloten boek, op papier.
- Dit examen legt andere accenten dan het eerste: State, Observer, Spring en persistentie.
- De vragen met modeloplossing staan onder deze pagina.

## De casus
> **HerstelPunt** herstelt elektronische toestellen. Een klant (naam, e-mail) brengt een toestel binnen (serienummer, merk, type). De balie maakt een **herstelling** aan met een omschrijving van het probleem. Een toestel kan in de loop der jaren meerdere keren hersteld worden.
>
> Een technieker (naam, specialiteit) start de herstelling. Tijdens het werk registreert hij gebruikte onderdelen: welk onderdeel (artikelnummer, naam, prijs) en hoeveel stuks. De prijs op dat moment wordt bewaard. Hij noteert ook de gewerkte uren.
>
> Een herstelling is eerst **aangemeld**, dan **in herstelling**, dan **klaar** en ten slotte **afgehaald**. Onderdelen toevoegen kan enkel als ze in herstelling is. Afhalen kan enkel als ze klaar is.
>
> Als een herstelling klaar is, krijgt de klant een mail en wordt het scherm aan de balie bijgewerkt. Later komen er misschien nog meldingen bij.
>
> De totale kost is de som van de onderdelen plus de uren aan 45 euro.

## Verdeling
| Vraag | Onderwerp | Punten | Richttijd |
|---|---|---|---|
| 1 | User stories en acceptatietest | 3 | 15 min |
| 2 | Domeinmodel en datamodel | 5 | 30 min |
| 3 | Sequentiediagram in drie lagen | 3 | 20 min |
| 4 | State-pattern | 4 | 25 min |
| 5 | Observer en Spring | 3 | 15 min |
| 6 | Architectuur en testen, redeneren | 2 | 10 min |

## Zo pak je het aan
1. Teken voor jezelf eerst een klein toestandsdiagram van de herstelling. Je hebt het nodig in vraag 1, 3 en 4.
2. Begin met het domeinmodel als je vast zit bij vraag 1. De andere antwoorden bouwen daarop verder.
3. Vergelijk pas na 120 minuten met de modeloplossingen.

## Valkuilen
- De status als `String` in elke methode testen in vraag 4. Dat is net wat je moet wegwerken.
- De mail in het domeinobject versturen.
- Een repository voor `GebruiktOnderdeel` maken.

## Onthoud
- Een woord als "eerst, dan, ten slotte" plus "kan enkel als" wijst op State.
- "Later komen er meldingen bij" wijst op Observer.
- "De prijs op dat moment" vraagt een prijs in de lijn.
