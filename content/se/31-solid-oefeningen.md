---
title: SOLID oefeningen 01 tot 05 uitgewerkt
group: M06 SOLID
basis: oefeningen
---
## In het kort
- Vijf cursusoefeningen, telkens met dezelfde redenering: geur vinden, principe noemen, motiveren, herwerken.
- Probeer elke opgave eerst zelf op papier. Lees dan pas de uitwerking.
- De uitwerkingen zijn eigen modeloplossingen. Er zijn andere goede oplossingen; de motivering telt.

## Oefening 01: UserAccount en andere security frameworks
**Opgave.** Er bestaan veel security frameworks. Pas het `UserAccount`-voorbeeld aan zodat je er andere kan integreren, met Open/Closed.

Na SRP hangt `UserAccount` af van de concrete klasse `SecurityService`. Een ander framework betekent dus nog altijd `UserAccount` wijzigen. Maak van de service een interface:

```java
public interface SecurityService {
  boolean checkAccess(User user);
}

public class KdgSecurity implements SecurityService {
  public boolean checkAccess(User user) { return user.email().endsWith("kdg.be"); }
}

// framework van een derde: eigen methodenamen, niet aanpasbaar
public class ExternalAuth {
  public int verify(String login) { return login.isBlank() ? 0 : 1; }
}

// vertaalt onze vraag naar het framework
public class ExternalAuthSecurity implements SecurityService {
  private final ExternalAuth auth = new ExternalAuth();
  public boolean checkAccess(User user) { return auth.verify(user.email()) == 1; }
}

public record User(String email) {}

public class UserAccount {
  private final SecurityService security;
  private String email;

  public UserAccount(SecurityService security, String email) {
    this.security = security;
    this.email = email;
  }
  public void changeEmail(User user, String newEmail) {
    if (security.checkAccess(user)) { email = newEmail; }
  }
}
```

```mermaid
classDiagram
class UserAccount {
  +changeEmail(user, newEmail)
}
class SecurityService {
  <<interface>>
  +checkAccess(user) boolean
}
UserAccount --> SecurityService
SecurityService <|.. KdgSecurity
SecurityService <|.. ExternalAuthSecurity
ExternalAuthSecurity --> ExternalAuth : vertaalt naar
```

**Motivering.** OCP: een nieuw framework is een nieuwe klasse. DIP: `UserAccount` hangt af van een interface. De klasse `ExternalAuthSecurity` is tegelijk een **Adapter** (zie M08), want een framework implementeert nooit vanzelf jouw interface.

## Oefening 02: tty
**Opgave.** Zorg dat deze code vlot met andere in- en uitvoertoestellen werkt.

```java
public void copy(Keyboard kbd, OutputDevice dev) {
  char c;
  while ((c = kbd.readKeyboard()) != EOF) {
    if (dev == PRINTER) { writePrinter(c); }
    else                { writeDisk(c); }
  }
}
```

**Wat is er mis?**
- **OCP**: een nieuw uitvoertoestel vraagt een extra `if`. En de `else` schrijft elk onbekend toestel stilletjes naar schijf.
- **DIP**: de kopieerlogica (hoogniveau) hangt af van `Keyboard`, printer en schijf (laagniveau).
- **SRP**: `Tty` kopieert én weet hoe elk toestel schrijft.

```java
public interface InputDevice {
  int EOF = -1;
  int read();                 // int, zodat -1 geen geldig teken kan zijn
}
public interface OutputDevice {
  void write(char c);
}

public class Tty {
  public void copy(InputDevice in, OutputDevice out) {
    int c;
    while ((c = in.read()) != InputDevice.EOF) {
      out.write((char) c);
    }
  }
}

public class Keyboard implements InputDevice {
  private final String typed;
  private int pos = 0;
  public Keyboard(String typed) { this.typed = typed; }
  public int read() { return pos < typed.length() ? typed.charAt(pos++) : EOF; }
}
public class Printer implements OutputDevice {
  public void write(char c) { System.out.print(c); }
}

class TtyDemo {
  public static void main(String[] args) {
    new Tty().copy(new Keyboard("hallo"), new Printer());
  }
}
```

```mermaid
classDiagram
class Tty {
  +copy(in, out)
}
class InputDevice {
  <<interface>>
  +read() int
}
class OutputDevice {
  <<interface>>
  +write(c)
}
Tty ..> InputDevice
Tty ..> OutputDevice
InputDevice <|.. Keyboard
InputDevice <|.. Scanner
OutputDevice <|.. Printer
OutputDevice <|.. Disk
```

