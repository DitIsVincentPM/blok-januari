---
title: Alles samen: controller, aggregaat en service
group: M05 Ontwerp
basis: oefeningen
---
## In het kort
- Deze les brengt alles samen: contract → GRASP → sequentiediagram → klassediagram → code.
- De **controller** ontvangt de systeemoperatie en geeft ze door. Hij rekent niet.
- Gaat de taak over **één** aggregaat, dan stuurt de controller ze naar de **root**.
- Gaat de taak over **meerdere** aggregaten of externe systemen, dan komt er een **service** tussen.
- Je drie grote oefeningen: Inschrijving (aggregaat), Sprint backlog (service) en Drill (alles).

## Wie krijgt de operatie?
```mermaid
flowchart TB
A[Controller ontvangt systeemoperatie] --> B{Taak binnen één aggregaat?}
B -->|ja| C[Stuur naar de aggregate root]
B -->|nee| D[Stuur naar een service]
D --> E[Service coördineert repositories en roots]
```
| | Controller | Service | Aggregate root |
|---|---|---|---|
| Taak | ontvangen en doorgeven | stappen over aggregaten heen coördineren | regels van het aggregaat bewaken |
| Eigen gegevens | hoogstens de sessie | nee | ja |
| Rekent | nee | alleen wat nergens anders past | ja, over eigen gegevens |
| GRASP | Controller | Pure Fabrication | Information Expert, Creator |

De projectopdracht vraagt precies deze vorm: "Gebruik een Controller, die een service aanspreekt."

## Regels van het aggregaat in een sequentiediagram
1. Van buiten komt er **nooit** een pijl toe bij een intern object. Alles loopt via de root.
2. De root stuurt berichten naar zijn interne objecten.
3. Interne methoden krijgen zichtbaarheid `~` (package) in plaats van `+`.
4. De root geeft geen wijzigbare interne lijst terug.

## Zo pak je het aan
**Opgave.** *Een reservatie bevat overnachtingen. Een overnachting heeft een datum en verwijst naar een kamer met een prijs. In `ReservatieController` komt `getTotaalprijs(reservatie)` binnen.*

**Stap 1. Associaties.** Reservatie bevat overnachtingen (`1` op `1..*`). Overnachting verwijst naar één kamer.

**Stap 2. Aggregaat.** Een overnachting heeft geen zin zonder reservatie, een kamer wel. Dus het aggregaat is Reservatie met Overnachting, root is `Reservatie`. `Kamer` valt erbuiten.

**Stap 3. GRASP.** Eén aggregaat, dus geen service nodig. Expert voor het totaal: `Reservatie`. Expert voor de prijs van een nacht: `Overnachting`, via haar `Kamer`.

**Stap 4. Sequentiediagram.**
```mermaid
sequenceDiagram
participant UI as :UI
participant C as :ReservatieController
participant R as r:Reservatie
participant O as nacht:Overnachting
participant K as kamer:Kamer
UI->>C: getTotaalprijs(r)
C->>R: getTotaalprijs()
loop voor elke nacht in overnachtingen
  R->>O: getPrijs()
  O->>K: getPrijs()
  K-->>O: prijs
  O-->>R: prijs
end
R-->>C: totaal
C-->>UI: totaal
```
**Stap 5. Klassediagram bijwerken** met elke methode die een pijl kreeg.
```mermaid
classDiagram
class ReservatieController {
  +getTotaalprijs(r: Reservatie) double
}
namespace Aggregaat_Reservatie {
  class Reservatie {
    <<aggregate root>>
    +getTotaalprijs() double
  }
  class Overnachting {
    -datum: LocalDate
    ~getPrijs() double
  }
}
class Kamer {
  -prijs: double
  +getPrijs() double
}
ReservatieController ..> Reservatie
Reservatie "1" *--> "1..*" Overnachting : overnachtingen
Overnachting "*" --> "1" Kamer : kamer
```
**Stap 6. Controleer** contract, diagram en code op dezelfde namen en types.

## Valkuilen
- De controller laat zelf de loop over de onderdelen lopen. Dan kent hij de binnenkant van het aggregaat.
- Een service maken die alleen doorgeeft terwijl één root volstaat, of omgekeerd de controller vol logica.
- Een methode in het klassediagram met een andere naam dan in het sequentiediagram.
- De verwijzing naar een ander aggregaat als compositie tekenen.
- Aannemen dat het laatste element in de lijst ook de laatste datum heeft.

## Onthoud
- Eén aggregaat → root. Meer aggregaten of externe systemen → service.
- Pijlen van buiten stoppen bij de root.
- Elke pijl = methode in het klassediagram = methode in de code.
- Motiveer elke keuze met een GRASP-principe.
