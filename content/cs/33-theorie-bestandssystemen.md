---
title: Bestandssystemen, FAT en inodes
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Een filesysteem bewaart bestanden in **blokken** van vaste grootte en houdt bij welke blokken bij welk bestand horen.
- **Interne fragmentatie**: verloren ruimte in het laatste blok. **Externe fragmentatie**: de blokken van een bestand liggen verspreid.
- **FAT**: een tabel voor het hele filesysteem, met per blok het nummer van het volgende blok.
- **Inode**: een structuur per bestand, met 13 directe pointers en 3 indirecte.

## Bestandsbeheer
Bestandsbeheer is het deel van het OS boven de disk-I/O. Het definieert bestanden, directories, links, de vuilbak en meta-informatie. Attributen zijn bv. eigenaar, rechten (`rwx rwx rwx`), tijdstippen, gecomprimeerd of niet, te back-uppen of niet.

## Interne fragmentatie
Een bestand krijgt altijd hele blokken. De blokgrootte is een veelvoud van 512 bytes, omdat een sector 512 bytes is.

**Zo pak je het aan: een bestand**
1. Aantal blokken = bestandsgrootte / blokgrootte, **naar boven afgerond**.
2. Verlies = aantal blokken x blokgrootte - bestandsgrootte.

Voorbeeld: 10 000 bytes in blokken van 4096. 10 000 / 4096 = 2,44, dus 3 blokken. Verlies = 12 288 - 10 000 = 2288 bytes.

**Zo pak je het aan: een hele schijf**
Gemiddeld is het laatste blok half vol. Verlies = aantal bestanden x blokgrootte / 2.

Voorbeeld: 1 000 000 bestanden, blokken van 4096: 1 000 000 x 2048 = 2 048 000 000 bytes = 2,05 GB = 1,91 GiB.

## Externe fragmentatie
Door schrijven en verwijderen ontstaan gaten. Een nieuw bestand komt dan in blokken die niet naast elkaar liggen. Op een HDD moet de kop heen en weer: traag. **Defragmentatie** zet blokken weer naast elkaar. Op een SSD is dat niet nodig en schadelijk.

| Blokgrootte | Interne fragmentatie | Externe fragmentatie | Max. bestand en filesysteem |
|---|---|---|---|
| klein | weinig | meer | kleiner |
| groot | veel | minder | groter |

Je kiest dus volgens het soort bestanden: `mkfs.ext4 -b block_size` of `mkfs.vfat -s sectors_per_block`.

## FAT
De schijf bevat een bootsector, de FAT in **twee kopieën** (foutcorrectie), de root folder en dan data. Voorbeeld uit de slides: 131 072 bytes = 32 blokken van 4096. Blok 0 = bootsector, 1 = FAT1, 2 = FAT2, 3 = root folder.

De root directory bevat naam, startblok, lengte en attributen:

| filename | start | length |
|---|---|---|
| readme.txt | 4 | 15 867 |
| myApp.exe | 6 | 27 814 |
| verslag.doc | 16 | 22 010 |

De FAT heeft een vakje per blok:

| blok | FAT | blok | FAT | blok | FAT | blok | FAT |
|---|---|---|---|---|---|---|---|
| 0 | 0 | 8 | 9 | 16 | 17 | 24 | 0 |
| 1 | 0 | 9 | FFFF | 17 | 18 | 25 | 0 |
| 2 | 0 | 10 | 13 | 18 | 19 | 26 | 0 |
| 3 | 0 | 11 | 0 | 19 | 20 | 27 | 0 |
| 4 | 5 | 12 | 0 | 20 | 21 | 28 | 0 |
| 5 | 8 | 13 | 14 | 21 | FFFF | 29 | 0 |
| 6 | 7 | 14 | 15 | 22 | 0 | 30 | 0 |
| 7 | 10 | 15 | 31 | 23 | 0 | 31 | FFFF |

Waarde = nummer van het volgende blok, `FFFF` = laatste blok, `0` = vrij. De eerste vier staan op 0 maar zijn niet vrij: daar zitten bootsector, FAT's en root folder.