De pijl vanuit `Tty` is een streepjeslijn (afhankelijkheid): de toestellen komen als parameter binnen en worden niet bewaard. Twee aparte interfaces in plaats van één `Device` is ook ISP: een klavier hoeft niet te kunnen schrijven.

## Oefening 03: Modem
**Opgave.** Verbeter op basis van SOLID.

```java
public interface Modem {
  public void dial(String pno);
  public void hangup();
  public void send(char c);
  public char recv();
}
```

Er zitten twee verantwoordelijkheden in: de **verbinding** beheren (`dial`, `hangup`) en **gegevens** uitwisselen (`send`, `recv`). Splits:

```java
public interface Connection {
  void dial(String pno);
  void hangup();
}
public interface DataChannel {
  void send(char c);
  char recv();
}
public class PhoneModem implements Connection, DataChannel {
  public void dial(String pno) { System.out.println("bel " + pno); }
  public void hangup()         { System.out.println("ophangen"); }
  public void send(char c)     { System.out.println("stuur " + c); }
  public char recv()           { return 'x'; }
}
```

```mermaid
classDiagram
class Connection {
  <<interface>>
  +dial(pno)
  +hangup()
}
class DataChannel {
  <<interface>>
  +send(c)
  +recv() char
}
Connection <|.. PhoneModem
DataChannel <|.. PhoneModem
DataChannel <|.. LeasedLine
ChatApp --> DataChannel
Dialer --> Connection
```

**Motivering.** ISP: een chatprogramma dat enkel verstuurt, hangt niet meer af van `dial`. Een huurlijn die altijd verbonden is (`LeasedLine`), hoeft geen lege `dial()` te hebben, wat ook een Liskov-probleem vermijdt. SRP: elke interface heeft één reden om te veranderen.

**Nuance die punten kan opleveren:** splits enkel als de delen ook apart veranderen of apart gebruikt worden. Is dat nooit zo, dan is splitsen nutteloze complexiteit.

## Oefening 04: Beeper
**Opgave.** Welke aanpassingen breng je aan in `Beeper.java` uit de Java-tutorial?

De broncode stond niet in het cursusmateriaal, enkel een link. In de kern doet de klasse dit: `Beeper` is zelf een `JPanel`, bouwt zijn knop, en is ook zelf de `ActionListener`.

```java
public class Beeper extends JPanel implements ActionListener {
  JButton button;

  public Beeper() {
    super(new BorderLayout());
    button = new JButton("Click Me");
    add(button, BorderLayout.CENTER);
    button.addActionListener(this);          // zichzelf als luisteraar
  }
  public void actionPerformed(ActionEvent e) {
    Toolkit.getDefaultToolkit().beep();      // het gedrag
  }
  // plus: createAndShowGUI() en main()
}
```

**Wat is er mis?** SRP: één klasse is venster, opbouw van de layout, afhandeling van de klik én opstartcode. Wil je bij een klik iets anders dan piepen, dan open je de schermklasse (OCP).

```java
public class BeepAction implements ActionListener {      // gedrag
  public void actionPerformed(ActionEvent e) {
    Toolkit.getDefaultToolkit().beep();
  }
}

public class BeeperPanel extends JPanel {                // weergave
  public BeeperPanel(ActionListener onClick) {
    super(new BorderLayout());
    JButton button = new JButton("Click Me");
    button.addActionListener(onClick);
    add(button, BorderLayout.CENTER);
  }
}

public class BeeperApp {                                 // opstarten
  public static void main(String[] args) {
    BeeperPanel panel = new BeeperPanel(new BeepAction());
    // venster maken en panel tonen
  }
}
```

```mermaid
classDiagram
class BeeperPanel
class ActionListener {
  <<interface>>
  +actionPerformed(e)
}
BeeperPanel --> ActionListener : onClick
ActionListener <|.. BeepAction
BeeperApp ..> BeeperPanel
BeeperApp ..> BeepAction
```

**Motivering.** SRP: weergave, gedrag en opstarten zijn apart. OCP en DIP: het paneel kent enkel `ActionListener`; een andere reactie is een andere klasse.

