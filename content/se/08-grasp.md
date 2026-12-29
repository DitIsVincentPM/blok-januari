---
title: GRASP: wie krijgt welke verantwoordelijkheid?
group: M05 Ontwerp
basis: algemeen
---
## In het kort
- Ontwerpen is **verantwoordelijkheden verdelen**: welke klasse doet wat, en welke klasse weet wat?
- **GRASP** geeft negen principes om die keuze te maken én uit te leggen.
- Begin altijd met drie vragen: wie vangt de systeemoperatie op (**Controller**), wie maakt het object (**Creator**), wie heeft de gegevens (**Information Expert**)?
- Twijfel je tussen twee oplossingen, kies dan die met **Low Coupling** en **High Cohesion**.
- De andere vier (**Polymorphism**, **Pure Fabrication**, **Indirection**, **Protected Variations**) helpen als het systeem moet kunnen veranderen.

De voorbeelden komen uit de POS-kassa van Larman, zoals in de cursuscode `pos-grasp`.

## 1. Information Expert
**Vraag:** wie krijgt deze taak? **Antwoord:** de klasse die de nodige **gegevens** heeft.

Wie berekent het totaal van een verkoop? `Sale` kent de lijnen. Het subtotaal van een lijn? `SalesLineItem` kent het aantal en het product. De prijs? `ProductDescription`.

```mermaid
sequenceDiagram
participant S as s:Sale
participant L as sli:SalesLineItem
participant P as pd:ProductDescription
S->>S: getTotal()
loop voor elke sli in slis
  S->>L: getSubTotal()
  L->>P: getPrice()
  P-->>L: price
  L-->>S: subtotal
end
```
Elke klasse doet haar eigen stukje. Fout is: `Sale` vraagt aantal en prijs op en rekent alles zelf uit. Dan kent `Sale` ook `ProductDescription`, en ligt de regel voor een subtotaal op de verkeerde plaats.

## 2. Creator
**Vraag:** wie maakt een nieuw object A? **Antwoord:** klasse B als B
- A bevat of verzamelt (sterkste argument),
- A registreert of nauw gebruikt,
- de gegevens heeft om A te initialiseren.

`Sale` bevat `SalesLineItem`s, dus `Sale` maakt ze:
```java
public void makeSalesLineItem(ProductDescription itemDesc, int qty) {
    slis.add(new SalesLineItem(itemDesc, qty));
}
```

## 3. Controller
**Vraag:** welk object ná het scherm ontvangt een systeemoperatie? **Antwoord:** een klasse die het hele systeem of toestel voorstelt (`Register`), of één gebruiksscenario (`ProcessSaleHandler`, `ExamenController`).

Een controller **delegeert**. Hij bevat geen berekeningen en geen schermcode. Het scherm bevat op zijn beurt geen bedrijfslogica. Zo kan je het scherm vervangen en de logica testen zonder scherm.

Een controller die alles zelf doet, heet **bloated controller**. Oplossing: delegeren, of splitsen per gebruiksscenario.

## 4. Low Coupling
**Koppeling** is hoeveel een klasse van andere klassen weet. Veel koppeling betekent: een wijziging daar breekt iets hier.

Wie maakt de `Payment`? Als `Register` ze maakt en doorgeeft aan `Sale`, kent `Register` zowel `Payment` als `Sale`. Als `Register` aan `Sale` vraagt om te betalen, kent `Register` alleen `Sale`:

```mermaid
sequenceDiagram
participant R as :Register
participant S as :Sale
R->>S: makePayment(amount)
create participant P as :Payment
S-->>P: «create»(amount)
```
`Sale` kent `Payment` in beide gevallen, dus de tweede manier heeft één verband minder. Koppeling met stabiele klassen zoals `String` of `List` is geen probleem.

## 5. High Cohesion
**Cohesie** is hoe goed de taken binnen één klasse bij elkaar horen. Een klasse die het totaal berekent, mails stuurt en pdf's maakt, heeft lage cohesie: moeilijk te begrijpen, te hergebruiken en te testen.

Low Coupling kijkt **tussen** klassen, High Cohesion **binnen** een klasse. Beoordeel ze samen: alles in één klasse geeft geen koppeling maar rampzalige cohesie.

## 6. Polymorphism
**Vraag:** hoe verwerk je gedrag dat per soort verschilt? **Antwoord:** niet met `if (soort == ...)`, maar met een operatie die elke soort zelf invult.

