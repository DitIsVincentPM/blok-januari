---
title: Grootheden, architectuur en booten
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Een **besturingssysteem** (OS) is software tussen hardware en programma's. Taken: boot-proces, hardware-abstractie, I/O-beheer, bestandsbeheer, procesbeheer, geheugenbeheer en vensterbeheer.
- `Ki, Mi, Gi, Ti` zijn machten van 1024. `K, M, G, T` zijn machten van 1000.
- **Von Neumann**: code en data in hetzelfde RAM. **Harvard**: apart programma- en datageheugen.
- Opstarten: ROM-firmware, dan boot-loader, dan kernel, dan het volledige OS.
- BIOS leest de MBR (eerste sector, 512 bytes). UEFI leest een EFI-bestand van de EFI-systeempartitie en gebruikt GPT.

## Grootheden

| Binair | Waarde | Decimaal | Waarde |
|---|---|---|---|
| 1 Ki | 2^10 = 1024 | 1 K | 10^3 |
| 1 Mi | 2^20 = 1024^2 | 1 M | 10^6 |
| 1 Gi | 2^30 = 1024^3 | 1 G | 10^9 |
| 1 Ti | 2^40 = 1024^4 | 1 T | 10^12 |

Dezelfde hoeveelheid is in binaire eenheden een **kleiner getal**: 2 GB = 1,86 GiB. Daarom toont een schijf van 1 TB maar ongeveer 0,91 TiB.

## Zo pak je het aan: omzetten
1. Reken om naar gewone bytes (vermenigvuldig met de factor van de gegeven eenheid).
2. Deel door de factor van de gevraagde eenheid.
3. Controle: van binair naar decimaal wordt het getal groter, omgekeerd kleiner.

| Opgave uit de slides | Berekening | Resultaat |
|---|---|---|
| 68 608 in Ki | 68 608 / 1024 | 67 Ki |
| 46 080 in Ki | 46 080 / 1024 | 45 Ki |
| 5 242 880 in Mi | 5 242 880 / 1024^2 | 5 Mi |
| 150 KiB in KB | 150 x 1024 / 1000 | 153,6 KB |
| 300 MiB in MB | 300 x 1024^2 / 10^6 | 314,6 MB |
| 2 GB in GiB | 2 x 10^9 / 1024^3 | 1,863 GiB |
| 5 MB in MiB | 5 x 10^6 / 1024^2 | 4,768 MiB |
| 95 GiB op een HD van 100 GB? | 95 x 1024^3 = 102,0 GB | past niet |

**Hexadecimaal naar machten van 2**: elk hex-cijfer is 4 bits. `0x100000` is een 1 met 5 nullen, dus 16^5 = 2^20 = 1 Mi. `0x4000 0000` = 4 x 16^7 = 2^2 x 2^28 = 2^30 = 1 Gi.

## Architectuur

| | Harvard | Von Neumann |
|---|---|---|
| Geheugen | apart programmageheugen (ROM) en data-RAM, elk met eigen bus | een RAM voor programma en data, een bus |
| Voorbeeld | Arduino | Raspberry Pi, pc |

De **processor** bevat registers, de ALU (rekent) en control logic. Een **bus** is de verzameling verbindingen waarover processor, geheugen en apparaten adressen en data uitwisselen. **I/O-devices** zijn invoer- en uitvoerapparaten, zoals toetsenbord, scherm en schijf. De **instructiecyclus** is fetch (haal op), decode (ontcijfer), execute (voer uit).

Waarom is Von Neumann belangrijk voor een OS? Een programma is gewoon data die van schijf naar RAM gekopieerd wordt en daarna uitgevoerd kan worden. Keerzijde: data kan als code uitgevoerd worden, en dat is een beveiligingsrisico.

**Registers** zijn kleine opslagplaatsen in de processor:
- gegevensregisters: tijdelijke waarden;
- adresregisters: indexregisters, segmentregisters, stackpointer;
- stuur- en statusregisters: program counter (adres van de volgende instructie) en flags.

**Intel 8086**: registers van 16 bit (2^16 = 64 Ki waarden, dus 0 t.e.m. 65 535), adresbus van 20 bit (2^20 = 1 Mi adressen). Met een 16-bitregister alleen geraak je dus niet overal. Oplossing: `adres = CS * 16 + IP`.

Voorbeeld: CS = `0x1234`, IP = `0x0010`. Maal 16 is in hex een nul achteraan: `0x12340 + 0x0010 = 0x12350`.

