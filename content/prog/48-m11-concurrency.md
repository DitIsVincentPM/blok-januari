---
title: Concurrency: executors, futures en collections
group: Module 11: Concurrency
basis: cursus
---
## In het kort
- `java.util.concurrent` geeft betere bouwstenen dan losse threads met `synchronized`.
- Een **ExecutorService** scheidt de taak van de thread en hergebruikt worker threads uit een pool.
- Een **Callable** geeft een resultaat terug via een **Future**. `get()` wacht daarop.
- **CompletableFuture** laat je vervolgtaken koppelen zonder te blokkeren. **Fork/Join** splitst rekenwerk op.
- Gewone collections zijn niet thread-safe. Gebruik een synchronized wrapper of een concurrent collection.

## Welke technieken, in één tabel

| Probleem | Oplossing |
|---|---|
| Voor elke taak een nieuwe thread maken is duur | `ExecutorService` met thread pool |
| `Runnable` geeft geen resultaat | `Callable<V>` met `Future<V>` |
| `future.get()` blokkeert | `CompletableFuture` |
| Groot rekenwerk verdelen over cores | Fork/Join of parallelle stream |
| `synchronized` kan niet opgeven | `ReentrantLock` met `tryLock` |
| Teller tussen threads | `AtomicInteger` |
| Collection tussen threads | `ConcurrentHashMap`, `BlockingQueue`, `Collections.synchronizedList` |
| Heel veel wachtende (I/O) taken | virtual threads |

## Lock-objecten
```java
class Rekening {
    private final Lock lock = new ReentrantLock();      // 1 lock per gedeeld object
    private int saldo = 1000;

    public boolean haalAf(int bedrag) throws InterruptedException {
        if (!lock.tryLock(2, TimeUnit.SECONDS)) {
            return false;                               // lock niet gekregen: niets te unlocken
        }
        try {
            if (saldo < bedrag) return false;
            saldo -= bedrag;
            return true;
        } finally {
            lock.unlock();                              // altijd, ook bij return of exception
        }
    }
}
```
Voordelen tegenover `synchronized`: je kan proberen (`tryLock`), een tijd wachten en onderbroken worden. Zo vermijd je deadlocks: lukt de tweede lock niet, dan geef je de eerste terug. Nadeel: je moet zelf `unlock` oproepen, dus altijd in `finally`.

Let op bij het slidevoorbeeld: daar staat `unlock()` ook in `finally` als `tryLock` mislukt is. Dat geeft een `IllegalMonitorStateException`. Doe `unlock` enkel als je de lock hebt. En de lock moet **gedeeld** zijn door de threads, dus niet per taak een nieuwe.

## Executors
```java
ExecutorService pool = Executors.newFixedThreadPool(3);
try {
    List<Future<List<Auto>>> futures = new ArrayList<>();
    futures.add(pool.submit(new AutoCallable(a -> a.getJaar() < 2000)));
    futures.add(pool.submit(new AutoCallable(a -> a.getJaar() > 2015)));
    futures.add(pool.submit(new AutoCallable(a -> a.getJaar() % 2 == 0)));
    for (Future<List<Auto>> future : futures) {
        System.out.println(future.get().size());        // get() wacht op dit ene resultaat
    }
} finally {
    pool.shutdown();                                    // anders blijft de JVM draaien
}
```
- `newFixedThreadPool(n)`: vast aantal threads, de rest van de taken wacht in een queue.
- `newCachedThreadPool()`: groeit mee, voor veel korte taken.
- `newSingleThreadExecutor()`: één taak tegelijk.
- `newScheduledThreadPool(n)`: uitgesteld of periodiek.

`execute(Runnable)` geeft niets terug, `submit(...)` geeft een `Future`. `shutdown()` aanvaardt geen nieuwe taken meer en werkt de rest af. Vergeet je dat, dan blijven de worker threads leven en stopt het programma niet. `awaitTermination` laat je wachten tot alles klaar is.

Gooit `call()` een exception, dan krijg je die bij `get()` als `ExecutionException`, met de echte fout in `getCause()`.

