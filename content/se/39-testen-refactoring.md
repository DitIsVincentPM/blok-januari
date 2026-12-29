---
title: Testen, TDD en refactoring
group: M11 Code, testen en refactoring
basis: oefeningen
---
## In het kort
- **Unittest**: één klasse, los van de rest. Snel, veel van maken.
- **Integratietest**: meerdere echte onderdelen samen, bijvoorbeeld service en repository in Spring.
- **Acceptatietest**: doet het systeem wat de klant vroeg? Geschreven in klantentaal (Cucumber, volgende les).
- **Test doubles** vervangen echte afhankelijkheden, zodat je één klasse kan isoleren.
- **TDD**: eerst een falende test (red), dan de eenvoudigste code (green), dan opkuisen (refactor).
- **Refactoring**: de structuur verbeteren zonder het gedrag te veranderen, met tests als vangnet.

De voorbeelden komen uit de cinema-demo en de webshop-oefening. De slides waren niet beschikbaar.

## Testniveaus
```mermaid
flowchart TB
A["Acceptatietests: weinig, traag, in klantentaal"] --- I["Integratietests: enkele, met echte onderdelen samen"]
I --- U["Unittests: veel, snel, een klasse"]
```

| | Unit | Integratie | Acceptatie |
|---|---|---|---|
| Test | één klasse | samenwerking tussen klassen | een user story |
| Afhankelijkheden | vervangen door doubles | echt | zoveel mogelijk echt |
| Hulpmiddel | JUnit | JUnit + `@SpringBootTest` | Cucumber |
| Gaat stuk, dan weet je | exact waar | dat de koppeling fout zit | welke eis niet voldaan is |
| Snelheid | milliseconden | seconden | seconden of meer |

Waarom een piramide? Een unittest is goedkoop en wijst de fout aan. Met enkel acceptatietests weet je dat iets stuk is, maar niet wat. Met enkel unittests weet je niet of alles samen werkt.

**Regressietest**: tests die je opnieuw laat lopen om te zien of iets dat werkte, nog werkt. Elke bewaarde test wordt dat vanzelf.

## Een unittest met JUnit
De cinema: 0 tot en met 11 jaar 7 euro, 12 tot en met 64 jaar 12 euro, 65 tot en met 120 jaar 8 euro, daarbuiten een exception.

```java
public class TicketPriceCalculator {
  public int priceFor(int age) {
    if (age < 0 || age > 120) throw new IllegalArgumentException("Age must be between 0 and 120");
    if (age < 12) return 700;
    if (age >= 65) return 800;
    return 1200;
  }
}

class TicketPriceCalculatorTest {
  private TicketPriceCalculator calculator;

  @BeforeEach
  void setUp() { calculator = new TicketPriceCalculator(); }   // vers voor elke test

  @Test
  @DisplayName("GIVEN a child of 11 WHEN calculating price THEN charge 700 cents")
  void childPrice() {
    int age = 11;                          // Given
    int result = calculator.priceFor(age); // When
    assertEquals(700, result);             // Then
  }

  @ParameterizedTest
  @CsvSource({"0,700", "11,700", "12,1200", "64,1200", "65,800", "120,800"})
  void ageBoundaries(int age, int expected) {
    assertEquals(expected, calculator.priceFor(age));
  }

  @Test
  void invalidAge() {
    assertThrows(IllegalArgumentException.class, () -> calculator.priceFor(-1));
    assertThrows(IllegalArgumentException.class, () -> calculator.priceFor(121));
  }
}
```

- **Given / When / Then** (ook: Arrange / Act / Assert): klaarzetten, uitvoeren, controleren.
- `@BeforeEach` loopt voor elke test, `@AfterEach` erna, `@BeforeAll` één keer (statisch).
- `assertEquals(verwacht, werkelijk)`: verwacht staat eerst.
- AssertJ, ook in de cursus: `assertThat(result).isEqualTo(700)`.

**Welke gevallen kies je?**
1. **Equivalentieklassen**: groepen die hetzelfde behandeld worden (kind, volwassene, senior, ongeldig). Minstens één per groep.
2. **Grenswaarden**: fouten zitten op de rand (`<` of `<=`). Test net onder en op de grens: 11 en 12, 64 en 65, 0 en -1, 120 en 121.

Een goede test is **onafhankelijk** (volgorde maakt niet uit), **herhaalbaar** (geen echte klok of netwerk), controleert **één gedrag** en heeft een naam die zegt wat er mis is als hij faalt.

## Test doubles
Een **test double** is een stand-in voor een echte afhankelijkheid.

| Soort | Doet | Voorbeeld |
|---|---|---|
| **Dummy** | wordt meegegeven maar niet gebruikt | een lege logger |
| **Stub** | geeft vaste antwoorden | `age -> 500` als prijs |
| **Fake** | werkt echt, maar vereenvoudigd | repository met een lijst |
| **Spy** | onthoudt wat er opgeroepen werd | `payments::add` |
| **Mock** | heeft vooraf ingestelde verwachtingen en controleert de oproepen | Mockito `verify(...)` |