## Opstarten
**Probleem**: het OS staat op schijf, maar je hebt al code nodig om de schijf te lezen. RAM is leeg na het inschakelen. **Oplossing**: code in ROM, die haar inhoud behoudt zonder stroom.

In de ROM-firmware zit:
- **POST** (PowerOn Self Test): test de hardware bij het inschakelen;
- **HAL** (Hardware Abstraction Layer): functies die de verschillen tussen hardware verbergen;
- een shell (interface voor de gebruiker);
- code om andere code te laden van een extern medium.

```mermaid
flowchart LR
  A["ROM firmware: POST en HAL"] --> B["Boot-loader van schijf naar RAM"]
  B --> C["Kernel van schijf naar RAM"]
  C --> D["Volledig OS: processen starten, filesystemen mounten, netwerk"]
```

### BIOS op x86
BIOS = Basic Input/Output System, gemapt tussen `A0000` en `FFFFF`. Het voert POST uit, zet de HAL klaar, leest de eerste sector van de schijf, zet die op RAM-adres `7C00` en springt ernaartoe.

De BIOS-functies roep je op met software interrupts (instructie `INT`), met parameters in registers: `INT 0x10` zet een karakter op het scherm, `INT 0x16` leest een toets, `INT 0x13` leest een sector. BIOS kent **enkel sectoren, geen bestanden**. Doordat parameters in registers zitten, begrenzen hun aantal en grootte wat je kan doorgeven.

### De MBR (Master Boot Record)

| Adres in de sector | Grootte | Inhoud |
|---|---|---|
| `0x000` - `0x1BD` | 446 bytes | code boot-loader |
| `0x1BE` - `0x1FD` | 64 bytes | partitietabel: 4 x 16 bytes |
| `0x1FE` - `0x1FF` | 2 bytes | bootsignatuur `55 AA` |

De **bootsignatuur** (magic number) vertelt de firmware dat deze sector opstartbaar is. 446 bytes is te weinig voor een volledige boot-loader. Daarom laadt dat stukje eerst de rest van de boot-loader (bv. grub) uit de volgende sectoren. Die kan wel een filesysteem lezen, eventueel een menu tonen en de kernel laden.

### BIOS tegenover UEFI

| | BIOS | UEFI |
|---|---|---|
| Laadt code van | MBR = eerste sector | EFI-file op de EFI-systeempartitie, bv. `\EFI\BOOT\BOOTx64.EFI` |
| Partitietabel | in MBR | in GPT (GUID-partitietabel) |
| Aantal partities | 4 van 16 byte (14 met extended/logische) | 128 van 128 byte |
| Max. grootte filesysteem | 2 TiB | 8 ZiB |
| Secure boot | nee | ja |
| Boot-loader nodig | altijd | niet altijd: kan de kernel rechtstreeks starten |

Waar komt 2 TiB vandaan? Sectornummers in de MBR zijn 32 bit: 2^32 x 512 bytes = 2 TiB. UEFI kan ook in een BIOS-compatibele modus werken.

## Labs
- **MBR bekijken**: `sudo dd if=/dev/sda bs=512 count=1 | hexdump -v`. `if` = invoerbestand, `bs` = blokgrootte, `count` = aantal blokken: je leest exact een sector. `-v` toont ook herhaalde regels. Gewone `hexdump` toont woorden van 16 bit in little-endian, dus je ziet `aa55` op het einde. `hexdump -C` toont de bytes in volgorde: `55 aa`.
- **BIOS of UEFI?** Linux: bestaat de map `/sys/firmware/efi`, dan startte je via UEFI. Windows: `msinfo32`, regel BIOS-modus.
- **Ubuntu met UEFI in VirtualBox**: onderbreek het booten met Esc om in de UEFI Interactive Shell te geraken.

## Valkuilen
- GB en GiB door elkaar halen.
- Zeggen dat BIOS de kernel laadt. BIOS laadt enkel de eerste sector; de boot-loader laadt de kernel.
- Partitietabel en filesysteem verwarren: de partitietabel zegt waar partities beginnen, niet waar bestanden staan.
- Bij `CS * 16` decimaal rekenen terwijl een hex-nul toevoegen volstaat.

## Onthoud
- Ki = 1024, K = 1000. Hex-cijfer = 4 bits.
- Von Neumann: een RAM voor code en data. Harvard: gescheiden.
- Firmware, boot-loader, kernel, OS.
- MBR: 446 + 64 + 2 = 512 bytes, geladen op `7C00`, signatuur `55 AA`.
- UEFI: GPT, 128 partities, 8 ZiB, secure boot, boot-loader niet altijd nodig.