```java
interface Korting {
    double pasToe(double bedrag);
}
class GeenKorting implements Korting {
    public double pasToe(double bedrag) { return bedrag; }
}
class PercentageKorting implements Korting {
    private final double percentage;
    PercentageKorting(double percentage) { this.percentage = percentage; }
    public double pasToe(double bedrag) { return bedrag * (1 - percentage / 100); }
}
```
Een nieuwe kortingssoort is een nieuwe klasse. Bestaande code blijft zoals ze is.

## 7. Pure Fabrication
**Vraag:** wat als de expert een slechte keuze is? **Antwoord:** verzin een klasse die niet in het domein bestaat.

`Sale` heeft alle gegevens om zichzelf in de databank te bewaren. Volgens Expert zou `Sale` dus SQL bevatten. Dat verlaagt de cohesie en koppelt het domein aan de databank. Daarom maak je een `SaleRepository`. Ook services zijn pure fabrications.

## 8. Indirection
**Vraag:** hoe vermijd je een rechtstreekse koppeling tussen twee klassen? **Antwoord:** zet er een object tussen. Een `BetaalAdapter` tussen je verkoop en een externe betaaldienst zorgt dat alleen de adapter die dienst kent.

## 9. Protected Variations
**Vraag:** hoe voorkom je dat een wijziging zich verspreidt? **Antwoord:** zoek het punt dat zal veranderen en zet er een **stabiele interface** voor. De kortingen, de repository en de adapter zijn alle drie voorbeelden. De andere principes zijn vaak het middel, Protected Variations is het doel.

Overdrijf niet: scherm alleen af wat **waarschijnlijk** verandert.

### Praat niet met vreemden
`car.getRegistration().getOwner().getAddress()` koppelt je aan elke klasse in de ketting. Laat je directe buur het werk doen: `car.getRegistration().getAddress()`. Dit staat bekend als de **Law of Demeter** en is een vorm van Protected Variations. Oefening 01 (les 09) gaat hierover.

## Zo pak je het aan
**Opgave.** *Een taxirekening heeft ritten. Een rit heeft een afstand en een tarief (startgeld en prijs per km). Ontwerp `voegRitToe(km, tarief)` en `getTotaal()`.*

1. **Controller**: `TaxiController` ontvangt `voegRitToe` en geeft het door aan `Rekening`.
2. **Creator**: wie maakt `Rit`? `Rekening` bevat de ritten → `Rekening`.
3. **Expert** voor de prijs van een rit: `Rit` kent afstand en tarief → `Rit.getPrijs()`.
4. **Expert** voor het totaal: `Rekening` kent alle ritten → `Rekening.getTotaal()`.
5. **Controle**: `Rekening` hoeft startgeld en prijs per km niet te kennen → lage koppeling.

```java
class Rekening {
    private final List<Rit> ritten = new ArrayList<>();

    public Rit voegRitToe(double km, Tarief tarief) {
        Rit rit = new Rit(km, tarief);
        ritten.add(rit);
        return rit;
    }

    public double getTotaal() {
        double totaal = 0;
        for (Rit rit : ritten) {
            totaal += rit.getPrijs();
        }
        return totaal;
    }
}
```
```java
class Rit {
    private final double km;
    private final Tarief tarief;

    Rit(double km, Tarief tarief) { this.km = km; this.tarief = tarief; }

    public double getPrijs() { return tarief.getStartgeld() + km * tarief.getPrijsPerKm(); }
}
```

**Zo schrijf je een motivering**: *principe + klasse + reden uit de casus.* "Volgens Information Expert krijgt `Rit` de methode `getPrijs()`, want `Rit` kent de afstand en het tarief."

## Valkuilen
- Een principe noemen zonder reden. Alleen "Information Expert" is een half antwoord.
- Expert gebruiken als "de klasse met de meeste getters".
- De controller laten rekenen.
- Creator en Expert verwisselen: **maken** tegenover **weten**.
- Polymorphism toepassen waar maar één soort bestaat.
- Pure Fabrication als excuus om alle logica uit het domein te halen.

## Onthoud
| Principe | In één zin |
|---|---|
| Information Expert | wie de gegevens heeft, doet het werk |
| Creator | wie het bevat, maakt het |
| Controller | eerste object na het scherm, delegeert |
| Low Coupling | zo weinig mogelijk kennis van anderen |
| High Cohesion | taken in één klasse horen samen |
| Polymorphism | verschillend gedrag per soort, geen if op type |
| Pure Fabrication | verzonnen klasse om het domein zuiver te houden |
| Indirection | tussenpersoon breekt de rechtstreekse band |
| Protected Variations | stabiele interface rond wat verandert |
