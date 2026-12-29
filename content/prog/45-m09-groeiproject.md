---
title: Groeiproject: HashMap en TreeSet
group: Module 9: Datastructuren en algoritmes 2
basis: cursus
---
## In het kort
Dit is opdracht "8 bis": je werkt **verder in `m8_datastructuren`**. Je herschikt de packages, werkt `HashMap` en `TreeSet` uit en meet het verschil met de naïeve versies. De voorbeelden gebruiken een telefoonboek (naam en nummer) en een boom van `int`.

## Checklist
**Map**
- [ ] Subpackages `lists`, `maps`, `sets`, `trees` onder `kollections`
- [ ] `Collection` gekopieerd, `List` erft ervan en krijgt `indexOf(E element)`
- [ ] `ArrayList` en `LinkedList` aangevuld (`remove(E)`, `contains`, `indexOf` via `Kollections.linearSearch`)
- [ ] Set- en map-interfaces en implementaties gekopieerd, met de juiste imports
- [ ] `HashMap`: `put` en `get`
- [ ] Basisklasse: `equals`, `hashCode` en `compareTo` op hetzelfde identificerende `String`-attribuut
- [ ] `equalsCounter` in de basisklasse
- [ ] `compareListMapToHashMap(n)`: private `fillMap`, keys als "Pol1", "Pol2", 1000 keer `get`, met `System.nanoTime` en `equalsCounter`

**Tree**
- [ ] Tree-implementaties gekopieerd
- [ ] `TreeSet` implementeert `Set`, `add` weigert duplicaten
- [ ] `compareArraySetToTreeSet`: 1000 random objecten, `equalsCounter`, `compareCounter` en tijd
- [ ] Geen open TODO's. Kijk ook naar `remove` in `TreeSet`, die staat in de democode nog op TODO

## De fragmenten uitgelegd
### Een hashtabel met buckets
```java
private static class Node {
    final String naam;
    String nummer;
    Node next;
    Node(String naam, String nummer) { this.naam = naam; this.nummer = nummer; }
}
private final Node[] buckets = new Node[4];
private int size;

private int hash(String naam) {
    return Math.abs(naam.hashCode() % buckets.length);
}

public void zet(String naam, String nummer) {
    int index = hash(naam);
    for (Node n = buckets[index]; n != null; n = n.next) {
        if (n.naam.equals(naam)) {            // sleutel bestaat al: alleen de waarde vervangen
            n.nummer = nummer;
            return;
        }
    }
    Node nieuw = new Node(naam, nummer);      // nieuwe sleutel: vooraan in de bucket
    nieuw.next = buckets[index];
    buckets[index] = nieuw;
    size++;
}

public String zoek(String naam) {
    for (Node n = buckets[hash(naam)]; n != null; n = n.next) {
        if (n.naam.equals(naam)) return n.nummer;
    }
    return null;
}
```
Drie zaken die je moet kunnen uitleggen:
- **Bestaat de key al?** Dan vervang je de waarde en verandert `size` niet.
- **Nieuwe node vooraan** in de ketting is O(1), je moet niet naar het einde lopen.
- In de generieke versie is de array `Node<K, V>[]`. `new Node[capacity]` geeft een "unchecked" warning, want een array van een generiek type kan je niet rechtstreeks maken.

### Een set als zoekboom
```java
private static class Knoop {
    int waarde;
    Knoop left, right;
    Knoop(int waarde) { this.waarde = waarde; }
}
private Knoop root;
private int size;

public void add(int waarde) {
    if (root == null) {
        root = new Knoop(waarde);
        size++;
    } else {
        add(root, waarde);
    }
}

private void add(Knoop parent, int waarde) {
    if (waarde == parent.waarde) return;                  // set: duplicaat negeren
    if (waarde < parent.waarde) {
        if (parent.left == null) { parent.left = new Knoop(waarde); size++; }
        else add(parent.left, waarde);
    } else {
        if (parent.right == null) { parent.right = new Knoop(waarde); size++; }
        else add(parent.right, waarde);
    }
}

public boolean contains(int waarde) {
    Knoop k = root;
    while (k != null) {
        if (waarde == k.waarde) return true;
        k = waarde < k.waarde ? k.left : k.right;         // telkens maar een kant op
    }
    return false;
}

public void inOrder(Consumer<Integer> actie) { inOrder(root, actie); }

private void inOrder(Knoop k, Consumer<Integer> actie) {
    if (k == null) return;
    inOrder(k.left, actie);
    actie.accept(k.waarde);
    inOrder(k.right, actie);
}
```
In jouw generieke versie wordt `<` een `compareTo`. Bewaar het resultaat in een variabele, zodat je maar één keer vergelijkt.

