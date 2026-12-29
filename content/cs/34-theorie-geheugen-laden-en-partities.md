---
title: "Geheugen 1: kernel, linken, stack en partities"
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Een kernel is **monolitisch**, **modulair** of een **micro-kernel**.
- Een programma gebruikt **logische adressen** (vanaf het begin van het proces). Hardware vertaalt ze naar **fysieke adressen** (vanaf het begin van het RAM).
- De **linker** voegt object-files samen: statisch (alles in de executable) of dynamisch (`.so`, in Windows DLL).
- Een proces heeft code, data (met heap) en stack.
- Partitionering geeft elk proces een aaneengesloten stuk RAM: met vaste of dynamische partities.

## Soorten kernels

| | Monolitisch | Modulair | Micro-kernel |
|---|---|---|---|
| Opbouw | alles in een blok code, 1 proces | 1 proces, dynamisch gelinkte modules | kleine kern, de rest als aparte processen |
| Nieuwe driver | opnieuw linken en rebooten | module laden terwijl het systeem draait | apart proces starten |
| Communicatie | rechtstreeks | rechtstreeks | via IPC |

**Lab Ubuntu**: modules hebben de extensie `.ko` (op recente Ubuntu gecomprimeerd: `.ko.zst`), ze staan in `/lib/modules/$(uname -r)/`, en `lsmod` toont welke geladen zijn.

## Laden en relocatie
Een programma kan op verschillende plaatsen in het RAM terechtkomen, en soms verhuist het. Een sprong naar een vast fysiek adres zou dan fout zijn. Daarom:

| Stap | Sprong | Data lezen |
|---|---|---|
| Symbolisch, met labels | `JMP i` | `LOAD j` |
| Na **linken**: logische adressen | `JMP 0400` | `LD 1200` |
| Na **laden** op A000: fysiek | `A400` | `B200` |

`fysiek = logisch + startadres`. Software werkt altijd met logische adressen. De hardware doet de optelling. Bij de 8086 is het startadres `segmentregister * 16`, apart voor code, data en stack.

## Statisch en dynamisch linken

```mermaid
flowchart LR
  A["myApp.c"] -->|compileren| AO["myApp.o"]
  F["fib.c"] -->|compileren| FO["fib.o"]
  AO -->|statisch linken| ST["myApp_stat"]
  FO -->|statisch linken| ST
  FO -->|linken| SO["libfib.so"]
  AO -->|dynamisch linken| DY["myApp_dyn"]
  SO -.->|koppelen bij uitvoering| DY
```

Een object-file bevat machinecode en labels. De linker vervangt de labels door adressen.

**Voordelen van dynamisch linken**:
- een nieuwe versie van de module vraagt geen nieuwe compilatie van het programma;
- een module die niet gebruikt wordt, hoeft niet in het geheugen;
- meerdere programma's delen een kopie in het geheugen;
- functionaliteit is uitbreidbaar met modules die nog niet bestonden.

### De programma's uit het lab
```c
#include <stdio.h>
extern int fib(int i);        // fib bestaat, maar in een andere module

int main() {
    int i = 5;
    int f = fib(i);           // de linker vult hier het adres in
    printf("fib(%d) = %d\n", i, f);
}
```
```c
int fib(int i) {
    if (i < 3)
        return 1;                     // fib(1) = fib(2) = 1
    else
        return fib(i-1) + fib(i-2);   // elke oproep krijgt een eigen stackframe
}
int foo() { return fib(3); }          // wordt hier niet gebruikt
```
Uitvoer: `fib(5) = 5`. De reeks is 1, 1, 2, 3, 5.

### Het compile lab

