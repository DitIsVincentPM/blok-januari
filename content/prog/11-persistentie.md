---
title: Serialization, JDBC en DAO
group: Module 6: Persistentie
basis: cursus
---
## In het kort

- Persistentie betekent dat gegevens blijven bestaan nadat het programma stopt.
- Serialization schrijft een volledig object als bytes naar een bestand.
- JDBC is de Java-API om met SQL met een relationele databank te praten.
- Een DAO (Data Access Object) bundelt alle databankcode in één laag, los van de rest.

## Serialization

```java
public class Planet implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;
    private String name;
    private transient int moons;      // wordt niet opgeslagen
}

try (ObjectOutputStream out = new ObjectOutputStream(new FileOutputStream("db/planets.ser"))) {
    out.writeObject(planets);
}
try (ObjectInputStream in = new ObjectInputStream(new FileInputStream("db/planets.ser"))) {
    Planets planets = (Planets) in.readObject();   // IOException, ClassNotFoundException
}
```

- `Serializable` is een lege interface: ze markeert alleen dat het mag. Alle attributen moeten ook serializable zijn, anders volgt een `NotSerializableException`.
- `transient` attributen krijgen na het inlezen hun standaardwaarde: `null`, 0 of `false`. `static` attributen worden niet opgeslagen.
- `serialVersionUID` is het versienummer van de klasse. Klopt het niet bij het inlezen, dan krijg je een `InvalidClassException`. Declareer het zelf, anders berekent Java het uit de klasse en breekt elke kleine wijziging je oude bestanden.
- Nadelen: alleen leesbaar in Java, gevoelig voor wijzigingen, en je leest altijd alles in.

## JDBC in vijf stappen

```java
String sql = "SELECT * FROM planettable WHERE name = ?";
try (Connection connection = DriverManager.getConnection("jdbc:hsqldb:file:db/demo", "sa", "");  // 1
     PreparedStatement statement = connection.prepareStatement(sql)) {                           // 2
    statement.setString(1, "Pluto");
    try (ResultSet resultSet = statement.executeQuery()) {                                       // 3
        while (resultSet.next()) {                                                               // 4
            System.out.println(resultSet.getString("name"));
        }
    }
} catch (SQLException e) {
    System.err.println(e.getMessage());
}                                                                                                // 5: automatisch gesloten
```

- `executeQuery` is voor `SELECT` en geeft een `ResultSet`.
- `executeUpdate` is voor `INSERT`, `UPDATE` en `DELETE` en geeft het aantal gewijzigde rijen.
- `execute` kan alles, bijvoorbeeld `CREATE TABLE`.
- `resultSet.next()` moet je ook voor de eerste rij oproepen: de cursor staat bij het begin ervoor.
- De driver (hier HSQLDB) is een dependency in `build.gradle`.

## Waarom PreparedStatement

- Geen gepruts met aanhalingstekens: je vult `?` in met `setString`, `setInt`, `setDate`. De nummering begint bij **1**.
- Veilig tegen SQL-injectie: de invoer wordt als waarde behandeld, nooit als SQL.
- Sneller bij herhaling, want de databank compileert de query vooraf.

## Types omzetten

| Java | Naar SQL | Terug |
|---|---|---|
| `LocalDate` | `Date.valueOf(datum)` (java.sql.Date) | `resultSet.getDate("x").toLocalDate()` |
| enum | `type.name()` in een `VARCHAR` | `PlanetType.valueOf(tekst)` |

Een enum kan ook als `ordinal()` in een `INTEGER`. Dan mag je de constanten later niet meer herschikken.

## Primary key

`id INTEGER IDENTITY` laat HSQLDB zelf nummeren, vanaf 0. Bij een `INSERT` geef je `NULL` mee. Wil je de nieuwe sleutel kennen, vraag dan `Statement.RETURN_GENERATED_KEYS` en lees `getGeneratedKeys()`.

## Het DAO-pattern

```mermaid
flowchart LR
  B[Business object] --> D[PlanetDao]
  D --> S[databank]
  B --- T[Planet als transfer object]
  T --- D
```

De rest van het programma kent alleen de interface en werkt met `Planet`-objecten. Verander je van databank, dan wijzig je alleen de DAO. Vuistregel: één DAO per tabel. De basisbewerkingen heten CRUD: create, retrieve, update, delete.

## Valkuilen

- Een databankbestand (`jdbc:hsqldb:file:`) laat maar één verbinding tegelijk toe. Staat IntelliJ nog verbonden via het Database-venster, dan mislukt je programma.
- `java.util.Date` importeren in plaats van `java.sql.Date`.
- `WHERE` vergeten bij `UPDATE` of `DELETE`: dan raak je alle rijen.

## Onthoud

- `transient` wordt niet opgeslagen; `serialVersionUID` is de versie.
- `executeQuery` leest, `executeUpdate` wijzigt.
- SQL hoort alleen in de DAO.
