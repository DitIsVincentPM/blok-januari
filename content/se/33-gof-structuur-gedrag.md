---
title: GoF 1: Adapter, Composite, Observer, Strategy, State
group: M08 GoF-patterns
basis: oefeningen
---
## In het kort
- Een **design pattern** is een beproefde oplossing voor een probleem dat vaak terugkomt. De bekendste 23 komen uit het boek van de "Gang of Four" (GoF).
- **Adapter**: maakt een klasse met de verkeerde interface bruikbaar.
- **Composite**: behandelt één element en een groep elementen op dezelfde manier (boomstructuur).
- **Observer** (in de cursus **publish-subscribe**): objecten laten zich verwittigen als er iets gebeurt.
- **Strategy**: maakt een algoritme verwisselbaar.
- **State**: laat gedrag veranderen met de toestand van het object.

De keuze van de patterns en de voorbeelden komt uit de cursuscode (gof1, gof2 en de oefeningen). De slides waren niet beschikbaar.

## Drie families
| Familie | Gaat over | In deze cursus |
|---|---|---|
| Creational | hoe objecten gemaakt worden | Singleton, Builder, (static) factory method, Abstract Factory |
| Structural | hoe klassen samengesteld worden | Adapter, Composite |
| Behavioral | hoe objecten samenwerken | Observer, Strategy, State |

Leer per pattern vier dingen: het **probleem**, het **klassediagram**, de **code** en **wanneer niet**.

## Adapter
**Probleem.** De client verwacht interface X. Je hebt een klasse die het werk kan, maar met andere methoden (Y). Je kan of wil geen van beide aanpassen.

**Oplossing.** Een tussenklasse die X implementeert en elke oproep vertaalt naar Y. Denk aan een reisstekker.

**Rollen.** *Target* (verwachte interface), *Adaptee* (wat je hebt), *Adapter* (vertaler), *Client*.

In het cursusvoorbeeld wil de helpdesk een `HelpDeskQueue`, en hebben we een `List`.

```mermaid
classDiagram
class HelpDeskQueue {
  <<interface>>
  +enqueue(item)
  +dequeue() Optional~HelpDeskItem~
}
class Queue2ListAdapter {
  -List~HelpDeskItem~ adaptee
}
class List {
  <<interface>>
  +add(item)
  +remove(item)
}
Client --> HelpDeskQueue
HelpDeskQueue <|.. Queue2ListAdapter
Queue2ListAdapter --> "1" List : adaptee
```

**Object adapter (delegatie)**: de adapter **heeft** een adaptee.

```java
public class Queue2ListAdapter implements HelpDeskQueue {
  private final List<HelpDeskItem> adaptee = new LinkedList<>();

  public void enqueue(HelpDeskItem item) {
    adaptee.add(item);                       // vertaling
  }
}
```

**Klasse adapter (overerving)**: de adapter **is** een adaptee.

```java
public class Queue2ListAdapter extends LinkedList<HelpDeskItem> implements HelpDeskQueue {
  public void enqueue(HelpDeskItem item) {
    add(item);
  }
}
```

| | Object adapter | Klasse adapter |
|---|---|---|
| Mechanisme | attribuut | `extends` |
| Adaptee wisselen | ja, ook een subklasse | nee, vast |
| Zichtbaar voor de client | enkel de target-methoden | wie de adapterklasse zelf kent, ziet ook alle `List`-methoden |
| Beperking | methode per methode doorgeven | verbruikt de enige superklasse in Java |

**Voorkeur: object adapter** (compositie boven overerving). Bij de klasse adapter kan iemand `clear()` of `add(0, item)` op je wachtrij oproepen.

**Wanneer wel:** externe bibliotheek of oude code inpassen. **Wanneer niet:** als je de interface zelf gewoon kan aanpassen.

## Composite
**Probleem.** Je hebt een boom: een project bevat taken en deelprojecten, een map bevat bestanden en mappen. De client wil niet telkens vragen "ben jij een blad of een groep?".

**Oplossing.** Blad en groep implementeren dezelfde interface. De groep bewaart een lijst van **die interface** en geeft oproepen door aan haar kinderen (recursie).

**Rollen.** *Component* (interface), *Leaf* (blad), *Composite* (groep).

```mermaid
classDiagram
class ProjectComponent {
  <<interface>>
  +getTime() int
}
class ProjectTask {
  -int hours
  +getTime() int
}
class SoftwareProject {
  -String title
  +getTime() int
  +add(c)
  +remove(c)
}
ProjectComponent <|.. ProjectTask
ProjectComponent <|.. SoftwareProject
SoftwareProject o-- "*" ProjectComponent : children
```

