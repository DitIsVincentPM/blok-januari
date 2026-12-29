---
title: Lambda's en streams
group: Module 4: Lambda's en streams
basis: cursus
---
## In het kort

- Een lambda is een korte schrijfwijze voor een object van een **functionele interface**: een interface met exact één abstracte methode.
- Met een lambda geef je gedrag door als parameter: een voorwaarde, een omzetting, een actie.
- Een stream is een pijplijn: bron, nul of meer tussenliggende operaties, één eindoperatie.
- Een stream slaat niets op en wijzigt de bron niet.

## Van anonieme klasse naar lambda

```java
Comparator<String> oud = new Comparator<>() {
    @Override
    public int compare(String s1, String s2) {
        return s1.length() - s2.length();
    }
};
Comparator<String> nieuw = (s1, s2) -> s1.length() - s2.length();
```

De compiler weet welke interface verwacht wordt en welke methode erin zit. Daarom mogen de naam, de types en bij één expressie ook `return` en de accolades weg. `@FunctionalInterface` is niet verplicht: het laat de compiler controleren dat er maar één abstracte methode is.

## Bouwstenen uit java.util.function

| Interface | Methode | Gebruikt door |
|---|---|---|
| `Predicate<T>` | `boolean test(T t)` | `filter`, `removeIf` |
| `Function<T, R>` | `R apply(T t)` | `map`, `Comparator.comparing` |
| `ToDoubleFunction<T>` | `double applyAsDouble(T t)` | `mapToDouble` |
| `Consumer<T>` | `void accept(T t)` | `forEach` |
| `Supplier<T>` | `T get()` | `Stream.generate`, logging |
| `UnaryOperator<T>` | `T apply(T t)` | `replaceAll`, `Stream.iterate` |
| `BinaryOperator<T>` | `T apply(T a, T b)` | `reduce` |

## Method references

| Vorm | Voorbeeld | Als lambda |
|---|---|---|
| `Klasse::staticMethode` | `Math::pow` | `(x, y) -> Math.pow(x, y)` |
| `Klasse::instanceMethode` | `Planet::getName` | `p -> p.getName()` |
| `object::instanceMethode` | `System.out::println` | `x -> System.out.println(x)` |
| `Klasse::new` | `Planet::new` | `() -> new Planet()` |

Een method reference kan alleen als je de parameters ongewijzigd doorgeeft. `p -> p.getMass() > 5` kan dus niet als method reference.

## De pijplijn

```java
String namen = planetList.stream()               // bron
        .filter(p -> p.getMassEarths() > 1)      // tussenliggend: Predicate
        .map(Planet::getName)                    // tussenliggend: Function
        .sorted()                                // tussenliggend
        .collect(Collectors.joining(", "));      // eindoperatie
```

Tussenliggende operaties zijn **lazy**: ze doen niets tot er een eindoperatie komt. Elementen gaan bovendien één voor één door de pijplijn. Met `findFirst` stopt de stream zodra er een resultaat is.

| Tussenliggend | Eindoperatie |
|---|---|
| `filter`, `map`, `mapToInt`, `mapToDouble`, `flatMap`, `distinct`, `sorted`, `limit`, `skip`, `peek` | `forEach`, `count`, `min`, `max`, `findFirst`, `findAny`, `anyMatch`, `reduce`, `collect`, `toList`, `sum`, `average` |

## Optional

`findFirst`, `findAny`, `min` en `max` geven een `Optional`, want er kan niets gevonden zijn.

```java
Planet p = planetList.stream()
        .filter(x -> x.getName().equals("Pluto"))
        .findFirst()
        .orElse(null);
```

Andere methoden: `isPresent()`, `get()`, `ifPresent(Consumer)`, `ifPresentOrElse(Consumer, Runnable)`. `get()` op een lege `Optional` gooit een `NoSuchElementException`.

## Sorteren en verzamelen

```java
// type oplopend, binnen een type de zwaarste eerst
Comparator.comparing(Planet::getType)
        .thenComparing(Planet::getMassEarths, Comparator.reverseOrder());

Map<PlanetType, List<Planet>> perType = planetList.stream()
        .collect(Collectors.groupingBy(Planet::getType));       // n groepen

Map<Boolean, List<Planet>> zwaar = planetList.stream()
        .collect(Collectors.partitioningBy(p -> p.getMassEarths() > 1));  // 2 groepen

int manen = planetList.stream().map(Planet::getMoons).reduce(0, Integer::sum);
```

`groupingBy` kan een tweede collector krijgen die elke groep verwerkt, bijvoorbeeld `Collectors.counting()` of `Collectors.averagingDouble(...)`.

## Valkuilen

- `.reversed()` achteraan keert de **hele** comparator om, dus ook de eerste sleutel. Wil je alleen de tweede dalend, geef dan `Comparator.reverseOrder()` aan `thenComparing`.
- Een stream kan je één keer gebruiken. Een tweede eindoperatie geeft een `IllegalStateException`.
- `stream.toList()` geeft een lijst die je niet kan wijzigen. `add` gooit een `UnsupportedOperationException`.
- Een lokale variabele in een lambda moet effectief final zijn: na de toekenning niet meer wijzigen.

## Onthoud

- Lambda = implementatie van de enige abstracte methode.
- `filter` neemt een `Predicate`, `map` een `Function`, `forEach` een `Consumer`.
- Zonder eindoperatie gebeurt er niets.
