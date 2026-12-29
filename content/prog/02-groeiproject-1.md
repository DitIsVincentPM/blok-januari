---
title: Groeiproject 1
group: Module 1: Herhaling en collections
basis: oefeningen
---
## In het kort

- Je bouwt een basisklasse (één object, hier `Planet`), een multiklasse (een verzameling, hier `Planets`), een klasse `Data` en een `Demo_1`.
- Alle volgende modules bouwen hierop voort. Ken deze code dus uit het hoofd.
- De code hieronder komt uit een voorbeeldproject over planeten dat niet door een docent is nagekeken. Vertaal elke uitleg naar je eigen klassen.

## Checklist uit de opgave

- Module `m1_herhaling`, package `be.kdg.<project>` met subpackages `model` en `data`.
- Basisklasse met minstens 6 attributen, waaronder `String`, `double`, `int`, een enum in een eigen bestand en een `LocalDate`.
- Setters controleren hun waarde en gooien een `IllegalArgumentException` met een passende melding.
- De constructor met parameters roept de setters aan. De default-constructor roept de andere constructor aan met dummywaarden.
- `equals` en `hashCode` op het unieke attribuut of de unieke attributen, en `Comparable` op hetzelfde.
- `toString` met `String.format`, mooi uitgelijnd.
- Multiklasse met een ingekapselde `TreeSet` en `add`, `remove` (met `Iterator`), `search` (object of `null`), minstens 3 methoden `sortedOnXxx` en `getSize`.
- De comparators zijn private inner classes.
- `Data.getData()` is static en geeft een `List` met minstens 15 realistische elementen.
- `Demo_1` test alles: ook een dubbel object, beide constructors en de exception.
- Git: add, commit, push, en je docent als Reporter op de repository.

## Codewandeling

### Constructors en setters

```java
public Planet(String name, PlanetType type, LocalDate discovered, String starSystem,
              int moons, double massEarths, double orbitalPeriod) {
    setName(name);
    setType(type);
    setDiscovered(discovered);
    // ... de andere setters
}

public Planet() {
    this("Onbekend", PlanetType.TERRESTRIAL, LocalDate.now(), "Onbekend", 0, 0.0, 0.0);
}

public void setMoons(int moons) {
    if (moons < 0) {
        throw new IllegalArgumentException("Aantal manen kan niet negatief zijn: " + moons);
    }
    this.moons = moons;
}
```

- De controle staat op één plaats, in de setter. De constructor hergebruikt ze, dus een ongeldig object kan niet ontstaan.
- `this(...)` roept de andere constructor van dezelfde klasse aan.
- `IllegalArgumentException` is unchecked: de aanroeper is niet verplicht om ze op te vangen.

### Uniek zijn en volgorde

```java
@Override
public boolean equals(Object o) {
    if (this == o) return true;
    if (o == null || getClass() != o.getClass()) return false;
    Planet planet = (Planet) o;
    return name.equals(planet.name);
}

@Override
public int hashCode() { return Objects.hash(name); }

@Override
public int compareTo(Planet other) { return this.name.compareTo(other.name); }
```

De opgave zegt dat de set "achterliggend equals en hashCode" gebruikt. Voor een `TreeSet` klopt dat technisch niet: die gebruikt alleen `compareTo`. Omdat hier alle drie op `name` steunen, merk je geen verschil. Leg dat uit als ernaar gevraagd wordt.

### De multiklasse

```java
public class Planets {
    private final TreeSet<Planet> planetSet = new TreeSet<>();

    public boolean add(Planet planet) {
        return planetSet.add(planet);   // false bij een dubbel
    }

    public List<Planet> sortedOnMass() {
        List<Planet> list = new ArrayList<>(planetSet);
        list.sort(new MassComparator());
        return list;
    }

    private static class MassComparator implements Comparator<Planet> {
        @Override
        public int compare(Planet p1, Planet p2) {
            return Double.compare(p2.getMassEarths(), p1.getMassEarths());
        }
    }
}
```

- Ingekapseld: de set is `private` en er is geen getter. Niemand kan de set buiten jouw methoden om wijzigen.
- `sortedOnMass` maakt een **kopie** in een `ArrayList`. Een `TreeSet` heeft maar één volgorde, en zo verandert de aanroeper de set niet.
- `p2` staat voor `p1`, dus de zwaarste komt eerst (dalend).
- De comparator is `private` omdat alleen `Planets` hem nodig heeft. Hij is `static` omdat hij geen attributen van een `Planets`-object gebruikt.
- `Double.compare` in plaats van aftrekken: `(int) (0.5 - 0.2)` zou 0 geven.

## Dit kan je gevraagd worden

Dit zijn oefenopdrachten in de stijl die de evaluatiepagina beschrijft: uitleggen, aanpassen, toevoegen. Alle oplossingen zijn uitgevoerd op een kopie van het voorbeeld.

**1. Voeg `sortedOnMoons` toe: meeste manen eerst, bij gelijk aantal op naam.**

```java
public List<Planet> sortedOnMoons() {
    List<Planet> list = new ArrayList<>(planetSet);
    list.sort(new MoonsComparator());
    return list;
}

private static class MoonsComparator implements Comparator<Planet> {
    @Override
    public int compare(Planet p1, Planet p2) {
        int result = Integer.compare(p2.getMoons(), p1.getMoons());
        if (result == 0) {
            result = p1.getName().compareTo(p2.getName());
        }
        return result;
    }
}
```

**2. Verwijder alle planeten van een type en geef het aantal terug.** Zelfde patroon als `remove`, maar zonder te stoppen bij de eerste.

```java
public int removeAll(PlanetType type) {
    int count = 0;
    Iterator<Planet> iterator = planetSet.iterator();
    while (iterator.hasNext()) {
        if (iterator.next().getType() == type) {
            iterator.remove();
            count++;
        }
    }
    return count;
}
```

**3. Tel hoeveel planeten er per type zijn.**

```java
public Map<PlanetType, Integer> countPerType() {
    Map<PlanetType, Integer> counts = new TreeMap<>();
    for (Planet planet : planetSet) {
        counts.put(planet.getType(), counts.getOrDefault(planet.getType(), 0) + 1);
    }
    return counts;
}
```

**4. Maak een planeet uniek op naam én stersysteem.** Pas `equals`, `hashCode` en `compareTo` samen aan. Zie de vragen.

## Typische fouten

- `compareTo` op een ander attribuut dan `equals`. Sorteer je de `TreeSet` van het voorbeeld op type, dan blijven van de 18 planeten er 5 over: één per type.
- `setName` aanroepen op een object dat al in de set zit. In een test vond `contains` de planeet daarna niet meer en lukte `add` een tweede keer.
- `planetSet.remove(...)` in een for-each: `ConcurrentModificationException`.
- In `search` stoppen met `return null` binnen de lus. Dan bekijk je alleen het eerste element.

## Afwijkingen in het voorbeeld

- `setDiscovered` test met `isAfter(LocalDate.now())`. Vandaag is dus toegelaten, terwijl de melding zegt dat de datum in het verleden moet liggen. De default-constructor gebruikt vandaag, dus een strengere controle breekt die.
- `sortedOnName` geeft dezelfde volgorde als de set zelf. Het mag, maar het is geen extra volgorde.
- Het project gebruikt Java 17; de cursus gebruikt JDK 25.

## Onthoud

- Controle in de setter, constructor roept setters aan.
- `equals`, `hashCode` en `compareTo` wijzig je altijd samen.
- Een `sortedOnXxx` sorteert een kopie.
