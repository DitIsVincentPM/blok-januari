---
title: Groeiproject 6
group: Module 6: Persistentie
basis: oefeningen
---
## In het kort

- `PlanetsSerializer` schrijft de hele multiklasse naar een bestand en leest ze terug.
- `PlanetDao` is de interface, `PlanetDbDao` de implementatie met HSQLDB.
- Er is geen `Demo_6`: je bewijst alles met JUnit-tests.

## Checklist uit de opgave

- Module `m6_persistentie` zonder application-plugin, met dependencies op JUnit en hsqldb, en een map `db` naast `src`.
- Beide klassen `Serializable` met `@Serial` en `serialVersionUID`, en een drietal `transient` attributen in de basisklasse.
- `persist/XxxSerializer` met een final `FILENAME` via de constructor. `serialize` en `deserialize` gooien hun exceptions door.
- `XxxSerializerTest`. De multiklasse heeft daarvoor `equals` en `hashCode` nodig.
- Attribuut `id` met getter, setter en een extra constructor. De oude constructor geeft -1 door.
- Interface `XxxDao`: `insert`, `delete`, `update`, `retrieve`, `sortedOn`.
- `XxxDbDao` met één `Connection` als private attribuut, geopend in de constructor.
- Elke `SQLException` loggen als `SEVERE`, met een eigen tekst en de oorspronkelijke melding.
- `close()` met null-controle. Private `createTable()` met eerst `DROP TABLE ... IF EXISTS`.
- `PreparedStatement` voor `insert` en `update`, elk statement sluiten, `update` zoekt op de PK, `delete("*")` wist alles.
- `sortedOnXxx`-methoden die `sortedOn` oproepen met `ORDER BY`.
- `XxxDbDaoTest`: `@BeforeAll`, `@AfterAll`, `@BeforeEach` (vullen), `@AfterEach` (leegmaken), en tests voor insert, retrieve en update, delete en sorteren.

## Codewandeling

### De id

```java
public Planet(String name, PlanetType type, /* ... */ double orbitalPeriod) {
    this(-1, name, type, /* ... */ orbitalPeriod);
}
```

-1 betekent: nog niet in de databank. HSQLDB nummert vanaf 0, dus -1 kan nooit een echte sleutel zijn.

### Verbinding en tabel

```java
public PlanetDbDao(String databasePath) {
    try {
        connection = DriverManager.getConnection(
                "jdbc:hsqldb:file:" + databasePath + ";shutdown=true", "sa", "");
        createTable();
    } catch (SQLException e) {
        logger.severe("Kan geen verbinding maken met de databank: " + e.getMessage());
    }
}
```

- Eén verbinding voor alle methoden: een verbinding openen is duur, en een databankbestand laat er maar één toe.
- `shutdown=true` sluit de databank netjes af zodra de laatste verbinding sluit.
- `createTable` gooit de tabel eerst weg. Elke start begint dus leeg. Dat is handig voor tests, maar niet voor een echte toepassing.

### insert

```java
String sql = "INSERT INTO planettable VALUES (NULL, ?, ?, ?, ?, ?, ?, ?)";
try (PreparedStatement statement = connection.prepareStatement(sql)) {
    statement.setString(1, planet.getName());
    statement.setString(2, planet.getType().name());
    statement.setDate(3, Date.valueOf(planet.getDiscovered()));
    // ... 4 tot 7
    return statement.executeUpdate() == 1;
} catch (SQLException e) {
    logger.severe("Probleem bij het toevoegen van " + planet.getName() + ": " + e.getMessage());
    return false;
}
```

- `NULL` op de plaats van de id: de databank kiest het nummer.
- try-with-resources sluit het statement altijd, ook bij een fout. De verbinding blijft open.
- `executeUpdate() == 1`: er moet precies één rij bijgekomen zijn.

### Van rij naar object

```java
private Planet toPlanet(ResultSet resultSet) throws SQLException {
    return new Planet(
            resultSet.getInt("id"),
            resultSet.getString("name"),
            PlanetType.valueOf(resultSet.getString("type")),
            resultSet.getDate("discovered").toLocalDate(),
            // ... de andere kolommen
            resultSet.getDouble("orbitalperiod"));
}
```

