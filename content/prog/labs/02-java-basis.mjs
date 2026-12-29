const r = String.raw
export default [{
  id:'gp1-albums', lesson:'02-groeiproject-1', title:'Pas aan: albums uniek op titel en artiest', type:'java',
  q:'Zoals op het mondeling: je krijgt werkende code en een wijziging. `Album` is nu uniek op titel alleen, dus "Greatest Hits" van Queen en van ABBA kunnen niet samen in de collectie.\n\n1. Maak een album uniek op **titel én artiest**. Pas `equals`, `hashCode` en `compareTo` samen aan. Sorteer op titel, daarna op artiest.\n2. Voeg in `Albums` de methode `sortedOnMinuten()` toe: langste album eerst, bij gelijke duur in de natuurlijke volgorde. De collectie zelf verandert niet.\n3. Voeg `removeAll(Genre genre)` toe: verwijdert alle albums van dat genre en geeft het aantal terug.\n\nJe mag met een lus en `Iterator` werken of met lambda\'s.',
  hints:['Een `TreeSet` kijkt enkel naar `compareTo`, een `HashSet` naar `hashCode` en `equals`.', 'Vergelijk eerst de titel. Enkel als dat 0 geeft, vergelijk je de artiest.', 'Verwijderen in een for-each geeft een `ConcurrentModificationException`. Gebruik `iterator.remove()`.', '`sortedOnMinuten` sorteert een kopie: `new ArrayList<>(albums)`.'],
  why:'Vertel op het mondeling altijd dat de drie methoden samen wijzigen. Pas je enkel `equals` aan, dan weigert de `TreeSet` het tweede album nog altijd, want die roept `equals` niet op.',
  support:{ 'Genre.java':'public enum Genre { ROCK, POP, JAZZ }\n' },
  files:{ 'Album.java':r`import java.util.Objects;

public class Album implements Comparable<Album> {
    private final String titel;
    private final String artiest;
    private final Genre genre;
    private final int minuten;

    public Album(String titel, String artiest, Genre genre, int minuten) {
        this.titel = titel;
        this.artiest = artiest;
        this.genre = genre;
        this.minuten = minuten;
    }

    public String getTitel() { return titel; }
    public String getArtiest() { return artiest; }
    public Genre getGenre() { return genre; }
    public int getMinuten() { return minuten; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        return titel.equals(((Album) o).titel);
    }

    @Override
    public int hashCode() { return Objects.hash(titel); }

    @Override
    public int compareTo(Album ander) { return titel.compareTo(ander.titel); }

    @Override
    public String toString() { return titel + " - " + artiest; }
}
`, 'Albums.java':r`import java.util.*;

public class Albums {
    private final TreeSet<Album> albums = new TreeSet<>();

    public boolean add(Album album) { return albums.add(album); }

    public int getSize() { return albums.size(); }

    public List<Album> getAlles() { return new ArrayList<>(albums); }

    public List<Album> sortedOnMinuten() {
        throw new UnsupportedOperationException("sortedOnMinuten is nog niet geschreven");
    }

    public int removeAll(Genre genre) {
        throw new UnsupportedOperationException("removeAll is nog niet geschreven");
    }
}
` },
  solution:{ 'Album.java':r`import java.util.Objects;

public class Album implements Comparable<Album> {
    private final String titel;
    private final String artiest;
    private final Genre genre;
    private final int minuten;

    public Album(String titel, String artiest, Genre genre, int minuten) {
        this.titel = titel;
        this.artiest = artiest;
        this.genre = genre;
        this.minuten = minuten;
    }

    public String getTitel() { return titel; }
    public String getArtiest() { return artiest; }
    public Genre getGenre() { return genre; }
    public int getMinuten() { return minuten; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Album ander = (Album) o;
        return titel.equals(ander.titel) && artiest.equals(ander.artiest);
    }

    @Override
    public int hashCode() { return Objects.hash(titel, artiest); }

    @Override
    public int compareTo(Album ander) {
        int resultaat = titel.compareTo(ander.titel);
        return resultaat != 0 ? resultaat : artiest.compareTo(ander.artiest);
    }

    @Override
    public String toString() { return titel + " - " + artiest; }
}
`, 'Albums.java':r`import java.util.*;

public class Albums {
    private final TreeSet<Album> albums = new TreeSet<>();

    public boolean add(Album album) { return albums.add(album); }

    public int getSize() { return albums.size(); }

    public List<Album> getAlles() { return new ArrayList<>(albums); }

    public List<Album> sortedOnMinuten() {
        List<Album> lijst = new ArrayList<>(albums);
        lijst.sort(Comparator.comparingInt(Album::getMinuten).reversed()
                .thenComparing(Comparator.naturalOrder()));
        return lijst;
    }

    public int removeAll(Genre genre) {
        int aantal = 0;
        Iterator<Album> iterator = albums.iterator();
        while (iterator.hasNext()) {
            if (iterator.next().getGenre() == genre) {
                iterator.remove();
                aantal++;
            }
        }
        return aantal;
    }
}
` },
  tests:r`import java.util.*;

public class Tests {
    static Album a(String titel, String artiest, Genre genre, int minuten) { return new Album(titel, artiest, genre, minuten); }

    static Albums vol() {
        Albums albums = new Albums();
        albums.add(a("Kind of Blue", "Miles Davis", Genre.JAZZ, 45));
        albums.add(a("Arrival", "ABBA", Genre.POP, 33));
        albums.add(a("Blue Train", "John Coltrane", Genre.JAZZ, 42));
        albums.add(a("Jazz", "Queen", Genre.ROCK, 45));
        return albums;
    }

    static String titels(List<Album> lijst) {
        StringJoiner s = new StringJoiner(", ");
        for (Album album : lijst) s.add(album.getTitel());
        return s.toString();
    }

    public static void main(String[] args) {
        Album queen = a("Greatest Hits", "Queen", Genre.ROCK, 58), abba = a("Greatest Hits", "ABBA", Genre.POP, 60);
        T.ok("equals: zelfde titel en artiest is gelijk", () -> queen.equals(a("Greatest Hits", "Queen", Genre.POP, 1)));
        T.ok("equals: zelfde titel, andere artiest is verschillend", () -> !queen.equals(abba));
        T.ok("equals: null en een ander type geven false", () -> !queen.equals(null) && !queen.equals("Greatest Hits"));
        T.eq("HashSet houdt twee versies over en weigert een dubbel", 2, () -> new HashSet<>(Arrays.asList(queen, abba, a("Greatest Hits", "Queen", Genre.ROCK, 58))).size());
        T.ok("compareTo: 0 bij gelijke objecten", () -> queen.compareTo(a("Greatest Hits", "Queen", Genre.POP, 1)) == 0);
        T.ok("compareTo: titel gaat voor artiest", () -> a("A", "Z", Genre.POP, 1).compareTo(a("B", "A", Genre.POP, 1)) < 0);
        T.ok("compareTo: bij gelijke titel telt de artiest, in beide richtingen", () -> abba.compareTo(queen) < 0 && queen.compareTo(abba) > 0);
        T.ok("Albums aanvaardt beide versies en weigert een dubbel", () -> { Albums x = new Albums(); return x.add(queen) && x.add(abba) && !x.add(a("Greatest Hits", "ABBA", Genre.POP, 60)) && x.getSize() == 2; });
        T.eq("sortedOnMinuten: langste eerst, gelijke duur op natuurlijke volgorde", "Jazz, Kind of Blue, Blue Train, Arrival", () -> titels(vol().sortedOnMinuten()));
        T.eq("sortedOnMinuten laat de collectie zelf ongemoeid", "Arrival, Blue Train, Jazz, Kind of Blue", () -> { Albums x = vol(); x.sortedOnMinuten(); return titels(x.getAlles()); });
        T.eq("removeAll geeft het aantal terug", 2, () -> vol().removeAll(Genre.JAZZ));
        T.eq("removeAll laat de rest staan", "Arrival, Jazz", () -> { Albums x = vol(); x.removeAll(Genre.JAZZ); return titels(x.getAlles()); });
        T.eq("removeAll zonder treffers geeft 0", 0, () -> { Albums x = vol(); x.removeAll(Genre.POP); return x.removeAll(Genre.POP); });
    }
}
`,
}, {
  id:'generic-wildcards', lesson:'03-generics', title:'Bounds en wildcards kiezen', type:'java',
  q:'Deze drie methoden werken, maar hun signaturen zijn te streng. **Verander enkel wat nodig is in de signaturen**, zodat de tests compileren. Naam en volgorde van de parameters blijven.\n\n- `som`: aanvaardt een collectie van elk soort `Number`, ook een `List<Integer>` of `Set<Double>`.\n- `kopieer`: kopieert van een bron naar een doel. Een `List<Integer>` kopiëren naar een `List<Number>` of `List<Object>` moet kunnen.\n- `grootste`: werkt voor elk type dat zichzelf kan vergelijken, niet alleen voor `Integer`. Een lege collectie geeft een `NoSuchElementException`.\n\nDe startcode zelf is geldig, maar de tests compileren pas als de signaturen goed zijn. Lees de compileerfouten: ze zeggen welk type niet past.',
  hints:['`List<Integer>` is geen subtype van `List<Number>`.', 'Een collectie die levert: `extends`. Een collectie die ontvangt: `super`.', '`static <T> void kopieer(Collection<? extends T> bron, Collection<? super T> doel)`', '`static <T extends Comparable<T>> T grootste(Collection<T> elementen)`'],
  why:'Geheugensteun: **PECS**, producer extends, consumer super. De bound `T extends Comparable<T>` heb je nodig omdat de compiler anders `compareTo` niet kent.',
  files:{ 'Hulp.java':r`import java.util.*;

public class Hulp {
    public static double som(Collection<Number> getallen) {
        double som = 0;
        for (Number getal : getallen) som += getal.doubleValue();
        return som;
    }

    public static <T> void kopieer(Collection<T> bron, Collection<T> doel) {
        for (T element : bron) doel.add(element);
    }

    public static Integer grootste(Collection<Integer> elementen) {
        Iterator<Integer> iterator = elementen.iterator();
        Integer max = iterator.next();
        while (iterator.hasNext()) {
            Integer element = iterator.next();
            if (element.compareTo(max) > 0) max = element;
        }
        return max;
    }
}
` },
  solution:{ 'Hulp.java':r`import java.util.*;

public class Hulp {
    public static double som(Collection<? extends Number> getallen) {
        double som = 0;
        for (Number getal : getallen) som += getal.doubleValue();
        return som;
    }

    public static <T> void kopieer(Collection<? extends T> bron, Collection<? super T> doel) {
        for (T element : bron) doel.add(element);
    }

    public static <T extends Comparable<T>> T grootste(Collection<T> elementen) {
        Iterator<T> iterator = elementen.iterator();
        T max = iterator.next();
        while (iterator.hasNext()) {
            T element = iterator.next();
            if (element.compareTo(max) > 0) max = element;
        }
        return max;
    }
}
` },
  tests:r`import java.util.*;

public class Tests {
    public static void main(String[] args) {
        List<Integer> gehele = List.of(3, 9, 2);
        Set<Double> komma = Set.of(0.5, 1.5);
        T.eq("som van List<Integer>", 14.0, () -> Hulp.som(gehele));
        T.eq("som van Set<Double>", 2.0, () -> Hulp.som(komma));
        T.eq("som van een lege lijst", 0.0, () -> Hulp.som(new ArrayList<Long>()));
        T.eq("kopieer Integer naar Number", List.of(1.5, 3, 9, 2), () -> { List<Number> doel = new ArrayList<>(List.of(1.5)); Hulp.kopieer(gehele, doel); return doel; });
        T.eq("kopieer Integer naar Object", List.of(3, 9, 2), () -> { List<Object> doel = new ArrayList<>(); Hulp.kopieer(gehele, doel); return doel; });
        T.eq("grootste Integer", 9, () -> { Integer i = Hulp.grootste(gehele); return i; });
        T.eq("grootste String", "peer", () -> { String s = Hulp.grootste(List.of("appel", "peer", "kers")); return s; });
        T.eq("grootste van negatieve getallen", -1, () -> { Integer i = Hulp.grootste(List.of(-5, -1, -3)); return i; });
        T.gooit("grootste van een lege lijst", NoSuchElementException.class, () -> Hulp.grootste(new ArrayList<String>()));
    }
}
`,
}, {
  id:'gp2-wachtrij', lesson:'04-groeiproject-2', title:'Voeg toe: een prioriteitswachtrij uitbreiden', type:'java',
  q:'Een `Wachtrij<T>` met prioriteiten werkt al: een `TreeMap` met per prioriteit een `LinkedList`, hoogste eerst. Voeg drie methoden toe.\n\n- `changePriority(T element, int priority)`: verplaatst het element achteraan in de lijst van de nieuwe prioriteit. Geeft `false` als het element niet in de wachtrij zit. Een prioriteit buiten 1 tot 5 geeft een `IllegalArgumentException`, en **dan blijft het element staan waar het stond**.\n- `dequeueAll(int priority)`: haalt alle elementen met die prioriteit weg en geeft ze terug in volgorde. Zijn er geen, dan krijg je een lege lijst.\n- `drainTo(doel)`: haalt alles uit de wachtrij, in de volgorde van `dequeue`, voegt het toe aan de collectie `doel` en geeft het aantal terug. Een `Wachtrij<Integer>` moet ook leeg kunnen lopen in een `List<Number>`.\n\nNa elke methode moeten `getSize` en `dequeue` blijven kloppen.',
  hints:['Laat nooit een lege lijst in de map achter: `dequeue` neemt de eerste lijst en verwacht dat er iets in zit.', 'Controleer de prioriteit vóór je iets verwijdert.', '`map.remove(priority)` geeft de lijst terug, of `null`.'],
  why:'De volgorde "eerst controleren, dan wijzigen" is een goed punt om zelf aan te halen: mislukt een methode, dan is het object niet half gewijzigd.',
  files:{ 'Wachtrij.java':r`import java.util.*;

public class Wachtrij<T> {
    private final TreeMap<Integer, LinkedList<T>> map = new TreeMap<>(Comparator.reverseOrder());

    public boolean enqueue(T element, int priority) {
        if (priority < 1 || priority > 5) {
            throw new IllegalArgumentException("Prioriteit moet van 1 tot 5 zijn: " + priority);
        }
        for (List<T> lijst : map.values()) {
            if (lijst.contains(element)) return false;
        }
        LinkedList<T> lijst = map.get(priority);
        if (lijst == null) {
            lijst = new LinkedList<>();
            map.put(priority, lijst);
        }
        lijst.addLast(element);
        return true;
    }

    public T dequeue() {
        if (map.isEmpty()) return null;
        Map.Entry<Integer, LinkedList<T>> eerste = map.firstEntry();
        T element = eerste.getValue().removeFirst();
        if (eerste.getValue().isEmpty()) map.remove(eerste.getKey());
        return element;
    }

    public int getSize() {
        int aantal = 0;
        for (List<T> lijst : map.values()) aantal += lijst.size();
        return aantal;
    }

    public boolean changePriority(T element, int priority) {
        throw new UnsupportedOperationException("changePriority is nog niet geschreven");
    }

    public List<T> dequeueAll(int priority) {
        throw new UnsupportedOperationException("dequeueAll is nog niet geschreven");
    }

    public int drainTo(Collection<? super T> doel) {
        throw new UnsupportedOperationException("drainTo is nog niet geschreven");
    }
}
` },
  solution:{ 'Wachtrij.java':r`import java.util.*;

public class Wachtrij<T> {
    private final TreeMap<Integer, LinkedList<T>> map = new TreeMap<>(Comparator.reverseOrder());

    public boolean enqueue(T element, int priority) {
        controleer(priority);
        for (List<T> lijst : map.values()) {
            if (lijst.contains(element)) return false;
        }
        LinkedList<T> lijst = map.get(priority);
        if (lijst == null) {
            lijst = new LinkedList<>();
            map.put(priority, lijst);
        }
        lijst.addLast(element);
        return true;
    }

    private void controleer(int priority) {
        if (priority < 1 || priority > 5) {
            throw new IllegalArgumentException("Prioriteit moet van 1 tot 5 zijn: " + priority);
        }
    }

    public T dequeue() {
        if (map.isEmpty()) return null;
        Map.Entry<Integer, LinkedList<T>> eerste = map.firstEntry();
        T element = eerste.getValue().removeFirst();
        if (eerste.getValue().isEmpty()) map.remove(eerste.getKey());
        return element;
    }

    public int getSize() {
        int aantal = 0;
        for (List<T> lijst : map.values()) aantal += lijst.size();
        return aantal;
    }

    public boolean changePriority(T element, int priority) {
        controleer(priority);                          // eerst controleren, dan pas verwijderen
        for (Map.Entry<Integer, LinkedList<T>> entry : map.entrySet()) {
            if (entry.getValue().remove(element)) {
                if (entry.getValue().isEmpty()) map.remove(entry.getKey());
                return enqueue(element, priority);     // return: de lus loopt niet verder
            }
        }
        return false;
    }

    public List<T> dequeueAll(int priority) {
        List<T> lijst = map.remove(priority);
        return lijst == null ? new ArrayList<>() : lijst;
    }

    public int drainTo(Collection<? super T> doel) {
        int aantal = getSize();
        for (List<T> lijst : map.values()) doel.addAll(lijst);
        map.clear();
        return aantal;
    }
}
` },
  tests:r`import java.util.*;

public class Tests {
    static Wachtrij<String> vol() {
        Wachtrij<String> w = new Wachtrij<>();
        w.enqueue("Tokio", 2); w.enqueue("Denver", 5); w.enqueue("Rio", 2); w.enqueue("Oslo", 3);
        return w;
    }

    static List<String> leeg(Wachtrij<String> w) {
        List<String> uit = new ArrayList<>();
        for (int i = 0; i < 10; i++) { String s = w.dequeue(); if (s != null) uit.add(s); }
        return uit;
    }

    public static void main(String[] args) {
        T.eq("changePriority: element staat bij de nieuwe prioriteit", List.of("Denver", "Rio", "Oslo", "Tokio"), () -> { var w = vol(); w.changePriority("Rio", 4); return leeg(w); });
        T.eq("changePriority: achteraan bij gelijke prioriteit", List.of("Denver", "Oslo", "Rio", "Tokio"), () -> { var w = vol(); w.changePriority("Tokio", 2); return leeg(w); });
        T.ok("changePriority: true als het lukt, false als het element er niet is", () -> { var w = vol(); return w.changePriority("Oslo", 1) && !w.changePriority("Parijs", 1); });
        T.eq("changePriority: onbekend element wordt niet toegevoegd", 4, () -> { var w = vol(); w.changePriority("Parijs", 1); return w.getSize(); });
        T.gooit("changePriority: prioriteit 6 is ongeldig", IllegalArgumentException.class, () -> vol().changePriority("Rio", 6));
        T.eq("changePriority: na een ongeldige prioriteit is er niets gewijzigd", List.of("Denver", "Oslo", "Tokio", "Rio"), () -> { var w = vol(); try { w.changePriority("Rio", 0); } catch (IllegalArgumentException e) { /* verwacht */ } return leeg(w); });
        T.eq("changePriority: enige element van een prioriteit verplaatsen laat geen lege lijst achter", List.of("Oslo", "Tokio", "Rio", "Denver"), () -> { var w = vol(); w.changePriority("Denver", 1); return leeg(w); });
        T.eq("dequeueAll: alles van een prioriteit, in volgorde", List.of("Tokio", "Rio"), () -> vol().dequeueAll(2));
        T.eq("dequeueAll: lege lijst als er niets is", List.of(), () -> vol().dequeueAll(4));
        T.eq("dequeueAll: de rest blijft werken", List.of("Oslo", "Tokio", "Rio"), () -> { var w = vol(); w.dequeueAll(5); return leeg(w); });
        T.eq("drainTo: zelfde volgorde als dequeue, achter wat er al stond", List.of("Gent", "Denver", "Oslo", "Tokio", "Rio"), () -> { List<Object> doel = new ArrayList<>(List.of("Gent")); vol().drainTo(doel); return doel; });
        T.eq("drainTo: geeft het aantal en maakt leeg", "4 0", () -> { var w = vol(); int n = w.drainTo(new ArrayList<>()); return n + " " + w.getSize(); });
        T.eq("drainTo: Integer naar List<Number>", List.of(7), () -> { Wachtrij<Integer> w = new Wachtrij<>(); w.enqueue(7, 1); List<Number> doel = new ArrayList<>(); w.drainTo(doel); return doel; });
        T.eq("drainTo: lege wachtrij geeft 0", 0, () -> new Wachtrij<String>().drainTo(new ArrayList<>()));
    }
}
`,
}, {
  id:'annotatie-lengte', lesson:'05-reflection-annotations', title:'Een eigen annotatie en haar verwerker', type:'java',
  q:'Maak een kleine validator met een eigen annotatie.\n\n1. `@Lengte` staat op velden en heeft twee elementen: `min` (standaard 0) en `max` (verplicht in te vullen). De elementen staan er al. Zorg dat reflection de annotatie **tijdens het uitvoeren** kan lezen en dat ze **enkel op velden** mag staan.\n2. `Controleur.controleer(Object object)` geeft de **namen van de velden die fout zijn**, als `Set<String>`. Een veld met `@Lengte` is fout als de tekst korter is dan `min` of langer dan `max`, of als de waarde `null` is. De grenzen zelf zijn toegelaten.\n\nEnkel de velden van de klasse zelf tellen, niet die van een superklasse. `@Lengte` staat enkel op `String`-velden. Velden zonder de annotatie sla je over. De velden zijn `private`.',
  hints:['Zonder `@Retention` is de annotatie weg zodra het programma draait.', '`object.getClass().getDeclaredFields()` geeft ook private velden.', '`field.setAccessible(true)` en daarna `field.get(object)`.', '`IllegalAccessException` is checked. Verpak ze in een `IllegalStateException`.'],
  why:'Een annotatie doet zelf niets. Pas de code in `Controleur` geeft ze betekenis. Zo werken ook `@Test` in JUnit en `@XmlElement` in JAXB.',
  support:{ 'Lid.java':r`public class Lid {
    @Lengte(min = 2, max = 10)
    private final String naam;
    @Lengte(max = 4)
    private final String postcode;
    private final String opmerking;
    private final int leeftijd = 20;

    public Lid(String naam, String postcode, String opmerking) {
        this.naam = naam;
        this.postcode = postcode;
        this.opmerking = opmerking;
    }
}
` },
  files:{ 'Lengte.java':r`public @interface Lengte {
    int min() default 0;
    int max();
}
`, 'Controleur.java':r`import java.lang.reflect.Field;
import java.util.*;

public class Controleur {
    public static Set<String> controleer(Object object) {
        throw new UnsupportedOperationException("controleer is nog niet geschreven");
    }
}
` },
  solution:{ 'Lengte.java':r`import java.lang.annotation.*;

@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.FIELD)
public @interface Lengte {
    int min() default 0;
    int max();
}
`, 'Controleur.java':r`import java.lang.reflect.Field;
import java.util.*;

public class Controleur {
    public static Set<String> controleer(Object object) {
        Set<String> fouten = new TreeSet<>();
        for (Field field : object.getClass().getDeclaredFields()) {
            Lengte lengte = field.getAnnotation(Lengte.class);
            if (lengte == null) continue;
            try {
                field.setAccessible(true);
                String waarde = (String) field.get(object);
                if (waarde == null || waarde.length() < lengte.min() || waarde.length() > lengte.max()) {
                    fouten.add(field.getName());
                }
            } catch (IllegalAccessException e) {
                throw new IllegalStateException(e);
            }
        }
        return fouten;
    }
}
` },
  tests:r`import java.lang.annotation.*;
import java.util.*;

public class Tests {
    static class Code { @Lengte(min = 3, max = 3) private final String code; Code(String code) { this.code = code; } }

    public static void main(String[] args) {
        T.ok("@Lengte bestaat nog tijdens het uitvoeren", () -> { Retention r = Lengte.class.getAnnotation(Retention.class); return r != null && r.value() == RetentionPolicy.RUNTIME; });
        T.ok("@Lengte mag enkel op velden", () -> { Target t = Lengte.class.getAnnotation(Target.class); return t != null && Arrays.equals(t.value(), new ElementType[] { ElementType.FIELD }); });
        T.eq("geldig lid heeft geen fouten", Set.of(), () -> Controleur.controleer(new Lid("Noor", "2000", null)));
        T.eq("te korte naam", Set.of("naam"), () -> Controleur.controleer(new Lid("N", "2000", "")));
        T.eq("naam en postcode te lang", Set.of("naam", "postcode"), () -> Controleur.controleer(new Lid("Maximiliaan", "20000", "")));
        T.eq("null is fout", Set.of("naam", "postcode"), () -> Controleur.controleer(new Lid(null, null, null)));
        T.eq("de grenzen zelf mogen", Set.of(), () -> Controleur.controleer(new Lid("Bo", "", "")));
        T.eq("bovengrens mag ook", Set.of(), () -> Controleur.controleer(new Lid("Alexandria", "2000", "")));
        T.eq("werkt voor elke klasse", Set.of("code"), () -> Controleur.controleer(new Code("ab")));
        T.eq("object zonder @Lengte", Set.of(), () -> Controleur.controleer(new Object()));
    }
}
`,
}, {
  id:'gp3-stappen', lesson:'06-groeiproject-3', title:'Pas aan: geannoteerde methoden uitvoeren in volgorde', type:'java',
  q:'`Uitvoerder.voerUit(Class)` maakt een object en roept de methoden met `@Stap` op, met `value()` als argument. De code doet nog te weinig. Pas ze aan:\n\n1. Ook **geërfde** public methoden met `@Stap` worden uitgevoerd.\n2. Methoden met `actief = false` sla je over.\n3. De methoden worden uitgevoerd volgens `volgorde`, van klein naar groot.\n4. Enkel methoden met precies één parameter van type `String` doen mee.\n\nVoeg ook `leesVeld(Object object, String naam)` toe. Die geeft de waarde van een (private) veld, ook als het in een **superklasse** staat. Bestaat het veld nergens, dan volgt een `NoSuchFieldException`.',
  hints:['`getDeclaredMethods()` geeft enkel methoden van de klasse zelf. `getMethods()` geeft public methoden, ook geërfde.', 'De volgorde van `getMethods()` ligt niet vast. Verzamel eerst in een lijst en sorteer die.', '`Comparator.comparingInt(m -> m.getAnnotation(Stap.class).volgorde())`', 'Voor `leesVeld`: probeer de klasse, en ga bij een `NoSuchFieldException` naar `getSuperclass()` tot die `null` is.'],
  why:'Dit is een typische vraag bij groeiproject 3: waarom `getMethods` hier en `getDeclaredMethods` in `classAnalysis`? Omdat je hier ook de geërfde methoden wil uitvoeren.',
  support:{ 'Stap.java':r`import java.lang.annotation.*;

@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface Stap {
    String value() default "dummy";
    int volgorde() default 0;
    boolean actief() default true;
}
`, 'Toestel.java':r`import java.util.*;

public class Toestel {
    private String merk = "onbekend";
    protected final List<String> log = new ArrayList<>();

    public List<String> getLog() { return log; }

    @Stap(value = "Gaggia", volgorde = 1)
    public void setMerk(String merk) { this.merk = merk; log.add("merk " + merk); }
}
`, 'Koffiezet.java':r`public class Koffiezet extends Toestel {
    private String bonen = "geen";

    @Stap(value = "arabica", volgorde = 3)
    public void maal(String bonen) { this.bonen = bonen; log.add("maal " + bonen); }

    @Stap(volgorde = 2)
    public void vulWater(String bron) { log.add("water " + bron); }

    @Stap(value = "azijn", volgorde = 4, actief = false)
    public void ontkalk(String middel) { log.add("ontkalk " + middel); }

    @Stap(volgorde = 5)
    public void zet(int koppen) { log.add("koppen " + koppen); }

    @Stap(volgorde = 6)
    public void stop() { log.add("stop"); }

    public void schenk(String tas) { log.add("schenk " + tas); }
}
` },
  files:{ 'Uitvoerder.java':r`import java.lang.reflect.*;
import java.util.*;

public class Uitvoerder {
    public static Object voerUit(Class<?> klasse) throws ReflectiveOperationException {
        Object object = klasse.getDeclaredConstructor().newInstance();
        for (Method method : klasse.getDeclaredMethods()) {
            Stap stap = method.getAnnotation(Stap.class);
            if (stap != null && method.getParameterCount() == 1) {
                method.invoke(object, stap.value());
            }
        }
        return object;
    }

    public static Object leesVeld(Object object, String naam) throws ReflectiveOperationException {
        throw new UnsupportedOperationException("leesVeld is nog niet geschreven");
    }
}
` },
  solution:{ 'Uitvoerder.java':r`import java.lang.reflect.*;
import java.util.*;

public class Uitvoerder {
    public static Object voerUit(Class<?> klasse) throws ReflectiveOperationException {
        Object object = klasse.getDeclaredConstructor().newInstance();
        List<Method> stappen = new ArrayList<>();
        for (Method method : klasse.getMethods()) {
            Stap stap = method.getAnnotation(Stap.class);
            Class<?>[] types = method.getParameterTypes();
            if (stap != null && stap.actief() && types.length == 1 && types[0] == String.class) {
                stappen.add(method);
            }
        }
        stappen.sort(Comparator.comparingInt(m -> m.getAnnotation(Stap.class).volgorde()));
        for (Method method : stappen) {
            method.invoke(object, method.getAnnotation(Stap.class).value());
        }
        return object;
    }

    public static Object leesVeld(Object object, String naam) throws ReflectiveOperationException {
        for (Class<?> klasse = object.getClass(); klasse != null; klasse = klasse.getSuperclass()) {
            try {
                Field field = klasse.getDeclaredField(naam);
                field.setAccessible(true);
                return field.get(object);
            } catch (NoSuchFieldException e) {
                // niet hier: verder zoeken in de superklasse
            }
        }
        throw new NoSuchFieldException(naam);
    }
}
` },
  tests:r`import java.util.*;

public class Tests {
    public static class Lift {
        public final List<String> log = new ArrayList<>();
        @Stap(value = "c", volgorde = 30) public void a(String s) { log.add(s); }
        @Stap(value = "a", volgorde = -1) public void b(String s) { log.add(s); }
        @Stap(value = "b", volgorde = 7) public void c(String s) { log.add(s); }
    }

    static List<String> log() throws Exception { return ((Toestel) Uitvoerder.voerUit(Koffiezet.class)).getLog(); }

    public static void main(String[] args) {
        T.ok("geërfde methode wordt uitgevoerd", () -> log().contains("merk Gaggia"));
        T.ok("niet-actieve methode wordt overgeslagen", () -> !log().contains("ontkalk azijn"));
        T.ok("standaardwaarde dummy wordt gebruikt", () -> log().contains("water dummy"));
        T.eq("alles samen, in volgorde", List.of("merk Gaggia", "water dummy", "maal arabica"), () -> log());
        T.eq("volgorde bij een andere klasse", List.of("a", "b", "c"), () -> ((Lift) Uitvoerder.voerUit(Lift.class)).log);
        T.eq("leesVeld: private veld van de klasse zelf", "arabica", () -> { Koffiezet k = new Koffiezet(); k.maal("arabica"); return Uitvoerder.leesVeld(k, "bonen"); });
        T.eq("leesVeld: private veld van de superklasse", "onbekend", () -> Uitvoerder.leesVeld(new Koffiezet(), "merk"));
        T.gooit("leesVeld: onbekend veld", NoSuchFieldException.class, () -> Uitvoerder.leesVeld(new Koffiezet(), "prijs"));
    }
}
`,
}, {
  id:'streams-ritten', lesson:'07-lambdas-streams', title:'Streams en collectors: ritten van een taxibedrijf', type:'java',
  q:'Schrijf vijf methoden met streams. Moeilijkheid loopt op.\n\n- `steden(ritten)`: alle verschillende steden, alfabetisch, in één tekst gescheiden door `", "`.\n- `langste(ritten, n)`: de `n` langste ritten, langste eerst. Zijn er minder, dan geef je ze allemaal.\n- `gemiddeldeKm(ritten)`: het gemiddelde aantal km, of `0.0` zonder ritten.\n- `kmPerChauffeur(ritten)`: per chauffeur het totaal aantal km.\n- `verstePerStad(ritten)`: per stad de **chauffeur** van de langste rit daar.\n\nIn de tests hebben de langste ritten nooit gelijke afstanden.',
  hints:['`map`, `distinct`, `sorted`, `Collectors.joining(", ")`.', '`average()` geeft een `OptionalDouble`.', '`Collectors.groupingBy(Rit::chauffeur, Collectors.summingInt(Rit::km))`', '`Collectors.collectingAndThen(Collectors.maxBy(...), rit -> rit.get().chauffeur())`. Of `Collectors.toMap` met een merge-functie, en daarna omzetten.'],
  why:'Kan je elke stream ook als gewone lus schrijven? Dat is een logische vervolgvraag. `groupingBy` wordt dan een `HashMap` met `merge`.',
  support:{ 'Rit.java':'public record Rit(String chauffeur, String stad, int km) { }\n' },
  files:{ 'Ritten.java':r`import java.util.*;
import java.util.stream.*;

public class Ritten {
    public static String steden(List<Rit> ritten) {
        throw new UnsupportedOperationException("steden");
    }

    public static List<Rit> langste(List<Rit> ritten, int n) {
        throw new UnsupportedOperationException("langste");
    }

    public static double gemiddeldeKm(List<Rit> ritten) {
        throw new UnsupportedOperationException("gemiddeldeKm");
    }

    public static Map<String, Integer> kmPerChauffeur(List<Rit> ritten) {
        throw new UnsupportedOperationException("kmPerChauffeur");
    }

    public static Map<String, String> verstePerStad(List<Rit> ritten) {
        throw new UnsupportedOperationException("verstePerStad");
    }
}
` },
  solution:{ 'Ritten.java':r`import java.util.*;
import java.util.stream.*;

public class Ritten {
    public static String steden(List<Rit> ritten) {
        return ritten.stream().map(Rit::stad).distinct().sorted().collect(Collectors.joining(", "));
    }

    public static List<Rit> langste(List<Rit> ritten, int n) {
        return ritten.stream()
                .sorted(Comparator.comparingInt(Rit::km).reversed())
                .limit(n)
                .toList();
    }

    public static double gemiddeldeKm(List<Rit> ritten) {
        return ritten.stream().mapToInt(Rit::km).average().orElse(0.0);
    }

    public static Map<String, Integer> kmPerChauffeur(List<Rit> ritten) {
        return ritten.stream()
                .collect(Collectors.groupingBy(Rit::chauffeur, Collectors.summingInt(Rit::km)));
    }

    public static Map<String, String> verstePerStad(List<Rit> ritten) {
        return ritten.stream()
                .collect(Collectors.groupingBy(Rit::stad, Collectors.collectingAndThen(
                        Collectors.maxBy(Comparator.comparingInt(Rit::km)),
                        rit -> rit.get().chauffeur())));
    }
}
` },
  tests:r`import java.util.*;

public class Tests {
    public static void main(String[] args) {
        Rit a = new Rit("Ines", "Gent", 12), b = new Rit("Omar", "Antwerpen", 30), c = new Rit("Ines", "Antwerpen", 5), d = new Rit("Lies", "Gent", 8);
        List<Rit> ritten = List.of(a, b, c, d), geen = List.of();
        T.eq("steden", "Antwerpen, Gent", () -> Ritten.steden(ritten));
        T.eq("steden zonder ritten", "", () -> Ritten.steden(geen));
        T.eq("langste twee", List.of(b, a), () -> Ritten.langste(ritten, 2));
        T.eq("langste met n groter dan de lijst", List.of(b, a, d, c), () -> Ritten.langste(ritten, 10));
        T.eq("gemiddelde", 13.75, () -> Ritten.gemiddeldeKm(ritten));
        T.eq("gemiddelde zonder ritten", 0.0, () -> Ritten.gemiddeldeKm(geen));
        T.eq("km per chauffeur", Map.of("Ines", 17, "Omar", 30, "Lies", 8), () -> Ritten.kmPerChauffeur(ritten));
        T.eq("verste per stad", Map.of("Gent", "Ines", "Antwerpen", "Omar"), () -> Ritten.verstePerStad(ritten));
        T.eq("groeperen zonder ritten", Map.of(), () -> Ritten.verstePerStad(geen));
    }
}
`,
}, {
  id:'gp4-functies', lesson:'08-groeiproject-4', title:'Voeg toe: gedrag doorgeven met functionele interfaces', type:'java',
  q:'Breid een klasse met generische functies uit, zoals `PlanetFunctions` in het groeiproject.\n\n**In `Regel<T>`**, een eigen functionele interface met `boolean klopt(T waarde)`:\n- `en(ander)`: een nieuwe regel die klopt als **beide** kloppen. Klopt de eerste niet, dan wordt de tweede niet meer uitgevoerd.\n- `niet()`: een nieuwe regel die het omgekeerde zegt.\n\n**In `Functies`**:\n- `filter(lijst, regel)`: een nieuwe lijst met de elementen waarvoor de regel klopt.\n- `mapList(lijst, functie)`: een nieuwe lijst met elk element omgezet.\n- `onthoud(functie)`: een nieuwe functie met hetzelfde resultaat, die de oorspronkelijke functie **maar één keer per invoer** oproept en het resultaat bijhoudt. `null` als invoer of resultaat komt niet voor.\n\nJe mag lussen of streams gebruiken.',
  hints:['Een `default`-methode in een interface mag een lambda teruggeven.', '`return waarde -> klopt(waarde) && ander.klopt(waarde);`', 'Maak in `onthoud` een `Map` aan **buiten** de lambda. De lambda houdt die vast.', '`resultaten.computeIfAbsent(invoer, functie)`'],
  why:'`Regel` mag `default`-methoden hebben en blijft toch functioneel: er is nog altijd maar één **abstracte** methode. `java.util.function.Predicate` zit net zo in elkaar, met `and` en `negate`.',
  files:{ 'Regel.java':r`@FunctionalInterface
public interface Regel<T> {
    boolean klopt(T waarde);

    default Regel<T> en(Regel<T> ander) {
        throw new UnsupportedOperationException("en is nog niet geschreven");
    }

    default Regel<T> niet() {
        throw new UnsupportedOperationException("niet is nog niet geschreven");
    }
}
`, 'Functies.java':r`import java.util.*;
import java.util.function.Function;

public class Functies {
    public static <T> List<T> filter(List<T> lijst, Regel<T> regel) {
        throw new UnsupportedOperationException("filter is nog niet geschreven");
    }

    public static <T, R> List<R> mapList(List<T> lijst, Function<T, R> functie) {
        throw new UnsupportedOperationException("mapList is nog niet geschreven");
    }

    public static <K, V> Function<K, V> onthoud(Function<K, V> functie) {
        throw new UnsupportedOperationException("onthoud is nog niet geschreven");
    }
}
` },
  solution:{ 'Regel.java':r`@FunctionalInterface
public interface Regel<T> {
    boolean klopt(T waarde);

    default Regel<T> en(Regel<T> ander) {
        return waarde -> klopt(waarde) && ander.klopt(waarde);
    }

    default Regel<T> niet() {
        return waarde -> !klopt(waarde);
    }
}
`, 'Functies.java':r`import java.util.*;
import java.util.function.Function;

public class Functies {
    public static <T> List<T> filter(List<T> lijst, Regel<T> regel) {
        return lijst.stream().filter(regel::klopt).toList();
    }

    public static <T, R> List<R> mapList(List<T> lijst, Function<T, R> functie) {
        return lijst.stream().map(functie).toList();
    }

    public static <K, V> Function<K, V> onthoud(Function<K, V> functie) {
        Map<K, V> resultaten = new HashMap<>();
        return invoer -> resultaten.computeIfAbsent(invoer, functie);
    }
}
` },
  tests:r`import java.util.*;
import java.util.function.Function;

public class Tests {
    public static void main(String[] args) {
        Regel<Integer> even = g -> g % 2 == 0, groot = g -> g > 10;
        List<Integer> getallen = List.of(4, 11, 12, 20, 3);
        T.eq("en: beide moeten kloppen", "true false false", () -> { Regel<Integer> r = even.en(groot); return r.klopt(12) + " " + r.klopt(4) + " " + r.klopt(11); });
        T.eq("en: tweede regel wordt overgeslagen als de eerste niet klopt", 0, () -> { int[] n = { 0 }; even.en(g -> { n[0]++; return true; }).klopt(3); return n[0]; });
        T.eq("niet: omgekeerd", "false true", () -> even.niet().klopt(4) + " " + even.niet().klopt(3));
        T.eq("combineren: oneven en groot", true, () -> even.niet().en(groot).klopt(11));
        T.eq("filter", List.of(4, 12, 20), () -> Functies.filter(getallen, even));
        T.eq("filter met samengestelde regel", List.of(12, 20), () -> Functies.filter(getallen, even.en(groot)));
        T.eq("filter zonder treffers", List.of(), () -> Functies.filter(getallen, g -> g > 100));
        T.eq("mapList naar een ander type", List.of("a1", "a2"), () -> { List<String> r = Functies.mapList(List.of(1, 2), g -> "a" + g); return r; });
        T.eq("onthoud: zelfde resultaten", "25 9 25", () -> { Function<Integer, Integer> f = Functies.onthoud(g -> g * g); return f.apply(5) + " " + f.apply(3) + " " + f.apply(5); });
        T.eq("onthoud: functie loopt één keer per invoer", 2, () -> { int[] n = { 0 }; Function<String, Integer> f = Functies.onthoud(s -> { n[0]++; return s.length(); }); f.apply("aap"); f.apply("aap"); f.apply("beer"); f.apply("aap"); return n[0]; });
        T.eq("onthoud: twee functies delen niets", "2 3", () -> { Function<Integer, Integer> plus = Functies.onthoud(g -> g + 1), maal = Functies.onthoud(g -> g * 3); return plus.apply(1) + " " + maal.apply(1); });
    }
}
`,
}, {
  id:'test-puntenlijst', lesson:'09-testen-logging', title:'Schrijf tests die fouten ontmaskeren', type:'java',
  q:'Nu schrijf jij de tests. De interface `Puntenlijst` belooft:\n\n- `voegToe(punt)`: aanvaardt 0 tot en met 20. Al de rest geeft een `IllegalArgumentException` en wijzigt niets.\n- `gemiddelde()`: het exacte gemiddelde, of `0.0` bij een lege lijst.\n- `hoogste()`: het hoogste punt. Bij een lege lijst een `NoSuchElementException`.\n- `geslaagd()`: `true` als het gemiddelde 10 of meer is. Een lege lijst is niet geslaagd.\n\nVul `MijnTests.test` aan. Je krijgt een `Supplier` waarmee je telkens een **verse** lijst maakt, zoals in `@BeforeEach`. Gebruik `Check.gelijk`, `Check.waar` en `Check.gooit`: ze werken zoals `assertEquals`, `assertTrue` en `assertThrows`.\n\nJouw tests lopen tegen één juiste implementatie en acht foute. De juiste moet slagen, bij elke foute moet minstens één controle falen. Kijk bij de gegeven bestanden niet naar `Fout.java` voor je vastzit.',
  hints:['Test altijd de grenzen: net binnen en net buiten.', 'Een gemiddelde dat toevallig een geheel getal is, verraadt geen gehele deling.', 'Zet het hoogste punt niet altijd achteraan of vooraan.', 'Controleer na een `IllegalArgumentException` of de lijst nog dezelfde is.', 'Gemiddelde precies 10 is een grensgeval voor `geslaagd`.'],
  why:'Een test die altijd slaagt, bewijst niets. Vraag je bij elke test af: welke fout zou deze test vinden? Dit idee heet mutation testing.',
  support:{ 'Puntenlijst.java':r`public interface Puntenlijst {
    void voegToe(int punt);
    double gemiddelde();
    int hoogste();
    boolean geslaagd();
}
`, 'Check.java':r`import java.util.Objects;

public class Check {
    public static void gelijk(Object verwacht, Object werkelijk) {
        if (!Objects.equals(verwacht, werkelijk)) throw new AssertionError("verwacht " + verwacht + ", kreeg " + werkelijk);
    }

    public static void gelijk(double verwacht, double werkelijk, double delta) {
        if (!(Math.abs(verwacht - werkelijk) <= delta)) throw new AssertionError("verwacht " + verwacht + ", kreeg " + werkelijk);
    }

    public static void waar(boolean voorwaarde) {
        if (!voorwaarde) throw new AssertionError("voorwaarde is niet waar");
    }

    public static void gooit(Class<? extends Throwable> type, Runnable code) {
        try {
            code.run();
        } catch (Throwable e) {
            if (type.isInstance(e)) return;
            throw new AssertionError("verwacht " + type.getSimpleName() + ", kreeg " + e);
        }
        throw new AssertionError("er kwam geen " + type.getSimpleName());
    }
}
`, 'Juist.java':r`import java.util.*;

public class Juist implements Puntenlijst {
    protected final List<Integer> punten = new ArrayList<>();

    public void voegToe(int punt) {
        if (punt < 0 || punt > 20) throw new IllegalArgumentException("Ongeldig punt: " + punt);
        punten.add(punt);
    }

    public double gemiddelde() {
        if (punten.isEmpty()) return 0.0;
        double som = 0;
        for (int punt : punten) som += punt;
        return som / punten.size();
    }

    public int hoogste() { return Collections.max(punten); }

    public boolean geslaagd() { return gemiddelde() >= 10; }
}
`, 'Fout.java':r`import java.util.*;
import java.util.function.Supplier;

// Acht implementaties met elk precies één fout.
public class Fout {
    static class Bovengrens extends Juist {
        public void voegToe(int punt) { if (punt == 20) throw new IllegalArgumentException(); super.voegToe(punt); }
    }
    static class Ondergrens extends Juist {
        public void voegToe(int punt) { if (punt == 0) throw new IllegalArgumentException(); super.voegToe(punt); }
    }
    static class GeenControle extends Juist {
        public void voegToe(int punt) { punten.add(punt); }
    }
    static class TochToegevoegd extends Juist {
        public void voegToe(int punt) { punten.add(punt); if (punt < 0 || punt > 20) throw new IllegalArgumentException(); }
    }
    static class GeheleDeling extends Juist {
        public double gemiddelde() { return Math.floor(super.gemiddelde()); }
    }
    static class LegeLijst extends Juist {
        public double gemiddelde() { return punten.isEmpty() ? Double.NaN : super.gemiddelde(); }
    }
    static class LaatsteIsHoogste extends Juist {
        public int hoogste() { if (punten.isEmpty()) throw new NoSuchElementException(); return punten.get(punten.size() - 1); }
    }
    static class StriktGroter extends Juist {
        public boolean geslaagd() { return gemiddelde() > 10; }
    }

    static final Map<String, Supplier<Puntenlijst>> ALLE = new LinkedHashMap<>();
    static {
        ALLE.put("20 wordt geweigerd", Bovengrens::new);
        ALLE.put("0 wordt geweigerd", Ondergrens::new);
        ALLE.put("ongeldige punten worden aanvaard", GeenControle::new);
        ALLE.put("ongeldig punt geeft een exception maar komt toch in de lijst", TochToegevoegd::new);
        ALLE.put("gemiddelde rondt af naar beneden", GeheleDeling::new);
        ALLE.put("gemiddelde van een lege lijst is NaN", LegeLijst::new);
        ALLE.put("hoogste geeft het laatste punt", LaatsteIsHoogste::new);
        ALLE.put("geslaagd is strikt groter dan 10", StriktGroter::new);
    }
}
` },
  files:{ 'MijnTests.java':r`import java.util.*;
import java.util.function.Supplier;

public class MijnTests {
    public static void test(Supplier<Puntenlijst> nieuw) {
        Puntenlijst lijst = nieuw.get();
        lijst.voegToe(12);
        lijst.voegToe(14);
        Check.gelijk(13.0, lijst.gemiddelde(), 1e-9);
        Check.gelijk(14, lijst.hoogste());

        // vul aan, telkens met een verse lijst via nieuw.get()
    }
}
` },
  solution:{ 'MijnTests.java':r`import java.util.*;
import java.util.function.Supplier;

public class MijnTests {
    public static void test(Supplier<Puntenlijst> nieuw) {
        // grenzen: 0 en 20 mogen
        Puntenlijst grenzen = nieuw.get();
        grenzen.voegToe(0);
        grenzen.voegToe(20);
        Check.gelijk(10.0, grenzen.gemiddelde(), 1e-9);
        Check.waar(grenzen.geslaagd());                          // precies 10 is geslaagd

        // net buiten de grenzen, en de lijst blijft gelijk
        Puntenlijst ongeldig = nieuw.get();
        ongeldig.voegToe(8);
        Check.gooit(IllegalArgumentException.class, () -> ongeldig.voegToe(-1));
        Check.gooit(IllegalArgumentException.class, () -> ongeldig.voegToe(21));
        Check.gelijk(8.0, ongeldig.gemiddelde(), 1e-9);
        Check.gelijk(8, ongeldig.hoogste());

        // kommagetal, en het hoogste punt staat vooraan
        Puntenlijst gewoon = nieuw.get();
        gewoon.voegToe(10);
        gewoon.voegToe(9);
        Check.gelijk(9.5, gewoon.gemiddelde(), 1e-9);
        Check.gelijk(10, gewoon.hoogste());
        Check.waar(!gewoon.geslaagd());

        // lege lijst
        Puntenlijst leeg = nieuw.get();
        Check.gelijk(0.0, leeg.gemiddelde(), 1e-9);
        Check.waar(!leeg.geslaagd());
        Check.gooit(NoSuchElementException.class, leeg::hoogste);
    }
}
` },
  tests:r`import java.util.*;
import java.util.function.Supplier;

public class Tests {
    public static void main(String[] args) {
        T.ok("de juiste implementatie slaagt voor jouw tests", () -> { MijnTests.test(Juist::new); return true; });
        for (Map.Entry<String, Supplier<Puntenlijst>> fout : Fout.ALLE.entrySet())
            T.ok("ontmaskerd: " + fout.getKey(), () -> {
                try { MijnTests.test(fout.getValue()); } catch (Throwable e) { return true; }
                return false;
            });
    }
}
`,
}, {
  id:'gp6-dao', lesson:'12-groeiproject-6', title:'Voeg toe: een DAO afwerken tegen een nep-databank', type:'java',
  q:'`BootDao` bewaart `Boot`-objecten. In plaats van HSQLDB krijg je `NepDatabank`: die kent enkel rijen van tekst (`String[]` met id, naam, type, bouwdatum) en gooit de checked `OpslagException`, zoals JDBC een `SQLException` gooit. Lees eerst de gegeven bestanden.\n\n`insert` werkt al half. Pas aan en voeg toe:\n\n1. `insert`: zet de nieuwe id in het object en geef `true` terug.\n2. `retrieve(id)`: de boot met die id, of `null`.\n3. `retrieveByType(type)`: alle boten van dat type, gesorteerd op naam.\n4. `update(boot)`: wijzigt de rij met de id van de boot. `true` als er een rij gewijzigd is. Een boot met id -1 geeft dus `false`.\n5. `delete(id)`: `true` als er een rij verwijderd is.\n6. Elke `OpslagException` verpak je in een `DaoException`, **met de oorzaak erbij**.\n\nZet de omzetting van rij naar object op één plaats.',
  hints:['Schrijf eerst een private methode `toBoot(String[] rij)`, zoals `toPlanet(ResultSet)` in de les.', '`Type.valueOf(rij[2])` en `LocalDate.parse(rij[3])`.', '`db.update` en `db.delete` geven het aantal geraakte rijen terug, zoals `executeUpdate`.', '`throw new DaoException("Toevoegen mislukt", e);`'],
  why:'De rest van het programma ziet enkel `Boot` en `DaoException`. Vervang je `NepDatabank` door JDBC, dan wijzigt alleen deze klasse. Dat is het punt van het DAO-pattern.',
  support:{ 'Type.java':'public enum Type { ZEILBOOT, MOTORBOOT, KANO }\n', 'Boot.java':r`import java.time.LocalDate;

public class Boot {
    private int id;                 // -1: nog niet in de databank
    private String naam;
    private final Type type;
    private final LocalDate gebouwd;

    public Boot(int id, String naam, Type type, LocalDate gebouwd) {
        this.id = id;
        this.naam = naam;
        this.type = type;
        this.gebouwd = gebouwd;
    }

    public Boot(String naam, Type type, LocalDate gebouwd) { this(-1, naam, type, gebouwd); }

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getNaam() { return naam; }
    public void setNaam(String naam) { this.naam = naam; }
    public Type getType() { return type; }
    public LocalDate getGebouwd() { return gebouwd; }

    @Override
    public String toString() { return id + " " + naam + " " + type + " " + gebouwd; }
}
`, 'OpslagException.java':'public class OpslagException extends Exception {\n    public OpslagException(String boodschap) { super(boodschap); }\n}\n',
    'DaoException.java':'public class DaoException extends RuntimeException {\n    public DaoException(String boodschap, Throwable oorzaak) { super(boodschap, oorzaak); }\n}\n',
    'NepDatabank.java':r`import java.util.*;

// Doet zich voor als een tabel met kolommen id, naam, type, gebouwd. Alles is tekst.
public class NepDatabank {
    private final Map<Integer, String[]> rijen = new LinkedHashMap<>();
    private int volgendeId = 0;
    private boolean kapot = false;

    public void maakKapot() { kapot = true; }

    /** Voegt een rij toe en geeft de nieuwe id terug. */
    public int insert(String naam, String type, String gebouwd) throws OpslagException {
        controleer();
        rijen.put(volgendeId, new String[] { "" + volgendeId, naam, type, gebouwd });
        return volgendeId++;
    }

    /** Geeft alle rijen: { id, naam, type, gebouwd }. */
    public List<String[]> select() throws OpslagException {
        controleer();
        List<String[]> kopie = new ArrayList<>();
        for (String[] rij : rijen.values()) kopie.add(rij.clone());
        return kopie;
    }

    /** Geeft het aantal gewijzigde rijen: 0 of 1. */
    public int update(int id, String naam, String type, String gebouwd) throws OpslagException {
        controleer();
        if (!rijen.containsKey(id)) return 0;
        rijen.put(id, new String[] { "" + id, naam, type, gebouwd });
        return 1;
    }

    /** Geeft het aantal verwijderde rijen: 0 of 1. */
    public int delete(int id) throws OpslagException {
        controleer();
        return rijen.remove(id) == null ? 0 : 1;
    }

    private void controleer() throws OpslagException {
        if (kapot) throw new OpslagException("verbinding verbroken");
    }
}
` },
  files:{ 'BootDao.java':r`import java.time.LocalDate;
import java.util.*;

public class BootDao {
    private final NepDatabank db;

    public BootDao(NepDatabank db) { this.db = db; }

    public boolean insert(Boot boot) {
        try {
            db.insert(boot.getNaam(), boot.getType().name(), boot.getGebouwd().toString());
            return true;
        } catch (OpslagException e) {
            return false;
        }
    }

    public Boot retrieve(int id) {
        throw new UnsupportedOperationException("retrieve is nog niet geschreven");
    }

    public List<Boot> retrieveByType(Type type) {
        throw new UnsupportedOperationException("retrieveByType is nog niet geschreven");
    }

    public boolean update(Boot boot) {
        throw new UnsupportedOperationException("update is nog niet geschreven");
    }

    public boolean delete(int id) {
        throw new UnsupportedOperationException("delete is nog niet geschreven");
    }
}
` },
  solution:{ 'BootDao.java':r`import java.time.LocalDate;
import java.util.*;

public class BootDao {
    private final NepDatabank db;

    public BootDao(NepDatabank db) { this.db = db; }

    public boolean insert(Boot boot) {
        try {
            boot.setId(db.insert(boot.getNaam(), boot.getType().name(), boot.getGebouwd().toString()));
            return true;
        } catch (OpslagException e) {
            throw new DaoException("Toevoegen mislukt", e);
        }
    }

    public Boot retrieve(int id) {
        for (Boot boot : alles()) {
            if (boot.getId() == id) return boot;
        }
        return null;
    }

    public List<Boot> retrieveByType(Type type) {
        List<Boot> boten = alles();
        boten.removeIf(boot -> boot.getType() != type);
        boten.sort(Comparator.comparing(Boot::getNaam));
        return boten;
    }

    public boolean update(Boot boot) {
        try {
            return db.update(boot.getId(), boot.getNaam(), boot.getType().name(), boot.getGebouwd().toString()) == 1;
        } catch (OpslagException e) {
            throw new DaoException("Wijzigen mislukt", e);
        }
    }

    public boolean delete(int id) {
        try {
            return db.delete(id) == 1;
        } catch (OpslagException e) {
            throw new DaoException("Verwijderen mislukt", e);
        }
    }

    private List<Boot> alles() {
        try {
            List<Boot> boten = new ArrayList<>();
            for (String[] rij : db.select()) boten.add(toBoot(rij));
            return boten;
        } catch (OpslagException e) {
            throw new DaoException("Lezen mislukt", e);
        }
    }

    private Boot toBoot(String[] rij) {
        return new Boot(Integer.parseInt(rij[0]), rij[1], Type.valueOf(rij[2]), LocalDate.parse(rij[3]));
    }
}
` },
  tests:r`import java.time.LocalDate;
import java.util.*;

public class Tests {
    static Boot boot(String naam, Type type) { return new Boot(naam, type, LocalDate.of(1999, 5, 1)); }

    static BootDao vol() {
        BootDao dao = new BootDao(new NepDatabank());
        dao.insert(boot("Zeemeeuw", Type.ZEILBOOT));
        dao.insert(boot("Pijl", Type.KANO));
        dao.insert(boot("Albatros", Type.ZEILBOOT));
        return dao;
    }

    static void metOorzaak(String naam, T.Doe actie) {
        T.ok(naam, () -> {
            try { actie.doe(); } catch (DaoException e) { return e.getCause() instanceof OpslagException; } catch (Throwable e) { throw new Exception(e); }
            return false;
        });
    }

    public static void main(String[] args) {
        T.eq("insert zet de id in het object", "true 0 1", () -> { BootDao dao = new BootDao(new NepDatabank()); Boot a = boot("A", Type.KANO), b = boot("B", Type.KANO); boolean ok = dao.insert(a) && dao.insert(b); return ok + " " + a.getId() + " " + b.getId(); });
        T.eq("retrieve geeft alle gegevens terug", "1 Pijl KANO 1999-05-01", () -> String.valueOf(vol().retrieve(1)));
        T.eq("retrieve met onbekende id geeft null", null, () -> vol().retrieve(99));
        T.eq("retrieveByType sorteert op naam", "[2 Albatros ZEILBOOT 1999-05-01, 0 Zeemeeuw ZEILBOOT 1999-05-01]", () -> vol().retrieveByType(Type.ZEILBOOT).toString());
        T.eq("retrieveByType zonder treffers geeft een lege lijst", List.of(), () -> vol().retrieveByType(Type.MOTORBOOT));
        T.eq("update wijzigt de rij", "true Speer", () -> { BootDao dao = vol(); Boot b = dao.retrieve(1); b.setNaam("Speer"); return dao.update(b) + " " + dao.retrieve(1).getNaam(); });
        T.eq("update van een boot zonder id geeft false", false, () -> vol().update(boot("Nieuw", Type.KANO)));
        T.eq("delete verwijdert één keer", "true false null", () -> { BootDao dao = vol(); return dao.delete(1) + " " + dao.delete(1) + " " + dao.retrieve(1); });
        NepDatabank kapot = new NepDatabank(); kapot.maakKapot(); BootDao dao = new BootDao(kapot);
        metOorzaak("insert: DaoException met oorzaak", () -> dao.insert(boot("A", Type.KANO)));
        metOorzaak("retrieve: DaoException met oorzaak", () -> dao.retrieve(0));
        metOorzaak("retrieveByType: DaoException met oorzaak", () -> dao.retrieveByType(Type.KANO));
        metOorzaak("update: DaoException met oorzaak", () -> dao.update(new Boot(0, "A", Type.KANO, LocalDate.of(2000, 1, 1))));
        metOorzaak("delete: DaoException met oorzaak", () -> dao.delete(0));
    }
}
`,
}]
