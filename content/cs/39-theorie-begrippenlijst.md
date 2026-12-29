---
title: Begrippenlijst theorie
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
Dek de rechterkolom af en leg elk begrip hardop uit. Lukt het niet in een zin, ga dan terug naar de les.

## Booten en I/O

| Begrip | Betekenis |
|---|---|
| POST | hardwaretest bij het inschakelen |
| HAL | laag die hardwareverschillen verbergt |
| MBR | eerste sector: boot-loader, partitietabel, signatuur |
| GPT | partitietabel bij UEFI, 128 partities |
| Boot-loader | laadt de kernel van schijf naar RAM |
| Bus | gedeelde verbinding voor adressen en data |
| Memory-mapped I/O | apparaten hebben een plaats in het adresbereik |
| Polling | steeds opnieuw de status opvragen |
| Interrupt | signaal dat de CPU onderbreekt |
| ISR | code die op een interrupt reageert |
| DMA | data verplaatsen zonder de CPU |

## Bestanden

| Begrip | Betekenis |
|---|---|
| TRIM | OS meldt aan de SSD welke pages leeg mogen |
| Wear-leveling | schrijfacties gelijk spreiden over de SSD |
| Striping / mirroring | data verspreiden / dubbel bewaren |
| Pariteit | XOR waarmee je een kapotte schijf herberekent |
| Interne fragmentatie | verlies binnen een toegewezen blok |
| Externe fragmentatie | bestand verspreid over de schijf, of gaten in het RAM |
| FAT | tabel met per blok het volgende blok |
| Inode | structuur per bestand met pointers naar blokken |
| Indirect block | blok vol pointers in plaats van data |
| LVM | logische volumes over meerdere fysieke partities |
| Copy-on-write | wijziging op een nieuwe plaats schrijven |
| NAS / SAN | delen van bestanden / blokken over het netwerk |

## Geheugen

| Begrip | Betekenis |
|---|---|
| Logisch / fysiek adres | vanaf begin proces / vanaf begin RAM |
| Relocatie | adressen aanpassen aan de plaats in RAM |
| Linker | voegt object-files samen en vult adressen in |
| Shared object | library die bij uitvoering gekoppeld wordt |
| Compactation | processen samenschuiven tegen gaten |
| Segment table | begin en lengte per segment |
| Segmentation fault | offset buiten het segment |
| Page / frame | stuk proces / even groot stuk RAM |
| Page fault | page staat niet in RAM en moet geladen worden |
| Swap space | plaats op schijf voor uitgeswapte pages |
| Thrashing | meer swappen dan uitvoeren |

## Processen en threads

| Begrip | Betekenis |
|---|---|
| PCB | alle gegevens van een proces, ook de context |
| Context switch | context bewaren en die van een ander laden |
| Pre-emptive | het OS mag een proces onderbreken |
| Starvation | een proces komt nooit aan de beurt |
| Time-slice | tijd per beurt bij round-robin |
| fork / exec | proces kopiëren / code vervangen |
| IPC | communicatie tussen processen |
| Thread | uitvoering binnen een proces, met eigen stack |
| Critical section | code voor maar een thread tegelijk |
| Atomic operation | kan niet onderbroken worden |
| Semafoor | teller met wait en post |
| Deadlock | in een kring op elkaar wachten |
| SMP | elke processor kan de kernel uitvoeren |

## UI en virtualisatie

| Begrip | Betekenis |
|---|---|
| X-server | beheert scherm en invoer, bij de gebruiker |
| Window manager | randen en verplaatsen van vensters |
| Thin client | enkel scherm en invoer, werk op de server |
| Hypervisor | software die VM's laat draaien |
| Paravirtualisatie | guest-kernel is aangepast |
| Container | geïsoleerde omgeving op een gedeelde kernel |
| Session affinity | client steeds naar dezelfde backend |

## Formules

| Oefening | Formule |
|---|---|
| Pixeladres | `begin + (rij * breedte + kolom) * bytes` |
| 8086 | `segment * 16 + offset` |
| Interne fragmentatie, gemiddeld | `aantal bestanden * blokgrootte / 2` |
| Max. FAT-filesysteem | `2^bits * blokgrootte` |
| Max. bestand met inode | `(13 + p + p^2 + p^3) * B`, met `p = B / 4` |
| Segmentatie | `start + offset`, na lengtecontrole |
| Paging | `frame * pagegrootte + offset` |
| HRRN | `(w + s) / s` |
| Linux-prioriteit | `PR = NI + 20` |

## Commando's uit de labs

| Commando | Toont of doet |
|---|---|
| `dd`, `hexdump` | ruwe sectoren lezen en tonen |
| `fdisk`, `mdadm`, `mkfs`, `mount` | partitioneren, RAID, formatteren, koppelen |
| `zpool` | ZFS-pools beheren |
| `du -h --apparent-size` | echte bestandsgrootte |
| `lsmod` | geladen kernelmodules |
| `objdump -d`, `ldd` | machinecode, nodige libraries |
| `getconf PAGESIZE` | pagegrootte |
| `ps`, `top`, `pstree` | processen |
| `ipcs -q` | message queues |
| `ps -eLf` | threads |
| `ssh -X` | grafisch programma op afstand |

## Onthoud
Begrippen die op elkaar lijken: page fault (normaal) en segmentation fault (fout), page (proces) en frame (RAM), ready (wacht op CPU) en blocked (wacht op I/O), partitie op schijf en partitie in RAM.