## CompletableFuture
```java
CompletableFuture<Void> klaar = CompletableFuture
        .supplyAsync(() -> "may the force")             // Supplier, in een andere thread
        .thenApply(String::toUpperCase)                 // resultaat omzetten
        .handle((tekst, fout) -> fout == null ? tekst : "Foutje: " + fout.getMessage())
        .thenAccept(System.out::println);               // eindverbruiker
klaar.join();                                           // enkel nodig om het resultaat nog te zien
```

| Methode | Doet |
|---|---|
| `supplyAsync(supplier)` | start de taak in een andere thread |
| `thenApply(f)` | zet het resultaat om, geeft een nieuwe future |
| `thenAccept(c)` | gebruikt het resultaat, geeft niets door |
| `handle((r, ex) -> ...)` | wordt altijd opgeroepen, met resultaat of exception |
| `thenCombine(andere, f)` | combineert twee futures |

Zonder eigen `ExecutorService` draait de taak in de gemeenschappelijke fork/join-pool. Dat zijn **daemon threads**: eindigt `main`, dan zie je de uitvoer misschien nooit.

## Fork/Join
```java
class Som extends RecursiveTask<Long> {
    private static final int DREMPEL = 1000;
    private final int[] data;
    private final int start, end;                       // end exclusief

    Som(int[] data, int start, int end) { this.data = data; this.start = start; this.end = end; }

    @Override
    protected Long compute() {
        if (end - start <= DREMPEL) {                   // klein genoeg: zelf doen
            long som = 0;
            for (int i = start; i < end; i++) som += data[i];
            return som;
        }
        int midden = (start + end) / 2;
        Som links = new Som(data, start, midden);
        Som rechts = new Som(data, midden, end);
        invokeAll(links, rechts);                       // fork + join
        return links.join() + rechts.join();
    }
}
```
Opstarten: `new ForkJoinPool().invoke(new Som(data, 0, data.length))`. `RecursiveTask<V>` geeft een resultaat, `RecursiveAction` niet. Is het stuk klein genoeg, dan doe je het zelf, anders splits je. Threads zonder werk nemen taken van andere over (**work stealing**).

## Atomic en concurrent collections
`AtomicInteger.incrementAndGet()` werkt als `++i`, `getAndIncrement()` als `i++`, maar ondeelbaar en zonder lock.

`ConcurrentHashMap` lockt niet de hele map en heeft ondeelbare methoden zoals `putIfAbsent`. `ConcurrentSkipListMap` kan een `TreeMap` vervangen.

Een `BlockingQueue` past bij producer-consumer. Kies de methode volgens wat er moet gebeuren als de queue vol of leeg is:

| | exception | speciale waarde | wacht | wacht met limiet |
|---|---|---|---|---|
| toevoegen | `add(e)` | `offer(e)` geeft `false` | `put(e)` | `offer(e, tijd, unit)` |
| wegnemen | `remove()` | `poll()` geeft `null` | `take()` | `poll(tijd, unit)` |

## Parallelle streams en virtual threads
`list.parallelStream()` of `.parallel()` verdeelt het werk over de fork/join-pool. Dat loont bij veel data, onafhankelijke rekentaken en een goed splitsbare bron zoals een `ArrayList`. Bij een `LinkedList`, kleine datasets of I/O kan het trager zijn. `forEach` volgt de oorspronkelijke volgorde niet.

**Virtual threads** (sinds JDK 21) zijn lichte threads die de JVM zelf beheert en tijdelijk op een echte OS-thread zet. Je kan er heel veel starten. Ideaal voor taken die vooral wachten op I/O, niet voor zwaar rekenwerk. Het zijn altijd daemon threads.
```java
try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
    executor.submit(() -> System.out.println("hallo"));
}
```

## Valkuilen
- `submit(...).get()` in dezelfde lus: elke taak wacht op de vorige.
- Een synchronized wrapper beschermt elke methode apart, niet een reeks van oproepen zoals "contains en dan add".
- Een lock vrijgeven die je niet hebt.

## Onthoud
- `Callable` heeft `call`, geeft terug en mag gooien. `Runnable` heeft `run` en doet dat niet.
- `add` gooit, `offer` geeft `false`, `put` wacht.
- `shutdown()` hoort bij elke pool.
