---
title: Cisco: basisconfiguratie en statische routes
group: Cisco
basis: cursus
---
## In het kort
- Een **router** verbindt netwerken. Voor elk pakket zoekt hij het doel-IP op in zijn **routingtabel** en stuurt hij het naar de volgende stap.
- Interfaces staan standaard **uit**: vergeet `no shutdown` niet.
- Rechtstreeks verbonden netwerken kent een router vanzelf. Al de rest leert hij van jou (statisch) of van andere routers (OSPF).
- Bij meerdere matches wint de **langste prefix** (longest match).
- Een ping werkt pas als er een route is **heen én terug**.

## IOS-modi
| Prompt | Modus | Hoe kom je er? |
|---|---|---|
| `Router>` | user EXEC, alleen kijken | start |
| `Router#` | privileged EXEC, alle show-commando's | `enable` |
| `Router(config)#` | globale configuratie | `configure terminal` |
| `Router(config-if)#` | één interface | `interface g0/0` |
| `Router(config-router)#` | routingprotocol | `router ospf 1` |

`exit` gaat één niveau terug, `end` meteen naar `Router#`. `Tab` vult aan, `?` toont mogelijkheden. Wil je in configuratiemodus een show-commando geven, zet er dan `do` voor.

## Basisconfiguratie
```text
enable
configure terminal
hostname R1
no ip domain-lookup
interface GigabitEthernet0/0
 description LAN 1
 ip address 192.168.10.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 description Link naar R2
 ip address 10.0.12.1 255.255.255.252
 no shutdown
end
copy running-config startup-config
```
- `no ip domain-lookup`: een tikfout wordt niet als naam opgezocht, dus de console blokkeert niet.
- De **running-config** staat in RAM en is meteen actief. De **startup-config** staat in NVRAM en wordt bij het opstarten geladen. Zonder `copy` ben je alles kwijt na een herstart.
- Beveiligen: `enable secret class`, en onder `line console 0` de regels `password cisco` en `login`.
- Een seriële link heeft een DCE-kant die de klok geeft. Alleen daar typ je `clock rate 128000`.

## Subnetten bepalen
Voor elke link en elk LAN moet je netwerkadres en masker kennen.

| Prefix | Masker | Blokgrootte | Bruikbare hosts |
|---|---|---|---|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /30 | 255.255.255.252 | 4 | 2 |

Voorbeeld: `192.168.5.77/27`. Blokgrootte 32, dus blokken beginnen op 0, 32, 64, 96. 77 valt in het blok van 64. Netwerk `192.168.5.64`, broadcast `192.168.5.95`, hosts `.65` tot `.94`.

Tussen twee routers gebruik je meestal een **/30**: precies twee bruikbare adressen.

## De routingtabel lezen
```text
R1# show ip route
Gateway of last resort is 10.0.12.2 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.0.12.2
      10.0.0.0/8 is variably subnetted, 7 subnets, 5 masks
C        10.0.12.0/30 is directly connected, GigabitEthernet0/1
L        10.0.12.1/32 is directly connected, GigabitEthernet0/1
C        10.0.13.0/30 is directly connected, GigabitEthernet0/2
L        10.0.13.1/32 is directly connected, GigabitEthernet0/2
O        10.20.0.0/16 [110/3] via 10.0.12.2, 00:13:29, GigabitEthernet0/1
S        10.20.30.0/24 [1/0] via 10.0.13.2
S        10.20.30.64/26 [1/0] via 10.0.12.2
```
| Code | Betekenis | AD |
|---|---|---|
| C | rechtstreeks verbonden netwerk | 0 |
| L | eigen adres van de interface (/32) | 0 |
| S | statisch | 1 |
| O | OSPF | 110 |
| `*` | kandidaat voor de standaardroute | |

`[110/3]` is **[administratieve afstand / metric]**. De **AD** zegt hoe betrouwbaar de bron is. De **metric** zegt hoe duur de weg is binnen één protocol. Bij allebei is lager beter. C- en L-routes bestaan alleen als de interface **up/up** is. De regel zonder letter groepeert alleen de routes eronder.

## Hoe kiest de router?
1. Verzamel alle routes die het doeladres bevatten.
2. **De langste prefix wint.** AD speelt hier geen rol.
3. Niets, zelfs geen `0.0.0.0/0`? Dan **drop** + ICMP unreachable naar de bron.

De AD beslist iets anders: welke route in de tabel **komt** als twee bronnen **exact hetzelfde netwerk met dezelfde prefix** aanbieden.

Met de tabel hierboven:

| Doel | Matcht | Gekozen | Next hop |
|---|---|---|---|
| 10.20.30.70 | /0, /16, /24, /26 | /26 | 10.0.12.2 |
| 10.20.30.130 | /0, /16, /24 | /24 | 10.0.13.2 |
| 10.20.99.1 | /0, /16 | /16 | 10.0.12.2 |
| 10.21.0.1 | /0 | /0 | 10.0.12.2 |

De /26 loopt van .64 tot .127. Daarom valt .130 er niet in.

## Wat verandert er onderweg?
De **IP-adressen blijven gelijk** van bron tot doel. Het **frame** (MAC-adressen) wordt bij elke router opnieuw gemaakt, en de **TTL** daalt met 1. Een router vraagt met ARP het MAC-adres van de **next hop**, niet van de eindbestemming. (Met NAT veranderen IP-adressen wel, maar dat zit niet in deze lessen.)

## Statische routes
```text
ip route <doelnetwerk> <masker> <next hop | interface> [AD]
```
| Soort | Voorbeeld | Wanneer |
|---|---|---|
| Next hop | `ip route 192.168.20.0 255.255.255.0 10.0.12.2` | standaardkeuze |
| Alleen interface | `ip route 192.168.20.0 255.255.255.0 s0/1/0` | alleen op seriële links |
| Volledig | `ip route 192.168.20.0 255.255.255.0 g0/1 10.0.12.2` | goed op Ethernet |

