---
title: UML-overzicht: welk diagram wanneer?
group: M05 Ontwerp
basis: algemeen
---
## In het kort
- **Structuurdiagrammen** tonen wat er **is**: klasse, object, package, component, deployment.
- **Gedragsdiagrammen** tonen wat er **gebeurt**: use case, activity, state, sequentie.
- Kies het diagram op basis van de **vraag** die je wil beantwoorden, niet op basis van het onderwerp.

## Keuzetabel
| Vraag | Diagram |
|---|---|
| Wie gebruikt het systeem en waarvoor? | use case |
| Wat vraagt de actor aan het systeem, in welke volgorde? | SSD |
| Hoe verloopt een proces, met keuzes en parallelle stappen? | activity |
| Hoe verandert **één** object van toestand? | state |
| Hoe werken objecten samen voor één operatie? | sequentie |
| Welke begrippen of klassen zijn er? | klasse (domeinmodel of ontwerp) |
| Welke objecten bestaan er op één moment? | object |
| Hoe zijn klassen gegroepeerd en wie hangt van wie af? | package |
| Uit welke vervangbare bouwstenen bestaat de software? | component |
| Op welke machines draait wat? | deployment |

## Use case
Stokventjes buiten, ellipsen binnen een rechthoek met de naam van het systeem. Een ellips is een **doel** van de actor, geen scherm of stap.
```mermaid
flowchart LR
S((Student))
D((Docent))
subgraph Drill
  U1([Oefenexamen afleggen])
  U2([Aanmelden])
  U3([Vragen beheren])
  U4([Tip opvragen])
end
S --- U1
D --- U3
U1 -.->|«include»| U2
U4 -.->|«extend»| U1
```
- **include**: gebeurt altijd. Pijl van de hoofd-use-case naar het vaste deel.
- **extend**: gebeurt soms. Pijl van de uitbreiding **naar** de hoofd-use-case.

## Activity
Bol = start, bol met ring = einde, afgeronde rechthoek = actie, ruit = keuze met `[voorwaarde]`, dikke balk = splitsen of samenkomen van **parallelle** stappen. Kolommen (**swimlanes**) tonen wie wat doet.
```mermaid
flowchart TB
S((start)) --> A(Bestelling ontvangen) --> K{Op voorraad?}
K -->|ja| F[balk: splits]
K -->|nee| N(Klant verwittigen) --> E((einde))
F --> P(Pakket maken)
F --> R(Factuur sturen)
P --> J[balk: samen]
R --> J
J --> V(Verzenden) --> E
```
Een ruit kiest **één** weg. Na een balk lopen **alle** wegen, en de tweede balk wacht tot ze allemaal klaar zijn.

## State
Toont de levensloop van objecten van één klasse. Op de pijl: `gebeurtenis [voorwaarde] / actie`.
```mermaid
stateDiagram-v2
[*] --> Open
Open --> Betaald : betaal
Open --> Geannuleerd : annuleer
Betaald --> Verzonden : verzend
Betaald --> Geannuleerd : annuleer / geld terug
Verzonden --> [*]
Geannuleerd --> [*]
```
Een toestand is een situatie waarin het object **wacht** (Betaald). Een gebeurtenis is wat de overgang veroorzaakt (betaal). Nut: wat hier **niet** getekend is, mag niet. Een verzonden bestelling annuleren kan dus niet.

## Object
Een foto van concrete objecten op één moment. De naam is **onderstreept**: `s:Student`. Attributen hebben waarden. Er staan geen multipliciteiten, want je tekent de echte verbanden.
```mermaid
classDiagram
direction LR
class s["s:Student"] {
  nr = 123
  name = Alex
}
class b["b:BachelorRole"] {
  startDate = 18-09-2023
  endDate = 21-09-2026
}
class m["m:MasterRole"] {
  startDate = 21-09-2026
  endDate = null
}
s -- b : roles
s -- m : roles
```
Handig om een klassediagram met een voorbeeld te controleren, zoals in de klasoplossing over de studentrollen.

## Package
Mappen met klassen, en stippelpijlen voor afhankelijkheden. Vermijd cycli. Zie les 05 voor de notatie.

## Component
Een **component** is een vervangbaar stuk software met duidelijke interfaces. Een bolletje is een aangeboden interface, een halve cirkel een gevraagde.
```mermaid
flowchart LR
W[«component» Webapp] -->|REST| E[«component» Examenbeheer]
E -->|REST| G[«component» Gebruikersbeheer]
E -->|SQL| D[(«component» Databank)]
```

## Deployment
**Nodes** zijn machines («device») of omgevingen waarin software draait («execution environment»). Je tekent ze als kubussen. **Artifacts** zijn de bestanden die erop staan. Op de lijn staat het protocol.
```mermaid
flowchart LR
subgraph PC[«device» Pc van de klant]
  B[«execution environment» Browser]
end
subgraph SRV[«device» Webserver]
  A[«execution environment» Tomcat met daarin «artifact» webshop.war]
end
subgraph DB[«device» Databankserver]
  P[(PostgreSQL)]
end
B -->|HTTPS| A
A -->|JDBC| P
```
Component zegt **welke** bouwstenen er zijn, deployment zegt **waar** ze draaien.

## Zo pak je het aan
1. Onderstreep de vraag: "volgorde van toestanden", "op welke server", "wie werkt samen".
2. Zoek ze in de keuzetabel.
3. Teken de elementen, dan de verbanden, dan de voorwaarden.
4. Controleer de pijlrichting en de tekst op de pijlen.

## Valkuilen
- Een state diagram met acties als toestanden ("Betalen" in plaats van "Betaald").
- Een activity diagram gebruiken voor de levensloop van één object.
- extend en include omgekeerd tekenen.
- Een balk en een ruit verwisselen.
- Multipliciteiten in een objectdiagram.

## Onthoud
- State = één object, veel toestanden. Activity = één proces, veel stappen. Sequentie = veel objecten, één operatie.
- include altijd, extend soms; de pijl van extend wijst naar de hoofd-use-case.
- Component = wat, deployment = waar.
- Ruit = kiezen, balk = tegelijk.