```java
public interface ProjectComponent {
  int getTime();
}
public class ProjectTask implements ProjectComponent {      // leaf
  private final int hours;
  public ProjectTask(int hours) { this.hours = hours; }
  public int getTime() { return hours; }
}
public class SoftwareProject implements ProjectComponent {  // composite
  private final List<ProjectComponent> children = new ArrayList<>();
  public void add(ProjectComponent c)    { children.add(c); }
  public void remove(ProjectComponent c) { children.remove(c); }
  public int getTime() {
    int sum = 0;
    for (ProjectComponent c : children) {
      sum += c.getTime();                 // taak of deelproject: maakt niet uit
    }
    return sum;
  }
}

class CompositeDemo {
  public static void main(String[] args) {
    SoftwareProject web = new SoftwareProject();
    web.add(new ProjectTask(16));
    web.add(new ProjectTask(4));
    web.add(new ProjectTask(64));
    SoftwareProject master = new SoftwareProject();
    master.add(web);
    master.add(new ProjectTask(4));
    System.out.println(master.getTime());   // 88
  }
}
```

Het kenmerk van het diagram: de composite heeft **twee** lijnen naar component, "is een" en "bevat veel".

**Waar zet je `add` en `remove`?** Enkel in de composite (zoals hier): veilig, een taak kan geen kinderen krijgen. In de interface: uniformer, maar dan moet een blad iets onzinnigs implementeren (Liskov, ISP).

**Wanneer wel:** echte boomstructuren met bewerkingen die op elk niveau zinvol zijn. **Wanneer niet:** een gewone lijst zonder nesting.

## Observer (publish-subscribe)
**Probleem.** Als object A wijzigt, moeten andere objecten reageren. A mag niet weten wie dat zijn, en die groep kan tijdens de uitvoering veranderen.

**Oplossing.** A (de **publisher**) houdt een lijst van **subscribers** bij, achter een interface met één methode `update`. Bij een gebeurtenis roept hij `update` op bij iedereen.

```mermaid
classDiagram
class Publisher {
  <<interface>>
  +subscribe(s)
  +unsubscribe(s)
}
class Subscriber {
  <<interface>>
  +update(event, source)
}
class Point {
  -int x
  -int y
  +doubleX()
  -notifySubscribers(action)
}
Publisher <|.. Point
Point --> "*" Subscriber : subscribers
Subscriber <|.. PointSubscriber
```

```java
public interface Subscriber {
  void update(String event, Object source);
}
public interface Publisher {
  void subscribe(Subscriber subscriber);
  void unsubscribe(Subscriber subscriber);
}
public class Point implements Publisher {
  private final List<Subscriber> subscribers = new ArrayList<>();
  private int x;
  public Point(int x) { this.x = x; }

  public void doubleX() {
    x *= 2;
    notifySubscribers("doubled X");
  }
  private void notifySubscribers(String action) {
    subscribers.forEach(s -> s.update(action, this));
  }
  public void subscribe(Subscriber s)   { subscribers.add(s); }
  public void unsubscribe(Subscriber s) { subscribers.remove(s); }
  public String toString() { return "(" + x + ")"; }
}

class ObserverDemo {
  public static void main(String[] args) {
    Point point = new Point(1);
    Subscriber printer = (event, source) -> System.out.println(event + " " + source);
    point.subscribe(printer);
    point.doubleX();              // doubled X (2)
    point.unsubscribe(printer);
    point.doubleX();              // niets
  }
}
```

```mermaid
sequenceDiagram
participant C as Client
participant P as point:Point
participant S as s:Subscriber
C->>P: subscribe(s)
C->>P: doubleX()
activate P
P->>P: notifySubscribers("doubled X")
loop voor elke subscriber
P->>S: update("doubled X", point)
end
deactivate P
```

**Push of pull.** Push: de publisher stuurt alle gegevens mee. Pull: hij stuurt zichzelf mee en de subscriber vraagt op wat hij nodig heeft. `update(event, this)` laat pull toe.

**Wanneer wel:** meldingen, meerdere schermen op hetzelfde model, audit. **Wanneer niet:** als er altijd precies één vaste ontvanger is; een gewone oproep is dan duidelijker. **Nadelen:** je ziet in de code niet meer wie reageert, de volgorde is niet gegarandeerd door het pattern, en vergeten `unsubscribe` houdt objecten in leven.

## Strategy
**Probleem.** Er zijn meerdere manieren om hetzelfde te doen (kortingen, sorteren, betalen) en de keuze moet los staan van wie het gebruikt.

**Oplossing.** Elk algoritme in een eigen klasse achter één interface. De gebruiker (**context**) krijgt een strategie en voert ze uit.

```mermaid
classDiagram
class Sale {
  +setDiscount(d)
  +getTotal() double
}
class Discount {
  <<interface>>
  +getDiscount(amount) double
}
Sale --> "0..1" Discount : promo
Discount <|.. BigSpenderDiscount
Discount <|.. SaleDiscount
Discount <|.. CompositeDiscount
CompositeDiscount o-- "*" Discount
```

