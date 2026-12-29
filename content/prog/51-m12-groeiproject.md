---
title: Groeiproject: management system met DI
group: Module 12: Integratie en DI
basis: cursus
---
## In het kort
In `m10_dependency` bouw je een JavaFX-scherm dat jouw objecten uit de databank toont en waarmee je er een kan toevoegen. De nadruk ligt op drie lagen, MVP en dependency injection. De voorbeelden gebruiken `Boek`.

De databank-, service- en testfragmenten hieronder zijn uitgevoerd. De JavaFX-fragmenten niet, want JavaFX was hier niet beschikbaar.

## Checklist
**Voorbereiding**
- [ ] Module `m10_dependency` met packages `data`, `database`, `exceptions`, `model`, `service`, `view` en klasse `Main`
- [ ] DAO-interface, `XxxDbDao`, `Data` en basisklasse uit `m6_persistentie` (geen multiklasse)
- [ ] Dependencies voor JavaFX, HSQLDB en JUnit

**Database**
- [ ] `getAllXxx()` in interface en implementatie, met hergebruik van bestaande methoden
- [ ] `XxxException extends RuntimeException` met 5 constructors
- [ ] `createTable`: alleen aanmaken **en vullen uit `Data`** als de tabel nog niet bestaat
- [ ] `XxxDbDao` is een singleton
- [ ] Elke `catch`: loggen als warning, wrappen in `XxxException`, gooien. Info-logging waar het goed gaat

**Service**
- [ ] Interface `XxxService` en `XxxServiceImpl` met `getAllXxx` en `addXxx`
- [ ] De DAO komt binnen als interface

**View**
- [ ] `XxxView extends BorderPane` met `TableView` (3 kolommen: `String`, `LocalDate`, `double` of `int`), `TextField`s, `DatePicker`, Save-knop en package-private getters
- [ ] `XxxPresenter` krijgt view en service, behandelt Save, ververst de tabel, toont fouten in een `Alert`

**Main**
- [ ] `start` maakt dao, service, view en presenter, met interfaces als type, en toont de `Scene`

## De fragmenten uitgelegd
### DAO als singleton
```java
interface BoekDao {
    boolean insert(Boek boek);
    List<Boek> sortedOn(String query);
    List<Boek> getAllBoeken();
}

class BoekDbDao implements BoekDao {
    private static final Logger L = Logger.getLogger(BoekDbDao.class.getName());
    private static BoekDbDao instance;
    private final Connection connection;

    private BoekDbDao(String databasePath) {                 // private: niemand anders kan new doen
        try {
            connection = DriverManager.getConnection("jdbc:hsqldb:" + databasePath, "sa", "");
            createTable();
        } catch (SQLException e) {
            L.warning("Geen verbinding met de databank: " + e.getMessage());
            throw new BoekException("Geen verbinding met de databank", e);
        }
    }

    public static synchronized BoekDbDao getInstance(String databasePath) {
        if (instance == null) instance = new BoekDbDao(databasePath);   // lazy
        return instance;
    }

    private void createTable() throws SQLException {
        try (ResultSet tabellen = connection.getMetaData().getTables(null, null, "BOEKEN", null)) {
            if (tabellen.next()) {                           // bestaat al: data behouden
                L.info("Tabel BOEKEN bestaat al");
                return;
            }
        }
        try (Statement st = connection.createStatement()) {
            st.execute("CREATE TABLE BOEKEN (ID INTEGER IDENTITY, TITEL VARCHAR(100), "
                    + "VERSCHENEN DATE, PRIJS DOUBLE)");
        }
        Data.getData().forEach(this::insert);
        L.info("Tabel BOEKEN aangemaakt en gevuld met data");
    }

    @Override
    public List<Boek> getAllBoeken() {
        return sortedOn("SELECT * FROM BOEKEN ORDER BY TITEL");   // bestaande methode hergebruiken
    }

    @Override
    public boolean insert(Boek boek) {
        try (PreparedStatement ps =
                     connection.prepareStatement("INSERT INTO BOEKEN VALUES (NULL, ?, ?, ?)")) {
            ps.setString(1, boek.getTitel());
            ps.setDate(2, Date.valueOf(boek.getVerschenen()));
            ps.setDouble(3, boek.getPrijs());
            return ps.executeUpdate() == 1;
        } catch (SQLException e) {
            L.warning("Toevoegen mislukt: " + e.getMessage());
            throw new BoekException("Toevoegen mislukt", e);      // wrappen, oorzaak meegeven
        }
    }
    // sortedOn, close ...
}
```
- De `DROP TABLE` uit module 6 moet weg, anders verlies je bij elke start alles wat de gebruiker toevoegde.
- HSQLDB zet namen zonder aanhalingstekens om naar hoofdletters. Zoek in `getTables` dus op `"BOEKEN"`.
- `DatabaseMetaData.getTables` geeft een `ResultSet`. Is er een rij, dan bestaat de tabel.

