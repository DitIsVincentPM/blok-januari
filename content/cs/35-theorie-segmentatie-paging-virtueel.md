---
title: "Geheugen 2: segmentatie, paging en virtueel geheugen"
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Bij **segmentatie** en **paging** mag een proces verspreid zitten over het RAM.
- Segment: variabele grootte, met begin en lengte. Vertalen is **optellen**.
- Page: vaste grootte (macht van 2). Vertalen is het paginanummer **vervangen** door het framenummer.
- Bij **virtueel geheugen** staan sommige pages op schijf. Gebruik je zo'n page, dan volgt een **page fault**.

| | Proces aaneengesloten | Proces verspreid |
|---|---|---|
| Blokken vast bij opstarten | vaste partitionering | **paging** |
| Blokken dynamisch | dynamische partitionering | **segmentatie** |

## Segmentatie
Een logisch adres bestaat uit een segmentnummer (voorste bits) en een offset (rest). De **segment table** geeft per segment het beginadres en de lengte. Valt de offset buiten de lengte, dan volgt een interrupt: **segmentation fault**.

Met s segmentbits en o offsetbits: maximaal 2^s segmenten, elk maximaal 2^o bytes. Bij 4 + 12 bits zijn dat 16 segmenten van maximaal 4096 bytes.

### Zo pak je het aan
1. Schrijf het adres binair en knip de segmentbits vooraan af.
2. Zoek start en lengte op in de tabel.
3. Vergelijk: offset buiten de lengte? Segmentation fault, stop.
4. Fysiek = start + offset.

**Voorbeeld uit de slides**, 2 segmentbits, 32-bitadres `0x400FAE23`, segment 01 = start `0x0011F000`, lengte `0x00100000`.
1. `0x4` = `0100`. De eerste 2 bits zijn `01`: segment 1. De offset is `0x000FAE23`.
2. `0xFAE23` is kleiner dan `0x100000`: in orde.
3. `0x0011F000 + 0x000FAE23 = 0x00219E23`.

Een sprong naar `0x4010A003`: offset `0x10A003` is groter dan `0x100000`, dus segmentation fault.

**Oefening thuis uit de slides**: `1010 1100 0110 1101`, 2 segmentbits. Segment 10, offset `10 1100 0110 1101` = `0x2C6D`. Start = `1011 0000 0110 1011` = `0xB06B`, lengte `0x3000`. In orde. Som = `0xDCD8` = `1101 1100 1101 1000`.

## Paging
Het RAM is verdeeld in **frames**, het proces in **pages** van dezelfde grootte (bv. 1 of 4 KiB). De **page table** van het proces zegt in welk frame elke page zit. Alleen de laatste page kan deels leeg zijn: interne fragmentatie. Externe fragmentatie is er niet.

Met p paginabits en o offsetbits: pagegrootte 2^o, maximaal 2^p pages per proces. Bij 6 + 10 bits: pages van 1 KiB, maximaal 64 pages.

### Zo pak je het aan
1. Aantal offsetbits = log2(pagegrootte). 1 KiB = 10 bits, 4 KiB = 12 bits.
2. Knip: links het paginanummer, rechts de offset. Is het adres decimaal: `page = adres / pagegrootte` (gehele deling), `offset = rest`.
3. Zoek het frame op. Niet in RAM? Page fault.
4. Plak framenummer en offset achter elkaar. Decimaal: `frame x pagegrootte + offset`.

**Voorbeeld uit de slides**, 6 + 10 bits: `000001 0111011110`. Page 1 zit in frame `000100` (4). Fysiek: `000100 0111011110` = `0x11DE` = 4 x 1024 + 478 = 4574.

**Oefening uit de slides**, 8 paginabits: `1101 1100 1101 1000`. Page `1101 1100` zit in frame `1110 1101`. Fysiek: `1110 1101 1101 1000` = `0xEDD8`.

Waarom geen optelling? Een frame begint altijd op een veelvoud van een macht van 2. De onderste bits van het beginadres zijn dus nul en de offset past er precies in.

**Kost**: elke geheugentoegang wordt er twee, eerst de page table en dan de data. Dat wordt opgevangen met caching of een page table in de processor.

### Segmentatie en paging samen
De herhalingsvragen vermelden ook een combinatie, zonder die in de slides uit te werken. De gebruikelijke opbouw: segmentnummer, paginanummer, offset. De segment table wijst dan naar een page table per segment.

Voorbeeld met 2 + 4 + 10 bits: `0x4A3C` = `01 0010 1000111100`. Segment 1, page 2, offset `0x23C` = 572. Staat page 2 van segment 1 in frame 9, dan is fysiek 9 x 1024 + 572 = 9788 = `0x263C`.

## Virtueel geheugen
Niet-gebruikte pages gaan naar **swap space** op schijf (een bestand of aparte partitie). Zo kunnen er meer programma's geladen zijn dan er RAM is.

```mermaid
flowchart TD
  A["processor gebruikt logisch adres"] --> B{"page in RAM?"}
  B -->|ja| C["fysiek adres, toegang"]
  B -->|nee| D["page fault, een interrupt"]
  D --> E{"vrij frame?"}
  E -->|nee| F["schrijf een frame naar disk"]
  E -->|ja| G["laad de page in het frame"]
  F --> G
  G --> H["page table bijwerken, proces hervatten"]
  H --> A
```

- **Thrashing**: het OS is langer bezig met swappen dan met processen uitvoeren.
- Sommige frames moeten **gelockt** worden, zoals die van het OS zelf.
- Welke page moet weg? De slides noemen de **minst gebruikte** en de **langst niet gebruikte**. Welke laden? Enkel de nodige of ook naburige.

Klein voorbeeld van "langst niet gebruikt" (LRU) met 3 frames en opvragingen 1, 2, 3, 1, 4: na 1, 2, 3 zijn de frames vol, 1 is een treffer, en bij 4 moet page 2 weg, want die is het langst niet gebruikt. Dat zijn 4 page faults. De slides werken geen langere oefening uit.

**Lab**: `getconf PAGESIZE` toont de pagegrootte, meestal 4096 bytes.

## Valkuilen
- Bij paging optellen met het framenummer zelf: het beginadres is `frame x pagegrootte`.
- Bij segmentatie de lengtecontrole overslaan.
- "8 bit pages" lezen als een page van 8 bits: het gaat om 8 bits voor het paginanummer.
- Een page fault als programmafout zien. Hij is normaal en het proces gaat verder. Een segmentation fault is wel een fout.

## Onthoud
- Segment: start + offset, met lengtecontrole.
- Page: frame en offset achter elkaar plakken.
- Aantal = 2^nummerbits, grootte = 2^offsetbits.
- Page fault: interrupt, eventueel uitswappen, inladen, hervatten.
