---
title: Domeinmodel stap voor stap
group: M04 Domeinmodel en DDD
basis: oefeningen
---
## In het kort
- Een **domeinmodel** toont de begrippen uit de echte wereld van de klant en hun verbanden. Het is een UML-klassediagram **zonder methoden** en zonder softwareklassen.
- **Associaties** zijn verbanden die het systeem moet onthouden. **Multipliciteit** zegt hoeveel objecten eraan kunnen meedoen.
- Twijfel tussen **attribuut en klasse**? Heeft het zelf eigenschappen, een eigen leven of verbanden, dan is het een klasse.
- **Generalisatie** gebruik je alleen als "is een soort van" altijd en 100% klopt.
- Moet je het verleden kennen, dan maak je van het verband een klasse met een **periode**.
- Grote modellen verdeel je in **packages**, zonder associaties over de grens.

## Notatie
```mermaid
classDiagram
direction LR
class Klant {
  naam: String
}
class Bestelling {
  datum: Date
  /totaal: double
}
class Bestellijn {
  aantal: int
}
class Product {
  naam: String
  prijs: double
}
Klant "1" -- "*" Bestelling : plaatst
Bestelling "1" *-- "1..*" Bestellijn
Bestellijn "*" -- "1" Product : gaat over
```
| Teken | Betekenis |
|---|---|
| lijn | associatie: objecten kennen elkaar gedurende een tijd |
| volle ruit | compositie: het deel hoort bij precies één geheel en verdwijnt mee. De ruit staat bij het **geheel**. |
| lege ruit | aggregatie: los geheel-deelverband. Voegt weinig toe; gebruik bij twijfel een gewone associatie. |
| driehoek | generalisatie: de driehoek wijst naar het **algemene** begrip |
| `/totaal` | afgeleid attribuut: te berekenen uit andere gegevens |

## Multipliciteit lezen en schrijven
Zet jezelf op **één** object en kijk naar de overkant. Het getal bij de overkant zegt hoeveel je er ziet.

*Eén klant plaatst nul of meer bestellingen* → `*` bij Bestelling. *Eén bestelling hoort bij precies één klant* → `1` bij Klant.

| Notatie | Betekenis |
|---|---|
| `1` | precies één |
| `0..1` | geen of één |
| `*` of `0..*` | nul of meer |
| `1..*` | minstens één |
| `3..6` | van drie tot zes |

Vraag altijd ook naar het **minimum**: kan een klant bestaan zonder bestelling? Kan een bestelling leeg zijn? En bepaal of je **nu** of **ooit** bedoelt: iemand heeft nu 0..1 huwelijkspartner, in de loop van zijn leven `*`.

## Attribuut of klasse?
- "Bestemming" van een vlucht: alleen een naam? Dan een attribuut. Heeft ze ook een code en een land die je gebruikt? Dan een klasse.
- Schrijf **nooit** `klantId` in een domeinmodel. Een verwijzing teken je als associatie. Sleutels zijn iets voor de databank.
- Een lijst als attribuut (`reisleiders: NaamLijst`) is een verborgen associatie met `*`.
- Een datatype zoals Date, Geld of Periode schrijf je wel als attribuut.

**Beschrijving tegenover exemplaar.** In een winkel is "Mattentaart, 3,54 euro" een `ProductDescription`. De tien taarten op de toog zijn exemplaren. Zou je prijs en omschrijving bij elk exemplaar bewaren, dan herhaal je alles. En als de laatste taart verkocht is, ben je de prijs kwijt.

**Associatieklasse.** Hoort een gegeven niet bij A en niet bij B maar bij het **verband**, dan maak je er een klasse van. Het aantal in `Bestellijn` hoort niet bij de bestelling en niet bij het product.

## Generalisatie of enumeration?
Een klasoplossing over Drill stelt deze vraag: is het type examen (mondeling of XMON) een enumeration of een subklasse?

- **Enumeration** als alleen het etiket verschilt: `type: ExamenType`.
- **Subklassen** als een soort eigen attributen, eigen associaties of eigen regels heeft.
- **Geen subklasse** als een object van soort kan veranderen. Een object kan zijn klasse niet wisselen. Zie les 10 over rollen.

Twee controles vóór je overerving tekent: (1) elke subklasse **is een** superklasse, (2) **alles** wat voor de superklasse geldt, geldt ook voor de subklasse, ook de associaties.

