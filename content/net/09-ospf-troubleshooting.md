---
title: Cisco: OSPF en troubleshooting
group: Cisco
basis: cursus
---
## In het kort
- **OSPF** is een dynamisch routingprotocol: routers vertellen elkaar welke netwerken ze kennen en passen zich aan bij uitval.
- Het is **link-state**: elke router kent de volledige kaart van zijn area en berekent zelf de kortste weg.
- De metric is **cost**, gebaseerd op bandbreedte. AD is **110**, code **O**.
- Je activeert het met `network <adres> <wildcard> area 0`.
- Werkende buren staan op **FULL**. Geen buur, dan geen routes.
- Storingen zoek je van onder naar boven: interface, adres, buur, route, ping, dienst.

## Statisch of dynamisch?
| | Statisch | OSPF |
|---|---|---|
| Werk | elke route, op elke router | protocol één keer instellen |
| Bij uitval | past zich niet aan (behalve een floating route) | zoekt zelf een andere weg |
| Middelen | geen extra | CPU, geheugen, bandbreedte |
| Geschikt voor | klein, stub, standaardroute naar de provider | middelgroot en groot |

## Hoe OSPF werkt
```mermaid
flowchart LR
A[Hello elke 10 s naar 224.0.0.5] --> B[Buren worden]
B --> C[LSA's uitwisselen tot dezelfde kaart, FULL]
C --> D[SPF-algoritme, beste routes in de tabel]
```
Twee routers worden alleen buren als dit klopt aan beide kanten:
- zelfde **subnet** en masker op de link;
- zelfde **area**;
- zelfde **timers**;
- unieke **router-id**;
- de interface is **niet passive**.

Het **procesnummer** (`router ospf 1`) is alleen lokaal en mag verschillen.

**Cost** = 100 Mbps / bandbreedte van de interface, minimaal 1. Een link van 10 Mbps kost 10, 100 Mbps kost 1, en Gigabit kost ook 1. De totale cost is de som van de **uitgaande** interfaces tot en met het doelnetwerk.

Voorbeeld: R1 naar het LAN van R2, alles Gigabit. R1 naar R2 kost 1, R2 naar zijn LAN kost 1. Totaal 2, dus `[110/2]`.

## Wildcardmaskers
Een wildcard is het omgekeerde van het subnetmasker: een 0-bit moet kloppen, een 1-bit mag alles zijn.

**wildcard = 255.255.255.255 - subnetmasker**

| Prefix | Subnetmasker | Wildcard |
|---|---|---|
| /16 | 255.255.0.0 | 0.0.255.255 |
| /24 | 255.255.255.0 | 0.0.0.255 |
| /25 | 255.255.255.128 | 0.0.0.127 |
| /26 | 255.255.255.192 | 0.0.0.63 |
| /27 | 255.255.255.224 | 0.0.0.31 |
| /28 | 255.255.255.240 | 0.0.0.15 |
| /30 | 255.255.255.252 | 0.0.0.3 |
| /32 | 255.255.255.255 | 0.0.0.0 |

Snel: het laatste getal is de **blokgrootte min 1**. Een /27 heeft blokken van 32, dus wildcard 31.

## Configureren
```text
router ospf 1
 router-id 1.1.1.1
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
```
- `router-id`: unieke naam binnen OSPF, geschreven als een IP-adres.
- `network ... area 0`: zet OSPF aan op elke interface waarvan het adres past, **en** kondigt het netwerk van die interface aan. Je noemt dus alleen **eigen** netwerken, nooit die van de buur.
- `passive-interface`: stuurt geen Hello's naar het LAN, maar kondigt het LAN nog wel aan. Zet dit nooit op de link naar een andere router.
- `area 0` is de backbone. Een klein netwerk gebruikt alleen die.

## Verifiëren
```text
R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:35    10.0.12.2       GigabitEthernet0/1

R1# show ip route ospf
O     192.168.20.0/24 [110/2] via 10.0.12.2, 00:01:12, GigabitEthernet0/1
```
- `Neighbor ID` is de router-id van de buur, `Address` zijn IP-adres op de link.
- `FULL` betekent dat de kaarten gelijk zijn. `DR` is de rol van de buur op een Ethernet-segment.
- `show ip protocols` toont router-id, network-regels en passive interfaces.

