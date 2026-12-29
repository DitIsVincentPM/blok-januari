---
title: Maps, hashing en bomen
group: Module 9: Datastructuren en algoritmes 2
basis: cursus
---
## In het kort
- Een `Map` bewaart key-value pairs. Een `ListMap` zoekt lineair (O(n)), een `HashMap` springt via een hashfunctie bijna meteen naar de juiste plaats (O(1) bij goede spreiding).
- Gelijke objecten **moeten** dezelfde `hashCode` hebben.
- Een **collision** is dezelfde plaats voor verschillende keys. Daarom bevat elke plaats een **bucket**: een ketting van nodes.
- Een **Binary Search Tree** houdt kleiner links en groter of gelijk rechts. In-order doorlopen geeft de gesorteerde volgorde.

## De interfaces
`Set` en `List` erven in Kollections van `Collection` (`add`, `remove`, `contains`, `size`). Een `Set` belooft unieke elementen, een `List` heeft een index. `Map` staat er los van: `put`, `get`, `values`, `keySet`. De keys vormen een `Set`, want ze zijn uniek. De values zijn een gewone `Collection`.

`ArraySet` gebruikt een `ArrayList` en zoekt bij elke `add` eerst of het element er al in zit. Dat is O(n) per toevoeging, dus O(n²) voor n elementen.

## Hashing
Een hashfunctie zet een object om naar een geheel getal. De regels:
1. **Verplicht:** `a.equals(b)` betekent dezelfde hashwaarde.
2. **Gewenst:** verschillende objecten hebben liefst verschillende waarden, en de berekening is snel.

| `hashCode` | Geldig? | Goed? |
|---|---|---|
| `random.nextInt(100)` | nee, hetzelfde object geeft telkens iets anders | nee |
| `return 1` | ja | nee, alles in één bucket |
| `name.length()` | ja | nee, veel collisions |
| `31 * id + name.hashCode()` | ja, als `equals` op id en name werkt | ja |

De index in de array is `Math.abs(key.hashCode() % buckets.length)`. Eerst modulo en dan `abs`: `Math.abs(Integer.MIN_VALUE)` blijft negatief en zou een ongeldige index geven.

### Een spoor
Vier buckets, keys toegevoegd in deze volgorde, nieuwe nodes vooraan in de bucket:

| Key | `hashCode()` | index (mod 4) |
|---|---|---|
| An | 2125 | 1 |
| Bo | 2157 | 1 |
| Cas | 67509 | 1 |
| Dirk | 2130334 | 2 |
| Erik | 2168495 | 3 |
| Frank | 68139378 | 2 |

```mermaid
flowchart LR
  b0["bucket 0"]
  b1["bucket 1"] --> c["Cas"] --> bo["Bo"] --> an["An"]
  b2["bucket 2"] --> f["Frank"] --> d["Dirk"]
  b3["bucket 3"] --> e["Erik"]
```
`get("An")`: hash geeft bucket 1, daarna loop je de ketting af en vergelijk je met `equals`: Cas nee, Bo nee, An ja. `hashCode` bepaalt dus **waar** je zoekt, `equals` **of** je het gevonden hebt.

De proef uit de slides, 1000 keer `get` op 1000 elementen: ListMap 500 500 keer `equals`, HashMap ongeveer 5 600. Met `return 1` als hashCode ook 500 500: de HashMap is dan een trage lijst geworden. Meer buckets betekent minder collisions maar meer ongebruikt geheugen.

## Bomen
Begrippen: de **root** staat bovenaan, een **leaf** heeft geen kinderen, **depth** is de afstand tot de root, **height** is de grootste depth, **size** is het aantal nodes.

```mermaid
flowchart TD
  A --> B
  A --> C
  B --> D
  B --> E
  C --> F
```
- **Depth-first**: eerst de diepte in. `A B D E C F`. Recursief.
- **Breadth-first**: niveau per niveau. `A B C D E F`. Met een wachtrij (FIFO).

```java
static <V> void depthFirst(Tak<V> tak, Consumer<V> actie) {
    actie.accept(tak.waarde);
    for (Tak<V> kind : tak.kinderen) depthFirst(kind, actie);     // de call stack onthoudt de weg terug
}

static <V> void breadthFirst(Tak<V> root, Consumer<V> actie) {
    Queue<Tak<V>> wachtrij = new LinkedList<>();
    wachtrij.add(root);
    while (!wachtrij.isEmpty()) {
        Tak<V> huidige = wachtrij.remove();                       // vooraan eruit
        actie.accept(huidige.waarde);
        wachtrij.addAll(huidige.kinderen);                        // achteraan erbij
    }
}
```

## Binary Search Tree
Voeg toe: 50, 30, 70, 20, 40, 60. Start bij de root, ga links als het kleiner is en rechts als het groter of gelijk is, tot je een lege plaats vindt.

```mermaid
flowchart TD
  50 --> 30
  50 --> 70
  30 --> 20
  30 --> 40
  70 --> 60
```
In-order (links, node, rechts): `20 30 40 50 60 70`.

40 zoeken: 50, links naar 30, rechts naar 40. Drie vergelijkingen in plaats van zes. In een evenwichtige boom valt telkens de helft weg: O(log n). Voeg je al gesorteerde data toe, dan krijg je een ketting: met 1 tot 1000 op volgorde was de hoogte in onze proef 999, in willekeurige volgorde 20.

## Overzicht

| Structuur | zoeken | toevoegen | Nadeel |
|---|---|---|---|
| ListMap, ArraySet | O(n) | O(n) | traag |
| HashMap | O(1), slechtst O(n) | O(1), slechtst O(n) | goede `hashCode` nodig, geen volgorde |
| TreeSet (BST) | O(log n), slechtst O(n) | O(log n), slechtst O(n) | `Comparable` nodig |

## Valkuilen
- Wel `equals` maar geen `hashCode` overschrijven. Je vindt een gelijke key dan (meestal) niet terug.
- Een attribuut wijzigen dat in `hashCode` zit terwijl het object als key in een map zit: het staat dan in de verkeerde bucket.
- "Een HashMap is altijd O(1)" is te sterk. Zeg: bij goed gespreide hashwaarden.

## Onthoud
- `hashCode` kiest de bucket, `equals` kiest de node.
- Depth-first: recursie. Breadth-first: wachtrij. In-order op een BST: gesorteerd.
- BST: evenwichtig O(log n), gesorteerde invoer O(n).
