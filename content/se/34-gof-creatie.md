---
title: GoF 2: Singleton, Builder, factories en de keuzehulp
group: M08 GoF-patterns
basis: oefeningen
---
## In het kort
- Creational patterns bepalen **wie `new` schrijft en hoe**.
- **Singleton**: er bestaat hoogstens één object van een klasse.
- **Builder**: bouwt een object met veel (optionele) gegevens stap voor stap.
- **Static factory method**: een statische methode met een duidelijke naam in plaats van een constructor.
- **Factory (method)**: een methode die beslist welke klasse gemaakt wordt en een interface teruggeeft.
- **Abstract Factory**: een interface voor een fabriek die een hele familie bij elkaar horende objecten maakt.

Onderaan staat de keuzehulp voor alle patterns.

## Singleton
**Probleem.** Er mag maar één object zijn, en iedereen moet eraan kunnen.

**Recept.** (1) private constructor, (2) private static attribuut met de instantie, (3) publieke statische `getInstance()`.

```mermaid
classDiagram
class President {
  -President instance$
  -String name
  -President(name)
  +getInstance()$ President
  +getName() String
}
President --> "1" President : instance
```

(In UML onderstreep je statische leden.)

**Eager**: de instantie wordt gemaakt bij het laden van de klasse. In de cursuscode staat dit als voorkeur.

```java
public final class President {
  private static final President instance = new President("unknown");
  private String name;

  private President(String name) { this.name = name; }

  public static President getInstance() { return instance; }

  public void setName(String name) { this.name = name; }
  public String getName() { return name; }
}

class DemoEager {
  public static void main(String[] args) {
    President p = President.getInstance();
    p.setName("Trump");
    President np = President.getInstance();
    np.setName("Biden");
    System.out.println(p.getName() + " " + (p == np));   // Biden true
  }
}
```

**Lazy**: pas bij de eerste vraag.

```java
private static President instance;

public static synchronized President getInstance() {
  if (instance == null) {
    instance = new President("unknown");
  }
  return instance;
}
```

`synchronized` is nodig: zonder kunnen twee threads tegelijk `null` zien en elk een object maken.

| | Eager | Lazy |
|---|---|---|
| Aanmaken | bij het laden van de klasse | bij de eerste oproep |
| Thread-veilig | ja, vanzelf | enkel met `synchronized` |
| Voordeel | eenvoudig | geen werk als niemand het vraagt |

**Nadelen.** Een singleton is globale toestand. Tests beïnvloeden elkaar, want de data van de vorige test zit er nog in. En `X.getInstance()` in een klasse is een verborgen, vaste afhankelijkheid (DIP). Daarom laat je in Spring de container één object bijhouden: hetzelfde effect, maar gewoon geïnjecteerd.

## Builder
**Probleem.** Een klasse met veel optionele gegevens krijgt een hoop constructors, en een oproep als `new ComplexStudent("Josie", 2, 10, datum)` is onleesbaar. Is 2 het jaar of de score? Bovendien kunnen twee constructors niet dezelfde parametertypes hebben.

**Oplossing.** Een hulpobject verzamelt de waarden en maakt op het einde het object.

```java
public class Student {
  private final String name;
  private final int year;
  private final int score;

  private Student(String name, int year, int score) {
    this.name = name;
    this.year = year;
    this.score = score;
  }

  public static class StudentBuilder {
    private final String name;        // verplicht
    private int year = 1;             // optioneel met standaardwaarde
    private int score = 0;

    public StudentBuilder(String name) { this.name = name; }

    public StudentBuilder year(int year)   { this.year = year;   return this; }
    public StudentBuilder score(int score) { this.score = score; return this; }

    public Student build() { return new Student(name, year, score); }
  }

  public String toString() { return name + " jaar " + year + " score " + score; }
}

class BuilderDemo {
  public static void main(String[] args) {
    System.out.println(new Student.StudentBuilder("Josie").year(2).score(10).build());
    System.out.println(new Student.StudentBuilder("Jef").build());
  }
}
```

```mermaid
classDiagram
class Student {
  -String name
  -int year
  -int score
  -Student(name, year, score)
}
class StudentBuilder {
  +StudentBuilder(name)
  +year(year) StudentBuilder
  +score(score) StudentBuilder
  +build() Student
}
StudentBuilder ..> Student : maakt
```

Let op drie dingen: verplichte gegevens in de builderconstructor, elke stap geeft `this` terug, en `build()` is de plaats om te controleren of alles klopt. Lombok genereert dit met `@Builder`.

