---
title: Collections in het kort
group: Module 1: Herhaling en collections
basis: cursus
---
## In het kort

- Een `List` heeft een volgorde en een index en laat dubbels toe. Een `Set` bevat elk element één keer. Een `Map` koppelt een unieke key aan een value.
- Hoe een collection bepaalt of iets "dubbel" is, hangt af van de klasse: `HashSet` kijkt naar `hashCode` en `equals`, `TreeSet` kijkt naar `compareTo` of een `Comparator`.
- Verwijderen tijdens het itereren doe je met de iterator zelf, niet met de collection.

## Welke collection kies je?

| Klasse | Volgorde | Uniek volgens |
|---|---|---|
| `ArrayList` | invoegvolgorde, snel op index | niet uniek |
| `LinkedList` | invoegvolgorde, snel vooraan en achteraan | niet uniek |
| `HashSet`, `HashMap` | geen gegarandeerde volgorde | `hashCode` + `equals` |
| `LinkedHashSet`, `LinkedHashMap` | invoegvolgorde | `hashCode` + `equals` |
| `TreeSet`, `TreeMap` | gesorteerd | `compareTo` of `Comparator` |

Declareer met de interface als je alleen die methoden nodig hebt: `List<Planet> list = new ArrayList<>();`. Je kan dan later van implementatie wisselen zonder de rest aan te passen.

## equals, hashCode en compareTo

- `equals` zegt of twee objecten inhoudelijk gelijk zijn. Zonder override vergelijkt Java de referenties, zoals `==`.
- `hashCode` bepaalt in welke bucket een object in een hashtabel zit. Gelijke objecten **moeten** dezelfde hashcode hebben. Omgekeerd mogen verschillende objecten toevallig dezelfde hashcode hebben. De slides noemen de hashcode een "unieke sleutel", maar uniek is ze dus niet.
- `compareTo` (interface `Comparable<T>`) legt de natuurlijke volgorde vast: negatief, nul of positief.
- Een `Comparator<T>` is een los object met `compare(a, b)`. Zo kan je dezelfde klasse op meerdere manieren sorteren.

```java
@Override
public int compareTo(Planet other) {
    return this.name.compareTo(other.name);
}
```

Baseer de drie methoden op hetzelfde attribuut. Anders vindt een `HashSet` twee objecten verschillend die een `TreeSet` gelijk vindt.

## Veilig verwijderen

```java
Iterator<Planet> iterator = planetSet.iterator();
while (iterator.hasNext()) {
    if (iterator.next().getName().equals(name)) {
        iterator.remove();      // verwijdert het laatst teruggegeven element
        return true;
    }
}
return false;
```

Roep je in een for-each `planetSet.remove(...)` op en loop je verder, dan krijg je een `ConcurrentModificationException`: de iterator merkt dat de set buiten hem om gewijzigd is.

## Valkuilen

- Op een `List<Integer>` verwijdert `list.remove(1)` het element op **index** 1. Het getal 1 verwijder je met `list.remove(Integer.valueOf(1))`.
- Alleen `equals` overriden en `hashCode` vergeten: een `HashSet` laat dan toch dubbels toe.
- Een attribuut wijzigen waarop een `TreeSet` sorteert, terwijl het object er al in zit. De boom herschikt zich niet en `contains` vindt het object niet meer.

## Onthoud

- `TreeSet` beslist met `compareTo`, `HashSet` met `hashCode` en `equals`.
- Eén natuurlijke volgorde via `Comparable`, extra volgordes via `Comparator`.
- Verwijderen tijdens een lus: `iterator.remove()` of `removeIf`.
