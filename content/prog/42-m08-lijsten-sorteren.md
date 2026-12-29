---
title: Big O, recursie, lijsten en sorteren
group: Module 8: Datastructuren en algoritmes 1
basis: cursus
---
## In het kort
- **Big O** beschrijft hoe het aantal stappen groeit als de input `n` groeit. Constante factoren tellen niet mee.
- **Recursie** is een methode die zichzelf oproept, met een stopconditie en een probleem dat telkens kleiner wordt.
- Een `ArrayList` is sterk in opvragen, een `LinkedList` in vooraan toevoegen.
- Selection sort is O(n²), merge sort O(n log n). Lineair zoeken is O(n), binair zoeken O(log n) maar enkel op een **gesorteerde** lijst.

## Big O
Meten in milliseconden hangt af van de computer. Stappen tellen niet. Van goed naar slecht:

`O(1)` < `O(log n)` < `O(n)` < `O(n log n)` < `O(n²)` < `O(2ⁿ)`

`5n²` en `½(n² − n)` zijn allebei O(n²). Hangt het resultaat ook af van *welke* input je geeft, dan spreek je over **best, average en worst case**. Voorbeeld `contains` op een array: best O(1) (staat vooraan), average en worst O(n).

## Recursie
```java
public static long factorial(int n) {
    if (n < 0) throw new IllegalArgumentException();
    if (n == 0) return 1;              // stopconditie, het triviale geval
    return n * factorial(n - 1);       // hetzelfde probleem, maar kleiner
}
```
Elke oproep zet een frame op de **runtime stack**. Zonder stopconditie, of met een te grote `n`, loopt die vol: `StackOverflowError`. Voordeel: elegant als een probleem uit kleinere versies van zichzelf bestaat. Nadeel: extra werk en geheugen voor de frames.

Torens van Hanoi toont dat mooi. Verplaats eerst `n-1` schijven opzij, dan de grootste, dan de `n-1` er weer op:
```java
static void moveTower(int hoogte, int van, int naar, int hulp) {
    if (hoogte == 0) return;                      // stopconditie
    moveTower(hoogte - 1, van, hulp, naar);       // alles boven de grootste opzij
    System.out.printf("%d naar %d%n", van, naar); // grootste schijf
    moveTower(hoogte - 1, hulp, naar, van);       // de rest erop
}
```
Dat kost `2ⁿ − 1` verplaatsingen, dus O(2ⁿ) in tijd. Er staan hoogstens ongeveer `n` frames tegelijk op de stack, dus O(n) geheugen.

De grootste gemene deler volgens Euclides:
```java
static int ggd(int a, int b) {
    if (a == 0) return b;
    if (b == 0) return a;
    return ggd(b, a % b);
}
```

## ArrayList of LinkedList
- **ArrayList**: één array. Element `i` staat op een berekenbare plaats, dus `get` is O(1). Tussenvoegen betekent opschuiven. Is de array vol, dan maakt `expand` een array die dubbel zo groot is en kopieert alles.
- **LinkedList**: een ketting van nodes met `value` en `next`. Er is alleen een referentie naar de eerste node (`root`). Je moet dus stap voor stap naar plaats `i` lopen.

| Operatie (Kollections) | ArrayList | LinkedList |
|---|---|---|
| `get(i)` | O(1) | O(n), vooraan O(1) |
| `add` vooraan | O(n) | O(1) |
| `add` achteraan | O(1), bij `expand` O(n) | O(n), want geen referentie naar het einde |
| `add` gemiddeld | O(n) | O(n) |
| geheugen | O(n) | O(n) |

De echte `java.util.LinkedList` houdt ook het einde bij en voegt daar dus wel in O(1) toe.

## Sorteren
### Selection sort
Zoek de kleinste in het resterende stuk en wissel die naar voren.

| Stap | Array | Actie |
|---|---|---|
| start | `5 2 8 1` | |
| i=0 | `1 2 8 5` | kleinste is 1, wissel met 5 |
| i=1 | `1 2 8 5` | kleinste is 2, staat goed |
| i=2 | `1 2 5 8` | kleinste is 5, wissel met 8 |

