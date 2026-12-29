---
title: SOLID en compositie boven overerving
group: M06 SOLID
basis: oefeningen
---
## In het kort
- SOLID zijn vijf ontwerpprincipes met één doel: **een wijziging mag maar op één plaats pijn doen**.
- **S**ingle Responsibility: een klasse heeft één reden om te veranderen.
- **O**pen/Closed: nieuw gedrag toevoegen doe je met nieuwe klassen, niet door bestaande open te breken.
- **L**iskov Substitution: een subklasse moet overal bruikbaar zijn waar de superklasse verwacht wordt.
- **I**nterface Segregation: liever kleine interfaces dan één grote waarvan je de helft niet nodig hebt.
- **D**ependency Inversion: hang af van een interface, niet van een concrete klasse.

De voorbeelden met `UserAccount`, `Zoo`, `Rectangle` en `Phone` komen uit de voorbeeldcode van de cursus. De slides zelf waren niet beschikbaar, dus de uitleg errond is eigen vakkennis.

## Eerst twee woorden: koppeling en cohesie
**Koppeling** (coupling) is hoe sterk een klasse afhangt van andere klassen. Schrijf je in klasse A `new B()`, dan moet A mee veranderen als je B wilt vervangen. Je wilt **lage** koppeling.

**Cohesie** (cohesion) is hoe goed alles binnen één klasse bij elkaar hoort. Een klasse `Factuur` die ook e-mails verstuurt en een pdf opmaakt, heeft lage cohesie. Je wilt **hoge** cohesie.

SOLID is in de praktijk een lijst manieren om daar te geraken.

## S: Single Responsibility Principle
> Een klasse heeft maar één verantwoordelijkheid, en dus maar één reden om te veranderen.

**Overtreding.** `UserAccount` bewaart accountgegevens en beslist ook wie toegang krijgt:

```java
public class UserAccount {
  private String name;
  private String phone;
  private String email;

  public UserAccount(String name, String email, String phone) {
    this.name = name;
    this.email = email;
    this.phone = phone;
  }

  public void changePhone(String phone) {
    if (checkAccess()) {
      this.phone = phone;
    }
  }

  // hoort hier niet: dit is beveiliging
  public boolean checkAccess() {
    return email.endsWith("kdg.be");
  }
}
```

Twee redenen om te veranderen: (1) er komt een veld bij in het account, (2) de toegangsregels wijzigen. Die twee vragen komen van verschillende mensen, op verschillende momenten.

**Refactoring.** Verplaats de tweede verantwoordelijkheid naar een eigen klasse:

```java
public class UserAccount {
  private String phone;
  private final String email;
  private final SecurityService security;

  public UserAccount(String email, String phone, SecurityService security) {
    this.email = email;
    this.phone = phone;
    this.security = security;
  }

  public void changePhone(String phone) {
    if (security.checkAccess(this)) {
      this.phone = phone;
    }
  }

  public String getEmail() { return email; }
}

public class SecurityService {
  public boolean checkAccess(UserAccount account) {
    return account.getEmail().endsWith("kdg.be");
  }
}
```

```mermaid
classDiagram
class UserAccount {
  -String phone
  -String email
  +changePhone(phone)
}
class SecurityService {
  +checkAccess(account) boolean
}
UserAccount --> SecurityService : gebruikt
```

**Zo herken je het:** je hebt het woord "en" nodig om de klasse te beschrijven, of de klasse mengt domeinlogica met SQL, printen, mailen of beveiliging.

**Let op:** één verantwoordelijkheid is niet hetzelfde als één methode. Een klasse met tien methoden die allemaal over hetzelfde gaan, is prima.

## O: Open/Closed Principle
> Open voor uitbreiding, gesloten voor wijziging.

**Overtreding.** Een dier weet via een `switch` of het slaapt:

```java
public class Animal {
  private Species species;           // enum COW, BEAR

  public boolean sleeps() {
    ZooTime date = new ZooTime();
    return switch (species) {
      case COW  -> date.isNight();
      case BEAR -> date.isWinter();
    };
  }
}
```

