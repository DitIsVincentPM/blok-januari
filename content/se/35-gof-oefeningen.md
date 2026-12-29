---
title: GoF oefeningen 01 tot 05 uitgewerkt
group: M08 GoF-patterns
basis: oefeningen
---
## In het kort
- 01 Queue2List: Adapter op twee manieren.
- 02 FileSystem: Composite met pad en grootte.
- 03 FileSystem V2: Observer erbovenop.
- 04 Order: static factory methods in plaats van verwarrende constructors.
- 05 Quarto: factory die bestaande objecten hergebruikt.

De oplossingen van 01, 02 en deels 03 sluiten aan bij de cursuscode en klasoplossingen. De rest is zelf uitgewerkt en uitgevoerd.

## Oefening 01: Queue2ListAdapter
**Opgave.** Implementeer `HelpDeskQueue` met een `List` als opslag. `dequeue` haalt het item met de hoogste prioriteit weg, bij gelijke prioriteit het oudste. Doe het met delegatie en met overerving, en maak een model.

```java
public interface HelpDeskQueue {
  void enqueue(HelpDeskItem item);
  Optional<HelpDeskItem> dequeue();
  List<HelpDeskItem> overviewByPriority();
  List<HelpDeskItem> overviewNatural();
}
public record HelpDeskItem(int priority, LocalDateTime time, String description) {}

// object adapter: delegatie
public class Queue2ListAdapter implements HelpDeskQueue {
  private static final Comparator<HelpDeskItem> URGENT_FIRST =
      Comparator.comparingInt(HelpDeskItem::priority).reversed()
                .thenComparing(HelpDeskItem::time);

  private final List<HelpDeskItem> adaptee = new LinkedList<>();

  public void enqueue(HelpDeskItem item) { adaptee.add(item); }

  public Optional<HelpDeskItem> dequeue() {
    Optional<HelpDeskItem> next = adaptee.stream().min(URGENT_FIRST);
    next.ifPresent(adaptee::remove);
    return next;
  }
  public List<HelpDeskItem> overviewByPriority() {
    return adaptee.stream().sorted(URGENT_FIRST).toList();
  }
  public List<HelpDeskItem> overviewNatural() { return List.copyOf(adaptee); }
}

class DemoQueue {
  public static void main(String[] args) {
    LocalDateTime t = LocalDateTime.of(2026, 1, 1, 9, 0);
    HelpDeskQueue q = new Queue2ListAdapter();
    q.enqueue(new HelpDeskItem(1, t, "Can't log in"));
    q.enqueue(new HelpDeskItem(5, t.plusMinutes(1), "Server crash"));
    q.enqueue(new HelpDeskItem(5, t.plusMinutes(2), "Laptop on fire!"));
    System.out.println(q.dequeue().get().description());
    System.out.println(q.overviewNatural().size());
  }
}
```

De demo haalt `Server crash` eruit en houdt 2 items over.

**Let op de comparator.** Hij zet het dringendste item **vooraan**, dus je hebt `min` nodig. De voorbeeldcode van de cursus gebruikt `max` met dezelfde volgorde. Die geeft dan het item met de láágste prioriteit terug. Vertrouw dus op de beschreven werking, niet op die regel.

**Klasse adapter:** vervang het attribuut door overerving; `adaptee.` valt weg.

```java
public class Queue2ListAdapter extends LinkedList<HelpDeskItem> implements HelpDeskQueue {
  public void enqueue(HelpDeskItem item) { add(item); }
  // de rest idem, met this in plaats van adaptee
}
```

```mermaid
classDiagram
class HelpDeskQueue {
  <<interface>>
  +enqueue(item)
  +dequeue() Optional~HelpDeskItem~
  +overviewByPriority() List~HelpDeskItem~
  +overviewNatural() List~HelpDeskItem~
}
class ObjectAdapter
class KlasseAdapter
class LinkedList
class HelpDeskItem {
  -int priority
  -LocalDateTime time
  -String description
}
HelpDeskQueue <|.. ObjectAdapter
HelpDeskQueue <|.. KlasseAdapter
ObjectAdapter --> "1" LinkedList : adaptee
LinkedList <|-- KlasseAdapter
LinkedList o-- "*" HelpDeskItem
```

## Oefening 02: FileSystem met Composite
**Opgave.** `Component` en `Container` zijn gegeven. Werk `File` en `Directory` uit. Grootte = som van alles eronder. Pad = namen van alle ouders.