## Historiek modelleren
"Bij welke klasgroep hoort An?" vraagt één verband. "Bij welke klasgroep hoorde An op 1 november?" vraagt alle verbanden met hun periode.

```mermaid
classDiagram
direction LR
class Student {
  naam: String
}
class Inschrijving {
  periode: Periode
}
class Klasgroep {
  naam: String
}
Student "1" -- "1..*" Inschrijving
Inschrijving "*" -- "1" Klasgroep
```
Hetzelfde geldt voor prijzen. De klasoplossing over verkoop toont twee manieren om de oude prijs te kennen:
1. **Kopie**: `prijs` staat ook in `VerkoopsLijn`. Eenvoudig, je weet altijd wat de klant betaalde.
2. **Prijshistoriek**: `Product` heeft `1..*` `PrijsPeriode` met een periode en een prijs. Je zoekt de prijs op de datum van de verkoop. Je kent dan ook prijzen waarvoor niets verkocht werd.

```mermaid
classDiagram
direction LR
class Verkoop {
  datum: Date
  /totaal: double
}
class VerkoopsLijn {
  aantal: int
}
class Product {
  omschrijving: String
}
class PrijsPeriode {
  periode: Period
  prijs: double
}
Verkoop "1" *-- "1..*" VerkoopsLijn
VerkoopsLijn "*" -- "1" Product
Product "1" -- "1..*" PrijsPeriode
```

## Packages
Een **package** groepeert klassen die samen horen en samen wijzigen. De afspraak in dit vak: **teken geen associaties over de packagegrens heen**. Heb je een klasse van een andere package nodig, dan teken je ze nog eens in je eigen package met de volledige naam, zoals `persoon::Bestuurder`. Tussen de packages teken je een **stippelpijl** (dependency) van de gebruiker naar de gebruikte package.

![Packages voertuig, rijbewijs en persoon met hun afhankelijkheden](img/se/m04-auto-packages.svg)

## Zo pak je het aan
**Opgave.** *Een bibliotheek heeft boeken. Van elk boek kunnen er meerdere exemplaren zijn. Een lid leent exemplaren uit voor drie weken. Van een lid kennen we naam en e-mailadres. We willen weten wie wat ooit geleend heeft.*

1. **Zelfstandige naamwoorden**: bibliotheek, boek, exemplaar, lid, weken, naam, e-mailadres.
2. **Schrap**: bibliotheek (er is er maar één, niets te onthouden), weken (deel van een regel).
3. **Attributen**: naam en e-mailadres bij Lid. Titel en isbn bij Boek.
4. **Werkwoorden worden associaties**: lid *leent* exemplaar.
5. **"Ooit"** wijst op historiek: maak de klasse `Uitlening` met datums.
6. **Multipliciteit**, in twee richtingen, met minimum.
7. **Controle**: kan je elk zinnetje van de opgave in het model aanwijzen? Kan je alle gevraagde informatie eruit halen?

```mermaid
classDiagram
direction LR
class Boek {
  isbn: Isbn
  titel: String
}
class Exemplaar {
  nummer: int
}
class Uitlening {
  uitgeleendOp: Date
  teruggebrachtOp: Date
  /uiterstOp: Date
}
class Lid {
  naam: String
  email: Email
}
Boek "1" -- "*" Exemplaar
Exemplaar "1" -- "*" Uitlening
Uitlening "*" -- "1" Lid
```
Bij uitlenen van een exemplaar geldt nog een regel die niet in het diagram past: hoogstens één uitlening zonder `teruggebrachtOp`. Die zet je in een notitie.

## Valkuilen
- Methoden, `Controller`, `Database` of `Scherm` in een domeinmodel.
- Multipliciteit aan de verkeerde kant. Lees ze luidop in twee richtingen.
- Vreemde sleutels als attribuut.
- De ruit aan de kant van het deel, of de driehoek aan de kant van de subklasse.
- Overerving gebruiken voor iets wat kan veranderen.
- "Nu" modelleren terwijl de opgave "op elk moment" vraagt.
- Een lijn die twee packages doorkruist.

## Onthoud
- Domeinmodel: begrippen, attributen, associaties. Geen methoden.
- Eén object, kijk naar de overkant.
- Eigen eigenschappen of verbanden → klasse. Verwijzing → associatie.
- Historiek → tussenklasse met periode.
- Packages → `package::Klasse` herhalen en een stippelpijl tussen packages.