Wil je een uil toevoegen, dan moet je de enum én deze werkende klasse openen. Staat er ergens anders ook zo'n `switch` (wat eet het dier?), dan moet je die ook vinden.

**Refactoring.** Maak van elk geval een klasse achter een gemeenschappelijk type. Polymorfisme vervangt de `switch`:

```java
public interface Animal {
  boolean sleeps(ZooTime time);
}

public class Cow implements Animal {
  public boolean sleeps(ZooTime time) { return time.isNight(); }
}

public class Bear implements Animal {
  public boolean sleeps(ZooTime time) { return time.isWinter(); }
}

// uitbreiding: enkel een nieuwe klasse, niets bestaands gewijzigd
public class Owl implements Animal {
  public boolean sleeps(ZooTime time) { return !time.isNight(); }
}

public interface ZooTime {
  boolean isNight();
  boolean isWinter();
}
```

```mermaid
classDiagram
class Animal {
  <<interface>>
  +sleeps(time) boolean
}
class Zoo
Zoo --> "*" Animal
Animal <|.. Cow
Animal <|.. Bear
Animal <|.. Owl
```

`Zoo` roept `a.sleeps(time)` aan en weet niet welk dier het is.

**Zo herken je het:** een `switch` of een reeks `if (type == ...)` over soorten, of `instanceof`-tests.

**Eerlijk blijven:** ergens moet nog altijd `new Owl()` staan. OCP zegt niet dat geen enkele regel verandert, wel dat de bestaande **logica** dicht blijft. En je past het toe op de as waar je echt variatie verwacht, niet overal.

## L: Liskov Substitution Principle
> Waar een object van de superklasse verwacht wordt, moet je een object van een subklasse kunnen geven zonder dat het programma fout gaat.

**Overtreding.** Wiskundig is een vierkant een rechthoek, dus dit lijkt logisch:

```java
public class Rectangle {
  private int width, height;
  public Rectangle(int width, int height) { this.width = width; this.height = height; }
  public void setWidth(int width)   { this.width = width; }
  public void setHeight(int height) { this.height = height; }
  public int getArea() { return width * height; }
}

public class Square extends Rectangle {
  public Square(int side) { super(side, side); }
  @Override public void setWidth(int width) {
    super.setWidth(width);
    super.setHeight(width);          // houdt het vierkant
  }
  @Override public void setHeight(int height) { setWidth(height); }
}

class LspDemo {
  public static void main(String[] args) {
    Rectangle r = new Square(4);
    r.setWidth(5);
    r.setHeight(10);
    System.out.println(r.getArea());   // je verwacht 50, je krijgt 100
  }
}
```

Wie met een `Rectangle` werkt, mag ervan uitgaan dat `setHeight` de breedte niet aanraakt. `Square` breekt die belofte (het **contract**). De code compileert, maar is fout.

**Refactoring.** Haal de foute "is een"-relatie weg. Beide zijn een vorm met een oppervlakte, meer hebben ze niet gemeen:

```java
public interface Shape {
  int getArea();
}
public record Rectangle(int width, int height) implements Shape {
  public int getArea() { return width * height; }
}
public record Square(int side) implements Shape {
  public int getArea() { return side * side; }
}
```

```mermaid
classDiagram
class Shape {
  <<interface>>
  +getArea() int
}
Shape <|.. Rectangle
Shape <|.. Square
```

Zonder setters kan er bovendien niets meer onverwacht veranderen.

**Zo herken je het:**
- een subklasse gooit `UnsupportedOperationException` of laat een methode leeg;
- een subklasse eist méér (strengere precondities) of belooft minder (zwakkere postcondities);
- code moet met `instanceof` nakijken welke subklasse het is.

## I: Interface Segregation Principle
> Dwing een klasse niet om af te hangen van methoden die ze niet gebruikt.

**Overtreding.** Eén brede interface voor elk toestel:

