---
title: Acceptatietests met Cucumber
group: M11 Code, testen en refactoring
basis: oefeningen
---
## In het kort
- **Cucumber** voert scenario's in gewone taal uit als test. De taal heet **Gherkin** en staat in een `.feature`-bestand.
- Elke regel (`Given`, `When`, `Then`) hoort bij een Java-methode: een **step definition**.
- Gegevens deel je tussen stappen via **attributen** van de stepklasse.
- **Hooks** (`@Before`, `@After`) lopen voor en na elk scenario, bijvoorbeeld om op te kuisen.
- Dit is **BDD** (Behaviour Driven Development): klant, analist en ontwikkelaar spreken vooraf af wat "klaar" betekent.

Bron: de Canvas-pagina over de startprojecten, de voorbeeldprojecten en de oefeningen.

## Van user story naar scenario
De acceptatiecriteria van een user story worden scenario's:

```gherkin
Feature: Reserve cinema tickets
  As a cinema visitor
  I want to reserve tickets at the correct age-based price
  So that I pay the correct amount

  Scenario: A family visits the cinema
    Given the following guests
      | age |
      | 10  |
      | 30  |
      | 65  |
    When the customer reserves the tickets
    Then the reservation costs 2700 cents
    And the reservation contains 3 tickets
```

| Sleutelwoord | Betekenis |
|---|---|
| `Feature` | de user story; de tekst eronder is documentatie |
| `Background` | stappen die voor **elk** scenario lopen |
| `Scenario` | één concreet voorbeeld |
| `Given` | beginsituatie |
| `When` | de actie, liefst één |
| `Then` | het verwachte, zichtbare resultaat |
| `And`, `But` | nog een stap van dezelfde soort |
| `Scenario Outline` + `Examples` | hetzelfde scenario met meerdere rijen waarden |

Een **goed scenario** beschrijft gedrag in klantentaal. Niet "klik op knop X" of "tabel orders bevat 1 rij", wel "de klant betaalt 90 euro".

```gherkin
Scenario Outline: Price depends on age
  Given a guest of <age> years
  When the customer reserves the tickets
  Then the reservation costs <price> cents
  Examples:
    | age | price |
    | 11  | 700   |
    | 12  | 1200  |
```

## Step definitions
```java
public class PaymentSteps {
  private int due;                              // gedeeld tussen de stappen
  private int change;

  @Given("the amount due is {int}")
  public void theAmountDueIs(int due) { this.due = due; }

  @When("the user pays {int}")
  public void theUserPays(int payed) { change = payed - due; }

  @Then("the system returns {int}")
  public void theSystemReturns(int expected) { assertEquals(expected, change); }
}
```
(In een echt project roept de `When` de controller op. Rekenen in de test zelf, zoals hier om het klein te houden, mag niet: dan test je de test.)

- `{int}`, `{string}` (tussen aanhalingstekens), `{double}` en `{word}` halen een waarde uit de zin en geven die als parameter.
- Cucumber zoekt op de **tekst**, niet op de naam van de methode. Het sleutelwoord telt niet mee: dezelfde zin mag je na `Given` of `And` gebruiken.
- Cucumber maakt voor **elk scenario een nieuw object** van de stepklasse. Attributen zijn dus proper.

```mermaid
sequenceDiagram
participant F as feature-bestand
participant C as Cucumber
participant S as PaymentSteps
participant A as Controller en service
C->>F: lees scenario
C->>S: nieuw object
C->>S: Before-hook
C->>S: theAmountDueIs(99)
C->>S: theUserPays(100)
S->>A: pay(100, 99)
A-->>S: 1
C->>S: theSystemReturns(1)
S->>S: assertEquals(1, change)
C->>S: After-hook
```

## DataTables
Een tabel onder een stap komt binnen als laatste parameter. Met een kopregel is `asMaps()` het handigst: één map per rij.

```java
public record UserStory(int id, String title, int points) {}

public class TableSteps {
  private List<UserStory> stories;

  @Given("the following user stories")
  public void theFollowingUserStories(DataTable table) {
    stories = table.asMaps().stream()
        .map(row -> new UserStory(
            Integer.parseInt(row.get("id")),
            row.get("title"),
            Integer.parseInt(row.get("points"))))
        .toList();
  }
}
```
Met een methode met `@DataTableType` leer je Cucumber zelf een rij om te zetten. Dan mag de parameter meteen `List<UserStory>` zijn.