## Zo pak je het aan
### OSPF configureren
1. Interfaces eerst: adressen, `no shutdown`, ping naar de buur.
2. Schrijf per router de eigen netwerken op met hun prefix.
3. Reken elk masker om naar een wildcard.
4. `router ospf 1`, unieke router-id, één `network`-regel per netwerk.
5. LAN-interfaces passive.
6. Controleer buur, dan route, dan ping.

Voorbeeld: R2 heeft G0/0 = 172.16.5.65/26 en G0/1 = 10.0.12.2/30. De /26 begint op 64 (blokken van 64), dus netwerk 172.16.5.64 met wildcard 0.0.0.63.
```text
router ospf 1
 router-id 2.2.2.2
 network 172.16.5.64 0.0.0.63 area 0
 network 10.0.12.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
```

### Een storing zoeken
| Stap | Vraag | Commando | Typische fout |
|---|---|---|---|
| 1 | Interfaces up/up? | `show ip interface brief` | `no shutdown` vergeten, kabel |
| 2 | Juiste adressen? | `show ip interface brief`, `show run` | tikfout, verkeerd subnet |
| 3 | Pc juist? | `ipconfig` | foute gateway of masker |
| 4 | OSPF-buur FULL? | `show ip ospf neighbor` | area, wildcard, passive |
| 5 | Route heen **en** terug? | `show ip route` | netwerk niet aangekondigd |
| 6 | Waar stopt het? | `ping`, `traceroute` / `tracert` | |
| 7 | Dienst? | DNS, dan HTTP | firewall, service uit |

Wat zegt de interfacestatus?

| Status / protocol | Betekenis |
|---|---|
| up / up | werkt |
| administratively down / down | `no shutdown` vergeten |
| down / down | geen signaal: kabel of overkant uit |
| up / down | laag 2 klopt niet, bv. `clock rate` of encapsulatie op een seriële link |

Wat zegt een ping?

| Melding | Betekenis |
|---|---|
| `Destination host unreachable` van een router | die router heeft geen route |
| `Request timed out` | antwoord raakt niet terug, of een firewall blokkeert |
| `TTL expired in transit` | routinglus |
| Eerste ping mislukt, daarna goed | normaal: ARP was nog bezig |

**Uitgewerkt voorbeeld.** PC1 bereikt PC2 niet.
1. `show ip interface brief` op R1 en R2: alles up/up, adressen juist.
2. `show ip ospf neighbor` op R1: leeg.
3. `show running-config | section ospf` op R2:
```text
router ospf 1
 router-id 2.2.2.2
 network 192.168.20.0 0.0.0.255 area 0
 network 10.0.21.0 0.0.0.3 area 0
```
4. De link is 10.0.**12**.0, niet 10.0.21.0. OSPF staat dus niet aan op G0/1 van R2.
5. Herstel:
```text
R2(config)# router ospf 1
R2(config-router)# no network 10.0.21.0 0.0.0.3 area 0
R2(config-router)# network 10.0.12.0 0.0.0.3 area 0
```
6. Melding `LOADING to FULL`, O-route aanwezig, ping werkt.

## Valkuilen
- Subnetmasker typen in plaats van wildcard.
- Netwerken van de buur in je `network`-regels zetten.
- `passive-interface` op de link tussen routers: geen buur.
- Verschillende areas aan beide kanten van een link.
- Buur is FULL, maar er ontbreekt een route: de buur kondigt dat LAN niet aan. De fout zit dan op de **andere** router.
- Meteen de routing verdenken, terwijl de pc een foute gateway heeft.

## Onthoud
- `network adres wildcard area 0`, alleen eigen netwerken.
- Wildcard = 255.255.255.255 min masker.
- Buren: zelfde subnet, area en timers, niet passive.
- `[110/cost]`, FULL is goed.
- Interface, adres, pc, buur, route, ping, dienst.
