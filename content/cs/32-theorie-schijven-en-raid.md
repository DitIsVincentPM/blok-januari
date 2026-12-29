---
title: Schijven, RAID, LVM, NAS en SAN
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Een **HDD** is mechanisch en magnetisch. Een **SSD** is flashgeheugen zonder bewegende delen: sneller, maar cellen verslijten bij het schrijven.
- **RAID** maakt van meerdere fysieke schijven een virtuele schijf, voor snelheid en/of redundantie.
- Pariteit is een XOR. Daarmee bereken je de inhoud van een kapotte schijf.
- **LVM** laat logische volumes over meerdere fysieke partities lopen.
- **NAS** deelt bestanden, **SAN** deelt blokken.

## HDD en SSD
Een HDD bestaat uit draaiende schijven (platters) met koppen (heads). Een **track** is een cirkel op een plaat, een **sector** een stukje van een track (512 bytes) en een **cilinder** alle tracks boven elkaar. De kop moet bewegen, en dat geeft wachttijd (latency).

Een SSD bestaat uit een interface (bv. SATA), een controller met firmware en NAND-flash. Floating-gate-transistoren bewaren hun toestand zonder stroom.

| Celtype | Bits per cel | Spanningsniveaus |
|---|---|---|
| SLC | 1 | 2 |
| MLC | 2 | 4 |
| TLC | 3 | 8 |

Meer bits per cel geeft meer capaciteit, maar is trager en minder betrouwbaar.

| | SSD | HDD |
|---|---|---|
| Toegangstijd | 35 tot 100 microseconden | 5 tot 10 ms |
| Prijs per capaciteit | duurder | goedkoper |
| Geluid, warmte, verbruik | weinig | meer |
| Bewegende delen | nee | ja, schokgevoelig |
| Defragmenteren | niet doen | nuttig |

**Bestand wissen.** Op een HDD verdwijnt enkel de vermelding in de directory. De sectoren blijven staan tot ze overschreven worden. Een beschreven SSD-page kan niet overschreven worden, ze moet eerst leeggemaakt worden. Daarom geeft het OS met **TRIM** door welke pages weg mogen; de controller maakt ze leeg.

**Wear-leveling**: de controller spreidt schrijf- en wisacties gelijk over de chips, omdat elke cel maar een beperkt aantal schrijfbeurten aankan. Defragmenteren levert op een SSD niets op (er is geen kop die moet bewegen) en kost wel schrijfbeurten.

## RAID-niveaus
RAID = Redundant Array of Independent Disks. Software-RAID zit in het OS. Bij hardware-RAID weet het OS van niets.

| Niveau | Werking | Voordeel | Nadeel | Mag stuk | Bruikbaar bij n schijven |
|---|---|---|---|---|---|
| 0 striping | data in strips verspreid | snel (parallel) | 1 fout = alles kwijt | 0 | n |
| 1 mirroring | alles dubbel | correctie, snel lezen | duur | 1 per paar | n / 2 |
| 3 | 1 vaste pariteitsschijf | goedkoper dan RAID-1, snel lezen | traag schrijven: steeds dezelfde pariteitsschijf | 1 | n - 1 |
| 5 | pariteit verspreid | sneller schrijven dan RAID-3 | herstel vraagt berekening | 1 | n - 1 |
| 6 | meerdere schijven redundant (Reed-Solomon) | meerdere tegelijk stuk | meer schijven, zwaardere berekening | 2 | n - 2 |

Verdeling bij RAID-5 met 5 schijven:

| Schijf 0 | Schijf 1 | Schijf 2 | Schijf 3 | Schijf 4 |
|---|---|---|---|---|
| blok 0 | blok 1 | blok 2 | blok 3 | **P(0-3)** |
| blok 4 | blok 5 | blok 6 | **P(4-7)** | blok 7 |
| blok 8 | blok 9 | **P(8-11)** | blok 10 | blok 11 |

**Combinaties.** RAID 01: eerst stripen, dan de hele stripe-set spiegelen. RAID 10: eerst spiegelen, dan stripen over de paren. RAID 50: stripen over meerdere RAID-5-groepen.

