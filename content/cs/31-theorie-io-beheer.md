---
title: I/O-beheer
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- De grafische kaart toont wat in de **VRAM** staat. Een pixel tekenen is dus een byte op de juiste plaats schrijven.
- **Memory-mapped I/O**: VRAM en registers van controllers krijgen een plaats in het gewone adresbereik. De processor gebruikt gewone load- en store-instructies.
- **Programmed I/O** vraagt steeds opnieuw of er data is (polling). **Interrupt-driven I/O** laat het apparaat zelf een sein geven.
- **DMA** kopieert grote hoeveelheden data zonder de processor.

## De grafische kaart

```mermaid
flowchart LR
  BUS["bus"] <--> CU["control unit"]
  CU --> GPU
  CU <--> VRAM
  GPU <--> VRAM
  VRAM --> RAMDAC
  RAMDAC --> M["monitor"]
```

- **Control unit**: ontvangt data en opdrachten van de processor.
- **VRAM**: geheugen met de inhoud van het beeld.
- **GPU**: voert tekenopdrachten uit (lijnen, cirkels, polygonen, 3D). De CPU zet enkel de opdracht klaar en hoeft niet alle pixels te berekenen.
- **RAMDAC**: zet de inhoud van VRAM om naar het signaal voor de monitor.

| Mode | Bytes | Betekenis |
|---|---|---|
| text-mode, 80 x 25 | 1 per karakter | ASCII-code, bv. `A` = 65 |
| grafisch, indexed | 1 per pixel | nummer in een kleurentabel |
| grafisch, true-color | 3 per pixel | rood, groen, blauw |

## Zo pak je het aan: adres van een karakter of pixel
Alles telt vanaf 0. De VRAM is een lange rij, regel na regel.

1. Bepaal de breedte (kolommen of pixels per rij) en de bytes per element.
2. `offset = (rij * breedte + kolom) * bytes per element`. Bij pixel (x, y) is x de kolom en y de rij.
3. Zet de offset om naar hex.
4. `RAM-adres = beginadres VRAM + offset`.

**Voorbeeld 1.** Text-mode, VRAM op `0xA0000`, zet `A` op kolom 5 van regel 10. Offset = 10 x 80 + 5 = 805 = `0x325`. Dus `RAM[0xA0325] = 65`.

**Voorbeeld 2.** Indexed, 800 x 600, VRAM op `0x1E2345`, pixel (300, 200) krijgt kleur 5. Offset = 200 x 800 + 300 = 160 300 = `0x2722C`. `0x1E2345 + 0x2722C = 0x209571`. Dus `RAM[0x209571] = 5`.

**Voorbeeld 3.** True-color, 800 x 600, VRAM op `0x300000`, pixel (300, 200). Offset = 160 300 x 3 = 480 900 = `0x75684`. De pixel begint op `0x375684` en beslaat 3 bytes.

De benodigde VRAM voor een scherm is breedte x hoogte x bytes per pixel: 800 x 600 true-color = 1 440 000 bytes.

## Memory-mapped I/O en bussen

```mermaid
flowchart LR
  CPU["processor"] --- SB["systeembus"]
  SB --- RAM
  SB --- ROM
  SB --- DMA
  SB --- BR["bridge"]
  BR --- IO["I/O bus"]
  IO --- VRAM
  IO --- KB["keyboard controller"]
  IO --- HDD
```

De **bridge** verbindt de snelle systeembus met de I/O-bus. In het adresbereik liggen stukken RAM, ROM, VRAM en controllerregisters door elkaar. Schrijf je naar een adres uit het VRAM-gebied, dan komt de byte in de grafische kaart terecht.

**Voordeel**: gewone `ld`- en `st`-instructies volstaan voor I/O. Niet elke computer doet alles memory-mapped: er bestaan ook processoren met aparte I/O-instructies en I/O-adressen (x86 heeft `in` en `out`).

De keyboard controller heeft drie "registers". Dat zijn geen CPU-registers:
- **data**: laatste aanslag;
- **status**: is er data klaar?
- **control**: instellingen.

## Programmed I/O tegenover interrupts

```c
int status;
do {
    status = memory[KEYB_STATUS];
} while (status != GEREED);
char c = memory[KEYB_DATA];
```

De lus leest telkens het statusregister tot er een toets klaar is. Dat heet **polling**. Nadeel: de processor doet ondertussen niets nuttigs.

**Interrupt-driven I/O**:
1. Je drukt op een toets. De controller geeft een signaal op een pin van de CPU: een interrupt.
2. De CPU onderbreekt de huidige taak.
3. In de **interrupttabel** zoekt hij bij het interruptnummer het adres van de **ISR** (Interrupt Service Routine).
4. De ISR leest de toets en zet die in een buffer in RAM.
5. De CPU gaat verder met de oorspronkelijke taak.

## Circulaire buffer
Een buffer van vaste grootte waarvan het einde weer aansluit op het begin. De ISR schrijft op positie `schrijf`, software leest op positie `lees`. Na elke actie schuift de positie een plaats op, modulo de grootte N.

- **Leeg**: `lees = schrijf`.
- **Vol**: `schrijf = lees - 1` (modulo N). Nog een teken erbij geeft overflow.
- Er blijft dus altijd een plaats vrij. Anders zou vol er net zo uitzien als leeg. Maximaal N - 1 elementen.
- Aantal elementen = `(schrijf - lees) modulo N`.

Voorbeeld: N = 8, lees = 6, schrijf = 2. Aantal = (2 - 6) mod 8 = 4, op posities 6, 7, 0 en 1.

## DMA
Bij een schijf gaat het om veel data. Met interrupts alleen moet de processor nog elk stukje zelf kopiëren. Met **Direct Memory Access** geeft de processor een opdracht (wat, waar, hoeveel) aan de DMA-controller en doet dan iets anders. De DMA-controller neemt de bus over en verplaatst de data. Omdat de bus op dat moment bezet is, kan de processor ze niet tegelijk gebruiken.

## Valkuilen
- Rij en kolom omwisselen: je vermenigvuldigt de **rij** met de **breedte**.
- Beginnen tellen bij 1.
- Bij true-color de factor 3 vergeten.
- Decimale offset bij een hex-adres optellen zonder om te zetten.
- "Interrupt" en "ISR" als hetzelfde zien: het ene is het signaal, het andere de code die daarop reageert.

## Onthoud
- `adres = begin + (rij * breedte + kolom) * bytes`.
- Polling verspilt processortijd, een interrupt niet.
- Buffer leeg: `lees = schrijf`. Vol: `schrijf = lees - 1`.
- DMA: kopiëren zonder processor, met controle over de bus.