### Verwijderen uit een zoekboom
```java
public void verwijder(int waarde) { root = verwijder(root, waarde); }

// geeft de wortel van de aangepaste deelboom terug
private Knoop verwijder(Knoop k, int waarde) {
    if (k == null) return null;                                    // niet gevonden
    if (waarde < k.waarde) k.left = verwijder(k.left, waarde);
    else if (waarde > k.waarde) k.right = verwijder(k.right, waarde);
    else if (k.left == null) { size--; return k.right; }           // blad of enkel een rechterkind
    else if (k.right == null) { size--; return k.left; }           // enkel een linkerkind
    else {                                                         // twee kinderen
        Knoop opvolger = k.right;
        while (opvolger.left != null) opvolger = opvolger.left;    // kleinste van rechts
        k.waarde = opvolger.waarde;
        k.right = verwijder(k.right, opvolger.waarde);             // daar size-- doen
    }
    return k;
}
```
Drie gevallen: een blad verdwijnt, een node met één kind wordt vervangen door dat kind, een node met twee kinderen krijgt de waarde van de **kleinste uit de rechtertak**. Zo blijft links kleiner en rechts groter.

### De meetresultaten verklaren
Uit de opgave: ArraySet doet bij 1000 keer toevoegen 499 500 keer `equals` en nul keer `compareTo`. Dat is ½·n·(n−1): elk nieuw element wordt met alle vorige vergeleken. TreeSet doet nul keer `equals` en ongeveer 16 000 keer `compareTo`, of zo'n 16 per element. log₂(1000) is ongeveer 10. Een random boom is niet perfect in evenwicht, vandaar iets meer.

## Dit kan je gevraagd worden
Oefenvragen op maat van de opgave, geen lijst van echte examenvragen.
1. **Voeg `remove(K key)` of `containsKey` toe** aan je HashMap.
2. **Laat de HashMap groeien** als hij te vol zit. Let op: elke key moet opnieuw gehasht worden.
3. **Maak `hashCode` expres slecht** en voorspel wat de meting geeft.
4. **Bereken de hoogte** van de boom, tel de bladeren, of geef het grootste element.
5. **Doorloop de set dalend.** Wissel links en rechts in de in-order methode.
6. **Verbeter `contains`** in de gegeven `TreeSet`. Zie de eerste typische fout.

## Typische fouten
- **`contains` in de gegeven `TreeSet` benut de boom niet.** Die zoekt met `equals` in de linkertak **of** de rechtertak en kan zo alle nodes bezoeken: O(n). Met `compareTo` ga je maar één kant op.
- **Lege boom.** `toList()` en `traverseInOrder` in de democode starten met `root` en gooien een `NullPointerException` als die `null` is.
- **`equals` en `compareTo` niet op hetzelfde attribuut.** Een `HashMap` en een `TreeSet` vinden dan andere dingen "gelijk".
- **`size++` vergeten of op de verkeerde plaats**, bijvoorbeeld ook bij een duplicaat.
- **`==` in plaats van `equals`** voor de key. Bij het meten maak je nieuwe objecten "Pol1", dus `==` vindt niets.
- **De meting vervuilen:** tellers niet op 0 zetten na het vullen van de map.
- **Random objecten met dezelfde naam** worden als duplicaat geweigerd, waardoor `size` kleiner dan 1000 kan zijn.

## Onthoud
- `put`: index, ketting aflopen, vervangen of vooraan bijzetten.
- `TreeSet.add`: `compareTo` 0 is een duplicaat, dus niets doen.
- Vergroot je de array, dan verandert de modulo en moet alles herverdeeld worden.