**RAID is geen back-up.** Het beschermt niet tegen een spanningspiek die alle schijven raakt, diefstal, brand of een gebruiker die een bestand wist. Ook de verwijdering wordt meteen gespiegeld.

## Zo pak je het aan: een schijf reconstrueren
Even pariteit: `P = b0 XOR b1 XOR b2 XOR b3`. De ontbrekende schijf is de XOR van **alle overblijvende** schijven, pariteit inbegrepen.

1. Zet de bytes onder elkaar.
2. Tel per kolom het aantal enen.
3. Oneven aantal: schrijf 1. Even aantal: schrijf 0.
4. Controle: met de gevonden byte erbij heeft elke kolom een even aantal enen.

Oefening uit de slides, schijf 2 is stuk:

```text
b0  1010 1101
b1  1010 1100
b3  0010 0000
P   1001 0101
    ---------
b2  1011 0100
```

## Lab: RAID 1 opzetten
```bash
fdisk /dev/sdb                 # partitioneren (ook /dev/sdc)
mdadm --create /dev/md0 --level=mirror --raid-devices=2 /dev/sdb1 /dev/sdc1
mdadm --detail /dev/md0        # toestand van de array
mdadm --examine /dev/sdb1 /dev/sdc1   # RAID-info op de partities
mkfs.ext4 /dev/md0             # formatteren
mount /dev/md0 /mnt/raid1      # koppelen aan een map
```
Je formatteert en mount `/dev/md0`, de virtuele schijf, niet de losse partities.

## LVM

```mermaid
flowchart LR
  D1["PV hdisk1"] --> VG["VG myvg"]
  D2["PV hdisk2"] --> VG
  D3["PV hdisk3"] --> VG
  VG --> L1["LV hlv met filesysteem op /home"]
  VG --> L2["LV srvlv met filesysteem op /var/www"]
```

Een **physical volume** (PV) is een schijf of partitie, verdeeld in stukken (PP). PV's vormen samen een **volume group** (VG). Daaruit maak je **logical volumes** (LV), logische partities die over meerdere schijven mogen lopen. LVM biedt dynamisch vergroten en verkleinen, snapshots, encryptie en RAID-functies.

## Next gen filesystemen
**ZFS** en **Btrfs** combineren filesysteem en volumebeheer. Eigenschappen: bescherming tegen datacorruptie, grote capaciteit, **copy-on-write** (een wijziging komt op een nieuwe plaats, het oude blok wordt niet overschreven), snapshots en cloning, RAID.

```bash
zpool create new-pool /dev/sdb1 /dev/sdc1          # striping
zpool create new-pool mirror /dev/sdb1 /dev/sdc1   # mirroring
zpool create -m /usr/share/pool new-pool mirror /dev/sdb1 /dev/sdc1   # met mountpoint
zpool status
zpool destroy new-pool
```

## DAS, NAS en SAN
**DAS** (direct attached storage) zit in of rechtstreeks aan de computer.

| | NAS | SAN |
|---|---|---|
| Voluit | Network attached storage | Storage area network |
| Niveau | bestanden (file-level) | blokken (block-level) |
| Filesysteem staat op | de NAS-box of file server | de computer |
| Netwerk | gewoon TCP/IP: SMB/CIFS, NFS | Fibre Channel met SAN-switches, of iSCSI (SCSI in TCP/IP) |

## Valkuilen
- RAID-0 biedt geen redundantie.
- Bij reconstructie de pariteitsbyte vergeten mee te XOR'en.
- RAID-3 en RAID-5 verwarren: zelfde capaciteit, andere plaats van de pariteit.
- `zpool create` zonder `mirror` geeft striping.

## Onthoud
- XOR: oneven aantal enen geeft 1.
- RAID 0 snel, 1 dubbel, 3 vaste pariteit, 5 verspreide pariteit, 6 twee schijven stuk.
- fdisk, mdadm, mkfs, mount: partitioneren, RAID, formatteren, koppelen.
- NAS = files, SAN = blokken.