In de cursuscode worden de doubles met de hand geschreven, zonder Mockito:

```java
public interface TicketPricing { int priceFor(int age); }
public record Booking(UUID id, List<Integer> ages, int totalCents) {}
public interface BookingRepository {
  void save(Booking booking);
  Optional<Booking> findById(UUID id);
}
public class BookingService {
  private final TicketPricing pricing;
  private final BookingRepository repository;
  public BookingService(TicketPricing pricing, BookingRepository repository) {
    this.pricing = pricing;
    this.repository = repository;
  }
  public Booking reserve(List<Integer> ages) {
    if (ages.isEmpty()) throw new IllegalArgumentException("At least one guest is required");
    int total = ages.stream().mapToInt(pricing::priceFor).sum();
    Booking booking = new Booking(UUID.randomUUID(), ages, total);
    repository.save(booking);
    return booking;
  }
}

class BookingServiceTest {
  private final List<Booking> saved = new ArrayList<>();
  private BookingService service;

  @BeforeEach
  void setUp() {
    BookingRepository fake = new BookingRepository() {
      public void save(Booking booking) { saved.add(booking); }
      public Optional<Booking> findById(UUID id) {
        return saved.stream().filter(b -> b.id().equals(id)).findFirst();
      }
    };
    service = new BookingService(age -> 500, fake);   // stub: altijd 5 euro
  }

  @Test
  void addsPricesAndSavesBooking() {
    Booking booking = service.reserve(List.of(10, 30));
    assertEquals(1000, booking.totalCents());
    assertEquals(List.of(booking), saved);
  }

  @Test
  void emptyBookingIsRejected() {
    assertThrows(IllegalArgumentException.class, () -> service.reserve(List.of()));
    assertTrue(saved.isEmpty());                      // ook: niets bewaard
  }
}
```
De stub maakt de test onafhankelijk van de echte prijzen. Wijzigt een ticketprijs, dan faalt enkel de test van de prijsberekening. Dit kan enkel omdat de service zijn afhankelijkheden via de **constructor** krijgt.

**Extra: Mockito** doet hetzelfde met minder code. Het staat niet in de cursuscode: `when(pricing.priceFor(10)).thenReturn(500)` maakt een stub, `verify(repository).save(booking)` controleert een oproep.

## Integratietest met Spring
```java
@SpringBootTest
class CinemaIntegrationTest {
  @Autowired BookingService service;
  @Autowired BookingRepository repository;

  @Test
  void reservesAndStoresRealBooking() {
    var booking = service.reserve(List.of(10, 30, 65));
    assertThat(booking.totalCents()).isEqualTo(2700);        // 700 + 1200 + 800
    assertThat(repository.findById(booking.id())).contains(booking);
  }
}
```
`@SpringBootTest` start de container met de echte beans. Let op: de context wordt **hergebruikt** tussen tests, dus een singleton-repository houdt zijn gegevens. Kuis op, of gebruik `@DirtiesContext` (traag). Een profiel kies je met `@ActiveProfiles("demo")`.

## Test Driven Development
```mermaid
stateDiagram-v2
[*] --> Red
Red --> Green : eenvoudigste code die slaagt
Green --> Refactor : tests zijn groen
Refactor --> Red : volgende test
```
1. **Red**: schrijf een kleine test voor gedrag dat nog niet bestaat. Zie hem falen, om de juiste reden.
2. **Green**: schrijf net genoeg code.
3. **Refactor**: verbeter de structuur, tests blijven groen.

Waarom eerst zien falen? Een test die nooit rood was, kan een test zijn die niets controleert.

**Webshop-oefening:** een herhaalde bestelling met hetzelfde id mag niet nog eens betaald worden. Eerst de test (red):

```java
class DuplicateOrderTest {
  private final List<BigDecimal> payments = new ArrayList<>();
  private final OrderRepository repository = new InMemoryOrderRepository();
  private final OrderService service = new OrderService(payments::add, repository);

  @Test
  void retryWithSameIdIsRejectedWithoutSideEffects() {
    service.placeOrder(new Order(1, new BigDecimal("100.00")));

    assertThrows(DuplicateOrderException.class,
        () -> service.placeOrder(new Order(1, new BigDecimal("200.00"))));

    assertEquals(1, payments.size());               // niet opnieuw betaald
    assertEquals(1, repository.findAll().size());   // origineel intact
  }
  @Test
  void differentIdsAreAllowed() {
    service.placeOrder(new Order(1, new BigDecimal("50.00")));
    service.placeOrder(new Order(2, new BigDecimal("50.00")));
    assertEquals(2, payments.size());
  }
}
```

Dan de code (green), met de controle **vóór** de betaling, meteen in een eigen methode (refactor):

