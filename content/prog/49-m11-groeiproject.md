---
title: Groeiproject: Callable, pool en BlockingQueue
group: Module 11: Concurrency
basis: cursus
---
## In het kort
Dit is opdracht "9 bis" en je werkt verder in `m9_threads`. Je vervangt de losse threads door `Callable`-taken in een fixed thread pool, en je toont dat een `TreeSet` niet thread-safe is en een `ArrayBlockingQueue` wel. De voorbeelden gebruiken `Auto` en `Garage`.

## Checklist
- [ ] `XxxCallable` implementeert `Callable`, krijgt een `Predicate` via de constructor
- [ ] `call()` maakt exact 1000 objecten met de factory en **retourneert** de list
- [ ] `Demo_11`: 3 callables met elk een ander `Predicate`, fixed thread pool, resultaten in `Future`-objecten
- [ ] Tijd gemeten, 100 herhalingen (`TEST_COUNT`), gemiddelde getoond
- [ ] `Demo_12`: één `Runnable`-lambda die 5000 random objecten aan de multiklasse toevoegt, 2 threads
- [ ] Vastgesteld dat de size met een `TreeSet` geen 10000 is
- [ ] Multiklasse gebruikt `ArrayBlockingQueue`, capaciteit via de constructor, andere methoden aangepast
- [ ] Na de aanpassing is de size 10000

## De fragmenten uitgelegd
### Van Runnable naar Callable
```java
class AutoCallable implements Callable<List<Auto>> {
    private final Predicate<Auto> filter;

    public AutoCallable(Predicate<Auto> filter) { this.filter = filter; }

    @Override
    public List<Auto> call() {                 // geeft terug, mag ook een checked exception gooien
        return Stream.generate(Auto::random).filter(filter).limit(1000)
                .collect(Collectors.toList());
    }
}
```
Het attribuut met de getter uit `XxxRunnable` is weg: het resultaat komt rechtstreeks uit `call()`.

### De pool gebruiken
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
- Eerst alle taken indienen, daarna alle resultaten ophalen. Zo lopen ze tegelijk.
- `future.get()` vervangt zowel `join()` als de getter.
- Meet je 100 keer, maak de pool dan **één keer** buiten de lus. Dat is net het voordeel: de threads worden hergebruikt.
- `shutdown()` na de lus. Daarna nog iets indienen geeft een `RejectedExecutionException`.

### Een thread-safe multiklasse
```java
class Garage {
    private final BlockingQueue<Auto> autos;

    public Garage(int capacity) { autos = new ArrayBlockingQueue<>(capacity); }

    public boolean add(Auto auto) { return autos.offer(auto); }   // vol: false, geen exception
    public int getSize() { return autos.size(); }
}
```
Wat verandert er tegenover een `TreeSet`?

| | `TreeSet` | `ArrayBlockingQueue` |
|---|---|---|
| Thread-safe | nee | ja |
| Uniek | ja | nee |
| Gesorteerd | ja | nee, volgorde van toevoegen (FIFO) |
| Capaciteit | onbeperkt | vast, moet je vooraf kiezen |

Bij een `TreeSet` herschikken twee threads tegelijk de boom. In onze proef ging het telkens mis: 5047 en 631 elementen in plaats van 10000, met een `NullPointerException` in een van de threads. Een exception in een thread stopt enkel die thread, `main` loopt gewoon door.

## Dit kan je gevraagd worden
Oefenvragen op maat van de opgave, geen lijst van echte examenvragen.
1. **Vervang de drie `submit`-oproepen door `invokeAll`.**
2. **Vervang `XxxCallable` door een lambda.**
3. **Verander de poolgrootte** naar 1 en naar 10 en voorspel de tijd.
4. **Zet de capaciteit van de queue op 8000.** Wat gebeurt er met `add`, `offer` en `put`?
5. **Behoud uniciteit en sortering** en blijf toch thread-safe.
6. **Doe hetzelfde met `CompletableFuture`** en druk af wanneer het klaar is.

## Typische fouten
- **`pool.submit(taak).get()` in de lus.** Dan loopt er telkens maar één taak.
- **`shutdown()` vergeten.** Het programma blijft hangen na de laatste uitvoer.
- **De tijd stoppen voor `get()`.** Dan meet je enkel het indienen.
- **`ExecutionException` niet begrijpen.** De echte fout zit in `getCause()`.
- **De size verkeerd verklaren.** Ook zonder threads kan een `TreeSet` minder dan 10000 elementen bevatten: random objecten met dezelfde naam zijn duplicaten. Test met één thread om dat verschil te zien.
- **`put` met te kleine capaciteit** en zonder consumer: de threads wachten voor altijd en `join()` keert nooit terug.
- **`sort` op de queue.** Een queue heeft geen index. Maak eerst `new ArrayList<>(queue)` en sorteer die.

## Onthoud
- Alles indienen, dan alles ophalen, dan `shutdown`.
- Pool buiten de meetlus.
- `ArrayBlockingQueue`: veilig, maar niet uniek en niet gesorteerd.
