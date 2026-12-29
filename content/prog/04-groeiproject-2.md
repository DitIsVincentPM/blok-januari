---
title: Groeiproject 2
group: Module 2: Generics en Javadoc
basis: oefeningen
---
## In het kort

- Je schrijft een eigen generische `PriorityQueue<T>` die een interface `FIFOQueue<T>` implementeert.
- Binnenin zit een `TreeMap<Integer, LinkedList<T>>`: per prioriteit een lijst, met de hoogste prioriteit eerst.
- Dezelfde klasse werkt voor `String` en voor je eigen basisklasse. Dat is het punt van generics.

## Checklist uit de opgave

- Module `m2_generics`, met de basisklasse, de enum en `Data` (zonder multiklasse).
- Interface `FIFOQueue<T>` met `enqueue(T, int)`, `dequeue()`, `search(T)` en `getSize()`.
- `PriorityQueue<T>` met een private `TreeMap<Integer, LinkedList<T>>`, dalend gesorteerd op prioriteit.
- `enqueue`: `false` als het element al ergens in de queue zit. Anders achteraan in de lijst van die prioriteit, en die lijst zo nodig aanmaken.
- `dequeue`: het oudste element van de hoogste prioriteit.
- `search`: de positie in de hele queue, te beginnen bij 1, of -1.
- `getSize`: het totaal over alle lijsten. `toString`: per regel `prioriteit: element`.
- `Demo_2`: de gegeven test met Strings, en een queue met je eigen objecten en een willekeurige prioriteit van 1 tot 5.
- Vervang declaraties door `var` waar dat kan.
- Javadoc op de basisklasse (beschrijving, `@author`, `@version`, `@see`, elke constructor en methode), gegenereerd in de map `doc`.
- Uitvoeren met `gradlew m2_generics:run`.

## Codewandeling

### De datastructuur

```java
public class PriorityQueue<T> implements FIFOQueue<T> {
    private final TreeMap<Integer, LinkedList<T>> map = new TreeMap<>(Comparator.reverseOrder());
```

- `TreeMap` houdt de keys gesorteerd. `Comparator.reverseOrder()` draait de volgorde om, dus prioriteit 5 staat vooraan.
- `LinkedList` past bij een wachtrij: achteraan toevoegen en vooraan wegnemen gaat snel.

Na de test met Tokio (2), Denver (5), Rio (2) en Oslo (3) ziet de map er zo uit:

```mermaid
flowchart LR
  P5[prioriteit 5] --> D[Denver]
  P3[prioriteit 3] --> O[Oslo]
  P2[prioriteit 2] --> T[Tokio]
  T --> R[Rio]
```

### enqueue

```java
for (List<T> list : map.values()) {
    if (list.contains(element)) {
        return false;
    }
}
LinkedList<T> list = map.get(priority);
if (list == null) {
    list = new LinkedList<>();
    map.put(priority, list);
}
list.addLast(element);
return true;
```

- De controle loopt over **alle** lijsten: ook met een andere prioriteit mag een element er maar één keer in.
- `contains` gebruikt `equals`. Daarom moet `Planet` een goede `equals` hebben.
- `map.get` geeft `null` als er nog geen lijst voor die prioriteit is.

### dequeue

```java
if (map.isEmpty()) {
    return null;
}
Map.Entry<Integer, LinkedList<T>> first = map.firstEntry();
T element = first.getValue().removeFirst();
if (first.getValue().isEmpty()) {
    map.remove(first.getKey());
}
return element;
```

Een lege lijst wordt uit de map gehaald. Bleef ze staan, dan gaf `firstEntry()` de volgende keer een lege lijst en gooide `removeFirst()` een `NoSuchElementException`.

### search

`search` telt over alle lijsten heen in de volgorde van de map. Tokio staat op 3: na Denver en Oslo. De teller `position` staat daarom buiten beide lussen.

## Dit kan je gevraagd worden

De oplossingen zijn uitgevoerd op een kopie van het voorbeeld.

**1. Voeg `peek` toe: het eerste element bekijken zonder te verwijderen.**

```java
public T peek() {
    return map.isEmpty() ? null : map.firstEntry().getValue().getFirst();
}
```

**2. Verwijder een element, waar het ook staat.**

```java
public boolean remove(T element) {
    for (Map.Entry<Integer, LinkedList<T>> entry : map.entrySet()) {
        if (entry.getValue().remove(element)) {
            if (entry.getValue().isEmpty()) {
                map.remove(entry.getKey());
            }
            return true;
        }
    }
    return false;
}
```

`map.remove` binnen de for-each mag hier alleen omdat er meteen een `return` volgt. De lus gaat niet meer verder, dus er komt geen `ConcurrentModificationException`.

**3. Verander de prioriteit van een element.**

```java
public boolean changePriority(T element, int newPriority) {
    if (!remove(element)) {
        return false;
    }
    return enqueue(element, newPriority);
}
```

Zwak punt om zelf te noemen: is `newPriority` ongeldig, dan is het element al weg wanneer `enqueue` een exception gooit. Controleer de prioriteit dus eerst.

**4. Voeg een hele collection toe met één prioriteit.**

```java
public int enqueueAll(Collection<? extends T> elements, int priority) {
    int count = 0;
    for (T element : elements) {
        if (enqueue(element, priority)) {
            count++;
        }
    }
    return count;
}
```

`? extends T` omdat je alleen leest. Zo kan een `PriorityQueue<Number>` ook een `List<Integer>` opnemen.

## Typische fouten

- Bij een dubbel alleen de lijst van de gevraagde prioriteit controleren.
- De map oplopend laten sorteren, zodat prioriteit 1 eerst komt.
- `map.size()` teruggeven in `getSize`. Dat is het aantal prioriteiten, niet het aantal elementen.
- De verkeerde `PriorityQueue` importeren. `java.util.PriorityQueue` bestaat ook en heeft geen `enqueue`.

## Afwijkingen in het voorbeeld

- `enqueue` gooit een `IllegalArgumentException` buiten 1 tot 5. De opgave vraagt dat niet.
- De opgave zegt niet wat `dequeue` op een lege queue doet. Het voorbeeld geeft `null`.

## Onthoud

- `TreeMap` met `reverseOrder` geeft de prioriteit, `LinkedList` geeft FIFO binnen een prioriteit.
- Ruim lege lijsten op.
- Uniek zijn steunt op `equals` van het element.
