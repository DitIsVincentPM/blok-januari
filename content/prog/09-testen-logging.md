---
title: JUnit en logging
group: Module 5: Testen en logging
basis: cursus
---
## In het kort

- Een unittest controleert automatisch of een methode bij bepaalde invoer de verwachte uitvoer geeft. Je kan hem na elke wijziging opnieuw uitvoeren (regressietest).
- JUnit vindt methoden met `@Test`. Een assertion die niet klopt, laat de test falen.
- Logging schrijft weg wat je programma doet. Met een configuratiebestand kies je hoeveel, waarheen en in welk formaat, zonder de code te wijzigen.

## Levenscyclus van een test

| Annotation | Wanneer |
|---|---|
| `@Test` | een test; de volgorde ligt niet vast |
| `@BeforeEach`, `@AfterEach` | voor en na elke test |
| `@BeforeAll`, `@AfterAll` | één keer per testklasse, methode moet `static` zijn |
| `@Disabled` | test tijdelijk overslaan (de slide schrijft `@Disable`) |

`@BeforeEach` geeft elke test verse objecten. Zo kan de ene test de andere niet beïnvloeden.

Testklassen staan in `src/test/java`, in dezelfde package als de klasse die ze testen. Zo kunnen ze ook aan package-private onderdelen. In `build.gradle` heb je de JUnit-dependencies en `test { useJUnitPlatform() }` nodig.

## Assertions

```java
assertEquals(60, resultaat, "som van 10 en 50 moet 60 zijn");   // verwacht, werkelijk, melding
assertEquals(0.3, 0.1 + 0.2, 1e-9);                             // delta: toegelaten afwijking
assertTrue(planets.add(eris));
assertNull(planets.search("Vulcan"));
assertArrayEquals(verwacht, lijst.toArray());

IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
        () -> pluto.setMoons(-1));                              // geeft de exception terug
assertDoesNotThrow(() -> pluto.setMoons(3));

assertAll(                                                      // voert alles uit, meldt alle fouten samen
        () -> assertEquals(2, numbers.get(0)),
        () -> assertEquals(3, numbers.get(1)));
```

- `assertEquals` gebruikt `equals`; `assertSame` controleert of het hetzelfde object is.
- Doubles vergelijk je met een delta, want `0.1 + 0.2` is niet exact `0.3`.
- `assertThrows` krijgt een lambda. Zou je de methode rechtstreeks oproepen, dan vliegt de exception al weg voor `assertThrows` begint.

## Logging met java.util.logging

```java
private static final Logger logger = Logger.getLogger(Planet.class.getName());

logger.severe("Massa is negatief");
logger.log(Level.INFO, "{0} heeft {1} manen", new Object[]{"Pluto", 5});
logger.fine(() -> "dure tekst " + berekening());   // Supplier: alleen uitgevoerd als FINE actief is
```

Niveaus van ernstig naar detail: `SEVERE`, `WARNING`, `INFO`, `CONFIG`, `FINE`, `FINER`, `FINEST`. In de configuratie bestaan ook `ALL` en `OFF`.

```mermaid
flowchart LR
  A[code] --> B[Logger met level]
  B --> C[ConsoleHandler met level]
  B --> D[FileHandler met level]
  C --> E[Formatter] --> F[console]
  D --> G[Formatter] --> H[bestand]
```

Een bericht moet **twee keer** door een filter: eerst het level van de logger, dan dat van elke handler. Voor `FINER` in een bestand moeten dus beide op `FINER` of lager staan.

```properties
handlers = java.util.logging.FileHandler, java.util.logging.ConsoleHandler
.level = INFO
be.kdg.level = FINER
java.util.logging.FileHandler.level = FINER
java.util.logging.FileHandler.pattern = log/planets%g.log
java.util.logging.FileHandler.limit = 10240
java.util.logging.FileHandler.count = 4
```

- `.level` geldt voor alles, `be.kdg.level` voor alle loggers met een naam die met `be.kdg` begint. De meest precieze regel wint. Daarom geef je een logger de volledige klassenaam.
- `%g` is het volgnummer van het bestand. `limit` is het maximum in bytes, `count` het aantal bestanden.
- Standaard gebruikt de `ConsoleHandler` een `SimpleFormatter` en de `FileHandler` een `XMLFormatter`.

Het bestand laden kan met de opstartoptie `-Djava.util.logging.config.file=...` of in code met `LogManager.getLogManager().readConfiguration(inputStream)`.

## Valkuilen

- `assertEquals(werkelijk, verwacht)` omwisselen: de test werkt, maar de foutmelding is misleidend.
- `assertTimeout` wacht tot de code klaar is. Bij een oneindige lus eindigt de test dus nooit. `assertTimeoutPreemptively` breekt wel af.
- Alleen het level van de logger verlagen en vergeten dat de `ConsoleHandler` standaard op `INFO` staat.

## Onthoud

- `@BeforeEach` maakt tests onafhankelijk.
- Verwachte waarde eerst, melding laatst, delta bij doubles.
- Level van de logger én level van de handler.
