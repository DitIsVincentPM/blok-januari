---
title: Dependency Injection met Spring
group: M10 Dependency Injection
basis: cursus
---
## In het kort
- **Probleem:** een klasse die zelf `new ErrandQuest()` schrijft, zit vast aan die ene klasse.
- **Oplossing:** de klasse vraagt een `Mission` in haar constructor. Iemand anders beslist welke. Dat is **Dependency Injection** (DI).
- Die "iemand anders" is `main`, een eigen factory, of **Spring**.
- Een object dat Spring maakt en bijhoudt heet een **bean**. De **container** (`ApplicationContext`) bevat alle beans.
- Spring gokt nooit: vindt het nul of te veel kandidaten, dan start het niet.

Bron: de cursustekst "Spring Dependency Injection: uitleg en tutorial" en de oefening webshop-di.

## Stap 1: het probleem
```java
public class LadiesKnight implements Hero {
  private Mission quest;
  public LadiesKnight() {
    this.quest = new RescueDamselQuest();   // vast
  }
  public void adventure() { quest.accept(); }
}
```
Dit is **tight coupling** (sterke koppeling). Drie gevolgen:
- **wijzigen**: een andere quest betekent deze klasse openen;
- **testen**: je kan geen nep-quest meegeven;
- **hergebruik**: je hebt een aparte ridder per soort quest nodig.

## Stap 2: injectie via de constructor
```java
public interface Mission { void accept(); }
public interface Hero { void adventure(); }

public class ErrandQuest implements Mission {
  public void accept() { System.out.println("boodschappen doen"); }
}
public class HandyKnight implements Hero {
  private final Mission quest;
  public HandyKnight(Mission quest) {       // komt van buitenaf
    this.quest = quest;
  }
  public void adventure() { quest.accept(); }
}

class Main {
  public static void main(String[] args) {
    new HandyKnight(new ErrandQuest()).adventure();
    new HandyKnight(() -> System.out.println("test-quest")).adventure();
  }
}
```

```mermaid
classDiagram
class Hero {
  <<interface>>
  +adventure()
}
class Mission {
  <<interface>>
  +accept()
}
Hero <|.. HandyKnight
HandyKnight --> Mission : quest
Mission <|.. ErrandQuest
Mission <|.. RescueDamselQuest
Main ..> HandyKnight : maakt
Main ..> ErrandQuest : maakt
```

| Soort injectie | Oordeel |
|---|---|
| **Constructor** | voorkeur: attribuut kan `final`, het object is nooit half klaar, testen kan met gewone `new` |
| **Setter** | object kan even zonder afhankelijkheid bestaan |
| **Rechtstreeks op het attribuut** | moeilijk te testen, vermijden |

**Dependency Inversion** is het principe: hang af van de interface `Mission`. **Dependency Injection** is de techniek: geef het object mee.

## Stap 3: een eigen factory
Alle `new`'s verhuizen naar één plaats:

```java
public class MedievalFactory implements BeanFactory {   // eigen interface
  public Hero hero(String type) {
    return switch (type) {
      case "ladies" -> new LadiesKnight();
      case "handy"  -> new HandyKnight(new ErrandQuest());
      default       -> new HandyKnight(new RescueDamselQuest());
    };
  }
}
```
Beter, maar je onderhoudt hem zelf, de `switch` groeit en een tikfout in `"handy"` merk je pas tijdens de uitvoering.

## Stap 4: Spring met @Configuration en @Bean
**Inversion of Control (IoC)**: niet jouw code beslist wanneer objecten gemaakt worden, maar het framework. "Don't call us, we'll call you."

```java
@Configuration
public class HeroConfig {
  @Bean
  public Mission quest() { return new ErrandQuest(); }

  @Bean
  public Hero handy(Mission quest) {     // Spring geeft de quest-bean mee
    return new HandyKnight(quest);
  }
}
public interface Mission { }
public interface Hero { }
public class ErrandQuest implements Mission { }
public class HandyKnight implements Hero { public HandyKnight(Mission m) { } }
```
```java
ConfigurableApplicationContext context = SpringApplication.run(App.class, args);
context.getBean(Hero.class).adventure();
```

```mermaid
sequenceDiagram
participant M as main
participant S as Spring container
participant C as HeroConfig
M->>S: SpringApplication.run(App.class, args)
S->>C: quest()
C-->>S: errandQuest
S->>C: handy(errandQuest)
C-->>S: handyKnight
S-->>M: context
M->>S: getBean(Hero.class)
S-->>M: handyKnight
```
Spring ziet dat `handy` een `Mission` nodig heeft en roept daarom eerst `quest()` op. De bean heet zoals de **methode**: `quest`, `handy`.

