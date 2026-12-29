---
title: DDD: entity, value object, aggregate, service, repository
group: M04 Domeinmodel en DDD
basis: oefeningen
---
## In het kort
- **Domain Driven Design** (DDD) zet het domein van de klant centraal in model én code.
- **Entity**: heeft een identiteit die blijft, ook als de gegevens veranderen. Een student blijft dezelfde student na een verhuis.
- **Value object**: heeft geen identiteit. Alleen de waarde telt, en die verandert nooit (**immutable**).
- **Aggregate**: groep objecten die samen kloppen, met één ingang: de **aggregate root**.
- **Service**: logica die bij geen enkele entity of value object past.
- **Repository**: doet alsof alle aggregates in een verzameling zitten; je zoekt en bewaart ermee.
- **Domain event**: iets wat gebeurd is en belang heeft, zoals `ExamenAfgelegd`.

## Notatie in dit vak
De projectopdracht legt dit vast:
- «dataType» voor een value object, «event» voor een event;
- geen stereotype betekent entity;
- in ontwerpdiagrammen eventueel «aggregate root» en «service».

En uit een klasoplossing: **teken geen relaties naar value objects, maar schrijf ze als attribuut**.

```mermaid
classDiagram
direction LR
class Opname {
  id: number
  periode: Period
}
class Period {
  <<dataType>>
  from: DateTime
  to: DateTime
}
```
Tussen `Opname` en `Period` staat dus geen lijn. Het type in het attribuut zegt genoeg.

## Entity of value object?
Stel jezelf deze vraag: **twee objecten hebben precies dezelfde gegevens. Zijn ze hetzelfde?**

- Twee briefjes van 10 euro in je kassa: ja, 10 euro is 10 euro → value object.
- Twee studenten die An Peeters heten: nee → entity.

| | Entity | Value object |
|---|---|---|
| Gelijk als | id gelijk is | alle waarden gelijk zijn |
| Kan wijzigen | ja | nee, je maakt een nieuw object |
| Delen tussen objecten | opletten | veilig |
| Voorbeelden | Student, Bestelling, Auto | Geld, Periode, Adres, E-mail |

Het hangt af van de **context**. Een adres is voor een webshop een waarde. Voor een kadaster is het een ding met een eigen geschiedenis, dus een entity.

## Waarom value objects?
Met `double prijs` en `String email` kan je onzin maken: een negatieve prijs, dollars bij euro's, een e-mailadres zonder @. Een value object controleert dat **één keer, in de constructor**. Daarna weet elke klasse: als het object bestaat, is het geldig.

Immutable is belangrijk omdat je waarden deelt. Als twee bestellingen hetzelfde `Geld`-object gebruiken en iemand kan het wijzigen, dan verandert de andere mee.

## Value object in Java: de regels
1. De klasse is `final`: niemand kan er een wijzigbare subklasse van maken.
2. Alle attributen zijn `private final`.
3. Geen setters.
4. De constructor controleert de waarde.
5. `equals` en `hashCode` vergelijken **alle** waarden.
6. "Wijzigen" geeft een **nieuw** object terug.
7. Bevat het een lijst, neem dan een kopie met `List.copyOf(...)`.

Een `record` geeft je punt 1, 2, 3 en 5 cadeau. Alleen de controle en de bewerkingen schrijf je zelf:

```java
import java.time.LocalDate;

public record Periode(LocalDate van, LocalDate tot) {
    public Periode {                       // compacte constructor: hier valideer je
        if (tot != null && tot.isBefore(van)) {
            throw new IllegalArgumentException("tot ligt voor van");
        }
    }

    public boolean bevat(LocalDate datum) {   // van inbegrepen, tot niet inbegrepen
        return !datum.isBefore(van) && (tot == null || datum.isBefore(tot));
    }

    public Periode sluitAf(LocalDate einde) { // verandert niets, maakt een nieuwe
        return new Periode(van, einde);
    }
}
```

De klasse `Money` uit de POS-code van het vak volgt hetzelfde idee: `calculate(...)` geeft een nieuw `Money` terug. Let op: haar attributen staan er niet als `private final`. Op papier schrijf je dat beter wel.

## Aggregate
Een verkoop bestaat uit verkooplijnen. Regels zoals "een afgesloten verkoop krijgt geen nieuwe lijnen" gelden voor het geheel. Kan iedereen rechtstreeks aan een lijn, dan kan niemand die regel bewaken.

```mermaid
classDiagram
namespace Aggregaat_Verkoop {
  class Verkoop {
    <<aggregate root>>
    datum: Date
    /totaal: double
  }
  class VerkoopsLijn {
    aantal: int
    prijs: double
  }
}
class Product {
  omschrijving: String
  prijs: double
}
Verkoop "1" *-- "1..*" VerkoopsLijn
VerkoopsLijn "*" -- "1" Product
```
**Regels**
1. Buitenstaanders spreken alleen de **root** aan.
2. De root maakt en verwijdert de interne objecten en bewaakt de regels.
3. Van buiten het aggregaat verwijs je alleen naar de root van een ander aggregaat.
4. Je bewaart en laadt een aggregaat als één geheel: één repository **per root**, dus geen `VerkoopsLijnRepository`.
5. Hou aggregaten klein. `Product` hoort er niet bij: het leeft verder zonder de verkoop en wordt door veel verkopen gebruikt.

Test: *als ik de root verwijder, heeft het deel dan nog zin?* Een verkooplijn niet, een product wel.

In code geef je de lijst nooit zomaar uit handen:
```java
public List<SalesLineItem> getSalesLineItems() {
    return Collections.unmodifiableList(slis);
}
```

## Service en repository
Een **service** heeft geen eigen toestand en heet naar wat ze doet. Je gebruikt ze als een taak over **meerdere** aggregaten gaat, zoals een sprint backlog maken uit een product backlog (les 11). Stop niet alles in services: dan worden je entities lege dozen met getters. Dat heet een **anemic domain model**.

Een **repository** verbergt hoe je bewaart:
```java
public interface VakRepository {
    Optional<Vak> findById(String vakId);
}
```
De POS-code heeft een algemene `Repository<K,V>` met een versie in het geheugen en een versie met een databank. De rest van de code merkt het verschil niet.

## Zo pak je het aan
1. Zelfde gegevens, toch verschillend? → entity. Anders value object.
2. Schrijf value objects als attribuut met een eigen type, stereotype «dataType» bij de definitie.
3. Zoek samenhorende regels: welke objecten moeten altijd samen kloppen? Trek daar een kader rond.
4. Kies als root de klasse waarlangs iedereen binnenkomt.
5. Taak past nergens? Dan pas een service.
6. Eén repository per root.

## Valkuilen
- Een value object met setters, of zonder `equals` en `hashCode`.
- `bedrag.interest(3);` schrijven en het resultaat weggooien.
- Een associatie tekenen naar een value object.
- Een repository per klasse in plaats van per aggregaat.
- `verkoop.getLijnen().get(0).setAantal(5)`: dat omzeilt de root.
- Zeggen "het heeft een id in de databank, dus is het een entity". De vraag is of het **domein** een identiteit kent.

## Onthoud
- Entity = wie, value object = wat.
- Value object = final, geen setters, controle in de constructor, equals op alles, nieuw object bij wijziging.
- Root = enige ingang, bewaakt de regels.
- Eén repository per root. Service alleen als het nergens anders past.