**Wanneer niet:** bij twee of drie verplichte velden is een constructor duidelijker.

## Static factory method
**Probleem.** Constructors hebben allemaal dezelfde naam, dus je ziet niet wat ze betekenen.

```java
public class Temperatuur {
  private final double celsius;
  private Temperatuur(double celsius) { this.celsius = celsius; }

  public static Temperatuur vanCelsius(double c)    { return new Temperatuur(c); }
  public static Temperatuur vanFahrenheit(double f) { return new Temperatuur((f - 32) * 5 / 9); }
}
```

Met twee constructors `Temperatuur(double)` kan dit niet eens. **Voordelen:** een sprekende naam, je mag een bestaand object teruggeven in plaats van een nieuw, en het returntype mag een interface zijn. Maak de constructor private, anders kan iedereen eromheen.

Bekende voorbeelden: `LocalDate.of(...)`, `List.of(...)`.

## Factory die de klasse kiest
In de cursuscode beslist `PersonFactory` welke klasse je krijgt. De client kent enkel de interface `Person`:

```java
public interface Person { String getName(); }
public class Citizen implements Person {
  private final String name;
  public Citizen(String name) { this.name = name; }
  public String getName() { return name; }
}
public class Belgian extends Citizen {
  public Belgian(String name) { super(name); }
}

public class PersonFactory {
  private PersonFactory() { }                       // enkel statische methoden

  public static Person newInstance(String name, String number) {
    boolean belgian = number.matches("\\d{2}\\.\\d{2}\\.\\d{2}-\\d{3}\\.\\d{2}");
    return belgian ? new Belgian(name) : new Citizen(name);
  }
}

class FactoryDemo {
  public static void main(String[] args) {
    System.out.println(PersonFactory.newInstance("Antoine", "63.12.05-254.38").getClass().getSimpleName());
    System.out.println(PersonFactory.newInstance("Sylvia", "12345684").getClass().getSimpleName());
  }
}
```

```mermaid
classDiagram
class Person {
  <<interface>>
  +getName() String
}
class PersonFactory {
  -PersonFactory()
  +newInstance(name, number)$ Person
}
Person <|.. Citizen
Citizen <|-- Belgian
Client ..> PersonFactory
Client --> Person
PersonFactory ..> Citizen : maakt
PersonFactory ..> Belgian : maakt
```

De `if` verdwijnt niet, maar staat op **één** plaats.

**Terminologie.** Het originele GoF-pattern *Factory Method* is strikter: een superklasse heeft een (abstracte) methode `create()`, en **subklassen** beslissen wat ze maken. Een klasse met een statische methode die kiest, heet ook wel *simple factory*. De cursusrepository noemt het voorbeeld hierboven `factory_method_person`.

## Abstract Factory
**Probleem.** Je hebt meerdere **families** van objecten die niet gemengd mogen worden. In de POS (het kassasysteem uit de cursus): alle repositories in het geheugen, of alle repositories in de databank. Een verkoop in het geheugen met producten in de databank loopt fout.

**Oplossing.** Eén fabrieksinterface met een methode per product, en één concrete fabriek per familie.

```mermaid
classDiagram
class RepositoryFactory {
  <<interface>>
  +getSaleRepository() SaleRepository
  +getProductRepository() ProductDescriptionRepository
}
class SaleRepository {
  <<interface>>
}
class ProductDescriptionRepository {
  <<interface>>
}
RepositoryFactory <|.. MemoryRepositoryFactory
RepositoryFactory <|.. DbRepositoryFactory
SaleRepository <|.. SaleMemoryRepository
SaleRepository <|.. SaleDbRepository
ProductDescriptionRepository <|.. ProductDescriptionMemoryRepository
ProductDescriptionRepository <|.. ProductDescriptionDbRepository
MemoryRepositoryFactory ..> SaleMemoryRepository
MemoryRepositoryFactory ..> ProductDescriptionMemoryRepository
DbRepositoryFactory ..> SaleDbRepository
DbRepositoryFactory ..> ProductDescriptionDbRepository
```

```java
public class MemoryRepositoryFactory implements RepositoryFactory {
  private final SaleRepository sales = new SaleMemoryRepository();
  private final ProductDescriptionRepository products = new ProductDescriptionMemoryRepository();

  public SaleRepository getSaleRepository() { return sales; }
  public ProductDescriptionRepository getProductRepository() { return products; }
}

// één keer kiezen, bij de start
Repositories.init(PersistenceType.MEMORY);
// verder kent niemand de familie
SaleRepository repo = Repositories.getFactory().getSaleRepository();
```

