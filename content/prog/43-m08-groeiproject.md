---
title: Groeiproject: factory, lijsten en sorteren
group: Module 8: Datastructuren en algoritmes 1
basis: cursus
---
## In het kort
Je maakt een `XxxFactory` die (random) objecten bouwt, vult de ontbrekende stukken van `ArrayList` en `LinkedList` aan, implementeert sorteer- en zoekalgoritmes en meet de verschillen. De fragmenten hieronder gebruiken `Auto`, en losse voorbeelden met `String` en `int`.

## Checklist
**Voorbereiding**
- [ ] Module `m8_datastructuren`, `model` uit module 1 zonder multiklasse, package `kollections` uit de democode, mainClass `Demo_8`

**Factory**
- [ ] Constructors van de basisklasse package-private
- [ ] `XxxFactory` in package `model`, private constructor, alleen static methoden
- [ ] `newEmptyXxx`, `newFilledXxx(...)`, `newRandomXxx()` met realistische waarden
- [ ] `private static String generateString(int maxWordLength, int wordCount, boolean camelCase)` met 1 kans op 3 voor een klinker
- [ ] In `Demo_8` de drie methoden getest, met `Stream.generate` 30 objecten gemaakt, gesorteerd en afgedrukt

**List**
- [ ] `ArrayList`: `add`, `expand`, `get`, later `expand` met `System.arraycopy`
- [ ] `LinkedList`: `add` en `get`
- [ ] `PerformanceTester`: `randomList` en `compareArrayListAndLinkedList` (n keer vooraan toevoegen, n keer het laatste element opvragen, met 20 000)

**Sorteren en zoeken**
- [ ] `Kollections` met private constructor, `selectionSort`, recursieve `mergeSort`, recursieve `binarySearch`
- [ ] `compareCounter` in de basisklasse, verhoogd in `compareTo`
- [ ] `testSelectionSort` en `testMergeSort` drukken `n;aantal compares` af, vergeleken in Excel met ½·n² en 3·n·log(n)
- [ ] `quickSort` getest, `linearSearch` en `binarySearch` geven dezelfde index (en -1 voor een onbestaand element)
- [ ] Geen open TODO's

## De fragmenten uitgelegd
### Factory
```java
public class AutoFactory {
    private static final Random RANDOM = new Random();

    private AutoFactory() { }                       // niemand kan een factory instantiëren

    public static Auto newEmptyAuto() { return new Auto(); }

    public static Auto newFilledAuto(String plaat, LocalDate inschrijving, double verbruik) {
        return new Auto(plaat, inschrijving, verbruik);
    }

    public static Auto newRandomAuto() {
        long van = LocalDate.of(1990, 1, 1).toEpochDay();
        long tot = LocalDate.of(2025, 1, 1).toEpochDay();
        LocalDate datum = LocalDate.ofEpochDay(RANDOM.nextLong(van, tot));  // bovengrens exclusief
        double verbruik = 3.0 + RANDOM.nextDouble() * 9.0;                  // 3.0 tot 12.0
        return new Auto(generateString(8, 2, true), datum, verbruik);
    }

    private static String generateString(int maxWordLength, int wordCount, boolean camelCase) {
        StringBuilder tekst = new StringBuilder();
        for (int w = 0; w < wordCount; w++) {
            if (w > 0) tekst.append(' ');
            int lengte = 2 + RANDOM.nextInt(maxWordLength - 1);             // 2 tot en met max
            for (int i = 0; i < lengte; i++) {
                String bron = RANDOM.nextInt(3) == 0 ? "aeiou" : "bcdfghjklmnpqrstvwxyz";
                char letter = bron.charAt(RANDOM.nextInt(bron.length()));
                tekst.append(i == 0 && camelCase ? Character.toUpperCase(letter) : letter);
            }
        }
        return tekst.toString();
    }
}
```
Waarom een factory? Het aanmaken zit op één plaats, met duidelijke namen. De constructor van `Auto` is package-private: enkel klassen in `model` kunnen `new Auto(...)` doen, de rest moet via de factory. De private constructor van de factory verhindert dat iemand er een object van maakt.

Datums kies je via `toEpochDay()`: het aantal dagen sinds 1970 is een gewoon getal, dus daar kan je een random in trekken.

