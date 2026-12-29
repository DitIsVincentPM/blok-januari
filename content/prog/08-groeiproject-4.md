---
title: Groeiproject 4
group: Module 4: Lambda's en streams
basis: oefeningen
---
## In het kort

- De drie sorteermethoden van module 1 worden één methode `sortedBy` met een `Function`.
- Een hulpklasse `PlanetFunctions` bevat drie generische methoden die een lambda aannemen.
- `Demo_4` bevat een reeks streamopdrachten. Uiteindelijk staat er nergens nog een lus.

## Checklist uit de opgave

- Module `m4_streams`, gekopieerd van `m1_herhaling`.
- Multiklasse: `sortedBy(Function<Xxx, Comparable> function)`, drie keer getest met een method reference.
- `util/XxxFunctions` met generische static methoden `filteredList(List<T>, Predicate<T>)`, `average(List<T>, ToDoubleFunction<T>)` en `countIf(List<T>, Predicate<T>)`. Eerst met een for-lus, later met streams.
- `Demo_4` roept ze 3, 2 en 2 keer op met lambda's.
- Streamopdrachten:
  - tellen op een datumcriterium;
  - sorteren op 2 attributen;
  - een attribuut in hoofdletters, omgekeerd gesorteerd, zonder dubbels, in één `String`;
  - filteren en een willekeurig element tonen;
  - twee kampioenen (`max`);
  - filteren op een `String` en de gesorteerde namen in een `List`;
  - sorteren op datum en in twee delen splitsen;
  - groeperen per categorie met gesorteerde namen.
- Daarna geen lussen meer in `Demo_4` en `XxxFunctions`.
- `remove` met `removeIf` in één statement, `search` met één stream-statement.

## Codewandeling

### De multiklasse

```java
public boolean remove(String name) {
    return planetSet.removeIf(planet -> planet.getName().equals(name));
}

public Planet search(String name) {
    return planetSet.stream()
            .filter(planet -> planet.getName().equals(name))
            .findFirst()
            .orElse(null);
}

@SuppressWarnings({"unchecked", "rawtypes"})
public List<Planet> sortedBy(Function<Planet, Comparable> function) {
    return planetSet.stream()
            .sorted(Comparator.comparing(function))
            .toList();
}
```

- `removeIf` neemt een `Predicate` en doet het veilige verwijderen zelf. Ze geeft `true` als er iets verwijderd is.
- `sortedBy` krijgt het **criterium** als parameter. `Comparator.comparing` maakt er een comparator van. De drie inner classes vallen weg.
- De signatuur met een raw `Comparable` komt uit de opgave en geeft waarschuwingen. Vandaar `@SuppressWarnings`. Hieronder staat een versie zonder.

### PlanetFunctions

```java
public static <T> List<T> filteredList(List<T> planetList, Predicate<T> predicate) {
    return planetList.stream().filter(predicate).toList();
}

public static <T> Double average(List<T> planetList, ToDoubleFunction<T> mapper) {
    return planetList.stream().mapToDouble(mapper).average().orElse(0.0);
}
```

- `<T>` maakt de methoden herbruikbaar voor elke klasse. Ze weten niets van planeten.
- `average()` geeft een `OptionalDouble`, want een lege lijst heeft geen gemiddelde. Het voorbeeld kiest dan 0.0.

De eerste versie met een lus, die je moet kunnen terugschrijven:

```java
List<T> result = new ArrayList<>();
for (T element : planetList) {
    if (predicate.test(element)) {
        result.add(element);
    }
}
return result;
```

### Groeperen

```java
planetList.stream()
        .collect(Collectors.groupingBy(Planet::getType, TreeMap::new,
                Collectors.mapping(Planet::getName,
                        Collectors.collectingAndThen(Collectors.toList(),
                                names -> names.stream().sorted().collect(Collectors.joining(", "))))))
        .forEach((type, names) -> System.out.printf("%-12s: %s%n", type, names));
```

- Eerste argument: de key van elke groep. Tweede: welke map (`TreeMap` sorteert de keys). Derde: wat er met elke groep gebeurt.
- De enum sorteert op volgorde van declaratie, niet alfabetisch.

Dit kan eenvoudiger: sorteer eerst, dan komen de namen al in volgorde in elke groep. De uitvoer is gelijk.

```java
Map<PlanetType, String> perType = planetList.stream()
        .sorted()
        .collect(Collectors.groupingBy(Planet::getType, TreeMap::new,
                Collectors.mapping(Planet::getName, Collectors.joining(", "))));
```

## Dit kan je gevraagd worden

De oplossingen zijn uitgevoerd op een kopie van het voorbeeld.

**1. Toon de drie zwaarste planeten.**

```java
planetList.stream()
        .sorted(Comparator.comparingDouble(Planet::getMassEarths).reversed())
        .limit(3)
        .map(Planet::getName)
        .forEach(System.out::println);      // WASP-12b, HD 209458 b, 51 Pegasi b
```

**2. Bereken de gemiddelde massa per type.**

```java
Map<PlanetType, Double> gemiddelden = planetList.stream()
        .collect(Collectors.groupingBy(Planet::getType, TreeMap::new,
                Collectors.averagingDouble(Planet::getMassEarths)));
```

**3. Schrijf `sortedBy` zonder waarschuwingen.**

```java
public <K extends Comparable<K>> List<Planet> sortedBy(Function<Planet, K> function) {
    return planetSet.stream()
            .sorted(Comparator.comparing(function))
            .toList();
}
```

De bestaande oproepen en tests blijven werken.

**4. Voeg aan `PlanetFunctions` een generische `mapList` toe.**

```java
public static <T, R> List<R> mapList(List<T> list, Function<T, R> mapper) {
    return list.stream().map(mapper).toList();
}
// PlanetFunctions.mapList(planetList, Planet::getName)
```

**5. Sorteer op type, en binnen een type de zwaarste eerst.** Gebruik `thenComparing(Planet::getMassEarths, Comparator.reverseOrder())`.

## Typische fouten

- `.limit(3)` voor `.sorted(...)`: dan sorteer je drie toevallige elementen.
- `.sorted()` voor `.map(...)` zetten en denken dat je de namen sorteert. Je sorteert dan de planeten met `compareTo`.
- `max(...)` zonder iets te doen met de `Optional`.
- `println` rechtstreeks op een `collect` met `TreeMap::new`: de compiler kan het type niet kiezen. Steek het resultaat eerst in een variabele.

## Afwijkingen in het voorbeeld

- "Ontdekt na 2010" gebruikt `isAfter(LocalDate.of(2010, 1, 1))`. Een ontdekking in de rest van 2010 telt dus mee. Preciezer is `getDiscovered().getYear() > 2010`.
- De lijst "NA 2000" bevat ook het jaar 2000 zelf, want `partitioningBy` splitst op `isBefore(2000-01-01)`.
- Sorteren op massa is nu oplopend, terwijl module 1 dalend sorteerde.
- `findAny` geeft op een gewone stream in de praktijk telkens hetzelfde element. Het is geen willekeurige keuze.

## Onthoud

- `sortedBy` krijgt gedrag mee, geen data.
- Elke stream moet je ook als lus kunnen schrijven.
- Volgorde telt: `filter`, `sorted`, `limit`, `map`.