## Stap 5: @Component en component scan
```java
@Component
public class ErrandQuest implements Mission {
  public void accept() { System.out.println("boodschappen doen"); }
}

@Component
public class HandyKnight implements Hero {
  private final Mission quest;
  public HandyKnight(Mission quest) { this.quest = quest; }   // @Autowired mag weg
  public void adventure() { quest.accept(); }
}

@Component
public class HeroConsoleRunner implements CommandLineRunner {  // loopt als Spring klaar is
  private final Hero hero;
  public HeroConsoleRunner(Hero hero) { this.hero = hero; }
  public void run(String... args) { hero.adventure(); }
}
public interface Mission { void accept(); }
public interface Hero { void adventure(); }
```
`@SpringBootApplication` scant zijn **eigen package en alles eronder**. Een klasse in een ander package wordt niet gevonden. De bean heet zoals de klasse met een kleine beginletter: `errandQuest`.

| | `@Bean` | `@Component` |
|---|---|---|
| Waar | op een methode in een `@Configuration`-klasse | op de klasse zelf |
| Wie schrijft `new` | jij | Spring |
| Voor | klassen uit een bibliotheek | je eigen klassen |

`@Service`, `@Repository` en `@Controller` zijn varianten van `@Component`. Ze tonen de **rol** in de lagenarchitectuur.

`@Autowired` heb je enkel nodig bij meerdere constructors of bij setter-injectie.

## Stap 6: meerdere kandidaten
Zijn er twee `Mission`-beans en vraagt een constructor er één, dan stopt Spring met *required a single bean, but 2 were found*. Keuzes:

| Middel | Beslissing | Gebruik |
|---|---|---|
| `@Qualifier("errandQuest")` bij de parameter | in de code, per plaats | beide beans zijn nodig |
| `@Primary` op één klasse | standaardkeuze | meestal dezelfde, soms een andere |
| `@Profile("demo")` op de klasse | bij het opstarten, hele app | test tegenover productie |
| `List<Mission>` als parameter | geen keuze: je krijgt ze allemaal | plug-ins, observers |

Een profiel zet je aan in `application.properties`: `spring.profiles.active=demo`. Is het profiel niet actief, dan bestaat de bean niet.

## Stap 7: waarden met @Value
```java
public ErrandQuest(@Value("${hero.errand.message:No mission available}") String message) {
  this.message = message;
}
```
Spring zoekt de sleutel in `application.properties`. Na `:` staat de **defaultwaarde**. Zonder sleutel én zonder default start Spring niet (*Could not resolve placeholder*). Tekst wordt omgezet naar `int` of `boolean` als de parameter dat vraagt.

## Scopes
- **singleton** (standaard): één object per container. Twee keer `getBean` geeft hetzelfde object (`==` is `true`).
- **prototype** (`@Scope("prototype")`): telkens een nieuw object.

Omdat een singleton gedeeld wordt, zet je er **geen gegevens van één gebruiker** in. Vandaar de stateless controllers en services.

Verschil met het Singleton-pattern: daar dwingt de **klasse** één object af met een private constructor. Bij Spring is de klasse gewoon en houdt de **container** er één bij.

## Testen dankzij DI
Je hebt Spring niet nodig om één klasse te testen. Geef een namaakobject mee:

```java
public interface PaymentService { void pay(double amount); }
public class OrderService {
  private final PaymentService payment;
  public OrderService(PaymentService payment) { this.payment = payment; }
  public void placeOrder(double amount) {
    payment.pay(amount >= 100 ? amount * 0.9 : amount);
  }
}

class OrderServiceTest {
  @Test
  void largeOrderGetsDiscount() {
    List<Double> payments = new ArrayList<>();
    OrderService service = new OrderService(payments::add);  // namaakbetaling

    service.placeOrder(200);

    assertEquals(List.of(180.0), payments);
  }
}
```
Een **stub** geeft vaste antwoorden. Een **mock** controleert of de juiste oproepen gebeurden. Meer daarover in de les over testen.

## Oefening: refactor de webshop
`OrderService` begint zo:

```java
public class OrderService {
  private final DiscountCalculator discountCalculator = new DiscountCalculator();
  private final CreditCardPayment payment = new CreditCardPayment();
  private final InMemoryOrderRepository repository = new InMemoryOrderRepository();
  private final EmailNotification notification = new EmailNotification();
  // placeOrder: korting, betalen, bewaren, melden
}
```

**Fase 1, interfaces en constructor.** Vier interfaces: `DiscountStrategy`, `PaymentService`, `OrderRepository`, `NotificationService`. De service krijgt ze alle vier via de constructor. `Order` blijft een gewoon domeinobject. PayPal toevoegen raakt de service niet meer.