Vergelijkingen: 3 + 2 + 1 = 6. Algemeen `½·n·(n−1)`, dus **altijd** O(n²), ook als de lijst al gesorteerd is.

### Merge sort
Splits tot stukken van één element en voeg telkens twee gesorteerde stukken samen.
```text
5 2 8 1 9 3
5 2 8       | 1 9 3        splitsen
5 2   | 8   | 1 9   | 3
5 | 2 | 8   | 1 | 9 | 3
2 5   | 8   | 1 9   | 3    mergen
2 5 8       | 1 3 9
1 2 3 5 8 9
```
Je halveert ongeveer log₂(n) keer en elke laag kost samen `n` stappen: O(n log n). De merge heeft een hulplijst nodig, dus O(n) geheugen.
```java
static void mergeSort(int[] rij, int from, int to) {      // from en to inclusief
    if (from >= to) return;                               // stopconditie: hoogstens 1 element
    int midden = from + (to - from) / 2;
    mergeSort(rij, from, midden);
    mergeSort(rij, midden + 1, to);
    merge(rij, from, midden, to);
}

static void merge(int[] rij, int from, int midden, int to) {
    int[] samen = new int[to - from + 1];
    int i1 = from, i2 = midden + 1, k = 0;
    while (i1 <= midden && i2 <= to) {
        samen[k++] = rij[i1] <= rij[i2] ? rij[i1++] : rij[i2++];
    }
    while (i1 <= midden) samen[k++] = rij[i1++];          // rest van links
    while (i2 <= to) samen[k++] = rij[i2++];              // rest van rechts
    System.arraycopy(samen, 0, rij, from, samen.length);
}
```

### Quicksort
Kies een spil, zet alles wat kleiner is links en alles wat groter is rechts, en doe dat recursief voor beide kanten. Gemiddeld O(n log n). Zitten de spillen telkens aan de rand, dan zakt dat naar O(n²).

| Algoritme | Tijd (gemiddeld) | Opmerking |
|---|---|---|
| selection sort | O(n²) | altijd evenveel vergelijkingen |
| bubble sort | O(n²) | |
| merge sort | O(n log n) | ook in het slechtste geval, hulplijst nodig |
| quicksort | O(n log n) | slechtste geval O(n²) |

## Zoeken
Binair zoeken vergelijkt met het middelste element en gooit telkens de helft weg. Zoek 60:

| from | to (exclusief) | midden | waarde | verder |
|---|---|---|---|---|
| 0 | 10 | 5 | 57 | rechts |
| 6 | 10 | 8 | 88 | links |
| 6 | 8 | 7 | 74 | links |
| 6 | 7 | 6 | 60 | gevonden op 6 |

in `3 15 21 36 49 57 60 74 88 92`. Tien elementen, hoogstens vier stappen: O(log n).
```java
static int binarySearch(int[] rij, int gezocht, int from, int to) {   // to exclusief
    if (from >= to) return -1;                            // leeg zoekgebied
    int midden = from + (to - from) / 2;
    if (rij[midden] == gezocht) return midden;
    if (gezocht < rij[midden]) return binarySearch(rij, gezocht, from, midden);
    return binarySearch(rij, gezocht, midden + 1, to);
}
```

## Valkuilen
- Bij het opschuiven van een array begin je **achteraan**. Begin je vooraan, dan overschrijf je alles met hetzelfde element.
- Binair zoeken op een niet-gesorteerde lijst geeft onzin, geen foutmelding.
- Een lus met `get(i)` over een `LinkedList` is O(n²).
- De slides zeggen dat de JDK meestal quicksort gebruikt. Dat klopt voor primitieve arrays. Lijsten met objecten sorteert de JDK met een variant van merge sort (TimSort).

## Onthoud
- Recursie: stopconditie eerst, daarna een kleiner probleem.
- ArrayList: `get` O(1). LinkedList: vooraan toevoegen O(1).
- Selection O(n²), merge O(n log n), binair zoeken O(log n).