```java
public interface Machine {
  void print(String doc);
  void scan(String doc);
  void fax(String doc);
}

public class SimplePrinter implements Machine {
  public void print(String doc) { System.out.println(doc); }
  public void scan(String doc)  { throw new UnsupportedOperationException(); }
  public void fax(String doc)   { throw new UnsupportedOperationException(); }
}
```

**Refactoring.** Splits per rol. Een klasse implementeert wat ze echt kan:

```java
public interface Printer { void print(String doc); }
public interface Scanner { void scan(String doc); }

public class SimplePrinter implements Printer {
  public void print(String doc) { System.out.println(doc); }
}
public class AllInOne implements Printer, Scanner {
  public void print(String doc) { System.out.println(doc); }
  public void scan(String doc)  { System.out.println("scan " + doc); }
}
```

```mermaid
classDiagram
class Printer {
  <<interface>>
  +print(doc)
}
class Scanner {
  <<interface>>
  +scan(doc)
}
Printer <|.. SimplePrinter
Printer <|.. AllInOne
Scanner <|.. AllInOne
```

**Verschil met SRP:** SRP gaat over de klasse zelf (waarom verandert ze?), ISP over wat de **gebruiker** van een interface te zien krijgt. Een brede interface leidt vaak ook tot een LSP-fout, want iemand moet de overbodige methoden "invullen".

## D: Dependency Inversion Principle
> Hoogniveau-code hangt niet af van laagniveau-code. Beide hangen af van een abstractie.

Hoogniveau is wat je toepassing doet (een bestelling plaatsen). Laagniveau is hoe het technisch gebeurt (kredietkaart, mail, database).

**Overtreding:**

```java
public class OrderService {
  private final CreditCardPayment payment = new CreditCardPayment();

  public void placeOrder(Order order) {
    payment.pay(order.amount());
  }
}
```

**Refactoring:**

```java
public interface PaymentService { void pay(double amount); }

public class CreditCardPayment implements PaymentService {
  public void pay(double amount) { System.out.println("[Credit card] " + amount); }
}

public class OrderService {
  private final PaymentService payment;

  public OrderService(PaymentService payment) {   // van buitenaf gegeven
    this.payment = payment;
  }
  public void placeOrder(double amount) { payment.pay(amount); }
}
```

```mermaid
classDiagram
direction LR
class OrderService
class PaymentService {
  <<interface>>
  +pay(amount)
}
OrderService --> PaymentService
PaymentService <|.. CreditCardPayment
PaymentService <|.. PayPalPayment
```

Waarom "inversie"? Eerst wees de pijl van `OrderService` naar `CreditCardPayment`. Nu wijst de pijl van `CreditCardPayment` naar de interface die bij de service hoort. De afhankelijkheid is omgedraaid.

**DIP of DI?** Dependency **Inversion** is het principe (hang af van een interface). Dependency **Injection** is de techniek (geef het object mee via de constructor). Een interface als attribuuttype maar nog altijd `= new CreditCardPayment()` ernaast, is dus nog geen opgelost probleem.

## Compositie boven overerving
Overerving betekent "is een". Compositie betekent "heeft een": je bewaart een ander object en geeft werk eraan door (**delegatie**).

In het cursusvoorbeeld is een `Phone` een computer met een scherm. In de overervingsversie krijgt `Phone` zijn schermgedrag uit een `default`-methode in de interface `Display`. In de compositieversie **heeft** de telefoon een scherm:

```java
public interface Display {
  String display(String input);
}
public class LcdScreen implements Display {
  public String display(String input) { return "LCD " + input; }
}
public class OledScreen implements Display {
  public String display(String input) { return "OLED " + input; }
}
public class Phone implements Display {
  private Display screen;
  public Phone(Display screen) { this.screen = screen; }
  public void replaceScreen(Display screen) { this.screen = screen; }

  @Override
  public String display(String input) {
    return screen.display(input);      // delegatie
  }
}
```

```mermaid
classDiagram
class Display {
  <<interface>>
  +display(input) String
}
Display <|.. Phone
Display <|.. LcdScreen
Display <|.. OledScreen
Phone o-- "1" Display : screen
```

