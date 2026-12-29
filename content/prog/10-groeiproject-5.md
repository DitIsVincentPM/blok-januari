---
title: Groeiproject 5
group: Module 5: Testen en logging
basis: oefeningen
---
## In het kort

- Deel 1: JUnit-tests voor de basisklasse en de multiklasse, in de bestaande module `m4_streams`.
- Deel 2: een nieuwe module `m5_logging` waarin setters loggen in plaats van een exception te gooien.
- Je eigen `SmallLogFormatter` bepaalt hoe een logregel op de console eruitziet.

## Checklist uit de opgave

**Testen (in `m4_streams`)**

- `XxxTest`: minstens twee testobjecten als private attributen, gevuld in `@BeforeEach`.
- `testEquals`: verschillende objecten, en een object met dezelfde sleutel maar andere waarden. Met foutmeldingen.
- `testIllegalXxx` met `assertThrows`, `testLegalXxx` met `assertDoesNotThrow`.
- `testCompareTo`, en een test op een `double` met delta.
- `XxxsTest`: vijf objecten en een multiobject. Test toevoegen (ook een dubbel), verwijderen (ook een onbestaand object), sorteren met `assertAll` op drie posities, en sorteren met `assertArrayEquals`.
- `gradlew test` en het rapport onder `build/reports/tests`.

**Logging (in `m5_logging`)**

- Model gekopieerd uit module 1, met een `Logger` in de basisklasse.
- In de setters wordt elke `throw` een `SEVERE`-log met de foute waarde en de naam van het object.
- Multiklasse logt op `FINER` wat toegevoegd en verwijderd wordt.
- Map `log` en een `logging.properties` in resources: `FINER` en hoger naar bestand, maximaal 10 KB, 4 bestanden.
- `Demo_5` laadt de configuratie.
- `SmallLogFormatter` met formaat `datum tijd Level: LEVEL melding: "..."`, ingesteld op de `ConsoleHandler`.

## Codewandeling

### De tests

```java
@Test
void testEquals() {
    assertNotEquals(pluto, eris, "Pluto en Eris zouden verschillend moeten zijn");
    Planet otherPluto = new Planet("Pluto", PlanetType.TERRESTRIAL,
            LocalDate.of(2000, 1, 1), "Elders", 0, 1.0, 1.0);
    assertEquals(pluto, otherPluto, "Planeten met dezelfde naam moeten gelijk zijn");
}

@Test
void testSortedOnDiscovered() {
    Planet[] expected = {uranus, pluto, wasp, kepler, proxima};
    assertArrayEquals(expected, planets.sortedBy(Planet::getDiscovered).toArray());
}
```

`otherPluto` heeft bewust andere waarden voor alles behalve de naam. Zo bewijs je dat `equals` alleen naar de naam kijkt.

### Loggen in een setter

```java
private static final Logger logger = Logger.getLogger(Planet.class.getName());

public void setMoons(int moons) {
    if (moons < 0) {
        logger.severe("Aantal manen " + moons + " is negatief voor " + name);
        return;
    }
    this.moons = moons;
}
```

- `static final`: één logger per klasse is genoeg.
- De `return` is nodig. Zonder exception loopt de methode anders door en krijgt het attribuut toch de foute waarde.
- Gevolg: het object bestaat nu wel, maar met `null` of 0. Daarom vangt `toString` een `null`-datum op en gebruikt `equals` hier `Objects.equals`. Met een exception had je dat probleem niet.

### Configuratie laden

```java
try (InputStream inputStream = Demo_5.class.getResourceAsStream("logging.properties")) {
    LogManager.getLogManager().readConfiguration(inputStream);
}
```

Zonder `/` vooraan zoekt `getResourceAsStream` in de package van `Demo_5`. Daarom staat het bestand in `resources/be/kdg/`. Staat het rechtstreeks in `resources`, schrijf dan `"/logging.properties"`. De verkeerde combinatie geeft `null`.

### De formatter

```java
public class SmallLogFormatter extends Formatter {
    @Override
    public String format(LogRecord record) {
        LocalDateTime ldt = LocalDateTime.ofInstant(record.getInstant(), ZoneId.systemDefault());
        String message = MessageFormat.format(record.getMessage(), record.getParameters());
        return String.format("%s %s Level: %s melding: \"%s\"%n",
                ldt.toLocalDate(), ldt.toLocalTime(), record.getLevel(), message);
    }
}
```

- `format` is de enige abstracte methode van `Formatter`.
- `MessageFormat` vult `{0}` en `{1}` in met de parameters van de logoproep.
- De `ConsoleHandler` gebruikt deze klasse via `java.util.logging.ConsoleHandler.formatter = be.kdg.planets.logging.SmallLogFormatter`.

## Dit kan je gevraagd worden

De oplossingen zijn uitgevoerd op een kopie van het voorbeeld.

**1. Test dat een ongeldige waarde de oude waarde niet overschrijft, en controleer de melding.**

```java
@Test
void testIllegalMoons() {
    IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
            () -> pluto.setMoons(-1));
    assertTrue(e.getMessage().contains("-1"), "De melding moet de foute waarde bevatten");
    assertEquals(5, pluto.getMoons(), "Het aantal manen mag niet gewijzigd zijn");
}
```

**2. Schrijf een test voor `search`.**

```java
@Test
void testSearch() {
    assertSame(pluto, planets.search("Pluto"));
    assertNull(planets.search("Vulcan"));
}
```

**3. Log een `WARNING` als iemand een dubbel object toevoegt.**

```java
public boolean add(Planet planet) {
    boolean added = planetSet.add(planet);
    if (added) {
        logger.finer("Planeet toegevoegd: " + planet.getName());
    } else {
        logger.warning("Planeet bestaat al: " + planet.getName());
    }
    return added;
}
```

Deze melding verschijnt ook op de console, want `WARNING` ligt boven `INFO`.

**4. Toon de `FINER`-berichten ook op de console.** Alleen de configuratie wijzigt: `java.util.logging.ConsoleHandler.level = FINER`. De logger zelf staat al op `FINER`.

**5. Zet de naam van de logger in elke regel.** Voeg `record.getLoggerName()` toe aan de `String.format` van de formatter.

## Typische fouten

- `return` vergeten na het loggen.
- Een apostrof in een logbericht. `MessageFormat` ziet die als aanhalingsteken: `Pluto's` wordt `Plutos`, en een `{0}` na de apostrof wordt niet ingevuld.
- Uitvoeren met de verkeerde werkmap. Het pad `log/...` is relatief: Gradle start in de modulemap, IntelliJ standaard in de projectmap. Bestaat de map `log` daar niet, dan kan het logbestand niet aangemaakt worden.
- In een test op de volgorde van andere tests rekenen.

## Afwijkingen in het voorbeeld

- Bij een ongeldige naam kan de melding de naam van het object niet tonen, want die is er nog niet.
- Niet alles is bestand tegen `null`: `search` en `remove` geven een `NullPointerException` als er een planeet zonder naam in de set zit.
- `SmallLogFormatter` negeert een meegegeven exception. Je kan ze ophalen met `record.getThrown()`.

## Onthoud

- Exception: de aanroeper moet reageren. Log: het programma gaat door met een onvolledig object.
- Resource met `/`: vanaf de root. Zonder `/`: vanaf de package.
- Bestand op `FINER`, console op `INFO`: twee handlers, twee levels.
