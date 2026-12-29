---
title: SSD en operatiecontracten
group: M05 Ontwerp
basis: algemeen
---
## In het kort
- Een **SSD** (systeemsequentiediagram) toont wat een actor aan het systeem vraagt, in volgorde. Het systeem is één **zwarte doos**.
- Elk bericht van de actor naar het systeem is een **systeemoperatie**.
- Een **operatiecontract** beschrijft wat na zo'n operatie veranderd is in het domeinmodel: objecten gemaakt, associaties gelegd, attributen gewijzigd.
- Het contract zegt **wat**, niet **hoe**. Het hoe teken je daarna in een sequentiediagram.

De weg in dit vak:
```mermaid
flowchart LR
U[User story] --> S[SSD] --> C[Operatiecontract] --> I[Sequentiediagram] --> K[Ontwerpklassediagram] --> J[Code]
D[Domeinmodel] --> C
```

## SSD: process sale
```mermaid
sequenceDiagram
actor K as :Kassier
participant S as :Systeem
K->>S: makeNewSale()
loop voor elk product
  K->>S: enterItem(id, aantal)
  S-->>K: omschrijving, totaal
end
K->>S: endSale()
S-->>K: totaal
K->>S: makePayment(bedrag)
S-->>K: wisselgeld
```
**Notatie**
- Stokventje links, `:Systeem` rechts. De dubbelpunt betekent "een object van".
- Volle lijn met volle pijlpunt: aanroep. Stippellijn met open pijlpunt: antwoord.
- `loop`, `alt` en `opt` zijn kaders met de voorwaarde tussen vierkante haken.
- Externe systemen krijgen een eigen levenslijn, zoals `:AdministratieSysteem` bij Drill.

**Namen kiezen.** Een operatie begint met een werkwoord en beschrijft de bedoeling: `enterItem`, niet `scanBarcode` of `klikOpToevoegen`. Zo blijft het SSD juist als het scherm verandert.

## SSD: leg examen af (Drill)
Dit is de inhoud van het SSD uit oefening 08.
```mermaid
sequenceDiagram
participant St as :Student
participant S as :Systeem
participant A as :AdministratieSysteem
St->>S: geefVakken()
S->>A: geefExamenVakken(:Student)
A-->>S: lijst van vakId
S-->>St: lijst van vakken en examens
St->>S: startExamen(:Examen)
S-->>St: :Deelname
loop voor elke vraag in examen
  St->>S: vraagVraag(:Examen)
  S-->>St: :Antwoord, nog in te vullen
  St->>S: geefAntwoord(:Antwoord)
end
St->>S: stopExamen(:Examen)
S-->>St: :Resultaat
```

## Operatiecontract
| Deel | Inhoud |
|---|---|
| **Operatie** | naam, parameters, returntype |
| **Kruisverwijzing** | user story of use case |
| **Precondities** | wat al waar moet zijn en niet meer gecontroleerd wordt |
| **Postcondities** | wat na afloop veranderd is in het domein |

Drie soorten postcondities, en meer niet:
1. Een object is **gemaakt** of verwijderd.
2. Een associatie is **gelegd** of verbroken.
3. Een attribuut is **gewijzigd**.

Schrijf ze in de **voltooide tijd**: "een Sale is gemaakt", niet "maak een Sale" of "het systeem maakt een Sale". Je beschrijft een foto na afloop, geen stappenplan.

**Voorbeeld: enterItem**
| | |
|---|---|
| Operatie | enterItem(id: int, aantal: int) |
| Kruisverwijzing | process sale |
| Precondities | Er is een lopende verkoop. Het product met deze id bestaat. |
| Postcondities | Een SalesLineItem sli is gemaakt. |
| | sli is verbonden met de lopende Sale. |
| | sli.quantity is gelijk aan aantal. |
| | sli is verbonden met de ProductDescription met deze id. |

Het totaal tonen is **geen** postconditie: er verandert niets in het domein.

### Operaties die alleen lezen
`geefExamenVakken()` vraagt gegevens op. Er verandert niets, dus zijn er **geen postcondities**. In oefening 08 is dat vak ook leeg. Dat is geen vergetelheid.

### Wanneer schrijf je een contract?
Alleen als er veel verandert en het uit de user story niet duidelijk is. Voor `endSale` (één attribuut) loont het nauwelijks.

## Zo pak je het aan
**Opgave.** *Een lid reserveert een boek. Het lid zoekt op titel, kiest een boek en bevestigt. Het systeem geeft een afhaaldatum.*

1. Wie is de actor? Lid.
2. Welke vragen stelt hij het systeem? Zoeken en reserveren. "Kiezen" gebeurt in het hoofd of op het scherm: geen systeemoperatie.
3. Wat stuurt hij mee en wat komt terug?

```mermaid
sequenceDiagram
actor L as :Lid
participant S as :Systeem
L->>S: zoekBoeken(titel)
S-->>L: lijst van boeken
L->>S: reserveerBoek(isbn)
S-->>L: afhaaldatum
```
4. Welke operatie wijzigt iets? `reserveerBoek`.
5. Loop door het domeinmodel: welk object is nieuw, met wat is het verbonden, welke attributen kregen een waarde?

| | |
|---|---|
| Operatie | reserveerBoek(isbn: Isbn): Date |
| Kruisverwijzing | boek reserveren |
| Precondities | Het lid is aangemeld. Het boek bestaat. |
| Postcondities | Een Reservatie r is gemaakt. |
| | r is verbonden met het Lid. |
| | r is verbonden met het Boek. |
| | r.datum is de datum van vandaag, r.afhaaldatum is ingevuld. |

## Valkuilen
- `:Controller`, `:Database` of domeinobjecten in een SSD. Het systeem is één doos.
- Een postconditie als opdracht schrijven: "zoek het product op".
- De nieuwe associaties vergeten. Een nieuw object is bijna altijd ergens aan verbonden.
- Iets controleren wat al als preconditie staat.
- Klassen in het contract die niet in het domeinmodel staan. Pas dan eerst je domeinmodel aan.
- Een terugkeerwaarde als postconditie noteren.

## Onthoud
- SSD: actor, één systeem, eventueel externe systemen.
- Elke pijl naar het systeem is een systeemoperatie en wordt later een methode van de controller.
- Postcondities: gemaakt, verbonden, gewijzigd. Voltooide tijd.
- Alleen lezen = geen postcondities.
