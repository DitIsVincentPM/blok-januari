const r = String.raw
export default [{
  id:'mergesort-generiek', lesson:'42-m08-lijsten-sorteren', title:'Merge sort, generiek en stabiel', type:'java',
  q:'Schrijf `Sorteerder.mergeSort(lijst, comparator)`. De methode sorteert de meegegeven lijst **zelf** (ze geeft niets terug).\n\n- Het is O(n log n): voor 1000 elementen zijn hoogstens 20 000 vergelijkingen toegelaten. Selection sort heeft er 499 500 nodig.\n- De sortering is **stabiel**: elementen die volgens de comparator gelijk zijn, houden hun volgorde.\n- Een lege lijst en een lijst met één element mogen.\n\nSchrijf het algoritme zelf, dus zonder `List.sort`, `Collections.sort` of `stream().sorted()`.',
  hints:['Splitsen tot stukken van hoogstens één element, daarna telkens twee gesorteerde stukken samenvoegen.', '`mergeSort(lijst, from, midden)`, `mergeSort(lijst, midden + 1, to)`, `merge(...)`, met `from` en `to` inclusief.', 'Stabiel: neem bij gelijkheid het element van **links**, dus `compare(links, rechts) <= 0`.', 'Vergeet na de hoofdlus de rest van links en rechts niet.'],
  why:'Elke laag van de recursie kost samen `n` stappen en er zijn ongeveer log₂(n) lagen. De hulplijst kost O(n) geheugen. Dat is de prijs tegenover selection sort.',
  files:{ 'Sorteerder.java':r`import java.util.*;

public class Sorteerder {
    public static <T> void mergeSort(List<T> lijst, Comparator<? super T> comparator) {
        throw new UnsupportedOperationException("mergeSort is nog niet geschreven");
    }
}
` },
  solution:{ 'Sorteerder.java':r`import java.util.*;

public class Sorteerder {
    public static <T> void mergeSort(List<T> lijst, Comparator<? super T> comparator) {
        mergeSort(lijst, 0, lijst.size() - 1, comparator);
    }

    private static <T> void mergeSort(List<T> lijst, int from, int to, Comparator<? super T> comparator) {
        if (from >= to) return;                       // hoogstens 1 element: al gesorteerd
        int midden = from + (to - from) / 2;
        mergeSort(lijst, from, midden, comparator);
        mergeSort(lijst, midden + 1, to, comparator);
        merge(lijst, from, midden, to, comparator);
    }

    private static <T> void merge(List<T> lijst, int from, int midden, int to, Comparator<? super T> comparator) {
        List<T> samen = new ArrayList<>(to - from + 1);
        int links = from, rechts = midden + 1;
        while (links <= midden && rechts <= to) {
            if (comparator.compare(lijst.get(links), lijst.get(rechts)) <= 0) samen.add(lijst.get(links++));
            else samen.add(lijst.get(rechts++));
        }
        while (links <= midden) samen.add(lijst.get(links++));
        while (rechts <= to) samen.add(lijst.get(rechts++));
        for (int i = 0; i < samen.size(); i++) lijst.set(from + i, samen.get(i));
    }
}
` },
  tests:r`import java.util.*;

public class Tests {
    // De ingebouwde sort is hier uitgeschakeld: je schrijft het algoritme zelf.
    static class Lijst<T> extends ArrayList<T> {
        Lijst(Collection<T> bron) { super(bron); }
        @Override public void sort(Comparator<? super T> c) { throw new UnsupportedOperationException("schrijf merge sort zelf, zonder List.sort"); }
    }

    static <T> List<T> sorteer(List<T> bron, Comparator<? super T> c) {
        List<T> lijst = new Lijst<>(bron);
        Sorteerder.mergeSort(lijst, c);
        return lijst;
    }

    public static void main(String[] args) {
        Comparator<Integer> oplopend = Comparator.naturalOrder();
        T.eq("zes getallen", List.of(1, 2, 3, 5, 8, 9), () -> sorteer(List.of(5, 2, 8, 1, 9, 3), oplopend));
        T.eq("dalend via de comparator", List.of(9, 8, 5, 3, 2, 1), () -> sorteer(List.of(5, 2, 8, 1, 9, 3), Comparator.reverseOrder()));
        T.eq("dubbels blijven behouden", List.of(1, 2, 2, 2, 7), () -> sorteer(List.of(2, 7, 2, 1, 2), oplopend));
        T.eq("lege lijst", List.of(), () -> sorteer(List.<Integer>of(), oplopend));
        T.eq("een element", List.of(4), () -> sorteer(List.of(4), oplopend));
        T.eq("stabiel: gelijke lengte houdt de volgorde", List.of("ui", "ei", "peer", "kers", "banaan"), () -> sorteer(List.of("peer", "ui", "banaan", "kers", "ei"), Comparator.comparingInt(String::length)));
        List<Integer> veel = new ArrayList<>();
        Random random = new Random(7);
        for (int i = 0; i < 1000; i++) veel.add(random.nextInt(500));
        List<Integer> verwacht = new ArrayList<>(veel);
        Collections.sort(verwacht);
        T.ok("1000 willekeurige getallen", () -> sorteer(veel, oplopend).equals(verwacht));
        T.ok("hoogstens 20 000 vergelijkingen voor 1000 elementen", () -> {
            int[] n = { 0 };
            sorteer(veel, (a, b) -> { n[0]++; return a.compareTo(b); });
            if (n[0] > 20000) throw new IllegalStateException(n[0] + " vergelijkingen, dat is te veel voor O(n log n)");
            return true;
        });
    }
}
`,
}, {
  id:'gp-ketting', lesson:'43-m08-groeiproject', title:'Pas aan: gelinkte lijst met tail', type:'java',
  q:'`Ketting<T>` is een enkelvoudig gelinkte lijst met enkel een referentie naar de eerste schakel. Breid ze uit.\n\n1. `addLast(waarde)` in **O(1)**, met een extra referentie `tail`. `addFirst` moet `tail` ook juist houden.\n2. `remove(index)`: verwijdert en geeft de waarde terug. Een ongeldige index geeft een `IndexOutOfBoundsException`. Denk aan de eerste, de laatste en de enige schakel.\n3. `keerOm()`: draait de volgorde om door de `next`-referenties om te buigen, zonder nieuwe lijst.\n\nNa elke combinatie van methoden moeten `addFirst`, `addLast` en `getSize` blijven kloppen. Met `addLast` en `remove(0)` heb je meteen een queue.',
  hints:['Teken de schakels op papier, voor en na.', 'Lege lijst: `root` en `tail` wijzen allebei naar de nieuwe schakel.', 'Verwijder je de laatste schakel, dan wordt de vorige de `tail`. Verwijder je de enige, dan worden beide `null`.', 'Omkeren: houd `vorige`, `huidige` en `volgende` bij. Bewaar `huidige.next` **voor** je die ombuigt.'],
  why:'Met `tail` is achteraan toevoegen O(1). Achteraan **verwijderen** blijft O(n): je moet de voorlaatste schakel nog altijd zoeken. Een dubbel gelinkte lijst zoals `java.util.LinkedList` lost dat op.',
  files:{ 'Ketting.java':r`public class Ketting<T> {
    private static class Schakel<T> {
        T waarde;
        Schakel<T> next;
        Schakel(T waarde) { this.waarde = waarde; }
    }

    private Schakel<T> root;
    private int size;

    public void addFirst(T waarde) {
        Schakel<T> nieuw = new Schakel<>(waarde);
        nieuw.next = root;
        root = nieuw;
        size++;
    }

    public T get(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException("index: " + index);
        Schakel<T> schakel = root;
        for (int i = 0; i < index; i++) schakel = schakel.next;
        return schakel.waarde;
    }

    public int getSize() { return size; }

    public void addLast(T waarde) {
        throw new UnsupportedOperationException("addLast is nog niet geschreven");
    }

    public T remove(int index) {
        throw new UnsupportedOperationException("remove is nog niet geschreven");
    }

    public void keerOm() {
        throw new UnsupportedOperationException("keerOm is nog niet geschreven");
    }

    @Override
    public String toString() {
        StringBuilder tekst = new StringBuilder("[");
        for (Schakel<T> s = root; s != null; s = s.next) {
            tekst.append(s.waarde);
            if (s.next != null) tekst.append(", ");
        }
        return tekst.append("]").toString();
    }
}
` },
  solution:{ 'Ketting.java':r`public class Ketting<T> {
    private static class Schakel<T> {
        T waarde;
        Schakel<T> next;
        Schakel(T waarde) { this.waarde = waarde; }
    }

    private Schakel<T> root;
    private Schakel<T> tail;
    private int size;

    public void addFirst(T waarde) {
        Schakel<T> nieuw = new Schakel<>(waarde);
        nieuw.next = root;
        root = nieuw;
        if (tail == null) tail = nieuw;            // de lijst was leeg
        size++;
    }

    public T get(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException("index: " + index);
        Schakel<T> schakel = root;
        for (int i = 0; i < index; i++) schakel = schakel.next;
        return schakel.waarde;
    }

    public int getSize() { return size; }

    public void addLast(T waarde) {
        if (root == null) {
            addFirst(waarde);
            return;
        }
        tail.next = new Schakel<>(waarde);
        tail = tail.next;
        size++;
    }

    public T remove(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException("index: " + index);
        T waarde;
        if (index == 0) {
            waarde = root.waarde;
            root = root.next;
            if (root == null) tail = null;         // dat was de enige schakel
        } else {
            Schakel<T> voor = root;
            for (int i = 1; i < index; i++) voor = voor.next;
            waarde = voor.next.waarde;
            voor.next = voor.next.next;
            if (voor.next == null) tail = voor;    // dat was de laatste schakel
        }
        size--;
        return waarde;
    }

    public void keerOm() {
        Schakel<T> vorige = null, huidige = root;
        tail = root;
        while (huidige != null) {
            Schakel<T> volgende = huidige.next;    // eerst de rest vasthouden
            huidige.next = vorige;
            vorige = huidige;
            huidige = volgende;
        }
        root = vorige;
    }

    @Override
    public String toString() {
        StringBuilder tekst = new StringBuilder("[");
        for (Schakel<T> s = root; s != null; s = s.next) {
            tekst.append(s.waarde);
            if (s.next != null) tekst.append(", ");
        }
        return tekst.append("]").toString();
    }
}
` },
  tests:r`public class Tests {
    static Ketting<String> van(String... waarden) {
        Ketting<String> k = new Ketting<>();
        for (String w : waarden) k.addLast(w);
        return k;
    }

    public static void main(String[] args) throws Exception {
        T.eq("addLast op een lege lijst en daarna", "[a, b, c] 3", () -> { var k = van("a", "b", "c"); return k + " " + k.getSize(); });
        T.eq("addFirst en addLast door elkaar", "[z, a, b]", () -> { var k = new Ketting<String>(); k.addFirst("a"); k.addLast("b"); k.addFirst("z"); return k.toString(); });
        T.eq("remove in het midden", "b [a, c] 2", () -> { var k = van("a", "b", "c"); return k.remove(1) + " " + k + " " + k.getSize(); });
        T.eq("remove vooraan", "a [b, c]", () -> { var k = van("a", "b", "c"); return k.remove(0) + " " + k; });
        T.eq("remove achteraan, dan addLast", "c [a, b, d]", () -> { var k = van("a", "b", "c"); String weg = k.remove(2); k.addLast("d"); return weg + " " + k; });
        T.eq("remove van de enige schakel, dan addLast", "[x, y]", () -> { var k = van("a"); k.remove(0); k.addLast("x"); k.addLast("y"); return k.toString(); });
        T.gooit("remove met index gelijk aan size", IndexOutOfBoundsException.class, () -> van("a").remove(1));
        T.gooit("remove met negatieve index", IndexOutOfBoundsException.class, () -> van("a").remove(-1));
        T.gooit("remove op een lege lijst", IndexOutOfBoundsException.class, () -> new Ketting<String>().remove(0));
        T.eq("keerOm", "[c, b, a] 3", () -> { var k = van("a", "b", "c"); k.keerOm(); return k + " " + k.getSize(); });
        T.eq("keerOm, dan achteraan en vooraan toevoegen", "[z, b, a, x]", () -> { var k = van("a", "b"); k.keerOm(); k.addLast("x"); k.addFirst("z"); return k.toString(); });
        T.eq("keerOm op een lege lijst en op een element", "[a] [b]", () -> { var k = new Ketting<String>(); k.keerOm(); k.addLast("a"); String een = k.toString(); k.keerOm(); k.remove(0); k.addLast("b"); return een + " " + k; });
        T.eq("werkt als queue: eerst erin, eerst eruit", "1 2 3", () -> { var k = van("1", "2"); String s = k.remove(0); k.addLast("3"); return s + " " + k.remove(0) + " " + k.remove(0); });
        // In een aparte thread, zodat een trage versie een duidelijke melding geeft.
        int[] gehaald = { 0 };
        Thread t = new Thread(() -> { try { Ketting<Integer> k = new Ketting<>(); for (int i = 0; i < 300000; i++) k.addLast(i); gehaald[0] = k.getSize(); } catch (UnsupportedOperationException e) { gehaald[0] = -1; } });
        t.setDaemon(true); t.start(); t.join(5000);
        T.ok("addLast is O(1): 300 000 keer toevoegen", () -> { if (t.isAlive()) throw new IllegalStateException("duurt te lang, loop je telkens de hele ketting af?"); return gehaald[0] == 300000; });
    }
}
`,
}, {
  id:'zoekboom', lesson:'44-m09-maps-bomen', title:'Binaire zoekboom', type:'java',
  q:'Bouw een generieke `Zoekboom<T>` die zich gedraagt als een `Set`: kleiner gaat links, groter gaat rechts.\n\n- `add(waarde)`: `true` als de waarde nieuw is. Een duplicaat voeg je niet toe en geeft `false`.\n- `contains(waarde)`: gebruikt de boomstructuur. Je gaat per knoop maar **één kant** op.\n- `inOrder()`: alle waarden gesorteerd in een `List<T>`.\n- `hoogte()`: de grootste afstand van de root tot een blad. Een boom met één knoop heeft hoogte 0, een lege boom hoogte -1.\n- `getSize()`: het aantal waarden.\n\nDe boom hoeft zichzelf niet in evenwicht te houden. Bepaal gelijkheid met `compareTo`.',
  hints:['Bewaar het resultaat van `compareTo` in een variabele, dan vergelijk je maar één keer per knoop.', '`inOrder`: links, knoop, rechts. Geef een lijst mee aan een private recursieve methode.', 'Hoogte van een knoop: `1 + Math.max(hoogte(links), hoogte(rechts))`, en `-1` voor `null`.'],
  why:'Voeg je gesorteerde data toe, dan ontstaat een ketting en is `contains` weer O(n). De `TreeSet` van Java vermijdt dat met een boom die zichzelf in evenwicht houdt.',
  files:{ 'Zoekboom.java':r`import java.util.*;

public class Zoekboom<T extends Comparable<T>> {
    private static class Knoop<T> {
        final T waarde;
        Knoop<T> links, rechts;
        Knoop(T waarde) { this.waarde = waarde; }
    }

    private Knoop<T> root;
    private int size;

    public boolean add(T waarde) {
        throw new UnsupportedOperationException("add is nog niet geschreven");
    }

    public boolean contains(T waarde) {
        throw new UnsupportedOperationException("contains is nog niet geschreven");
    }

    public List<T> inOrder() {
        throw new UnsupportedOperationException("inOrder is nog niet geschreven");
    }

    public int hoogte() {
        throw new UnsupportedOperationException("hoogte is nog niet geschreven");
    }

    public int getSize() { return size; }
}
` },
  solution:{ 'Zoekboom.java':r`import java.util.*;

public class Zoekboom<T extends Comparable<T>> {
    private static class Knoop<T> {
        final T waarde;
        Knoop<T> links, rechts;
        Knoop(T waarde) { this.waarde = waarde; }
    }

    private Knoop<T> root;
    private int size;

    public boolean add(T waarde) {
        if (root == null) {
            root = new Knoop<>(waarde);
            size++;
            return true;
        }
        Knoop<T> knoop = root;
        while (true) {
            int verschil = waarde.compareTo(knoop.waarde);
            if (verschil == 0) return false;                     // set: duplicaat
            Knoop<T> volgende = verschil < 0 ? knoop.links : knoop.rechts;
            if (volgende == null) {
                if (verschil < 0) knoop.links = new Knoop<>(waarde);
                else knoop.rechts = new Knoop<>(waarde);
                size++;
                return true;
            }
            knoop = volgende;
        }
    }

    public boolean contains(T waarde) {
        Knoop<T> knoop = root;
        while (knoop != null) {
            int verschil = waarde.compareTo(knoop.waarde);
            if (verschil == 0) return true;
            knoop = verschil < 0 ? knoop.links : knoop.rechts;   // maar een kant op
        }
        return false;
    }

    public List<T> inOrder() {
        List<T> lijst = new ArrayList<>();
        inOrder(root, lijst);
        return lijst;
    }

    private void inOrder(Knoop<T> knoop, List<T> lijst) {
        if (knoop == null) return;
        inOrder(knoop.links, lijst);
        lijst.add(knoop.waarde);
        inOrder(knoop.rechts, lijst);
    }

    public int hoogte() { return hoogte(root); }

    private int hoogte(Knoop<T> knoop) {
        return knoop == null ? -1 : 1 + Math.max(hoogte(knoop.links), hoogte(knoop.rechts));
    }

    public int getSize() { return size; }
}
` },
  tests:r`import java.util.*;

public class Tests {
    static int tellingen;
    static class Getal implements Comparable<Getal> {
        final int g;
        Getal(int g) { this.g = g; }
        public int compareTo(Getal a) { tellingen++; return Integer.compare(g, a.g); }
    }

    static Zoekboom<Integer> boom(int... waarden) {
        Zoekboom<Integer> b = new Zoekboom<>();
        for (int w : waarden) b.add(w);
        return b;
    }

    // Eerst het midden toevoegen geeft een boom in evenwicht.
    static void vul(Zoekboom<Getal> b, int van, int tot) {
        if (van > tot) return;
        int m = (van + tot) / 2;
        b.add(new Getal(m)); vul(b, van, m - 1); vul(b, m + 1, tot);
    }

    public static void main(String[] args) {
        T.eq("add en inOrder", List.of(20, 30, 40, 50, 60, 70), () -> boom(50, 30, 70, 20, 40, 60).inOrder());
        T.eq("add geeft false bij een duplicaat", "true false 1", () -> { Zoekboom<Integer> b = new Zoekboom<>(); return b.add(1000) + " " + b.add(1000) + " " + b.getSize(); });
        T.eq("duplicaat dieper in de boom", 4, () -> boom(50, 30, 70, 40, 40, 70).getSize());
        T.eq("contains", "true true false false", () -> { var b = boom(50, 30, 70, 20); return b.contains(50) + " " + b.contains(20) + " " + b.contains(65) + " " + b.contains(10); });
        T.eq("lege boom", "false [] -1 0", () -> { var b = boom(); return b.contains(1) + " " + b.inOrder() + " " + b.hoogte() + " " + b.getSize(); });
        T.eq("hoogte van een knoop", 0, () -> boom(5).hoogte());
        T.eq("hoogte in evenwicht en als ketting", "2 4", () -> boom(50, 30, 70, 20, 40, 60).hoogte() + " " + boom(1, 2, 3, 4, 5).hoogte());
        T.eq("hoogte met de diepste tak links", 3, () -> boom(50, 30, 70, 20, 10).hoogte());
        T.eq("werkt met String", List.of("Bo", "Cas", "An").stream().sorted().toList(), () -> { Zoekboom<String> b = new Zoekboom<>(); b.add("Bo"); b.add("Cas"); b.add("An"); return b.inOrder(); });
        T.ok("contains gaat maar een kant op: weinig vergelijkingen bij 1023 waarden", () -> {
            Zoekboom<Getal> b = new Zoekboom<>(); vul(b, 1, 1023);
            tellingen = 0;
            boolean gevonden = b.contains(new Getal(1023)) && !b.contains(new Getal(5000));
            if (tellingen > 60) throw new IllegalStateException(tellingen + " vergelijkingen voor twee keer zoeken, verwacht ongeveer 20");
            return gevonden && tellingen > 0;
        });
    }
}
`,
}, {
  id:'gp-hashtabel', lesson:'45-m09-groeiproject', title:'Pas aan: een eigen HashMap laten groeien', type:'java',
  q:'`HashTabel<K, V>` werkt met buckets, maar heeft er altijd vijf. Pas ze aan.\n\n1. `remove(key)`: verwijdert de key en geeft de oude waarde terug, of `null` als de key er niet is.\n2. `containsKey(key)`: `true` als de key bestaat, ook als de **waarde** `null` is.\n3. **Groeien**: zodra er na een `put` meer elementen zijn dan 75% van het aantal buckets, verdubbel je het aantal buckets. Alles moet daarna terug te vinden zijn.\n4. Er zit een fout in `index`: sommige keys geven een negatieve index. Herstel dat.\n\nEen `null` als key komt niet voor.',
  hints:['`Math.abs(Integer.MIN_VALUE)` is nog altijd negatief. Doe eerst de modulo en dan pas `abs`.', 'Na het verdubbelen geeft `hashCode() % buckets.length` een andere index. Elke node moet dus opnieuw geplaatst worden.', 'Verwijderen uit een bucket is verwijderen uit een ketting: onthoud de vorige node.', 'Laat `get`, `put` en `containsKey` dezelfde private methode `zoekNode(key)` gebruiken.'],
  why:'Eén keer groeien kost O(n), maar het gebeurt steeds minder vaak. Gemiddeld blijft `put` O(1). De echte `HashMap` groeit ook bij 75%: dat heet de load factor.',
  files:{ 'HashTabel.java':r`public class HashTabel<K, V> {
    private static class Node<K, V> {
        final K key;
        V value;
        Node<K, V> next;
        Node(K key, V value) { this.key = key; this.value = value; }
    }

    private Node<K, V>[] buckets = maak(5);
    private int size;

    @SuppressWarnings("unchecked")
    private static <K, V> Node<K, V>[] maak(int aantal) { return (Node<K, V>[]) new Node[aantal]; }

    private int index(K key) { return Math.abs(key.hashCode()) % buckets.length; }

    public void put(K key, V value) {
        int index = index(key);
        for (Node<K, V> n = buckets[index]; n != null; n = n.next) {
            if (n.key.equals(key)) {
                n.value = value;
                return;
            }
        }
        Node<K, V> nieuw = new Node<>(key, value);
        nieuw.next = buckets[index];
        buckets[index] = nieuw;
        size++;
    }

    public V get(K key) {
        for (Node<K, V> n = buckets[index(key)]; n != null; n = n.next) {
            if (n.key.equals(key)) return n.value;
        }
        return null;
    }

    public V remove(K key) {
        throw new UnsupportedOperationException("remove is nog niet geschreven");
    }

    public boolean containsKey(K key) {
        throw new UnsupportedOperationException("containsKey is nog niet geschreven");
    }

    public int getSize() { return size; }

    public int getAantalBuckets() { return buckets.length; }
}
` },
  solution:{ 'HashTabel.java':r`public class HashTabel<K, V> {
    private static class Node<K, V> {
        final K key;
        V value;
        Node<K, V> next;
        Node(K key, V value) { this.key = key; this.value = value; }
    }

    private Node<K, V>[] buckets = maak(5);
    private int size;

    @SuppressWarnings("unchecked")
    private static <K, V> Node<K, V>[] maak(int aantal) { return (Node<K, V>[]) new Node[aantal]; }

    private int index(K key) { return Math.abs(key.hashCode() % buckets.length); }

    private Node<K, V> zoekNode(K key) {
        for (Node<K, V> n = buckets[index(key)]; n != null; n = n.next) {
            if (n.key.equals(key)) return n;
        }
        return null;
    }

    public void put(K key, V value) {
        Node<K, V> bestaand = zoekNode(key);
        if (bestaand != null) {
            bestaand.value = value;
            return;
        }
        plaats(new Node<>(key, value));
        size++;
        if (size > buckets.length * 0.75) groei();
    }

    private void plaats(Node<K, V> node) {
        int index = index(node.key);
        node.next = buckets[index];
        buckets[index] = node;
    }

    private void groei() {
        Node<K, V>[] oud = buckets;
        buckets = maak(oud.length * 2);
        for (Node<K, V> node : oud) {
            while (node != null) {
                Node<K, V> volgende = node.next;     // plaats() wijzigt next
                plaats(node);
                node = volgende;
            }
        }
    }

    public V get(K key) {
        Node<K, V> node = zoekNode(key);
        return node == null ? null : node.value;
    }

    public V remove(K key) {
        int index = index(key);
        Node<K, V> vorige = null;
        for (Node<K, V> n = buckets[index]; n != null; n = n.next) {
            if (n.key.equals(key)) {
                if (vorige == null) buckets[index] = n.next;
                else vorige.next = n.next;
                size--;
                return n.value;
            }
            vorige = n;
        }
        return null;
    }

    public boolean containsKey(K key) { return zoekNode(key) != null; }

    public int getSize() { return size; }

    public int getAantalBuckets() { return buckets.length; }
}
` },
  tests:r`import java.util.*;

public class Tests {
    /** Een key waarvan we de hashCode zelf kiezen. */
    record Sleutel(String naam, int hash) { @Override public int hashCode() { return hash; } }

    static HashTabel<String, Integer> van(String... keys) {
        HashTabel<String, Integer> t = new HashTabel<>();
        for (int i = 0; i < keys.length; i++) t.put(keys[i], i);
        return t;
    }

    public static void main(String[] args) {
        T.eq("put en get blijven werken", "0 1 null", () -> { var t = van("An", "Bo"); return t.get("An") + " " + t.get("Bo") + " " + t.get("Cas"); });
        T.eq("put op een bestaande key vervangt enkel de waarde", "9 1", () -> { var t = van("An"); t.put("An", 9); return t.get("An") + " " + t.getSize(); });
        T.eq("remove geeft de oude waarde", "1 null 1", () -> { var t = van("An", "Bo"); return t.remove("Bo") + " " + t.get("Bo") + " " + t.getSize(); });
        T.eq("remove van een onbekende key", "null 1", () -> { var t = van("An"); return t.remove("Bo") + " " + t.getSize(); });
        for (int weg = 0; weg < 3; weg++) {
            int w = weg;
            T.eq("remove uit een bucket met drie botsende keys, key " + weg, "[null, 1, 2] 2".replace("null, 1, 2", w == 0 ? "null, 1, 2" : w == 1 ? "0, null, 2" : "0, 1, null"), () -> {
                HashTabel<Sleutel, Integer> t = new HashTabel<>();
                List<Sleutel> s = List.of(new Sleutel("a", 8), new Sleutel("b", 8), new Sleutel("c", 8));
                for (int i = 0; i < 3; i++) t.put(s.get(i), i);
                t.remove(s.get(w));
                return "[" + t.get(s.get(0)) + ", " + t.get(s.get(1)) + ", " + t.get(s.get(2)) + "] " + t.getSize();
            });
        }
        T.eq("containsKey, ook met null als waarde", "true true false", () -> { var t = van("An"); t.put("Bo", null); return t.containsKey("An") + " " + t.containsKey("Bo") + " " + t.containsKey("Cas"); });
        T.eq("keys met een negatieve hashCode, ook Integer.MIN_VALUE", "7 8", () -> { HashTabel<Sleutel, Integer> t = new HashTabel<>(); Sleutel a = new Sleutel("a", -3), b = new Sleutel("b", Integer.MIN_VALUE); t.put(a, 7); t.put(b, 8); return t.get(a) + " " + t.get(b); });
        T.eq("drie elementen passen nog in vijf buckets, het vierde niet", "5 10", () -> { var t = van("An", "Bo", "Cas"); int voor = t.getAantalBuckets(); t.put("Dirk", 3); return voor + " " + t.getAantalBuckets(); });
        T.eq("na 1000 keer put zijn er genoeg buckets", 2560, () -> { HashTabel<Integer, Integer> t = new HashTabel<>(); for (int i = 0; i < 1000; i++) t.put(i * 7 - 3000, i); return t.getAantalBuckets(); });
        T.ok("na het groeien is alles terug te vinden", () -> { HashTabel<Integer, Integer> t = new HashTabel<>(); for (int i = 0; i < 1000; i++) t.put(i * 7 - 3000, i); for (int i = 0; i < 1000; i++) if (!Integer.valueOf(i).equals(t.get(i * 7 - 3000))) return false; return t.getSize() == 1000; });
    }
}
`,
}, {
  id:'race-tickets', lesson:'46-m10-threads', title:'Los de race condition op', type:'java',
  q:'Vier kassa\'s verkopen tegelijk tickets voor hetzelfde concert. Met één thread klopt alles. Met vier threads worden er meer of minder tickets geteld dan er zijn.\n\nMaak `Ticketverkoop` thread-safe:\n\n- `verkoop(kassa)` geeft `true` als er een ticket verkocht is, en `false` als alles uitverkocht is.\n- Elk ticket wordt precies één keer verkocht. `getVrij()` eindigt op 0 en nooit daaronder.\n- `getVerkocht()` en de som van `getVerkochtDoor(kassa)` kloppen met het aantal keer `true`.\n\nJe kiest zelf: `synchronized`, een `Lock`, of klassen uit `java.util.concurrent`. De tests draaien vijf rondes met telkens 200 000 tickets.',
  hints:['`vrij--` is lezen, verlagen en schrijven. Tussen die stappen kan een andere thread binnenkomen.', 'Ook "controleren of er nog vrij is" en "verlagen" horen samen in één ondeelbaar stuk.', 'Alleen `vrij` beschermen is niet genoeg: `verkocht` en de `HashMap` zijn ook gedeeld.', 'De eenvoudigste oplossing: `public synchronized boolean verkoop(String kassa)`.'],
  why:'Kies je voor `AtomicInteger`, dan is `if (vrij.get() > 0) vrij.decrementAndGet()` nog altijd fout: er zitten twee aparte stappen in. Je hebt dan `getAndUpdate(v -> v > 0 ? v - 1 : 0) > 0` nodig, plus een `ConcurrentHashMap` met `merge`.\n\nLock altijd op het gedeelde object, niet op `this` van een `Runnable`.',
  files:{ 'Ticketverkoop.java':r`import java.util.*;

public class Ticketverkoop {
    private int vrij;
    private int verkocht;
    private final Map<String, Integer> perKassa = new HashMap<>();

    public Ticketverkoop(int aantal) { this.vrij = aantal; }

    public boolean verkoop(String kassa) {
        if (vrij <= 0) return false;
        vrij--;
        verkocht++;
        perKassa.merge(kassa, 1, Integer::sum);
        return true;
    }

    public int getVrij() { return vrij; }

    public int getVerkocht() { return verkocht; }

    public int getVerkochtDoor(String kassa) { return perKassa.getOrDefault(kassa, 0); }
}
` },
  solution:{ 'Ticketverkoop.java':r`import java.util.*;

public class Ticketverkoop {
    private int vrij;
    private int verkocht;
    private final Map<String, Integer> perKassa = new HashMap<>();

    public Ticketverkoop(int aantal) { this.vrij = aantal; }

    public synchronized boolean verkoop(String kassa) {
        if (vrij <= 0) return false;                 // controleren en wijzigen in hetzelfde blok
        vrij--;
        verkocht++;
        perKassa.merge(kassa, 1, Integer::sum);
        return true;
    }

    public synchronized int getVrij() { return vrij; }

    public synchronized int getVerkocht() { return verkocht; }

    public synchronized int getVerkochtDoor(String kassa) { return perKassa.getOrDefault(kassa, 0); }
}
` },
  tests:r`import java.util.*;
import java.util.concurrent.CountDownLatch;

public class Tests {
    static final int TICKETS = 200000, KASSAS = 4;

    public static void main(String[] args) throws Exception {
        T.eq("met een thread klopt alles", "true true false 0 2", () -> { Ticketverkoop t = new Ticketverkoop(2); return t.verkoop("a") + " " + t.verkoop("a") + " " + t.verkoop("a") + " " + t.getVrij() + " " + t.getVerkocht(); });
        T.eq("kassa zonder verkoop", 0, () -> new Ticketverkoop(2).getVerkochtDoor("x"));
        // Vijf rondes. We onthouden de eerste ronde die misgaat.
        String gelukt = null, geteld = null, vrij = null, kassa = null;
        for (int ronde = 1; ronde <= 5; ronde++) {
            Ticketverkoop verkoop = new Ticketverkoop(TICKETS);
            long[] ja = new long[KASSAS];
            CountDownLatch start = new CountDownLatch(1);
            List<Thread> threads = new ArrayList<>();
            for (int k = 0; k < KASSAS; k++) {
                int nr = k;
                Thread t = new Thread(() -> {
                    try { start.await(); } catch (InterruptedException e) { return; }
                    long n = 0;
                    while (verkoop.verkoop("kassa" + nr)) n++;
                    ja[nr] = n;
                });
                t.setDaemon(true);
                threads.add(t);
                t.start();
            }
            start.countDown();
            for (Thread t : threads) t.join();
            long som = 0, perKassa = 0;
            for (int k = 0; k < KASSAS; k++) { som += ja[k]; perKassa += verkoop.getVerkochtDoor("kassa" + k); }
            if (gelukt == null && som != TICKETS) gelukt = "ronde " + ronde + ": " + som + " keer true voor " + TICKETS + " tickets";
            if (geteld == null && verkoop.getVerkocht() != TICKETS) geteld = "ronde " + ronde + ": getVerkocht geeft " + verkoop.getVerkocht();
            if (vrij == null && verkoop.getVrij() != 0) vrij = "ronde " + ronde + ": getVrij geeft " + verkoop.getVrij();
            if (kassa == null && perKassa != TICKETS) kassa = "ronde " + ronde + ": de kassa's samen geven " + perKassa;
        }
        String a = gelukt, b = geteld, c = vrij, d = kassa;
        T.eq("vier threads: elk ticket precies een keer verkocht", "klopt", () -> a == null ? "klopt" : a);
        T.eq("vier threads: getVerkocht klopt", "klopt", () -> b == null ? "klopt" : b);
        T.eq("vier threads: niets meer vrij", "klopt", () -> c == null ? "klopt" : c);
        T.eq("vier threads: de som per kassa klopt", "klopt", () -> d == null ? "klopt" : d);
    }
}
`,
}, {
  id:'buffer-waitnotify', lesson:'47-m10-groeiproject', title:'Producer-consumer: een begrensde buffer', type:'java',
  q:'Producers en consumers delen een `Buffer<T>` met een vaste capaciteit. Schrijf ze met `synchronized`, `wait` en `notifyAll`, zoals `Parking` in de les over threads.\n\n- `voegToe(element)`: is de buffer vol, dan **wacht** de thread tot er plaats is.\n- `neem()`: is de buffer leeg, dan **wacht** de thread tot er iets is. Je krijgt het oudste element (FIFO).\n- `getAantal()`: hoeveel elementen er nu in zitten. Nooit meer dan de capaciteit.\n\nMeerdere threads roepen alle drie de methoden tegelijk op. Wacht zonder een lus die de processor bezig houdt. Een oplossing met `Lock` en `Condition` slaagt ook voor de tests, maar kan je beide uitleggen?',
  hints:['Een `Queue<T>` zoals `ArrayDeque` of `LinkedList` bewaart de elementen.', '`while (elementen.size() == capaciteit) wait();` en geen `if`.', 'Na elke wijziging `notifyAll()`, zowel in `voegToe` als in `neem`.', '`wait` en `notifyAll` mogen enkel binnen `synchronized` op hetzelfde object.'],
  why:'Waarom `while`? Na `notifyAll` worden alle wachtende threads wakker. Een andere kan het element al genomen hebben, dus elke thread controleert opnieuw. In echte code neem je een `ArrayBlockingQueue` met `put` en `take`: die doet precies dit.',
  files:{ 'Buffer.java':r`import java.util.*;

public class Buffer<T> {
    private final Queue<T> elementen = new ArrayDeque<>();
    private final int capaciteit;

    public Buffer(int capaciteit) { this.capaciteit = capaciteit; }

    public void voegToe(T element) throws InterruptedException {
        elementen.add(element);            // wacht nog niet, en is niet thread-safe
    }

    public T neem() throws InterruptedException {
        return elementen.remove();         // wacht nog niet, en is niet thread-safe
    }

    public int getAantal() { return elementen.size(); }
}
` },
  solution:{ 'Buffer.java':r`import java.util.*;

public class Buffer<T> {
    private final Queue<T> elementen = new ArrayDeque<>();
    private final int capaciteit;

    public Buffer(int capaciteit) { this.capaciteit = capaciteit; }

    public synchronized void voegToe(T element) throws InterruptedException {
        while (elementen.size() == capaciteit) {
            wait();                        // geeft de lock vrij tot iemand notifyAll oproept
        }
        elementen.add(element);
        notifyAll();                       // wachtende consumers mogen opnieuw kijken
    }

    public synchronized T neem() throws InterruptedException {
        while (elementen.isEmpty()) {
            wait();
        }
        T element = elementen.remove();
        notifyAll();                       // wachtende producers mogen opnieuw kijken
        return element;
    }

    public synchronized int getAantal() { return elementen.size(); }
}
` },
  tests:r`import java.util.*;
import java.util.concurrent.atomic.*;

public class Tests {
    interface Taak { void doe() throws Exception; }

    static Thread start(Taak taak, AtomicReference<Throwable> fout) {
        Thread t = new Thread(() -> { try { taak.doe(); } catch (Throwable e) { fout.compareAndSet(null, e); } });
        t.setDaemon(true);
        t.start();
        return t;
    }

    /** Wacht tot de thread wacht of gedaan heeft. Een juiste buffer komt hier meteen door. */
    static void totRust(Thread t) throws InterruptedException {
        for (int i = 0; i < 2000 && t.getState() != Thread.State.WAITING && t.isAlive(); i++) Thread.sleep(1);
    }

    static void klaar(List<Thread> threads) throws InterruptedException {
        long einde = System.currentTimeMillis() + 6000;
        for (Thread t : threads) t.join(Math.max(1, einde - System.currentTimeMillis()));
        for (Thread t : threads) if (t.isAlive()) throw new IllegalStateException("een thread wacht voor altijd, vergat je notifyAll?");
    }

    public static void main(String[] args) {
        T.eq("eerst erin, eerst eruit", "a b 1", () -> { Buffer<String> b = new Buffer<>(3); b.voegToe("a"); b.voegToe("b"); b.voegToe("c"); return b.neem() + " " + b.neem() + " " + b.getAantal(); });
        T.eq("producer wacht als de buffer vol is", "wacht 2, daarna klaar 2", () -> {
            Buffer<Integer> b = new Buffer<>(2);
            Thread t = start(() -> { b.voegToe(1); b.voegToe(2); b.voegToe(3); }, new AtomicReference<>());
            totRust(t);
            String eerst = (t.isAlive() ? "wacht " : "wacht niet ") + b.getAantal();
            if (!t.isAlive()) return eerst;
            b.neem();
            t.join(5000);
            return eerst + ", daarna " + (t.isAlive() ? "nog altijd bezig " : "klaar ") + b.getAantal();
        });
        T.eq("consumer wacht als de buffer leeg is", "wacht, daarna x", () -> {
            Buffer<String> b = new Buffer<>(2);
            AtomicReference<String> kreeg = new AtomicReference<>("niets");
            Thread t = start(() -> kreeg.set(b.neem()), new AtomicReference<>());
            totRust(t);
            if (!t.isAlive()) return "wacht niet";
            b.voegToe("x");
            t.join(5000);
            return "wacht, daarna " + kreeg.get();
        });
        for (int capaciteit : new int[] { 1, 5 })
            T.eq("drie producers en drie consumers, capaciteit " + capaciteit, "30000 elementen, som 450015000", () -> {
                Buffer<Integer> b = new Buffer<>(capaciteit);
                AtomicReference<Throwable> fout = new AtomicReference<>();
                AtomicLong som = new AtomicLong(), aantal = new AtomicLong();
                AtomicInteger volgende = new AtomicInteger();
                List<Thread> threads = new ArrayList<>();
                for (int i = 0; i < 3; i++) {
                    threads.add(start(() -> { for (int n = 0; n < 10000; n++) b.voegToe(volgende.incrementAndGet()); }, fout));
                    threads.add(start(() -> { for (int n = 0; n < 10000; n++) { som.addAndGet(b.neem()); aantal.incrementAndGet(); if (b.getAantal() > capaciteit) throw new IllegalStateException("meer elementen dan de capaciteit"); } }, fout));
                }
                try { klaar(threads); } catch (IllegalStateException e) { if (fout.get() == null) throw e; }
                if (fout.get() != null) throw new IllegalStateException("fout in een thread: " + fout.get());
                return aantal + " elementen, som " + som;
            });
    }
}
`,
}, {
  id:'gp-taken-pool', lesson:'49-m11-groeiproject', title:'Van Runnable naar Callable in een pool', type:'java',
  q:'Schrijf in `Taken` twee manieren om werk te verdelen.\n\n- `metThreads(List<Runnable> taken)`: elke taak krijgt een eigen `Thread`. Alle threads lopen **tegelijk**. De methode keert pas terug als ze allemaal klaar zijn.\n- `metPool(List<Callable<T>> taken, int poolgrootte)`: voert de taken uit in een **fixed thread pool** en geeft de resultaten terug, in de volgorde van de taken.\n  - De taken lopen tegelijk, maar nooit meer dan `poolgrootte`.\n  - Gooit een taak een exception, dan gooit `metPool` een `IllegalStateException` met de **echte** fout als oorzaak.\n  - De pool wordt altijd afgesloten, ook na een fout. Anders blijft het programma draaien.\n\nWord je tijdens het wachten onderbroken, dan mag de `InterruptedException` gewoon naar buiten.',
  hints:['Twee lussen: eerst alles starten, daarna op alles wachten.', '`submit(...)` geeft een `Future`. Bewaar ze allemaal voor je de eerste `get()` oproept.', 'Een fout in `call()` komt bij `get()` binnen als `ExecutionException`. De echte fout zit in `getCause()`.', '`pool.shutdown()` hoort in `finally`.'],
  why:'`start()` en `join()` in dezelfde lus, of `submit(taak).get()` in een lus, is de klassieke fout: het resultaat klopt, maar alles loopt na elkaar. `invokeAll` is een korte vorm die indient en wacht.',
  files:{ 'Taken.java':r`import java.util.*;
import java.util.concurrent.*;

public class Taken {
    public static void metThreads(List<Runnable> taken) throws InterruptedException {
        for (Runnable taak : taken) {
            taak.run();                    // loopt nu gewoon na elkaar in de huidige thread
        }
    }

    public static <T> List<T> metPool(List<Callable<T>> taken, int poolgrootte) throws InterruptedException {
        throw new UnsupportedOperationException("metPool is nog niet geschreven");
    }
}
` },
  solution:{ 'Taken.java':r`import java.util.*;
import java.util.concurrent.*;

public class Taken {
    public static void metThreads(List<Runnable> taken) throws InterruptedException {
        List<Thread> threads = new ArrayList<>();
        for (Runnable taak : taken) {
            Thread thread = new Thread(taak);
            threads.add(thread);
            thread.start();                // eerst alles starten
        }
        for (Thread thread : threads) {
            thread.join();                 // dan pas wachten
        }
    }

    public static <T> List<T> metPool(List<Callable<T>> taken, int poolgrootte) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(poolgrootte);
        try {
            List<Future<T>> futures = new ArrayList<>();
            for (Callable<T> taak : taken) {
                futures.add(pool.submit(taak));
            }
            List<T> resultaten = new ArrayList<>();
            for (Future<T> future : futures) {
                resultaten.add(future.get());
            }
            return resultaten;
        } catch (ExecutionException e) {
            throw new IllegalStateException("Een taak is mislukt", e.getCause());
        } finally {
            pool.shutdown();
        }
    }
}
` },
  tests:r`import java.io.IOException;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public class Tests {
    /** Lukt enkel als alle taken tegelijk bezig zijn: ze wachten op elkaar. */
    static boolean samen(CyclicBarrier hek) {
        try { hek.await(2, TimeUnit.SECONDS); return true; } catch (Exception e) { return false; }
    }

    static boolean gestopt(Set<Thread> threads) throws InterruptedException {
        for (Thread t : threads) { t.join(3000); if (t.isAlive()) return false; }
        return true;
    }

    public static void main(String[] args) {
        T.ok("metThreads: drie taken lopen tegelijk", () -> {
            CyclicBarrier hek = new CyclicBarrier(3);
            AtomicInteger gelukt = new AtomicInteger();
            Runnable taak = () -> { if (samen(hek)) gelukt.incrementAndGet(); };
            Taken.metThreads(List.of(taak, taak, taak));
            return gelukt.get() == 3;
        });
        T.eq("metThreads: keert pas terug als alles klaar is", 3, () -> {
            AtomicInteger klaar = new AtomicInteger();
            Runnable taak = () -> { try { Thread.sleep(150); } catch (InterruptedException e) { return; } klaar.incrementAndGet(); };
            Taken.metThreads(List.of(taak, taak, taak));
            return klaar.get();
        });
        T.eq("metPool: resultaten in de volgorde van de taken", List.of("traag", "snel", "snelst"), () -> Taken.metPool(List.<Callable<String>>of(() -> { Thread.sleep(100); return "traag"; }, () -> "snel", () -> "snelst"), 3));
        T.eq("metPool: geen taken geeft een lege lijst", List.of(), () -> Taken.metPool(new ArrayList<Callable<String>>(), 2));
        T.eq("metPool: drie taken lopen tegelijk in een pool van drie", List.of(true, true, true), () -> {
            CyclicBarrier hek = new CyclicBarrier(3);
            Callable<Boolean> taak = () -> samen(hek);
            return Taken.metPool(List.of(taak, taak, taak), 3);
        });
        T.ok("metPool: nooit meer dan twee tegelijk in een pool van twee", () -> {
            AtomicInteger bezig = new AtomicInteger(), max = new AtomicInteger();
            Callable<Integer> taak = () -> { max.accumulateAndGet(bezig.incrementAndGet(), Math::max); Thread.sleep(20); return bezig.decrementAndGet(); };
            Taken.metPool(Collections.nCopies(8, taak), 2);
            return max.get() >= 1 && max.get() <= 2;
        });
        T.ok("metPool: fout van een taak wordt de oorzaak van een IllegalStateException", () -> {
            try { Taken.metPool(List.<Callable<Integer>>of(() -> 1, () -> { throw new IOException("schijf vol"); }), 2); } catch (IllegalStateException e) { return e.getCause() instanceof IOException; }
            return false;
        });
        Set<Thread> threads = ConcurrentHashMap.newKeySet();
        T.ok("metPool: de pool is daarna afgesloten", () -> {
            Callable<Integer> taak = () -> { threads.add(Thread.currentThread()); return 1; };
            Taken.metPool(List.of(taak, taak), 2);
            return !threads.contains(Thread.currentThread()) && gestopt(threads);
        });
        T.ok("metPool: ook na een fout is de pool afgesloten", () -> {
            Set<Thread> gebruikt = ConcurrentHashMap.newKeySet();
            try { Taken.metPool(List.<Callable<Integer>>of(() -> { gebruikt.add(Thread.currentThread()); throw new IOException("stuk"); }), 2); } catch (IllegalStateException e) { return !gebruikt.isEmpty() && gestopt(gebruikt); }
            return false;
        });
        System.exit(0);                    // ook stoppen als een pool nog openstaat
    }
}
`,
}, {
  id:'mini-di', lesson:'50-m12-integratie-di', title:'Een eigen mini-container voor dependency injection', type:'java',
  q:'Frameworks zoals Spring doen de glue-code voor je. Bouw zelf een kleine `Container`.\n\n- `registreer(Class<T> type, Class<? extends T> klasse)`: onthoudt welke klasse bij een interface hoort.\n- `geef(Class<T> type)`: geeft een object van dat type.\n  - Is het type geregistreerd, dan maak je de gekozen klasse. Een gewone klasse die niet geregistreerd is, maak je rechtstreeks.\n  - De parameters van de constructor vraag je op dezelfde manier aan de container (**constructor injection**).\n  - Elk type wordt **maar één keer** gemaakt: twee keer `geef` geeft hetzelfde object.\n  - Een **interface** die niet geregistreerd is, geeft een `IllegalStateException`.\n  - Hebben klassen elkaar in een kring nodig, dan volgt ook een `IllegalStateException`, geen `StackOverflowError`.\n\nElke klasse heeft precies één public constructor. Die gooit zelf geen exceptions.',
  hints:['`klasse.getConstructors()[0]` geeft de constructor, `getParameterTypes()` zijn parameters.', 'Voor elke parameter roep je `geef` opnieuw op: recursie.', 'Bewaar gemaakte objecten in een `Map<Class<?>, Object>`.', 'Kring: houd in een `Set<Class<?>>` bij welke klassen je aan het maken bent. Kom je er een opnieuw tegen, dan is er een kring.', '`ReflectiveOperationException` vangt alle checked exceptions van reflection samen.'],
  why:'De klassen zelf weten niets van de container: ze vragen hun afhankelijkheden gewoon in de constructor. Daarom kan je in een test zonder container werken en een dummy meegeven.',
  support:{ 'Winkel.java':r`public class Winkel {
    public interface BoekDao { String lees(); }
    public interface BoekService { String toon(); BoekDao dao(); }

    public static class GeheugenDao implements BoekDao {
        public static int gemaakt = 0;
        public GeheugenDao() { gemaakt++; }
        public String lees() { return "De Aanslag"; }
    }

    public static class BoekServiceImpl implements BoekService {
        private final BoekDao dao;
        public BoekServiceImpl(BoekDao dao) { this.dao = dao; }
        public String toon() { return "Boek: " + dao.lees(); }
        public BoekDao dao() { return dao; }
    }

    public static class Presenter {
        public final BoekService service;
        public final BoekDao dao;
        public Presenter(BoekService service, BoekDao dao) { this.service = service; this.dao = dao; }
    }

    public static class Kip { public Kip(Ei ei) { } }
    public static class Ei { public Ei(Kip kip) { } }
}
` },
  files:{ 'Container.java':r`import java.lang.reflect.*;
import java.util.*;

public class Container {
    public <T> void registreer(Class<T> type, Class<? extends T> klasse) {
        throw new UnsupportedOperationException("registreer is nog niet geschreven");
    }

    public <T> T geef(Class<T> type) {
        throw new UnsupportedOperationException("geef is nog niet geschreven");
    }
}
` },
  solution:{ 'Container.java':r`import java.lang.reflect.*;
import java.util.*;

public class Container {
    private final Map<Class<?>, Class<?>> klassen = new HashMap<>();
    private final Map<Class<?>, Object> objecten = new HashMap<>();
    private final Set<Class<?>> bezig = new HashSet<>();

    public <T> void registreer(Class<T> type, Class<? extends T> klasse) {
        klassen.put(type, klasse);
    }

    public <T> T geef(Class<T> type) {
        Class<?> klasse = klassen.getOrDefault(type, type);
        if (klasse.isInterface()) {
            throw new IllegalStateException("Geen klasse geregistreerd voor " + type.getName());
        }
        Object object = objecten.get(klasse);
        if (object == null) {
            object = maak(klasse);
            objecten.put(klasse, object);
        }
        return type.cast(object);
    }

    private Object maak(Class<?> klasse) {
        if (!bezig.add(klasse)) {
            throw new IllegalStateException("Kring van afhankelijkheden bij " + klasse.getName());
        }
        try {
            Constructor<?> constructor = klasse.getConstructors()[0];
            Class<?>[] types = constructor.getParameterTypes();
            Object[] argumenten = new Object[types.length];
            for (int i = 0; i < types.length; i++) {
                argumenten[i] = geef(types[i]);          // recursie: afhankelijkheden eerst
            }
            return constructor.newInstance(argumenten);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Kan " + klasse.getName() + " niet maken", e);
        } finally {
            bezig.remove(klasse);
        }
    }
}
` },
  tests:r`public class Tests {
    static Container vol() {
        Container c = new Container();
        c.registreer(Winkel.BoekService.class, Winkel.BoekServiceImpl.class);
        c.registreer(Winkel.BoekDao.class, Winkel.GeheugenDao.class);
        return c;
    }

    public static void main(String[] args) {
        T.eq("interface zonder afhankelijkheden", "De Aanslag", () -> vol().geef(Winkel.BoekDao.class).lees());
        T.eq("service krijgt de dao via de constructor", "Boek: De Aanslag", () -> vol().geef(Winkel.BoekService.class).toon());
        T.eq("gewone klasse zonder registratie, twee niveaus diep", "Boek: De Aanslag", () -> vol().geef(Winkel.Presenter.class).service.toon());
        T.ok("twee keer vragen geeft hetzelfde object", () -> { Container c = vol(); return c.geef(Winkel.BoekService.class) == c.geef(Winkel.BoekService.class); });
        T.eq("de dao wordt maar een keer gemaakt en gedeeld", "true 1", () -> { Winkel.GeheugenDao.gemaakt = 0; Winkel.Presenter p = vol().geef(Winkel.Presenter.class); return (p.dao == p.service.dao()) + " " + Winkel.GeheugenDao.gemaakt; });
        T.ok("twee containers delen geen objecten", () -> vol().geef(Winkel.BoekDao.class) != vol().geef(Winkel.BoekDao.class));
        T.gooit("interface zonder registratie", IllegalStateException.class, () -> new Container().geef(Winkel.BoekDao.class));
        T.gooit("ontbrekende afhankelijkheid dieper in de keten", IllegalStateException.class, () -> { Container c = new Container(); c.registreer(Winkel.BoekService.class, Winkel.BoekServiceImpl.class); c.geef(Winkel.BoekService.class); });
        T.gooit("kring van afhankelijkheden", IllegalStateException.class, () -> new Container().geef(Winkel.Kip.class));
    }
}
`,
}]