## Hooks
```java
@Before
public void setUp() { /* voor elk scenario, ook voor de Background */ }

@After
public void cleanUp() { repository.deleteAll(); }
```
**Hook of Background?** Background is zichtbaar voor de klant en hoort bij het verhaal ("er zijn drie producten"). Een hook is technisch (databank leegmaken).

Let op de import: `io.cucumber.java.Before`, niet die van JUnit.

## Cucumber met Spring
Drie zaken moeten kloppen.

**1. De suiteklasse** zegt waar features en steps staan:

```java
@Suite
@IncludeEngines("cucumber")
@SelectClasspathResource("be/kdg")                   // map onder test/resources
@ConfigurationParameter(key = GLUE_PROPERTY_NAME, value = "be.kdg.cucumberSteps")
public class RunCucumberTest { }
```
**Glue** is het package met de step definitions en hooks.

**2. De Spring-context** koppel je op één klasse in de glue:

```java
@CucumberContextConfiguration
@SpringBootTest
public class PaymentSteps {
  @Autowired
  StoryController controller;                      // echte bean
}
public class StoryController { }
```
Dit is een plaats waar injectie op het attribuut wel gebruikelijk is: het is testcode.

**3. De mappen:**
```text
test/java/be/kdg/RunCucumberTest.java
test/java/be/kdg/cucumberSteps/PaymentSteps.java
test/resources/be/kdg/payment.feature
test/resources/cucumber.properties        (cucumber.glue=be.kdg.cucumberSteps)
```

**Belangrijk:** de stepobjecten zijn nieuw per scenario, maar de Spring-context wordt **hergebruikt**. Een repository in het geheugen houdt dus de gegevens van het vorige scenario. Kuis op in een `@After`-hook.

## Een verwachte fout testen
Vang de exception op in de `When`, controleer ze in de `Then`. Anders stopt het scenario te vroeg. Dit is het voorbeeld uit de webshop-oefening:

```gherkin
Scenario: A retry must not charge the customer twice
  Given an empty webshop
  When the customer places order 1 for "100.00" euros
  And the customer retries order 1 for "200.00" euros
  Then the duplicate order is rejected
  And the customer paid "90.00" euros
```
```java
private RuntimeException error;

@When("the customer retries order {int} for {string} euros")
public void retry(int id, String amount) {
  try {
    service.placeOrder(new Order(id, "alex@example.com", new BigDecimal(amount)));
  } catch (DuplicateOrderException e) {
    error = e;
  }
}
@Then("the duplicate order is rejected")
public void rejected() {
  assertThat(error).isInstanceOf(DuplicateOrderException.class);
}
```

## Oefening 01: Product Backlog
**Opgave.** Schrijf acceptatietests voor `Backlog` en `UserStory`. Een id komt maar één keer voor. Background met minstens drie stories, en scenario's voor toevoegen, dubbel id en opzoeken.

Het startproject was niet beschikbaar. De methoden van `Backlog` hieronder zijn dus een veronderstelling.

```gherkin
Feature: Manage Product Backlog
  As a scrum team member
  I want to manage user stories in the product backlog
  So that I can prepare upcoming sprints

  Background:
    Given the following user stories
      | id | title        | points |
      | 1  | Log in       | 3      |
      | 2  | Search       | 5      |
      | 3  | Pay an order | 8      |

  Scenario: Add a new story
    Given a backlog with stories 1 and 2
    When I add story 3
    Then the backlog contains 3 stories

  Scenario: Reject a story with an existing id
    Given a backlog with stories 1 and 2
    When I add a story with id 1 and title "Something else"
    Then the backlog contains 2 stories
    And story 1 has title "Log in"

  Scenario: Find an existing story
    Given a backlog with stories 1 and 2
    When I look up story 2
    Then I see title "Search" and 5 points
```