| | Overerving | Compositie |
|---|---|---|
| Relatie | is een | heeft een |
| Wisselen tijdens uitvoering | nee, de klasse ligt vast | ja, geef een ander object |
| Koppeling | sterk: subklasse kent de binnenkant van de superklasse | los: enkel de interface |
| Aantal bronnen | één superklasse in Java | zoveel objecten als je wilt |
| Kost | weinig code | je moet doorgeven (delegeren) |

Overerving blijft goed als het echt en blijvend een "is een" is en de subklasse het contract nakomt (Liskov). Wil je enkel code hergebruiken, neem compositie.

Het **aantal klassen** is ook een argument. Drie soorten telefoons maal drie schermen maal twee batterijen met overerving: 18 klassen. Met compositie: 3 + 3 + 2.

## Valkuilen
- Enkel de naam van een principe noteren. Zonder uitleg waarom de code het schendt en wat er misloopt bij een wijziging, is je antwoord onvolledig.
- DIP en DI door elkaar halen.
- OCP "oplossen" door de `switch` naar een andere klasse te verplaatsen. Hij is er dan nog altijd.
- Liskov uitleggen als "een subklasse moet alle methoden hebben". Dat dwingt de compiler al af. Het gaat over **gedrag**.
- Een interface tekenen met een volle lijn. Implementeren is een streepjeslijn met open driehoek, overerven een volle lijn met open driehoek.
- Voor alles een interface maken. `Order` als gewoon domeinobject heeft er geen nodig.

## Zo pak je het aan
Je krijgt code en de vraag "verbeter op basis van SOLID en motiveer".

1. **Zoek de geur.** `switch`/`if` op type (O), `new` van een hulpklasse (D), "en" in de beschrijving (S), lege of gooiende methoden (I en L).
2. **Bedenk een concrete wijziging.** "Wat als er een PayPal-betaling bij komt?" Welke bestaande klassen moet je openen?
3. **Benoem het principe** en zeg in één zin waarom het geschonden is.
4. **Teken** de nieuwe structuur: interface, implementaties, wie gebruikt wie.
5. **Schrijf** de code: interface, twee implementaties, de gebruiker met constructor.
6. **Controleer** met dezelfde wijziging uit stap 2: enkel nieuwe klassen? Dan ben je klaar.

**Uitgewerkt voorbeeld.** Gegeven:

```java
public class ReportService {
  public void export(String data, String type) {
    if (type.equals("pdf")) { System.out.println("PDF:" + data); }
    else if (type.equals("csv")) { System.out.println("CSV:" + data); }
  }
}
```

1. Geur: `if` op type. 2. Wijziging: "ook Excel" betekent deze methode openen. 3. OCP geschonden; bovendien kent de service alle formaten (SRP). 4 en 5:

```java
public interface Exporter { void export(String data); }
public class PdfExporter implements Exporter {
  public void export(String data) { System.out.println("PDF:" + data); }
}
public class CsvExporter implements Exporter {
  public void export(String data) { System.out.println("CSV:" + data); }
}
public class ReportService {
  private final Exporter exporter;
  public ReportService(Exporter exporter) { this.exporter = exporter; }
  public void export(String data) { exporter.export(data); }
}
```

6. Excel erbij is een klasse `ExcelExporter`. `ReportService` blijft dicht. Meteen ook DIP: de service kent enkel `Exporter`.

## Onthoud
- S: één reden om te veranderen. Signaal: "en".
- O: uitbreiden met een nieuwe klasse. Signaal: `switch` op type.
- L: subklasse houdt de beloftes van de superklasse. Signaal: `UnsupportedOperationException`, `Square extends Rectangle`.
- I: kleine interfaces per rol. Signaal: lege methoden.
- D: attribuut van het type interface, meegegeven via de constructor. Signaal: `new` in de klasse.
- Compositie = "heeft een" + delegatie, wisselbaar tijdens de uitvoering.
- Antwoordvorm: principe, waarom geschonden, gevolg bij een wijziging, oplossing.