`retrieve` en `sortedOn` gebruiken allebei deze methode. De omzetting staat dus op één plaats. Dit is het omgekeerde van `insert`.

### De tests

`@BeforeAll` maakt de DAO één keer, `@BeforeEach` vult de tabel en `@AfterEach` maakt ze leeg. Elke test start dus met dezelfde 18 rijen. In `testRetrieveUpdate` wijzigt de naam: dat lukt omdat `update` op de `id` zoekt, niet op de naam.

## Dit kan je gevraagd worden

De oplossingen zijn uitgevoerd op een kopie van het voorbeeld, met HSQLDB.

**1. Zoek op id.** Kopieer `retrieve`, verander de query in `WHERE id = ?` en gebruik `statement.setInt(1, id)`.

**2. Geef alle planeten van een type, gesorteerd op naam.**

```java
public List<Planet> retrieveByType(PlanetType type) {
    List<Planet> planets = new ArrayList<>();
    try (PreparedStatement statement = connection.prepareStatement(
            "SELECT * FROM planettable WHERE type = ? ORDER BY name")) {
        statement.setString(1, type.name());
        try (ResultSet resultSet = statement.executeQuery()) {
            while (resultSet.next()) {
                planets.add(toPlanet(resultSet));
            }
        }
    } catch (SQLException e) {
        logger.severe("Probleem bij het zoeken op type " + type + ": " + e.getMessage());
    }
    return planets;
}
```

**3. Laat `insert` de nieuwe id in het object zetten.**

```java
try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
    // ... parameters invullen
    if (statement.executeUpdate() != 1) {
        return false;
    }
    try (ResultSet keys = statement.getGeneratedKeys()) {
        if (keys.next()) {
            planet.setId(keys.getInt(1));
        }
    }
    return true;
}
```

**4. Tel de rijen met SQL.**

```java
public int count() {
    try (Statement statement = connection.createStatement();
         ResultSet resultSet = statement.executeQuery("SELECT COUNT(*) FROM planettable")) {
        return resultSet.next() ? resultSet.getInt(1) : 0;
    } catch (SQLException e) {
        logger.severe("Probleem bij het tellen: " + e.getMessage());
        return 0;
    }
}
```

**5. Voeg een attribuut toe.** Loop deze plaatsen af: attribuut met getter en setter, beide constructors, `CREATE TABLE`, `insert` (extra `?`), `update` (extra kolom, en de index van `id` schuift op), `toPlanet` en `Data`.

## Typische fouten

- `update` op een object dat niet uit de databank komt. De id is -1, dus er wijzigt geen rij en je krijgt `false`.
- `getString` zonder eerst `resultSet.next()`.
- Een tekst die langer is dan de kolom. `VARCHAR(30)` met een langere naam geeft een `SQLException`, die hier gelogd wordt, en `insert` geeft `false`.
- Rekenen op een vaste id in een test. Na `delete("*")` telt de nummering verder: na 18 rijen krijgt de volgende rij id 18, niet 0.

## Afwijkingen in het voorbeeld

- `testDeserialize` slaagt, maar merkt niet dat de `transient` attributen weg zijn. `equals` vergelijkt alleen de naam. Na het inlezen is `starSystem` `null`.
- Mislukt de verbinding, dan blijft `connection` `null` en geeft elke volgende methode een `NullPointerException`.
- `sortedOn(String query)` voert elke tekst uit die je meegeeft. De opgave vraagt dit zo. Geef er dus nooit invoer van een gebruiker aan door.
- `delete("*")` geeft altijd `true`, ook als de tabel al leeg was.
- De comparators zijn `Serializable`. Dat is niet nodig: de `TreeSet` gebruikt de natuurlijke volgorde, geen comparator.

## Onthoud

- `insert` en `toPlanet` zijn elkaars spiegelbeeld.
- `update` werkt op de primary key.
- Statement en ResultSet sluiten na elke methode, de verbinding pas in `close()`.