### Service met injectie
```java
interface BoekenService {
    List<Boek> getAllBoeken();
    void addBoek(Boek boek);
}

class BoekenServiceImpl implements BoekenService {
    private final BoekDao boekDao;                      // interface als type

    public BoekenServiceImpl(BoekDao boekDao) {         // injectie via de constructor
        this.boekDao = boekDao;
    }

    @Override
    public List<Boek> getAllBoeken() { return boekDao.getAllBoeken(); }

    @Override
    public void addBoek(Boek boek) {
        if (boek.getTitel() == null || boek.getTitel().isBlank()) {
            throw new BoekException("Titel is verplicht");          // bedrijfsregel hoort hier
        }
        boekDao.insert(boek);
    }
}
```

### Testen met een dummy
```java
class BoekenServiceTest {
    private DummyBoekDao dao;
    private BoekenService service;

    static class DummyBoekDao implements BoekDao {
        final List<Boek> boeken = new ArrayList<>();
        @Override public boolean insert(Boek boek) { return boeken.add(boek); }
        @Override public List<Boek> getAllBoeken() { return boeken; }
        @Override public List<Boek> sortedOn(String query) { return boeken; }
    }

    @BeforeEach
    void setUp() {
        dao = new DummyBoekDao();
        service = new BoekenServiceImpl(dao);           // hier injecteren we de dummy
    }

    @Test
    void addBoekZonderTitelGooitException() {
        assertThrows(BoekException.class,
                () -> service.addBoek(new Boek(" ", LocalDate.of(2020, 1, 1), 10)));
        assertTrue(dao.boeken.isEmpty(), "Een ongeldig boek mag niet bij de dao komen");
    }
}
```
Een test is geen expliciete eis in deze opgave (JUnit staat wel bij de dependencies), maar hij toont meteen waarom je DI toepast: geen databank nodig.

### Presenter
```java
public class BoekenPresenter {
    private final BoekenView view;
    private final BoekenService service;

    public BoekenPresenter(BoekenView view, BoekenService service) {
        this.view = view;
        this.service = service;
        view.getBtnSave().setOnAction(event -> bewaar());
        laadBoeken();
    }

    private void bewaar() {
        try {
            double prijs = Double.parseDouble(view.getTfPrijs().getText());
            service.addBoek(new Boek(view.getTfTitel().getText(), view.getDpVerschenen().getValue(), prijs));
            laadBoeken();                                  // tabel verversen
        } catch (NumberFormatException e) {
            toonFout("Prijs is geen geldig getal");
        } catch (BoekException e) {
            toonFout(e.getMessage());
        }
    }

    private void laadBoeken() {
        try {
            view.getTvBoeken().setItems(FXCollections.observableList(service.getAllBoeken()));
        } catch (BoekException e) {
            toonFout(e.getMessage());
        }
    }

    private void toonFout(String boodschap) {
        new Alert(Alert.AlertType.ERROR, boodschap).showAndWait();
    }
}
```

### Glue-code in Main
```java
@Override
public void start(Stage primaryStage) {
    BoekDao dao = BoekDbDao.getInstance("file:database/boeken");
    BoekenService service = new BoekenServiceImpl(dao);
    BoekenView view = new BoekenView();
    new BoekenPresenter(view, service);
    primaryStage.setScene(new Scene(view));
    primaryStage.show();
}
```
Enkel hier staan de namen van de concrete klassen.

### Een kolom in de view
```java
TableColumn<Boek, String> kolomTitel = new TableColumn<>("Titel");
kolomTitel.setCellValueFactory(new PropertyValueFactory<>("titel"));   // zoekt getTitel()
```

## Dit kan je gevraagd worden
Oefenvragen op maat van de opgave, geen lijst van echte examenvragen.
1. **Voeg een kolom toe** aan de tabel, met een invoerveld.
2. **Voeg een Delete-knop toe** voor de geselecteerde rij. Loop door alle lagen.
3. **Voeg een bedrijfsregel toe**, bv. geen datum in de toekomst, en toon de fout.
4. **Vervang de databank** door een DAO die een lijst in het geheugen gebruikt. Hoeveel klassen wijzigen er?
5. **Schrijf een unittest** voor de service met een dummy.
6. **Voeg een filter toe**, bv. alles boven een bepaald getal.

## Typische fouten
- **Getal of datum niet ingevuld.** `Double.parseDouble("")` gooit een `NumberFormatException`, dat is geen `XxxException`. Een lege `DatePicker` geeft `null`, en `Date.valueOf(null)` gooit een `NullPointerException`. Controleer dat in presenter of service.
- **De oorzaak niet meegeven:** `throw new BoekException("fout")` zonder `e`.
- **`PropertyValueFactory("Titel")` of een getter met een andere naam.** De kolom blijft leeg.
- **`createTable` roept `insert` op voor `connection` gevuld is.** De volgorde in de constructor telt.
- **`BoekDbDao` als type in de service.** Dan is het geen losse koppeling.
- **SQL of `new XxxDbDao` in de presenter.** De presenter kent enkel de service.
- **Een aparte thread die de UI wijzigt.** De scene graph van JavaFX is niet thread-safe, dat mag enkel op de JavaFX Application Thread.

## Onthoud
- Nieuwe functie: DAO-interface, DbDao, service-interface, ServiceImpl, view, presenter.
- Concrete klassen staan enkel in `Main`.
- Vang ook ongeldige invoer op, niet enkel databankfouten.