### Invoegen in een array
```java
private String[] elementen = new String[2];
private int size;

private void expand() {
    String[] groter = new String[elementen.length * 2];
    System.arraycopy(elementen, 0, groter, 0, elementen.length);
    elementen = groter;
}

public void voegToe(int index, String tekst) {
    if (index < 0 || index > size) throw new IndexOutOfBoundsException("index: " + index);
    if (size == elementen.length) expand();
    for (int i = size; i > index; i--) {      // van achter naar voor
        elementen[i] = elementen[i - 1];
    }
    elementen[index] = tekst;
    size++;
}
```
Spoor van `voegToe(1, "x")` op `[a, b, c, _]`: c schuift naar 3, b naar 2, x komt op 1. In de generieke versie zijn de elementen `Object[]`, omdat `new E[...]` niet mag door type erasure. Daarom staat er in `get` een cast `(E)`.

### Invoegen in een ketting
```java
private static class Schakel {
    String waarde;
    Schakel next;
    Schakel(String waarde) { this.waarde = waarde; }
}
private Schakel root;
private int size;

public void voegToe(int index, String waarde) {
    if (index < 0 || index > size) throw new IndexOutOfBoundsException("index: " + index);
    Schakel nieuw = new Schakel(waarde);
    if (index == 0) {
        nieuw.next = root;
        root = nieuw;
    } else {
        Schakel voor = root;
        for (int i = 1; i < index; i++) voor = voor.next;
        nieuw.next = voor.next;               // eerst de rest vasthouden
        voor.next = nieuw;                    // dan pas ombuigen
    }
    size++;
}
```
De volgorde van de twee regels in de `else` is belangrijk. Buig je eerst `voor.next` om, dan ben je de rest van de ketting kwijt. Index 0 is apart omdat er geen vorige schakel is.

### Van int naar generiek
De algoritmes op `int[]` staan in de theorieles. Voor je groeiproject verander je drie dingen:

| int[] | generiek |
|---|---|
| `rij[i]` | `list.get(i)` |
| `rij[i] = x` | `list.set(i, x)` |
| `a < b` | `a.compareTo(b) < 0` |

`<T extends Comparable<T>>` zegt dat elk element zich met een ander element van hetzelfde type kan vergelijken. Zonder die grens kent de compiler `compareTo` niet. Let bij `mergeSort` op de grenzen: in de gegeven code zijn `from` en `to` allebei **inclusief**, bij `quickSort` en `binarySearch` is de bovengrens **exclusief**.

### Meten
Een proef met deze code op `Auto` gaf: n = 1000 geeft 499 500 compares met selection sort en ongeveer 8 700 met merge sort. Bij n = 2000 is dat 1 999 000 tegenover ongeveer 19 400. Dubbel zoveel elementen is dus **vier keer** zoveel werk bij O(n²) en iets meer dan het dubbele bij O(n log n). De log in `3·n·log(n)` is in Excel standaard `LOG10`.

## Dit kan je gevraagd worden
Oefenvragen op maat van de opgave, geen lijst van echte examenvragen.
1. **Sorteer dalend, of op een ander attribuut.** Voeg een versie met een `Comparator` toe.
2. **Maak `binarySearch` iteratief** en leg uit waarom dat minder geheugen gebruikt.
3. **Voeg `addLast` in O(1) toe** aan je `LinkedList` (tip: een extra referentie `tail`, die je ook bij `remove` bijwerkt).
4. **Keer een `LinkedList` om** zonder nieuwe lijst.
5. **Tel de stappen** van een algoritme en voorspel het aantal voor een dubbel zo grote lijst.
6. **Voeg een factory-methode toe**, bv. een random object binnen een bepaald jaar.

## Typische fouten
- **De verkeerde import.** IntelliJ stelt `java.util.ArrayList` voor. Dan test je niet je eigen klasse.
- **`compareTo` en `equals` op verschillende attributen.** Dan vindt `linearSearch` (met `equals`) iets anders dan `binarySearch` (met `compareTo`).
- **Dubbels in de lijst.** Beide zoekmethoden kunnen dan een andere index geven, zonder dat er iets fout is.
- **Fout in de gegeven code:** `set` controleert `index > size` in plaats van `index >= size`. `set(size, x)` wordt dus aanvaard, terwijl daar geen element staat. Leuk om zelf aan te wijzen.
- **`mergeSort` op een lege lijst** gooit `IllegalArgumentException`, want `to` is dan -1 en dus kleiner dan `from`.
- **`compareCounter` niet op 0 zetten** tussen twee metingen.
- **Referentie niet wissen in `remove`.** Na het opschuiven blijft het laatste element nog in de array staan tot het overschreven wordt.

## Onthoud
- Factory: private constructor, static methoden, basisklasse package-private.
- Array: van achter naar voor opschuiven. Ketting: eerst de rest vasthouden.
- n maal 2: O(n²) wordt vier keer zoveel werk.
