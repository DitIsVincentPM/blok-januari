---
title: Sequentiediagrammen: van code naar diagram en terug
group: M05 Ontwerp
basis: oefeningen
---
## In het kort
- Een **interactiediagram** toont welke objecten elkaar welke berichten sturen, in volgorde. Het **sequentiediagram** is de meest gebruikte vorm; de tijd loopt naar onder.
- Elke **pijl naar een object is een methode van de klasse van dat object**. De pijl vertrekt bij het object waarin de code staat.
- Kaders: `loop` (herhalen), `opt` (als), `alt` (als-anders).
- Van code naar diagram werk je regel per regel. Omgekeerd ook.

## Notatie
| Element | Teken op papier |
|---|---|
| Object | rechthoek met `naam:Klasse`, of `:Klasse` zonder naam |
| Verzameling | `flights:Flight[*]` of `flights:Map` |
| Levenslijn | verticale stippellijn onder de rechthoek |
| Activatie | smalle balk op de levenslijn zolang de methode loopt |
| Aanroep | volle lijn, **volle** pijlpunt, `methode(param)` |
| Antwoord | stippellijn, **open** pijlpunt, naam van het resultaat |
| Nieuw object | gestippelde pijl «create» naar de rechthoek, die lager staat |
| Kader | rechthoek met `loop`, `opt` of `alt` linksboven en `[voorwaarde]` |
| Beginbericht | pijl uit een bolletje of van `:UI` of `caller` |

Een antwoordpijl mag je weglaten als er niets terugkomt. Je kan het resultaat ook in de aanroep schrijven: `price = getPrice()`.

## De gouden regel
Kijk naar `a.doe(b)` in een methode van klasse `X`:
- de pijl **vertrekt** bij `:X`, want daar staat de code;
- de pijl **komt aan** bij `a`, want `a` krijgt het bericht;
- `b` is een parameter en krijgt **geen** pijl;
- `doe` moet dus een methode zijn in de klasse van `a`.

## Kettingaanroep ontleden
`car.getRegistration().getOwner().getAddress()` lijkt één regel, maar het zijn drie berichten. Schrijf ze eerst uit:
```java
Registration registration = car.getRegistration();
Person owner = registration.getOwner();
Address destination = owner.getAddress();
```
Alle drie de aanroepen staan in `SpeedCamera`. Dus alle drie de pijlen vertrekken bij `SpeedCamera`, **niet** van object naar object. Dit is de meest gemaakte fout.

## Loop over meerdere objecten
```java
for (Flight flight : flights.values()) {
    flight.increasePriceByPercentage(percentage);
}
```
```mermaid
sequenceDiagram
participant C as caller
participant A as airline:Airline
participant F as flight:Flight
C->>A: increasePriceOfAllFlights(percentage)
loop voor elke flight in flights
  A->>F: increasePriceByPercentage(percentage)
end
```
Je tekent **één** levenslijn `flight:Flight`. Bij elke doorgang van de loop stelt ze een ander object voor.

## Opvragen in een Map of List
`flights.get(number)` is een bericht aan de verzameling. De verzameling krijgt dan een eigen levenslijn. `Airline` stuurt daarna zelf een bericht naar de gevonden vlucht. De Map doet dat niet.

## opt en alt
```java
Boek boek = catalogus.zoek(isbn);
if (boek.isBeschikbaar()) {
    Uitlening uitlening = new Uitlening(boek, lid);
    uitleningen.add(uitlening);
    return true;
} else {
    boek.reserveer(lid);
    return false;
}
```
De `if` heeft een `else`, dus `alt`. Zonder `else` gebruik je `opt`.
```mermaid
sequenceDiagram
participant UI as :UI
participant B as :Bibliotheek
participant C as catalogus:Catalogus
participant K as boek:Boek
participant L as uitleningen:Uitlening[*]
UI->>B: leenUit(isbn, lid)
B->>C: zoek(isbn)
C-->>B: boek
B->>K: isBeschikbaar()
K-->>B: beschikbaar
alt beschikbaar
  create participant U as uitlening:Uitlening
  B-->>U: «create»(boek, lid)
  B->>L: add(uitlening)
  B-->>UI: true
else niet beschikbaar
  B->>K: reserveer(lid)
  B-->>UI: false
end
```
Let op: `isBeschikbaar()` staat **boven** het kader. Je moet het antwoord kennen voor je de tak kan kiezen.

## Streams
Een stream kan je op twee manieren tekenen, en beide komen in de klasoplossingen voor: als `loop` met `opt` (duidelijkst op papier), of met een levenslijn «stream» `flights:Flight[*]` die `filter(...)` krijgt en zelf `getPrice()` naar elke `:Flight` stuurt.

## Zo pak je het aan
**Van code naar diagram**
1. Splits kettingen en geneste aanroepen in losse regels met tussenvariabelen.
2. Noteer elk object dat een bericht krijgt: dat worden levenslijnen, van links naar rechts in volgorde van gebruik.
3. Teken het beginbericht naar het object met de methode.
4. Teken per regel één pijl volgens de gouden regel. `new` wordt «create».
5. `for` wordt loop, `if` wordt opt, `if-else` wordt alt. Voorwaarde tussen haken.
6. Teken de antwoorden waarvan de waarde later gebruikt wordt.

**Van diagram naar code**
1. Voor elke levenslijn een klasse.
2. Elke binnenkomende pijl is een methode in die klasse.
3. De pijlen die vertrekken tijdens die activatie zijn, van boven naar onder, de regels van die methode.
4. Moet een object een ander bereiken, dan heeft het een **attribuut**, een **parameter** of een **resultaat** nodig. Is er geen van die drie, dan klopt je ontwerp niet.

## Valkuilen
- Pijlen in een ketting doorgeven van object naar object.
- Een pijl naar een `int`, `String` of parameter.
- De voorwaarde van een `alt` berekenen binnen het kader.
- Een antwoordpijl vol tekenen, of een aanroep gestippeld.
- Drie levenslijnen `flight1`, `flight2`, `flight3` in plaats van een loop.
- «create» op een object dat al bestaat.
- Een object gebruiken dat de verzender niet kan kennen.

## Onthoud
- Pijl vertrekt waar de code staat en komt aan bij het object vóór de punt.
- Binnenkomende pijl = methode van die klasse.
- Ketting = allemaal vanuit dezelfde verzender.
- loop, opt (if), alt (if-else).
- Bereikbaar via attribuut, parameter of resultaat.