```mermaid
classDiagram
class OrderService {
  +placeOrder(order)
  +countOrders() int
}
class DiscountStrategy {
  <<interface>>
}
class PaymentService {
  <<interface>>
}
class OrderRepository {
  <<interface>>
}
class NotificationService {
  <<interface>>
}
OrderService --> DiscountStrategy
OrderService --> PaymentService
OrderService --> OrderRepository
OrderService --> NotificationService
DiscountStrategy <|.. DiscountCalculator
PaymentService <|.. CreditCardPayment
PaymentService <|.. PayPalPayment
OrderRepository <|.. InMemoryOrderRepository
NotificationService <|.. EmailNotification
NotificationService <|.. ConsoleNotification
```

**Fase 2, static factory.** `PaymentFactory.create("paypal")` in `Application`. De afhankelijkheid van de concrete klassen is verplaatst van `Application` naar de factory, niet verdwenen.

**Fase 3, singleton.** Twee services met elk een eigen repository zien elk één bestelling. Met één gedeelde singleton-repository zien ze er allebei twee. Nadeel: de gegevens blijven staan tussen tests.

**Fase 4, `@Configuration`.** Een `@Bean`-methode per klasse. De handmatige singleton verdwijnt: Spring houdt zelf één repository bij.

**Fase 5, component scan.** De bean-methodes worden annotaties op de klassen, de demo gaat naar een `CommandLineRunner`.

**Fasen 6 en 7, kiezen en instellen:**

```java
@Service
public class OrderService {
  private final DiscountStrategy discount;
  private final PaymentService payment;
  private final OrderRepository repository;
  private final NotificationService notification;

  public OrderService(DiscountStrategy discount,
                      @Qualifier("creditCardPayment") PaymentService payment,
                      OrderRepository repository,
                      NotificationService notification) {
    this.discount = discount;
    this.payment = payment;
    this.repository = repository;
    this.notification = notification;
  }
  public void placeOrder(Order order) {
    BigDecimal total = discount.calculate(order);
    payment.pay(total);
    repository.save(order);
    notification.send(order, total);
  }
}

@Component
@Profile("demo")
public class ConsoleNotification implements NotificationService {
  public void send(Order order, BigDecimal total) { System.out.println("[Console] " + total); }
}
@Component
@Profile("email")
public class EmailNotification implements NotificationService {
  public void send(Order order, BigDecimal total) { System.out.println("[Email] " + total); }
}

@Component
public class DiscountCalculator implements DiscountStrategy {
  private final BigDecimal multiplier;
  public DiscountCalculator(@Value("${shop.discount.percentage:10}") int percentage) {
    multiplier = BigDecimal.ONE.subtract(BigDecimal.valueOf(percentage, 2));
  }
  public BigDecimal calculate(Order order) {
    BigDecimal total = order.amount();
    if (total.compareTo(new BigDecimal("100.00")) >= 0) {
      total = total.multiply(multiplier);
    }
    return total.setScale(2, RoundingMode.HALF_UP);
  }
}
public record Order(long id, String customerEmail, BigDecimal amount) {}
public interface DiscountStrategy { BigDecimal calculate(Order order); }
public interface PaymentService { void pay(BigDecimal amount); }
public interface OrderRepository { void save(Order order); }
public interface NotificationService { void send(Order order, BigDecimal total); }
```

## Valkuilen
- Een klasse in een package buiten dat van `@SpringBootApplication` zetten: *bean that could not be found*.
- `@Component` op een klasse én een `@Bean`-methode voor diezelfde klasse: twee kandidaten.
- Zelf `new OrderService(...)` schrijven in een Spring-toepassing. Dat object is geen bean en krijgt niets geïnjecteerd.
- Van domeinobjecten zoals `Order` een bean maken. Beans zijn de onderdelen die het werk doen, niet de gegevens.
- `@Qualifier` gebruiken om een naam te **geven**. Dat doe je met `@Component("naam")`; `@Qualifier` kiest.

## Zo pak je het aan
Een klasse met `new` omvormen:
1. Omcirkel elke `new` van een hulpobject (niet van gegevens of lijsten).
2. Maak per hulpobject een interface, genoemd naar de **taak** (`PaymentService`, niet `ICreditCard`).
3. Maak de attributen `private final` met het interfacetype.
4. Schrijf de constructor met alle interfaces als parameter.
5. Annoteer: `@Service`, `@Repository`, `@Component`.
6. Meer dan één implementatie? Kies `@Qualifier`, `@Primary` of `@Profile`.
7. Vaste waarden die kunnen wijzigen: `@Value` met default.

De webshop hierboven is dit stappenplan, volledig uitgewerkt.

## Onthoud
- Inversion = principe, Injection = techniek, IoC = het framework heeft de controle.
- Constructor-injectie met `final`. `@Autowired` mag weg bij één constructor.
- `@Bean`: jij schrijft `new`, voor bibliotheken. `@Component`: Spring schrijft `new`, voor eigen klassen.
- Te veel kandidaten: `@Qualifier` (per plaats), `@Primary` (standaard), `@Profile` (per omgeving), `List` (allemaal).
- Standaardscope is singleton: geen gebruikersdata in beans.