```mermaid
classDiagram
class Component {
  <<interface>>
  +getSize() long
  +getPath() String
  +setParent(parent)
}
class Container {
  <<interface>>
  +add(c)
  +remove(c)
}
class File {
  -String name
  -long size
}
class Directory {
  -String name
}
Component <|-- Container
Component <|.. File
Container <|.. Directory
Directory o-- "*" Component : children
File --> "0..1" Container : parent
Directory --> "0..1" Container : parent
```

```java
public interface Component {
  long getSize();
  String getPath();
  void setParent(Container parent);
}
public interface Container extends Component {
  void add(Component c);
  void remove(Component c);
}

public class File implements Component {
  private final String name;
  private final long size;
  private Container parent;

  public File(String name, long size) { this.name = name; this.size = size; }

  public long getSize() { return size; }
  public String getPath() {
    return parent == null ? name : parent.getPath() + "\\" + name;
  }
  public void setParent(Container parent) { this.parent = parent; }
  public String toString() { return getPath() + " (" + getSize() + "kb)"; }
}

public class Directory implements Container {
  private final String name;
  private final List<Component> children = new ArrayList<>();
  private Container parent;

  public Directory(String name) { this.name = name; }

  public long getSize() {
    long sum = 0;
    for (Component child : children) { sum += child.getSize(); }
    return sum;
  }
  public String getPath() {
    return parent == null ? name : parent.getPath() + "\\" + name;
  }
  public void setParent(Container parent) { this.parent = parent; }

  public void add(Component c) {
    children.add(c);
    c.setParent(this);
  }
  public void remove(Component c) {
    children.remove(c);
    c.setParent(null);            // wordt vaak vergeten
  }
  public String toString() { return getPath() + " (" + getSize() + "kb)"; }
}

class Client {
  public static void main(String[] args) {
    Directory c = new Directory("C:"), docs = new Directory("My Documents");
    Directory word = new Directory("Word"), excel = new Directory("Excel");
    File sheet = new File("Sheet1", 175);
    c.add(docs); docs.add(word); docs.add(excel);
    word.add(new File("Document1", 250));
    excel.add(sheet);
    docs.add(new File("Picture1", 410));
    System.out.println(sheet);
    System.out.println(word);
    System.out.println(docs);
  }
}
```

Uitvoer, gelijk aan de opgave:
```text
C:\My Documents\Excel\Sheet1 (175kb)
C:\My Documents\Word (250kb)
C:\My Documents (835kb)
```

**Twee recursies in tegengestelde richting:** `getSize` daalt af naar de kinderen, `getPath` klimt op naar de ouders. In een klasoplossing erft `Directory` van `File` om code te delen. Dat werkt, maar "een map is een bestand" is een betwistbare is-een-relatie.

## Oefening 03: FileSystem V2 met publish-subscribe
**Opgave.** Een gebruiker krijgt een boodschap als een bestand bewaard of verwijderd wordt. Een backupmap bewaart dan een kopie van de oorspronkelijke versie met een timestamp. Het bestand mag niet weten wat er gebeurt.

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
class File {
  +save(size)
  -notifySubscribers(event)
}
Publisher <|.. File
File --> "*" Subscriber : subscribers
Subscriber <|.. User
Subscriber <|.. Directory
```

De gewijzigde delen:

```java
public class File implements Component, Publisher {
  private final List<Subscriber> subscribers = new ArrayList<>();

  public void save(long newSize) {
    notifySubscribers("saved");         // EERST melden: de oude versie bestaat nog
    this.size = newSize;
  }
  public void setParent(Container parent) {
    if (parent == null) {
      notifySubscribers("removed");     // EERST melden: het pad klopt nog
    }
    this.parent = parent;
  }
  private void notifySubscribers(String event) {
    subscribers.forEach(s -> s.update(event, this));
  }
}

public class User implements Subscriber {
  public void update(String event, Object source) {
    addMessage(event + " " + ((File) source).getPath());
  }
}

public class Directory implements Container, Subscriber {
  public void update(String event, Object source) {
    File file = (File) source;
    add(new File(file.getName() + "." + LocalDateTime.now(), file.getSize()));
  }
}
```

**De volgorde is de kern van de oefening.** In het voorbeeldscenario heeft het bestand 250 kb en wordt het bewaard met 200 kb. De backupmap bevat daarna 250 (vóór `save`) en 200 (vóór `remove`), samen 450 kb. Meld je pas na de wijziging, dan staat er twee keer 200. En meld je de verwijdering pas nadat `parent` op `null` staat, dan is het pad weg.

```mermaid
sequenceDiagram
participant C as Client
participant D as word:Directory
participant F as f:File
participant S as s:Subscriber
C->>D: remove(f)
D->>F: setParent(null)
opt parent is null
loop voor elke subscriber
F->>S: update("removed", f)
end
end
```

De casts naar `File` zijn een zwakte van het algemene `Object source`. Een eigen interface `FileSubscriber` met `update(FilePublisher file, FileEvent event)`, zoals in het klassediagram uit de les, vermijdt het `Object`-type.

## Oefening 04: Order
**Opgave.** `Order(id, product)` is voor nieuwe bestellingen, `Order(id, product, state)` enkel om een bestaande uit de databank te lezen. Maak dat duidelijk voor de gebruiker van de klasse.

Constructors kunnen geen naam krijgen, statische methoden wel:

```java
public enum OrderState { PLACED, CONFIRMED, CANCELLED }

