---
title: Cisco-commando's: spiekbrief
group: Cisco
basis: cursus
---
## In het kort
Alle commando's op één pagina. Het examen is gesloten boek, dus dit dient om te **oefenen**, niet om mee te nemen. Dek de rechterkolom af en zeg wat elk commando doet. Typ daarna het sjabloon onderaan uit je hoofd.

## Navigeren en bewaren
| Commando | Doet |
|---|---|
| `enable` | naar privileged EXEC (`#`) |
| `configure terminal` | naar globale configuratie |
| `exit` / `end` | één niveau terug / meteen naar `#` |
| `do show ip route` | show-commando vanuit configuratiemodus |
| `no <commando>` | een instelling verwijderen |
| `copy running-config startup-config` | bewaren |
| `erase startup-config`, dan `reload` | router leegmaken |

## Basis en interfaces
| Commando | Doet |
|---|---|
| `hostname R1` | naam geven |
| `no ip domain-lookup` | tikfouten niet opzoeken via DNS |
| `enable secret class` | wachtwoord voor `enable`, als hash bewaard |
| `line console 0`, `password cisco`, `login` | consolewachtwoord |
| `service password-encryption` | leesbare wachtwoorden zwak verbergen |
| `interface g0/0` | interface kiezen |
| `description LAN 1` | label |
| `ip address 192.168.10.1 255.255.255.0` | adres en **subnetmasker** |
| `no shutdown` | interface aanzetten |
| `clock rate 128000` | klok, alleen op de DCE-kant van een seriële link |

## Statische routes
| Commando | Soort |
|---|---|
| `ip route 192.168.20.0 255.255.255.0 10.0.12.2` | next hop |
| `ip route 192.168.20.0 255.255.255.0 s0/1/0` | alleen interface (serieel) |
| `ip route 192.168.20.0 255.255.255.0 g0/1 10.0.12.2` | volledig gespecificeerd |
| `ip route 0.0.0.0 0.0.0.0 10.0.12.2` | standaardroute |
| `ip route 0.0.0.0 0.0.0.0 10.0.13.2 5` | floating, AD 5 |
| `ip route 192.168.20.9 255.255.255.255 10.0.13.2` | host route |
| `no ip route 192.168.20.0 255.255.255.0 10.0.12.2` | verwijderen |

## IPv6-routes
| Commando | Doet |
|---|---|
| `ipv6 unicast-routing` | IPv6-pakketten doorsturen aanzetten |
| `ipv6 address 2001:db8:acad:1::1/64` | adres op een interface |
| `ipv6 route 2001:db8:acad:3::/64 2001:db8:acad:2::2` | statische route via next hop |
| `ipv6 route ::/0 2001:db8:acad:2::2` | standaardroute |
| `ipv6 route ::/0 s0/1/0 fe80::2` | link-local next hop, interface verplicht |
| `show ipv6 route static` | statische IPv6-routes controleren |

## OSPF
| Commando | Doet |
|---|---|
| `router ospf 1` | proces starten, nummer is lokaal |
| `router-id 1.1.1.1` | unieke naam |
| `network 192.168.10.0 0.0.0.255 area 0` | eigen netwerk, **wildcard** |
| `passive-interface g0/0` | geen Hello's op het LAN |

## Controleren
| Commando | Waar kijk je naar? |
|---|---|
| `show ip interface brief` | alles up/up, juiste adressen |
| `show ip route` | gateway of last resort, codes, `[AD/metric]` |
| `show ip route static` / `ospf` | alleen die routes |
| `show ip ospf neighbor` | State FULL |
| `show ip protocols` | router-id, networks, passive interfaces |
| `show running-config` | actieve configuratie |
| `show running-config \| include ip route` | statische routes in de config |
| `show running-config \| section ospf` | alleen het OSPF-deel |
| `show interfaces g0/0` | details, MAC-adres, fouten |
| `show arp` | IP naar MAC |
| `show ip cef 192.168.20.9` | welke route echt gebruikt wordt |
| `show controllers s0/1/0` | DCE of DTE |
| `ping`, `traceroute` | bereikbaarheid, pad |

Op een Windows-pc: `ipconfig`, `ping`, `tracert`, `arp -a`.

## Getallen
| Prefix | Masker | Wildcard | Hosts |
|---|---|---|---|
| /24 | 255.255.255.0 | 0.0.0.255 | 254 |
| /25 | 255.255.255.128 | 0.0.0.127 | 126 |
| /26 | 255.255.255.192 | 0.0.0.63 | 62 |
| /27 | 255.255.255.224 | 0.0.0.31 | 30 |
| /28 | 255.255.255.240 | 0.0.0.15 | 14 |
| /29 | 255.255.255.248 | 0.0.0.7 | 6 |
| /30 | 255.255.255.252 | 0.0.0.3 | 2 |

AD: verbonden 0, statisch 1, EIGRP 90, OSPF 110, RIP 120.

## Zo pak je het aan
**Sjabloon voor elke router.** Vul in, van boven naar onder:
```text
enable
configure terminal
hostname R1
no ip domain-lookup
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
router ospf 1
 router-id 1.1.1.1
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
end
copy running-config startup-config
show ip interface brief
show ip ospf neighbor
show ip route
```
Bij statische routing vervang je het OSPF-blok door `ip route`-regels.

## Valkuilen
- `ip address` en `ip route` gebruiken een **subnetmasker**, `network` in OSPF een **wildcard**.
- `ip route` typ je in globale configuratie, niet onder een interface.
- `show` werkt in `#`, niet in `(config)#`, tenzij met `do`.
- Interfacenamen verschillen per router (`g0/0` of `g0/0/0`). Kijk met `show ip interface brief`.

## Onthoud
- Interface aan, adres juist, route heen en terug, bewaren.
- Masker bij `ip route`, wildcard bij `network`.
- Eerst `show ip interface brief`, dan pas de rest.