```java
public class OrderService {
  private final PaymentService payment;
  private final OrderRepository repository;
  public OrderService(PaymentService payment, OrderRepository repository) {
    this.payment = payment;
    this.repository = repository;
  }
  public void placeOrder(Order order) {
    rejectDuplicate(order);
    payment.pay(order.amount());
    repository.save(order);
  }
  private void rejectDuplicate(Order order) {
    if (repository.existsById(order.id())) {
      throw new DuplicateOrderException(order.id());
    }
  }
}
public class DuplicateOrderException extends IllegalStateException {
  public DuplicateOrderException(long id) { super("Order " + id + " already exists"); }
}
public record Order(long id, BigDecimal amount) {}
public interface PaymentService { void pay(BigDecimal amount); }
public interface OrderRepository {
  void save(Order order);
  List<Order> findAll();
  boolean existsById(long id);
}
public class InMemoryOrderRepository implements OrderRepository {
  private final List<Order> orders = new ArrayList<>();
  public void save(Order order) { orders.add(order); }
  public List<Order> findAll() { return List.copyOf(orders); }
  public boolean existsById(long id) { return orders.stream().anyMatch(o -> o.id() == id); }
}
```
De test controleert niet enkel de exception, maar ook de **neveneffecten**: geen tweede betaling, geen tweede opslag.

## Code smells en refactorings
Een **code smell** is een teken dat het ontwerp beter kan. De code werkt wel.

| Smell | Herken je aan | Refactoring |
|---|---|---|
| Long Method | veel regels, commentaar per blok | Extract Method |
| Duplicated Code | zelfde blok op meerdere plaatsen | Extract Method, gemeenschappelijke klasse |
| Large Class | veel attributen en taken | Extract Class |
| Long Parameter List | 5 of meer parameters | Introduce Parameter Object, Builder |
| Switch op type | zelfde `switch` op meerdere plaatsen | Replace Conditional with Polymorphism |
| Feature Envy | methode gebruikt vooral gegevens van een andere klasse | Move Method |
| Primitive Obsession | `double` voor geld, `String` voor rekeningnummer | value object (`Money`) |
| Magic Number | `0.21` midden in de code | Extract Constant |
| Onduidelijke naam | `calc2`, `tmp` | Rename |

**Voorbeeld.** Voor:

```java
public class Invoice {
  public double calc(double price, int qty, boolean vip) {
    double t = price * qty;
    if (vip) { t = t - t * 0.1; }
    t = t + t * 0.21;
    return t;
  }
}
```
Na Rename, Extract Constant en Extract Method:

```java
public class Invoice {
  private static final double VIP_DISCOUNT = 0.10;
  private static final double VAT = 0.21;

  public double totalWithVat(double price, int quantity, boolean vip) {
    return addVat(applyDiscount(price * quantity, vip));
  }
  private double applyDiscount(double amount, boolean vip) {
    return vip ? amount * (1 - VIP_DISCOUNT) : amount;
  }
  private double addVat(double amount) {
    return amount * (1 + VAT);
  }
}
```

**Regels bij refactoring:** eerst groene tests, kleine stappen, na elke stap testen, en nooit tegelijk nieuw gedrag toevoegen.

## Valkuilen
- Een `@SpringBootTest` een unittest noemen. Hij start de container en gebruikt echte beans.
- Enkel het gewone geval testen en de grenzen of fouten vergeten.
- Bij een verwachte exception niet controleren dat er niets bewaard of betaald is.
- `new BigDecimal("90")` en `new BigDecimal("90.00")` zijn niet `equals`: de schaal verschilt. Gebruik `compareTo` of AssertJ `isEqualByComparingTo`.
- Stub en mock verwisselen: een stub **levert** gegevens, een mock **controleert** oproepen.
- "Refactoring" noemen wat eigenlijk nieuw gedrag is.

## Zo pak je het aan
"Schrijf unittests voor deze methode."
1. Noteer de regels en verdeel de invoer in **groepen**.
2. Zoek de **grenzen** en neem de waarde op en net naast elke grens.
3. Voeg **ongeldige** invoer toe.
4. Welke afhankelijkheden heeft de klasse? Kies per stuk een stub, fake of spy.
5. Schrijf elke test als Given / When / Then met een sprekende naam.
6. Controleer resultaat **en** neveneffecten.

**Uitgewerkt.** Regel: "vanaf 100 euro 10% korting". Groepen: onder 100, vanaf 100. Grens: 99.99, 100.00, 100.01.

| Bedrag | Verwacht |
|---|---|
| 40.00 | 40.00 |
| 99.99 | 99.99 |
| 100.00 | 90.00 |
| 100.01 | 90.01 |

## Onthoud
- Unit = één klasse met doubles. Integratie = echte onderdelen samen. Acceptatie = de eis van de klant.
- Grenswaarden: op de grens en net ernaast.
- Stub levert, spy onthoudt, mock controleert, fake werkt vereenvoudigd.
- TDD: red, green, refactor.
- Refactoring verandert de structuur, nooit het gedrag.