**Goed in:** een nieuwe familie toevoegen (JSON): één nieuwe fabriek en haar producten. **Slecht in:** een nieuw soort product toevoegen (`CustomerRepository`): dan moet elke fabriek aangepast worden.

## Welk pattern past?
```mermaid
flowchart TD
Q["Wat varieert er of wat is moeilijk?"] --> M["Het maken van objecten"]
Q --> S["De structuur"]
Q --> G["Het gedrag"]
M --> M1["Er mag er maar een zijn"] --> SI["Singleton"]
M --> M2["Veel optionele velden"] --> BU["Builder"]
M --> M3["Constructor zegt te weinig"] --> SF["Static factory method"]
M --> M4["Klasse hangt af van de invoer"] --> FA["Factory"]
M --> M5["Hele families samen wisselen"] --> AF["Abstract Factory"]
S --> S1["Interface past niet"] --> AD["Adapter"]
S --> S2["Boom van delen en gehelen"] --> CO["Composite"]
G --> G1["Client kiest het algoritme"] --> ST["Strategy"]
G --> G2["Gedrag volgt de fase"] --> SA["State"]
G --> G3["Anderen moeten verwittigd worden"] --> OB["Observer"]
```

**Signaalwoorden in een opgave**

| Je leest | Denk aan |
|---|---|
| "bestaande bibliotheek", "kan niet aangepast worden" | Adapter |
| "kan zelf weer ... bevatten", "totaal van alle onderdelen" | Composite |
| "wordt op de hoogte gebracht", "abonneren" | Observer |
| "verschillende manieren om te berekenen", "instelbaar" | Strategy |
| "afhankelijk van de status", "nadat ... mag niet meer" | State |
| "precies één", "gedeeld door de hele toepassing" | Singleton (of Spring-bean) |
| "veel optionele parameters" | Builder |
| "de aanroeper mag niet weten welke klasse" | Factory |

## Valkuilen
- Singleton zonder private constructor: iedereen kan nog `new` schrijven.
- Lazy singleton zonder `synchronized`.
- Builder waarvan de methoden `void` teruggeven: ketenen lukt niet.
- Factory die een concrete klasse als returntype heeft. Dan hangt de client er toch van af.
- Abstract Factory zeggen waar maar één product gemaakt wordt. Zonder familie is het een gewone factory.
- Een pattern forceren. Kan je het probleem dat het oplost niet noemen, gebruik het dan niet.

## Zo pak je het aan
"Welk pattern past? Motiveer en werk uit."

1. Onderstreep wat **varieert** of **moeilijk** is.
2. Bepaal de familie: maken, structuur of gedrag.
3. Kies met de signaalwoorden en sluit het meest gelijkende pattern in één zin uit.
4. Teken het diagram met de **klassen uit de opgave** en schrijf de rol erbij.
5. Schrijf de code van de interface en van de klasse die het pattern draagt.
6. Motiveer met een SOLID-principe en noem één nadeel.

**Voorbeeld.** "Een game toont vijanden. Afhankelijk van het niveau wordt een zwakke of sterke vijand gemaakt. De spelcode mag de concrete klassen niet kennen."

1. Wat varieert: welke klasse gemaakt wordt. 2. Maken. 3. Factory. Geen Abstract Factory, want er is één soort product. 4 en 5:

```java
public interface Enemy { int damage(); }
public class Goblin implements Enemy { public int damage() { return 1; } }
public class Dragon implements Enemy { public int damage() { return 50; } }

public class EnemyFactory {
  private EnemyFactory() { }
  public static Enemy create(int level) {
    return level < 10 ? new Goblin() : new Dragon();
  }
}
```

6. De spelcode hangt enkel af van `Enemy` (DIP) en de keuze staat op één plaats (SRP). Nadeel: bij een nieuwe vijand moet de factory open.

## Onthoud
- Singleton = private constructor + static instantie + `getInstance()`. Nadeel: globale toestand, moeilijk te testen.
- Builder = `return this` en `build()`.
- Static factory method = constructor met een naam.
- Factory = kiest de klasse, geeft interface terug.
- Abstract Factory = interface voor een familie; nieuwe familie makkelijk, nieuw product moeilijk.
