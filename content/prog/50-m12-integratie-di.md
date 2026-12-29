---
title: Lagen, MVP en dependency injection
group: Module 12: Integratie en DI
basis: cursus
---
## In het kort
- Een applicatie splits je in drie lagen: **view**, **service** en **database**. Elke laag praat enkel met de laag eronder.
- In de view-laag gebruik je **MVP**: de view toont, de presenter reageert, de service is het model.
- **Dependency injection**: een klasse maakt haar afhankelijkheden niet zelf met `new`, maar krijgt ze binnen, met een **interface** als type.
- Dat geeft losse koppeling, en je kan een laag testen met een dummy.

## De lagen
```mermaid
flowchart LR
  subgraph view
    V[StudentsView]
    P[StudentsPresenter]
  end
  subgraph service
    S[StudentsService]
  end
  subgraph database
    D[StudentDAO]
    DS[DataSource]
  end
  P --> V
  P --> S
  S --> D
  D --> DS
```

| Laag | Doet | Doet niet |
|---|---|---|
| View (UI) | tonen, invoer opvangen, foutmelding in een `Alert` | SQL, bedrijfsregels |
| Service (business) | regels controleren, bv. minimumlengte van een paswoord | SQL, JavaFX |
| Database (DAO) | SQL, omzetten tussen rij en object | regels, schermen |

De objecten die tussen de lagen reizen (`Student`, `User`) zijn eenvoudige POJO's, liefst immutable.

## MVP
- **View** (`extends BorderPane`): maakt de componenten en geeft ze via **package-private getters** aan de presenter. Geen logica.
- **Presenter**: krijgt view en service via de constructor, koppelt de event handlers en vult de tabel.
- **Model**: de service.

De view kent de presenter niet. View en presenter zitten in dezelfde package, vandaar package-private.

## Singleton
Eén connectie voor de hele applicatie:
```java
public class DataSource {
    private static DataSource instance;            // de enige instantie
    private DataSource() { /* connectie maken */ } // niemand anders kan new doen

    public static DataSource getInstance() {
        if (instance == null) {                    // lazy: pas bij het eerste gebruik
            instance = new DataSource();
        }
        return instance;
    }
}
```
Dit is niet thread-safe: twee threads kunnen tegelijk `null` zien. `synchronized` op `getInstance` lost dat op.

## Exceptions door de lagen
De DAO vangt de `SQLException`, **logt** ze (warning), **verpakt** ze in een eigen unchecked exception en gooit die door. Zo weten service en view niets van SQL. De presenter vangt de eigen exception en toont een `Alert`. Geef de oorzaak mee (`new StudentException(e)`), anders ben je de stack trace kwijt.

## Dependency injection
**Zonder:**
```java
public class UserService {
    private UserDAO userDAO;
    public UserService() { this.userDAO = new UserDAO(); }   // vaste koppeling
}
```
Een unittest van `UserService` raakt nu altijd de echte databank. Faalt de test, dan weet je niet welke van de twee fout zit.

**Met, in twee stappen:**
1. Maak van `UserDAO` een interface, met `HSQLUserDAO` als implementatie.
2. Geef de interface mee aan de constructor.
```java
public class UserServiceImpl implements UserService {
    private final UserDAO userDAO;
    public UserServiceImpl(UserDAO userDAO) { this.userDAO = userDAO; }
}
```
```mermaid
classDiagram
  class UserService {
    <<interface>>
  }
  class UserDAO {
    <<interface>>
  }
  UserService <|.. UserServiceImpl
  UserServiceImpl --> UserDAO
  UserDAO <|.. HSQLUserDAO
  UserDAO <|.. DummyUserDAO
```
Injecteren kan via de constructor of via een setter. De code die alles aanmaakt en in elkaar steekt heet **glue-code** en staat in `Main`. Frameworks zoals Spring kunnen dat van je overnemen.

## Valkuilen
- Een interface maken maar binnenin toch `new HSQLUserDAO()` schrijven. Dat is geen injectie.
- In het voorbeeldproject v2 maakt `LoginPresenter` zelf nog een `HSQLStudentDAO` en een service. Dat is dus een plek waar het principe niet doorgetrokken is.
- `TableColumn<String, Student>` in de slides staat omgekeerd: eerst het type van de rij, dan dat van de cel, dus `TableColumn<Student, String>`. Het werkt daar enkel omdat de `TableView` zonder generics gedeclareerd is.

## Onthoud
- View, service, database: van boven naar onder.
- DI = interface als type + van buitenaf meegeven.
- DAO: catch, log, wrap, throw. Presenter: catch, Alert.
