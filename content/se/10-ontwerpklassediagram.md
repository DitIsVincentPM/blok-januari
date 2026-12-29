---
title: Ontwerpklassediagram, navigatie, overerving en rollen
group: M05 Ontwerp
basis: oefeningen
---
## In het kort
- Een **ontwerpklassediagram** (DCD) toont **software**klassen: met types, methoden, zichtbaarheid en navigatierichting.
- Je bouwt het uit je sequentiediagrammen: elke binnenkomende pijl is een methode, elk blijvend verband een pijl.
- **Bidirectionele navigatie** betekent dat twee objecten elkaar kennen. Beide kanten moeten samen kloppen, en dat kost extra code.
- Een object kan **niet van klasse veranderen**. Verandert iets in de tijd, gebruik dan een **rol** of **state** in plaats van overerving.

## Domeinmodel tegenover DCD
| | Domeinmodel | Ontwerpklassediagram |
|---|---|---|
| Toont | begrippen van de klant | klassen in de code |
| Methoden | nee | ja |
| Zichtbaarheid en types | nee, types mag | ja |
| Lijnen | zonder richting | met navigatiepijl |
| Extra klassen | geen | controller, service, repository |

## Notatie
```mermaid
classDiagram
class Register {
  +enterItem(id: int, qty: int) void
}
class Sale {
  -complete: boolean
  +makeSalesLineItem(desc: ProductDescription, qty: int) void
  +getTotal() double
}
class SalesLineItem {
  -qty: int
  +getSubTotal() double
}
class ProductDescription {
  -productId: int
  -price: double
}
Register --> "0..1" Sale : currentSale
Sale "1" *--> "*" SalesLineItem : slis
SalesLineItem "*" --> "1" ProductDescription
```
| Teken | Betekenis | In Java |
|---|---|---|
| `+` `-` `#` `~` | public, private, protected, package | |
| volle lijn met open pijl | A kent B blijvend | attribuut in A |
| ruit | A bevat B | attribuut, A maakt en beheert B |
| stippellijn met open pijl | A gebruikt B tijdelijk | parameter, lokale variabele, `new` |
| volle lijn met driehoek | A is een B | `extends` |
| stippellijn met driehoek | A realiseert B | `implements` |
| *schuin* | abstract | `abstract` |
| onderstreept | klasseniveau | `static` |

- De **rolnaam** bij de pijlpunt wordt de naam van het attribuut: `slis`.
- Teken een verband als pijl **of** als attribuut, niet allebei.
- Gewone getters en setters mag je weglaten.
- Multipliciteit `*` wordt een `List`, `Set` of `Map`.

## Van sequentiediagram naar DCD
1. Neem elke klasse met een levenslijn over.
2. Zet elke binnenkomende pijl als methode in de ontvangende klasse.
3. Stuurt A berichten naar B: hoe kent A B? Attribuut → volle pijl. Parameter of resultaat → stippelpijl.
4. Voeg types, zichtbaarheid en multipliciteit toe.
5. Controleer: geen methode die in geen enkel diagram voorkomt, geen pijl zonder reden.

## Bidirectionele navigatie
Kies standaard **één** richting. Beide richtingen alleen als je ze allebei nodig hebt.

Persoon en Hond (oefening 03) kennen elkaar, elk `0..1`. Als An de hond Rex krijgt, moet er veel samen kloppen: Rex kent An, An laat haar vorige hond los, en Rex' vorige baas verliest Rex.

**Volledig bidirectioneel**: je mag aan beide kanten beginnen. De setters roepen elkaar aan, dus heb je een stopvoorwaarde nodig.
```java
// Person, uit de oplossing van de docent
public void setPet(Dog pet) {
    if (this.pet == pet || (this.pet != null && this.pet.equals(pet))) {
        return;                       // 1. al in orde: stop de lus
    }
    Dog oldDog = this.pet;            // 2. onthoud de oude
    this.pet = pet;                   // 3. zet eerst de nieuwe
    if (oldDog != null) {
        oldDog.setBoss(null);         // 4. maak de oude los
    }
    if (pet != null) {
        pet.setBoss(this);            // 5. zeg het aan de andere kant
    }
}
```
`Dog.setBoss` is het spiegelbeeld. Zonder stap 1 roepen `setPet` en `setBoss` elkaar eindeloos op, tot een `StackOverflowError`.

**Master-slave**: één kant is de baas. Alleen `Person.setPet` mag je oproepen. `Dog.setBoss` wordt een domme setter die niet `public` is. Alle logica staat op één plaats. Dit is de eenvoudigste keuze.

## Overerving, rol of state?
```mermaid
classDiagram
class Student
class BachelorStudent
class MasterStudent
Student <|-- BachelorStudent
Student <|-- MasterStudent
```
Wordt een bachelorstudent masterstudent, dan moet je het object weggooien en een nieuw maken. Alle verwijzingen naar het oude object kloppen niet meer.

**Oplossing**: `Student` blijft hetzelfde object en **heeft** een rol die je kan vervangen. Dat is compositie in plaats van overerving.

| Situatie | Gebruik |
|---|---|
| De soort ligt vast voor het hele leven | subklassen |
| De soort wisselt, met eigen gegevens per soort | rolobject |
| Meerdere soorten tegelijk | meerdere rolobjecten |
| Het gedrag hangt af van de huidige toestand | state: zelfde structuur, het object schakelt zelf over |
| Alleen het verband verschilt | een associatie per rol, met een rolnaam |

Moet je het verleden kennen, dan bewaar je een lijst van rollen met een begin- en einddatum.

## Zo pak je het aan: kan ik hier overerven?
1. Is elke subklasse **altijd** een superklasse?
2. Kan een object van soort veranderen? Ja → geen subklassen.
3. Kan een object twee soorten tegelijk zijn? Ja → geen subklassen.
4. Heeft elke soort eigen gegevens of gedrag? Nee → een enumeration of een associatie volstaat.

**Voorbeeld.** Een account is gratis of premium en kan upgraden. Vraag 2: ja. Dus `Account` heeft een `Abonnement`, en `Gratis` en `Premium` zijn soorten abonnement. Upgraden is `account.setAbonnement(new Premium())`. Het account met zijn naam en geschiedenis blijft.

## Valkuilen
- `slis: List` als attribuut **en** als pijl tekenen.
- Pijl van `ProductDescription` naar `SalesLineItem`: het product kent zijn verkooplijnen niet.
- Bij bidirectioneel de vorige partner vergeten.
- `toString` van Person die `toString` van Dog oproept, die weer Person oproept.
- Beide richtingen tekenen "voor de zekerheid".
- Overerving kiezen om code te hergebruiken.

## Onthoud
- Blijvend = volle pijl = attribuut. Tijdelijk = stippelpijl.
- Bidirectioneel: controle, oude onthouden, nieuwe zetten, oude losmaken, andere kant zetten.
- Master-slave: alle logica aan één kant.
- Kan het veranderen? Dan geen subklasse.