public class Order {
  private final long id;
  private final String product;
  private final OrderState state;

  private Order(long id, String product, OrderState state) {
    if (id <= 0) {
      throw new IllegalArgumentException("id must be a positive number, but was " + id);
    }
    if (product == null || product.isBlank()) {
      throw new IllegalArgumentException("product should contain a text");
    }
    this.id = id;
    this.product = product;
    this.state = Objects.requireNonNull(state, "Cannot create an order without a state");
  }

  /** Business code: plaatst een nieuwe bestelling. */
  public static Order place(long id, String product) {
    return new Order(id, product, OrderState.PLACED);
  }
  /** Persistentielaag: bouwt een bestaande bestelling opnieuw op. */
  public static Order fromDatabase(long id, String product, OrderState state) {
    return new Order(id, product, state);
  }
  public String toString() { return id + " " + product + " " + state; }
}

class Runner {
  public static void main(String[] args) {
    System.out.println(Order.place(1, "Zwarte pens"));
    System.out.println(Order.fromDatabase(511, "Witte pens", OrderState.CONFIRMED));
  }
}
```

**Motivering.** Static factory methods maken de bedoeling zichtbaar in de naam. De constructor is private, dus er is geen andere weg. De controles staan nog altijd op één plaats.

## Oefening 05: Quarto
**Opgave.** `QuartoFactory` maakt blokjes, maar elk type maar één keer. Een teller houdt bij hoeveel er geleverd zijn.

```java
public final class QuartoFactory {
  private static final Set<QuartoBlock> blocks = new HashSet<>();
  private static int count = 0;

  private QuartoFactory() { }          // niet instantieerbaar

  public static QuartoBlock createBlock(Length length, Color color, Shape shape, Volume volume) {
    count++;
    for (QuartoBlock block : blocks) {
      if (block.equals(color, length, shape, volume)) {
        return block;                  // hergebruik
      }
    }
    QuartoBlock block = new QuartoBlock(length, color, shape, volume);
    blocks.add(block);
    return block;
  }
  public static int countBlocks() { return count; }
}
```

- **Waarom een `HashSet`?** Elk blokje is uniek en de volgorde doet er niet toe. Een set weigert dubbels op basis van `equals` en `hashCode`.
- **Waarom mag je delen?** `QuartoBlock` is **immutable**. Niemand kan een gedeeld blokje wijzigen. Bij een klasse met setters zou delen gevaarlijk zijn.
- **Test:** 5 oproepen, waarvan 2 gelijk: `countBlocks()` is 5 en `b1` en `b3` zijn hetzelfde object (`assertSame`).

Een set heeft geen `get`, daarom de lus. Er zijn maximaal 2 x 2 x 2 x 2 = 16 types, dus dat is snel genoeg.

**Variant.** Verplaats de statische leden naar `QuartoBlock` zelf en maak zijn constructor `private`. Nu kan niemand nog een dubbel blokje maken met `new`. Dat is een static factory method met hergebruik.

```mermaid
classDiagram
class QuartoBlock {
  -Set~QuartoBlock~ blocks$
  -int count$
  -Length length
  -Color color
  -Shape shape
  -Volume volume
  -QuartoBlock(length, color, shape, volume)
  +createBlock(length, color, shape, volume)$ QuartoBlock
  +countBlocks()$ int
}
```

## Valkuilen
- `setParent(null)` vergeten in `remove`. Het bestand denkt dan nog dat het in de map zit en meldt niets.
- Subscribers verwittigen na de wijziging terwijl ze de oude toestand nodig hebben.
- Bij Quarto de teller enkel verhogen als er een nieuw blokje gemaakt wordt.
- Bij Order de publieke constructors laten staan naast de factory methods.

## Onthoud
- Adapter: `implements` target, `adaptee.add(...)` of `extends`.
- Composite: grootte daalt af, pad klimt op.
- Observer: denk na over het **moment** van melden.
- Static factory: private constructor + methoden met een naam.
- Hergebruik van objecten kan enkel veilig als ze immutable zijn.
