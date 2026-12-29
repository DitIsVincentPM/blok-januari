---
title: Groeiproject: threads en immutability
group: Module 10: Threads
basis: cursus
---
## In het kort
In `m9_threads` laat je drie threads elk 1000 gefilterde objecten maken, maak je de basisklasse immutable, en laat je drie "attackers" tegelijk een gedeelde lijst uitdunnen. Eerst gaat dat fout, daarna los je het op met `synchronized`. De voorbeelden gebruiken `Auto`.

## Checklist
**Voorbereiding**
- [ ] Module `m9_threads` met de `src` van module 1 en `XxxFactory` uit module 8 in package `model`

**Threads** (`threading`, `Demo_9`)
- [ ] `XxxRunnable` implementeert `Runnable`, krijgt een `Predicate` via de constructor
- [ ] `run` maakt **exact 1000** random objecten die voldoen, met de factory en `Stream.generate`
- [ ] Getter voor de list
- [ ] 3 threads, elk een ander `Predicate`, main wacht tot alles klaar is
- [ ] Tijd meten met `System.currentTimeMillis`, 100 keer herhalen (`TESTCOUNT`), gemiddelde tonen
- [ ] Van elke list de eerste 5 tonen met een stream, zonder lus

**Synchronization** (`Demo_10`)
- [ ] Basisklasse immutable: geen overerving, `private final`, geen setters, kopieën van mutable objecten in constructor en getter
- [ ] `XxxAttacker` implementeert `Runnable`, krijgt list en `Predicate`, verwijdert met `removeIf`
- [ ] List van 1000 objecten, 3 attackers, wachten, tellen wat er overblijft
- [ ] Eerst de fout tonen, dan oplossen: alle tellingen 0

## De fragmenten uitgelegd
### De Runnable
```java
class AutoRunnable implements Runnable {
    private final Predicate<Auto> filter;
    private List<Auto> autos;

    public AutoRunnable(Predicate<Auto> filter) { this.filter = filter; }

    @Override
    public void run() {
        autos = Stream.generate(Auto::random)
                .filter(filter)          // eerst filteren
                .limit(1000)             // dan pas afkappen: exact 1000 treffers
                .collect(Collectors.toList());
    }

    public List<Auto> getAutos() { return autos; }
}
```
`filter` staat voor `limit`. Omgekeerd neem je eerst 1000 willekeurige objecten en houd je er minder over. `Stream.generate` is oneindig: laat het predicate niets door, dan stopt `run` nooit.

`run()` kan niets teruggeven, daarom bewaar je het resultaat in een attribuut met een getter.

### Starten en wachten
```java
AutoRunnable oud = new AutoRunnable(a -> a.getBouwjaar() < 2000);
AutoRunnable metA = new AutoRunnable(a -> a.getMerk().startsWith("A"));
Thread t1 = new Thread(oud, "oud");
Thread t2 = new Thread(metA, "metA");

long start = System.currentTimeMillis();
t1.start();
t2.start();                 // eerst ALLES starten
t1.join();
t2.join();                  // dan pas wachten
long duur = System.currentTimeMillis() - start;

oud.getAutos().stream().limit(5).forEach(System.out::println);
```
Pas na `join()` mag je de list opvragen. Eerder kan ze nog `null` zijn. `join()` garandeert ook dat de main thread de waarden van de andere thread ziet.

### Immutable
```java
final class Auto {                                     // final: niemand kan overerven
    private final String merk;
    private final int bouwjaar;
    private final LocalDate gekeurd;
    private final Eigenaar eigenaar;                   // mutable klasse
    private final List<String> opties;                 // mutable object

    public Auto(String merk, int bouwjaar, LocalDate gekeurd, Eigenaar eigenaar, List<String> opties) {
        this.merk = merk;
        this.bouwjaar = bouwjaar;
        this.gekeurd = gekeurd;                        // String en LocalDate zijn al immutable
        this.eigenaar = new Eigenaar(eigenaar.getNaam());
        this.opties = new ArrayList<>(opties);
    }

    public Eigenaar getEigenaar() { return new Eigenaar(eigenaar.getNaam()); }
    public List<String> getOpties() { return new ArrayList<>(opties); }
    public String getMerk() { return merk; }
    public int getBouwjaar() { return bouwjaar; }
    // geen setters
}
```
Zonder kopie in de constructor kan de aanroeper zijn eigen lijst achteraf wijzigen, en dus ook jouw object. Zonder kopie in de getter kan iedereen het via de getter. Gevolgen in je project: de validatie uit je setters verhuist naar de constructor, en een default constructor roept `this(...)` op.

### De attackers
```java
class Opruimer implements Runnable {
    private final List<Auto> autos;               // gedeeld met de andere threads
    private final Predicate<Auto> weg;

    public Opruimer(List<Auto> autos, Predicate<Auto> weg) {
        this.autos = autos;
        this.weg = weg;
    }

    @Override
    public void run() {
        synchronized (autos) {                    // zelfde object in elke thread = zelfde lock
            autos.removeIf(weg);
        }
    }
}
```
Alle attackers krijgen **dezelfde** list en locken op die list. `synchronized` op de methode `run` helpt niet: dat lockt op `this`, en elke attacker is een ander object. In onze proef met 200 herhalingen ging die foute versie 31 keer mis, met `ConcurrentModificationException`, `NullPointerException` en `ArrayIndexOutOfBoundsException`. De juiste versie nooit.

## Dit kan je gevraagd worden
Oefenvragen op maat van de opgave, geen lijst van echte examenvragen.
1. **Haal `synchronized` weg** en leg uit wat er in de `ArrayList` misgaat.
2. **Verplaats de lock** naar een ander object, bijvoorbeeld een `static final Object LOCK`.
3. **Voeg een mutable attribuut toe** (bv. een `List<String>`) zonder dat de klasse haar immutability verliest.
4. **Laat twee threads om de beurt werken** met `wait` en `notifyAll`.
5. **Vervang `XxxRunnable` door een lambda.** Wat doe je met het resultaat?
6. **Toon de toestand** van een thread voor `start`, na `start` en na `join`.

## Typische fouten
- **`start()` en `join()` in dezelfde lus.** Thread 2 start dan pas als thread 1 klaar is, dus er loopt niets parallel. Maak een lus om te starten en een tweede om te wachten.
- **`run()` in plaats van `start()`.** Alles werkt, maar na elkaar.
- **Een `Thread` hergebruiken** in de lus van 100 herhalingen. Maak telkens nieuwe threads.
- **Denken dat één geslaagde run genoeg is.** Een race condition treedt soms zelden op. Herhaal de proef.
- **Lege `catch` voor `InterruptedException`.** Verdedigbaar in een demo, maar de cursus toont ook `Thread.currentThread().interrupt()` om de vlag te herstellen.
- **Verwachten dat drie threads drie keer sneller zijn.** Er is overhead, en het hangt af van het aantal cores. Een gedeeld `Random`-object is wel thread-safe, maar threads zitten elkaar daar in de weg. `ThreadLocalRandom` vermijdt dat.

## Onthoud
- Alles starten, dan alles joinen, dan pas lezen.
- Lock op het gedeelde object, niet op `this` van de taak.
- Immutable: kopie erin, kopie eruit.