```java
public class BacklogSteps {
  private List<UserStory> stories;          // testdata uit de Background
  private Backlog backlog;
  private UserStory found;

  @Given("the following user stories")
  public void stories(DataTable table) {
    stories = table.asMaps().stream()
        .map(r -> new UserStory(Integer.parseInt(r.get("id")), r.get("title"),
                                Integer.parseInt(r.get("points"))))
        .toList();
  }
  @Given("a backlog with stories {int} and {int}")
  public void backlogWith(int a, int b) {
    backlog = new Backlog();
    backlog.add(story(a));
    backlog.add(story(b));
  }
  @When("I add story {int}")
  public void add(int id) { backlog.add(story(id)); }

  @When("I add a story with id {int} and title {string}")
  public void addDuplicate(int id, String title) { backlog.add(new UserStory(id, title, 1)); }

  @When("I look up story {int}")
  public void lookUp(int id) { found = backlog.find(id).orElseThrow(); }

  @Then("the backlog contains {int} stories")
  public void size(int count) { assertEquals(count, backlog.size()); }

  @Then("story {int} has title {string}")
  public void hasTitle(int id, String title) {
    assertEquals(title, backlog.find(id).orElseThrow().title());
  }
  @Then("I see title {string} and {int} points")
  public void content(String title, int points) {
    assertEquals(title, found.title());
    assertEquals(points, found.points());
  }
  private UserStory story(int id) {
    return stories.stream().filter(s -> s.id() == id).findFirst().orElseThrow();
  }
}
public record UserStory(int id, String title, int points) {}
public class Backlog {
  private final Map<Integer, UserStory> stories = new LinkedHashMap<>();
  public boolean add(UserStory s) { return stories.putIfAbsent(s.id(), s) == null; }
  public Optional<UserStory> find(int id) { return Optional.ofNullable(stories.get(id)); }
  public int size() { return stories.size(); }
}
```
## Oefening 02: Drill
**Opgave.** Automatiseer de acceptatiecriteria van je belangrijkste Drill-story. Omdat er nog geen werkende code is, mag je een **dummy controller** gebruiken die vaste resultaten geeft.

```gherkin
Feature: Start a practice exam
  Scenario: The exam starts with the right number of questions
    Given exam "SE2" with 40 questions in the pool and 10 questions per attempt
    And student "Jan" is known
    When "Jan" starts exam "SE2"
    Then an attempt for "Jan" exists
    And the attempt contains 10 questions
```
De `When` roept `controller.startExamen(...)` op. Vandaag geeft de dummy een deelname met 10 vragen terug, morgen de echte controller. De feature en de steps blijven dezelfde. Dat is acceptatie-gedreven werken: eerst de afspraak, dan de code.

## Valkuilen
- Businesslogica in de steps schrijven. De step **roept op** en **controleert**, het werk zit in `main`.
- `Then` zonder controle. Het scenario slaagt dan altijd.
- Denken dat stepattributen over scenario's heen blijven bestaan.
- De repository niet opkuisen bij Spring: scenario's slagen apart, maar falen samen.
- Verkeerde glue: *undefined step*, terwijl de methode bestaat.
- Meerdere acties in één scenario. Maak er meerdere scenario's van.

## Zo pak je het aan
1. Neem één acceptatiecriterium. Bedenk een **concreet voorbeeld** met echte waarden.
2. Schrijf eerst de `Then`: wat ziet de klant?
3. Schrijf de `When`: één actie.
4. Schrijf de `Given`: enkel wat nodig is om het voorbeeld te begrijpen. Gemeenschappelijk? Naar `Background`.
5. Voeg de uitzondering en de grens toe als eigen scenario.
6. Steps: `Given` vult attributen, `When` roept de controller op en bewaart resultaat of exception, `Then` controleert.

De feature en steps van oefening 01 volgen exact deze stappen.

## Onthoud
- Feature = user story, scenario = concreet voorbeeld van een criterium.
- Given = situatie, When = één actie, Then = controle.
- Steps matchen op tekst; `{int}` en `{string}` worden parameters.
- Nieuwe stepklasse per scenario, maar één Spring-context: kuis op met `@After`.
- Exception: opvangen in When, controleren in Then.