Alleen een interface op Ethernet is een slecht idee: de router doet dan ARP voor elke eindbestemming en rekent op proxy ARP van de buur.

**Standaardroute**: `ip route 0.0.0.0 0.0.0.0 10.0.12.2`. Matcht alles, met 0 bits, dus verliest altijd van een specifiekere route. Ideaal voor een **stub-netwerk** met één uitgang.

**Floating static route**: een reserve met een hogere AD.
```text
ip route 0.0.0.0 0.0.0.0 10.0.12.2
ip route 0.0.0.0 0.0.0.0 10.0.13.2 5
```
Zolang de eerste werkt, staat alleen die in de tabel. Valt de interface weg, dan verschijnt `S* 0.0.0.0/0 [5/0] via 10.0.13.2`. Als reserve voor OSPF moet de AD **hoger dan 110** zijn, bv. 120. Met twee gelijke AD's krijg je geen reserve maar load balancing.

**Host route**: masker `255.255.255.255` stuurt verkeer voor één adres een andere weg op. De /32 wint altijd.

Een statische route verschijnt alleen in de tabel als haar **next hop bereikbaar** is. Ze ziet enkel de eigen interface: valt er verderop iets uit terwijl je eigen interface up blijft, dan blijft de route staan.

## IPv6-routes
IPv6 werkt hetzelfde als IPv4: longest match, AD, floating routes en host routes blijven gelden. Er zijn drie verschillen.

1. **Eerst aanzetten.** Zonder `ipv6 unicast-routing` stuurt de router geen IPv6-pakketten door.
2. **Prefixlengte in plaats van masker**: `/64`.
3. **Link-local next hop altijd met interface.** Een adres dat met `fe80::` begint, geldt alleen op één link en kan op elke link voorkomen. De router moet dus weten langs welke interface.

```text
ipv6 unicast-routing
interface GigabitEthernet0/0/0
 ipv6 address 2001:db8:acad:1::1/64
 no shutdown
exit
ipv6 route 2001:db8:acad:3::/64 2001:db8:acad:2::2
ipv6 route 2001:db8:acad:4::/64 g0/0/1 fe80::3
ipv6 route ::/0 2001:db8:acad:2::2
```
| Soort | IPv4 | IPv6 |
|---|---|---|
| Next hop | `ip route 172.16.1.0 255.255.255.0 172.16.2.2` | `ipv6 route 2001:db8:acad:1::/64 2001:db8:acad:2::2` |
| Standaardroute | `ip route 0.0.0.0 0.0.0.0 172.16.2.2` | `ipv6 route ::/0 2001:db8:acad:2::2` |
| Standaardroute met link-local | niet van toepassing | `ipv6 route ::/0 s0/1/0 fe80::2` |
| Host route | masker `255.255.255.255` | `/128` |

Een reserveroute maak je ook hier met een hogere AD achteraan.

**Verifiëren**: `show ipv6 route static` toont de statische routes, `show ipv6 route` de volledige tabel. Staat een route niet in de tabel, controleer dan de next hop en de interface, net als bij IPv4. Test met `ping` naar het IPv6-adres, en denk aan de terugweg.

## Zo pak je het aan
**Statische routing configureren.**
1. Maak een adrestabel en controleer dat beide kanten van een link in hetzelfde subnet zitten.
2. Zet interfaces op en controleer met `show ip interface brief`.
3. Maak per router een lijst: welke netwerken ken ik (C), welke ontbreken?
4. Bepaal per ontbrekend netwerk de next hop: altijd een adres op een **rechtstreeks verbonden** netwerk.
5. Eén uitgang? Gebruik een standaardroute.
6. Controleer de terugweg, test met `ping` en `traceroute`.

Uitgewerkt:
```mermaid
flowchart LR
A[LAN 192.168.10.0/24] --- R1
R1 ---|10.0.12.0/30| R2
R2 --- B[LAN 192.168.20.0/24]
```
R1 heeft `.1` en R2 heeft `.2` op de link.

| Router | Kent (C) | Mist | Next hop |
|---|---|---|---|
| R1 | 192.168.10.0, 10.0.12.0 | 192.168.20.0 | 10.0.12.2 |
| R2 | 192.168.20.0, 10.0.12.0 | 192.168.10.0 | 10.0.12.1 |

```text
R1(config)# ip route 192.168.20.0 255.255.255.0 10.0.12.2
R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.12.1
```

## Valkuilen
- `no shutdown` vergeten: status `administratively down`.
- Terugweg vergeten: `Request timed out` hoewel de heenweg klopt.
- Je eigen adres als next hop typen in plaats van dat van de buur.
- Een hostadres als netwerk typen: `ip route 172.16.1.10 255.255.255.0 ...` geeft `Inconsistent address and mask`.
- De laagste AD kiezen in plaats van de langste prefix.
- Twee routers met een standaardroute naar elkaar: een onbekend adres pingpongt tot de TTL op is.
- Bij IPv6 `ipv6 unicast-routing` vergeten, of een `fe80::`-next hop zonder interface typen.
- Niet bewaren.

## Onthoud
- Prefix eerst, AD alleen bij exact hetzelfde netwerk.
- AD: C 0, S 1, O 110.
- `[AD/metric]`.
- IP blijft, MAC wisselt, TTL daalt.
- Route in de config maar niet in de tabel: next hop onbereikbaar.
- IPv6: `ipv6 unicast-routing`, prefix in plaats van masker, `::/0`, link-local met interface.