| Commando | Betekenis |
|---|---|
| `gcc -c myApp.c fib.c` | enkel compileren naar `.o`, niet linken |
| `objdump -d fib.o` | toont de machinecode als assembler |
| `gcc -o myApp_stat myApp.o fib.o` | linken; `-o` kiest de naam van de uitvoer |
| `gcc -c -fPIC fib.c` | code die op elk adres kan werken, nodig voor een `.so` |
| `gcc -shared -Wl,-soname,libfib.so.1 -o libfib.so.1.0 fib.o` | maakt de shared library |
| `ln -s libfib.so.1.0 libfib.so.1` en `ln -s libfib.so.1.0 libfib.so` | links: de eerste voor het uitvoeren, de tweede voor `-lfib` |
| `gcc -L. myApp.c -lfib -o myApp_dyn` | zoek libraries ook in `.` en link met `libfib.so` |
| `LD_LIBRARY_PATH=.` en `export LD_LIBRARY_PATH` | waar de library gezocht wordt **bij het uitvoeren** |
| `ldd myApp_dyn` | toont de nodige shared libraries |

`-L` telt bij het linken, `LD_LIBRARY_PATH` bij het starten. Zonder dat laatste vindt het programma `libfib.so.1` niet.

## De call stack
- **code**: instructies;
- **data**: globale variabelen, statische data en dynamische variabelen (heap);
- **stack**: lokale variabelen, parameters, return-values en return addresses.

```c
int fac(int i) {
    int result = 0;
    if (i < 2) result = 1;
    else result = fac(i-1) * i;
    return result;
}
int main() { int a = fac(2); }
```

De stack groeit naar onder. Op het diepste punt staat er:

| Frame | Inhoud |
|---|---|
| main | a |
| fac(2) | param = 2, return-value, return address, result = 0 |
| fac(1) | param = 1, return-value, return address, result = 1 |

`fac(1)` geeft 1 terug en zijn frame verdwijnt. Dan wordt in `fac(2)` result = 1 x 2 = 2. Dat frame verdwijnt en a = 2. Omdat elke oproep een eigen frame heeft, overschrijven de twee `result`-variabelen elkaar niet.

## Partitionering
Let op: dit zijn stukken RAM, geen schijfpartities.

| | Vaste partities | Dynamische partities |
|---|---|---|
| Vastgelegd | bij het opstarten, gelijke of verschillende groottes | bij het laden van een proces |
| Grootte | proces krijgt de kleinste die past | exact zo groot als het proces |
| Fragmentatie | **interne** (rest binnen de partitie) | **externe** (kleine gaten ertussen) |
| Nadeel | vast maximum aantal, groot proces past soms niet | gaten; oplossing is **compactation**: processen bij elkaar schuiven |

Moderne besturingssystemen gebruiken dit niet meer.

### Zo pak je het aan: first-fit, best-fit, next-fit
1. Schrijf de vrije blokken op in geheugenvolgorde en duid de laatste toewijzing aan.
2. **First-fit**: van boven af, eerste blok dat groot genoeg is.
3. **Best-fit**: kleinste blok dat groot genoeg is. Bekijk ze allemaal.
4. **Next-fit**: zoals first-fit, maar start na de laatste toewijzing.
5. Rest = blok - proces.

Voorbeeld uit de slides, nieuw proces van 16 MB. Vrij: 8, 12, 22, 18, *(laatste toewijzing)*, 8, 6, 14, 36.

| Algoritme | Gekozen blok | Rest |
|---|---|---|
| First-fit | 22 | 6 |
| Best-fit | 18 | 2 |
| Next-fit | 36 | 20 |

Welk is het beste? Best-fit klinkt goed, maar laat de kleinste, vaak onbruikbare gaten achter en moet alles doorzoeken. First-fit is eenvoudig en in de praktijk meestal een goede keuze (dit laatste is algemene vakkennis, de slide stelt enkel de vraag).

## Valkuilen
- Interne en externe fragmentatie omwisselen.
- Bij next-fit toch bovenaan beginnen.
- Denken dat de linker fysieke adressen invult: hij geeft logische adressen.
- Globale variabelen bij de stack plaatsen.

## Onthoud
- `fysiek = logisch + startadres`, vertaling door hardware.
- `.o` = object-file, `.so` = shared object, `.ko` = kernel module.
- Stack: lokaal, parameters, return. Data: globaal en heap.
- Vast = intern, dynamisch = extern.
