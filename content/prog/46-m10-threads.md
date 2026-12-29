---
title: Threads en synchronisatie
group: Module 10: Threads
basis: cursus
---
## In het kort
- Een thread is een uitvoeringslijn binnen een proces. Elke thread heeft een eigen stack, de **heap is gedeeld**.
- Je maakt een taak met `Runnable` en start ze met `start()`, niet met `run()`.
- Gedeelde, wijzigbare data geeft **race conditions**. `synchronized` laat maar één thread tegelijk toe per lock-object.
- `wait` en `notifyAll` laten threads op elkaar wachten. Een **deadlock** ontstaat als threads in een kring op elkaars lock wachten.
- Een **immutable** object kan niet wijzigen en is dus altijd thread-safe.

## Maken, starten, wachten
```java
Runnable taak = () -> System.out.println(Thread.currentThread().getName());
Thread t = new Thread(taak, "Peter");
t.start();      // nieuwe thread, de JVM roept daar run() op
t.join();       // de huidige thread wacht tot t klaar is
```
`t.run()` rechtstreeks oproepen is een gewone methode-oproep: alles gebeurt na elkaar in de main thread. `Runnable` is te verkiezen boven `extends Thread`: je klasse kan nog van iets anders erven, en de taak staat los van de uitvoering.

De volgorde tussen threads ligt niet vast. `yield()` en `setPriority()` zijn enkel hints. `join()` werkt wel gegarandeerd.

Een **daemon thread** (`setDaemon(true)` voor `start()`) houdt de JVM niet in leven. Zodra alle gewone user threads klaar zijn, stopt het programma.

## De zes toestanden
```mermaid
stateDiagram-v2
  [*] --> NEW
  NEW --> RUNNABLE: start()
  RUNNABLE --> BLOCKED: lock is bezet
  BLOCKED --> RUNNABLE: lock verkregen
  RUNNABLE --> WAITING: wait() of join()
  WAITING --> RUNNABLE: notify() of andere thread klaar
  RUNNABLE --> TIMED_WAITING: sleep(ms), wait(ms), join(ms)
  TIMED_WAITING --> RUNNABLE: tijd verstreken
  RUNNABLE --> TERMINATED: run() klaar
  TERMINATED --> [*]
```
`isAlive()` is `true` tussen `start()` en het einde van `run()`, dus ook in de wachttoestanden. Een thread kan je maar één keer starten. Een tweede `start()` geeft een `IllegalThreadStateException`.

`interrupt()` vraagt een thread om te stoppen. Zit die in `sleep`, `wait` of `join`, dan krijgt hij een `InterruptedException`.

## Race condition
`c++` lijkt één stap maar is er drie: lezen, verhogen, schrijven.

```mermaid
sequenceDiagram
  participant A as Thread A
  participant C as teller = 0
  participant B as Thread B
  A->>C: lees 0
  B->>C: lees 0
  A->>C: schrijf 1
  B->>C: schrijf 1
  Note over C: 1 in plaats van 2
```
Dit heet **thread interference**. Twee threads die elk 100 000 keer verhogen, gaven in onze proef 168 854 in plaats van 200 000. Daarnaast bestaan **memory consistency errors**: de ene thread ziet een wijziging van de andere (nog) niet.

## synchronized
```java
public synchronized void increment() { count++; }      // lock op this

public void increment() {                              // hetzelfde, maar kleiner te maken
    synchronized (this) { count++; }
}
```
Threads sluiten elkaar alleen uit als ze **hetzelfde lock-object** gebruiken. Houd het blok zo klein als kan, maar groot genoeg: "lezen, controleren en wijzigen" hoort samen in één blok.

Daarom is dit fout, ook al zijn getter en setter allebei `synchronized`:
```java
obj.setNumber(obj.getNumber() + 1);    // tussen get en set kan een andere thread binnenkomen
```

## wait en notifyAll
Een **guarded block** wacht tot een voorwaarde waar is:
```java
class Parking {
    private final int plaatsen;
    private int bezet = 0;

    public Parking(int plaatsen) { this.plaatsen = plaatsen; }

    public synchronized void rijBinnen() throws InterruptedException {
        while (bezet == plaatsen) {   // while, geen if: na het wakker worden opnieuw controleren
            wait();                   // geeft de lock op this tijdelijk vrij
        }
        bezet++;
    }

    public synchronized void rijBuiten() {
        bezet--;
        notifyAll();                  // wachtende auto's mogen opnieuw controleren
    }
}
```
- `wait()` geeft de lock vrij en zet de thread in WAITING. Anders kon niemand ooit `rijBuiten` uitvoeren.
- `notify()` maakt één wachtende thread wakker, `notifyAll()` allemaal.
- Beide mogen alleen binnen `synchronized` op datzelfde object. Anders volgt een `IllegalMonitorStateException`.

## Deadlock
Thread 1 heeft lock A en wil B, thread 2 heeft B en wil A. Beide wachten voor eeuwig. Je herkent het risico aan een `synchronized` in een `synchronized`. Oplossingen: locks altijd in dezelfde volgorde nemen, nesting vermijden, of `tryLock` gebruiken (volgende module).

## Immutable
Regels: geen setters, attributen `private final`, klasse `final`, kopieën van mutable objecten in de constructor **en** in de getters.

## Valkuilen
- `if` in plaats van `while` rond `wait()`. Na het wakker worden kan de voorwaarde alweer vals zijn.
- Elke thread zijn eigen lock geven, bijvoorbeeld `synchronized (this)` in verschillende `Runnable`-objecten. Dan sluit niets elkaar uit.
- De slides noemen wachten op I/O ook BLOCKED. `getState()` geeft BLOCKED enkel bij wachten op een `synchronized`-lock.

## Onthoud
- `start()` is een nieuwe thread, `run()` niet.
- Zelfde lock-object, volledige actie erin.
- `wait` in een `while`, binnen `synchronized`.