### Zo pak je het aan: FAT-oefeningen
1. **Welke blokken heeft een bestand?** Begin bij het startblok en volg de waarden tot FFFF. readme.txt: 4, 5, 8, 9. myApp.exe: 6, 7, 10, 13, 14, 15, 31. verslag.doc: 16 t.e.m. 21.
2. **Hoeveel bestanden?** Tel de FFFF's: 3.
3. **Hoeveel vrij?** Tel de nullen, min de systeemblokken: 15 - 4 = 11 blokken = 45 056 bytes.
4. **Bestand toevoegen**, testje.txt van 10 340 bytes:
   - 10 340 / 4096 = 2,52, dus 3 blokken;
   - eerste vrije blokken: 11, 12, 22;
   - FAT[11] = 12, FAT[12] = 22, FAT[22] = FFFF;
   - pas **beide** FAT-kopieën aan;
   - root directory: testje.txt, start 11, lengte 10 340;
   - schrijf de data in blokken 11, 12 en 22.

**Maximale grootte** = aantal adresseerbare blokken x blokgrootte. FAT16: 2^16 x 65 536 = 2^32 bytes = 4 GiB. FAT32 rekent in de cursus met ongeveer 4 miljard (2^32) blokken. In werkelijkheid gebruikt FAT32 28 van de 32 bits.

**Voordeel** van FAT: heel eenvoudig. **Nadeel**: traag, want per geschreven blok moet de FAT aangepast worden, en dat in twee kopieën, zodat de kop steeds heen en weer gaat. **Oplossing**: caching, de FAT in het geheugen houden en af en toe wegschrijven. Risico: bij stroomuitval gaan niet-weggeschreven wijzigingen verloren.

## Linux inodes
Elk bestand heeft een inode met o.a. rechten, eigenaars, tijdstippen, grootte en 16 pointers.

```mermaid
flowchart LR
  I["inode"] --> D["13 directe datablokken"]
  I --> S["single indirect"]
  S --> SD["p datablokken"]
  I --> DD["double indirect"]
  DD --> DS["p single indirects"]
  DS --> DDD["p x p datablokken"]
  I --> T["triple indirect"]
  T --> TD["p double indirects"]
  TD --> TDD["p x p x p datablokken"]
```

De slides zeggen dat de inode de bestandsnaam bevat. De figuur in de slides toont dat veld niet, en op echte Linux-filesystemen staat de naam in de directory, naast het inodenummer.

### Zo pak je het aan: maximale bestandsgrootte
Met blokgrootte B en pointers van 4 bytes (32 bit):
1. p = B / 4 pointers per blok.
2. Zonder indirects: `13 x B`.
3. Zonder double indirects: `(13 + p) x B`.
4. Zonder triple indirects: `(13 + p + p^2) x B`.
5. Maximum: `(13 + p + p^2 + p^3) x B`.

| B | p | zonder indirects | zonder double | maximum |
|---|---|---|---|---|
| 512 | 128 | 6656 bytes | 72 192 bytes | 1 082 202 624 bytes, ongeveer 1 GiB |
| 1024 | 256 | 13 312 bytes | 275 456 bytes | ongeveer 16 GiB |
| 4096 | 1024 | 53 248 bytes | 4 247 552 bytes | 4 402 345 725 952 bytes, ongeveer 4 TiB |

Snelle controle: de term p^3 x B domineert. Blokgrootte x 2 geeft dus een maximum x 16.

## Lab: blocksize
```bash
echo "He" > filetje
du -h filetje                   # 4.0K: ruimte op schijf
du -h --apparent-size filetje   # 3: echte grootte in bytes
hexdump -C filetje              # 48 65 0a
```
Dit geldt bij een blokgrootte van 4096. Het bestand is 3 bytes: `H`, `e` en de newline `0a` die `echo` toevoegt. Interne fragmentatie = 4096 - 3 = 4093 bytes.

## Valkuilen
- Naar beneden afronden bij het aantal blokken.
- De systeemblokken als vrij tellen.
- De tweede FAT en de root directory vergeten bij een nieuw bestand.
- Indirecte blokken zelf als databytes meetellen: ze bevatten enkel pointers.

## Onthoud
- Verlies per bestand gemiddeld een half blok.
- FFFF = einde, dus aantal FFFF = aantal bestanden.
- Inode: `(13 + p + p^2 + p^3) x B` met `p = B / 4`.
- Grote blokken: meer interne, minder externe fragmentatie.