```java
public interface Discount {
  double getDiscount(double amount);          // negatief getal
}
public class BigSpenderDiscount implements Discount {
  private final double min, discount;
  public BigSpenderDiscount(double min, double discount) { this.min = min; this.discount = discount; }
  public double getDiscount(double amount) { return amount >= min ? discount : 0; }
}
public class PercentageDiscount implements Discount {
  private final double percentage;
  public PercentageDiscount(double percentage) { this.percentage = percentage; }
  public double getDiscount(double amount) { return amount * percentage; }
}
public class CompositeDiscount implements Discount {
  private final List<Discount> discounts = new ArrayList<>();
  public void addDiscount(Discount d) { discounts.add(d); }
  public double getDiscount(double amount) {
    double reduced = amount;
    for (Discount d : discounts) { reduced += d.getDiscount(reduced); }
    return reduced - amount;
  }
}
public class Sale {
  private final double base;
  private Discount promo;
  public Sale(double base) { this.base = base; }
  public void setDiscount(Discount promo) { this.promo = promo; }
  public double getTotal() {
    return base + (promo == null ? 0 : promo.getDiscount(base));
  }
}

class StrategyDemo {
  public static void main(String[] args) {
    CompositeDiscount both = new CompositeDiscount();
    both.addDiscount(new BigSpenderDiscount(27, -5));
    both.addDiscount(new PercentageDiscount(-0.1));
    Sale sale = new Sale(30);
    sale.setDiscount(both);
    System.out.println(sale.getTotal());   // (30 - 5) * 0,9 = 22.5
  }
}
```

`CompositeDiscount` toont dat patterns samenwerken: het is een strategie én een composite.

**Wanneer niet:** er is maar één algoritme en er komt geen tweede. Dan is een methode genoeg.

## State
**Probleem.** Een object reageert anders naargelang zijn toestand, en in elke methode staat dezelfde `if (toestand == ...)`.

**Oplossing.** Elke toestand wordt een klasse. Het object (context) delegeert naar zijn huidige toestand, en een overgang vervangt dat toestandsobject.

Cursusoefening: een kikker die na een kus een prins wordt. Voor:

```java
public class Creature {
  private boolean isFrog = true;
  public String greet() {
    if (isFrog) { return "Ribbet!"; } else { return "Darling!"; }
  }
  public void kiss() { isFrog = false; }
}
```

Na:

```java
public interface CreatureState {
  String greet();
  CreatureState kiss();                 // geeft de volgende toestand
}
public class Frog implements CreatureState {
  public String greet() { return "Ribbet!"; }
  public CreatureState kiss() { return new Prince(); }
}
public class Prince implements CreatureState {
  public String greet() { return "Darling!"; }
  public CreatureState kiss() { return this; }
}
public class Creature {
  private CreatureState state = new Frog();
  public String greet() { return state.greet(); }
  public void kiss()    { state = state.kiss(); }
}

class Run {
  public static void main(String[] args) {
    Creature creature = new Creature();
    System.out.println(creature.greet());
    creature.kiss();
    System.out.println(creature.greet());
  }
}
```

```mermaid
classDiagram
class Creature {
  +greet() String
  +kiss()
}
class CreatureState {
  <<interface>>
  +greet() String
  +kiss() CreatureState
}
Creature --> "1" CreatureState : state
CreatureState <|.. Frog
CreatureState <|.. Prince
```

```mermaid
stateDiagram-v2
[*] --> Frog
Frog --> Prince : kiss
Prince --> Prince : kiss
```

**Wanneer niet:** twee toestanden en één methode die ervan afhangt. Dan is een boolean of enum eenvoudiger.

## Verschil tussen patterns die op elkaar lijken
**Strategy en State** hebben bijna hetzelfde klassediagram. Het verschil zit in de bedoeling:

| | Strategy | State |
|---|---|---|
| Wie kiest? | de client, van buitenaf | het object zelf, door een overgang |
| Kennen de varianten elkaar? | nee | vaak wel (Frog kent Prince) |
| Vraag | hoe doe ik het? | in welke fase zit ik? |

**Adapter en Strategy**: Adapter vertaalt een bestaande, vreemde interface. Strategy kiest tussen gelijkwaardige klassen die al dezelfde interface hebben.

**Composite en een gewone lijst**: bij Composite is de groep zelf ook een component, dus kan je nesten.

## Valkuilen
- Bij Composite `List<ProjectTask>` bewaren in plaats van `List<ProjectComponent>`. Dan kan je niet nesten.
- Bij Observer de concrete klasse (`User`) in de publisher bewaren in plaats van de interface.
- Bij Adapter de target-interface vergeten te implementeren. Dan is het een gewone hulpklasse.
- State tekenen terwijl de client de toestand kiest. Dat is Strategy.
- Rolnamen uit het boek noteren zonder ze aan de klassen uit de opgave te koppelen.

## Onthoud
- Adapter: implementeert target, heeft adaptee. Object adapter (delegatie) krijgt de voorkeur.
- Composite: is component én bevat components, recursief.
- Observer: lijst van subscribers achter een interface, `notify` roept `update`.
- Strategy: verwisselbaar algoritme, client kiest.
- State: toestand als object, overgang vervangt het object.