## Oefening 05: ProductFilter
**Opgave.** `ProductFilter` heeft `ByColor`, `BySize` en `ByColorAndSize`. Verbeter. De `Runner` mag wijzigen als de uitvoer gelijk blijft.

**Wat is er mis?** Elk nieuw criterium (prijs, merk) en elke **combinatie** vraagt een nieuwe methode: OCP. Bij n criteria zijn er heel veel combinaties. De lus staat ook drie keer in de code (duplicatie).

Scheid wat vast is (de lus) van wat varieert (het criterium):

```java
public enum ProductColor { GRAY, RED, CHARTREUSE }
public enum ProductSize { S, M, XXL }
public record Product(ProductColor color, ProductSize size) {}

public interface Criterion {
  boolean matches(Product product);
}
public class ColorCriterion implements Criterion {
  private final ProductColor color;
  public ColorCriterion(ProductColor color) { this.color = color; }
  public boolean matches(Product p) { return p.color() == color; }
}
public class SizeCriterion implements Criterion {
  private final ProductSize size;
  public SizeCriterion(ProductSize size) { this.size = size; }
  public boolean matches(Product p) { return p.size() == size; }
}
public class AndCriterion implements Criterion {
  private final List<Criterion> criteria;
  public AndCriterion(Criterion... criteria) { this.criteria = List.of(criteria); }
  public boolean matches(Product p) {
    for (Criterion c : criteria) {
      if (!c.matches(p)) return false;
    }
    return true;
  }
}
public class ProductFilter {
  public List<Product> filter(List<Product> products, Criterion criterion) {
    List<Product> result = new ArrayList<>();
    for (Product product : products) {
      if (criterion.matches(product)) { result.add(product); }
    }
    return result;
  }
}

class Runner {
  public static void main(String[] args) {
    List<Product> all = List.of(
      new Product(ProductColor.GRAY, ProductSize.S),
      new Product(ProductColor.GRAY, ProductSize.XXL),
      new Product(ProductColor.CHARTREUSE, ProductSize.S));
    ProductFilter pf = new ProductFilter();
    Criterion gray = new ColorCriterion(ProductColor.GRAY);
    Criterion small = new SizeCriterion(ProductSize.S);
    System.out.println(pf.filter(all, gray).size());
    System.out.println(pf.filter(all, small).size());
    System.out.println(pf.filter(all, new AndCriterion(gray, small)));
  }
}
```

De uitvoer is `2`, `2` en één grijs product in maat S.

```mermaid
classDiagram
class ProductFilter {
  +filter(products, criterion) List~Product~
}
class Criterion {
  <<interface>>
  +matches(product) boolean
}
class Product {
  -ProductColor color
  -ProductSize size
}
ProductFilter ..> Criterion
ProductFilter ..> Product
Criterion ..> Product
Criterion <|.. ColorCriterion
Criterion <|.. SizeCriterion
Criterion <|.. AndCriterion
AndCriterion o-- "*" Criterion
```

**Motivering.** OCP: prijsfilter = nieuwe klasse. SRP: `ProductFilter` loopt, een criterium beslist. DIP: de filter kent enkel de interface. Herken ook de patronen: `Criterion` is een **Strategy**, en `AndCriterion` is een **Composite** (een criterium dat uit criteria bestaat).

In Java kan het korter met de bestaande interface `Predicate<Product>`: `filter(all, p -> p.color() == GRAY)` en combineren met `.and(...)`. Hetzelfde idee, zonder eigen klassen.

## Valkuilen
- Enkel de drie methoden samenvoegen tot één met veel parameters (`null` als "niet gebruikt"). Dan blijft elke uitbreiding een wijziging.
- Bij tty enkel de uitvoer abstraheren en `Keyboard` laten staan. De opgave vraagt invoer én uitvoer.
- Bij de modem een interface splitsen en ze daarna toch weer overal als één gebruiken. Laat in je diagram zien wie welke interface gebruikt.
- Geen motivering geven. De opgaven vragen er letterlijk om.

## Onthoud
- 01: interface voor security, extern framework via een adapterklasse. OCP + DIP.
- 02: `InputDevice` en `OutputDevice`. OCP + DIP.
- 03: verbinding en data splitsen. ISP + SRP.
- 04: weergave, gedrag en opstarten splitsen. SRP + OCP.
- 05: `Criterion` met combinatieklasse. OCP + SRP.
- Rode draad: **zoek wat varieert, zet er een interface voor, geef het object van buitenaf mee.**
