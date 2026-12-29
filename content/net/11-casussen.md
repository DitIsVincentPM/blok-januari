---
title: Casussen met volledige uitwerking
group: Casussen
basis: oefeningen
---
## In het kort
Zeven zelfgemaakte casussen: vier over Cisco, daarna DNS, TLS en HTTP. Het zijn **geen** examenvragen van de docent. Lees de opgave, werk ze eerst zelf uit en vergelijk pas dan. De routerconfiguraties kan je in Packet Tracer nabouwen.

Vaste aanpak:
1. Lees topologie en adrestabel. Klopt elk adres met zijn subnet?
2. Schrijf op wat werkt en wat niet.
3. Zoek van onder naar boven: interface, adres, route, DNS, TLS, HTTP.
4. Geef bij elk besluit het **bewijs** uit de uitvoer.

## Casus 1: filiaal met statische routes
```mermaid
flowchart LR
PC1[PC1] --- R1
R1 ---|10.1.1.0/30| R2
R2 --- SRV[Server]
R2 ---|203.0.113.0/30| ISP
```
| Toestel | Interface | Adres | Gateway |
|---|---|---|---|
| R1 (filiaal) | G0/0 | 172.20.1.1/24 | |
| R1 | G0/1 | 10.1.1.1/30 | |
| R2 (hoofdkantoor) | G0/0 | 172.20.2.1/24 | |
| R2 | G0/1 | 10.1.1.2/30 | |
| R2 | G0/2 | 203.0.113.2/30 | |
| ISP | G0/2 | 203.0.113.1/30 | |
| PC1 | | 172.20.1.10/24 | 172.20.1.1 |
| Server | | 172.20.2.10/24 | 172.20.2.1 |

**Vraag.** Configureer R1 en R2 met zo weinig mogelijk statische routes. Beide LAN's moeten elkaar en het internet bereiken. Welke route moet de ISP hebben?

**Redenering.** R1 is een stub: één uitgang, dus één standaardroute. R2 mist het LAN van R1 en al de rest: één specifieke route en één standaardroute.

```text
hostname R1
interface GigabitEthernet0/0
 ip address 172.20.1.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 10.1.1.1 255.255.255.252
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 10.1.1.2
```
```text
hostname R2
interface GigabitEthernet0/0
 ip address 172.20.2.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 10.1.1.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
ip route 172.20.1.0 255.255.255.0 10.1.1.1
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```
Bewaar op beide met `copy running-config startup-config`.

De ISP heeft een terugweg nodig: `ip route 172.20.0.0 255.255.0.0 203.0.113.2`. In het echt routeert een provider geen private adressen en doet R2 NAT.

**Denkvraag.** PC1 pingt 172.20.9.9, een netwerk dat niet bestaat. R1 stuurt naar R2, R2 naar de ISP, en de ISP stuurt met zijn /16 terug naar R2. Dat is een **routinglus**, tot de TTL 0 is.

## Casus 2: reserveweg met floating routes
```mermaid
flowchart TD
PC1[PC1] --- R1
R1 ---|primair 10.0.12.0/30| R2
R1 ---|reserve 10.0.13.0/30| R3
R3 ---|10.0.23.0/30| R2
R2 --- SRV[Server]
```
| Router | Interface | Adres |
|---|---|---|
| R1 | G0/0 | 192.168.1.1/24 |
| R1 | G0/1 naar R2 | 10.0.12.1/30 |
| R1 | G0/2 naar R3 | 10.0.13.1/30 |
| R2 | G0/0 | 192.168.2.1/24 |
| R2 | G0/1 naar R1 | 10.0.12.2/30 |
| R2 | G0/2 naar R3 | 10.0.23.1/30 |
| R3 | G0/1 naar R2 | 10.0.23.2/30 |
| R3 | G0/2 naar R1 | 10.0.13.2/30 |

**Vraag.** Verkeer tussen de LAN's gaat via R1-R2. Valt die link uit, dan automatisch via R3. Configureer de drie routers.

```text
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 10.0.13.1 255.255.255.252
 no shutdown
exit
ip route 192.168.2.0 255.255.255.0 10.0.12.2
ip route 192.168.2.0 255.255.255.0 10.0.13.2 5
```
```text
hostname R2
interface GigabitEthernet0/0
 ip address 192.168.2.1 255.255.255.0
 no shutdown
interface GigabitEthernet0/1
 ip address 10.0.12.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 10.0.23.1 255.255.255.252
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 10.0.12.1
ip route 192.168.1.0 255.255.255.0 10.0.23.2 5
```
```text
hostname R3
interface GigabitEthernet0/1
 ip address 10.0.23.2 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 10.0.13.2 255.255.255.252
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 10.0.13.1
ip route 192.168.2.0 255.255.255.0 10.0.23.1
```
**Controle op R1**, normaal en na uitval van G0/1:
```text
S     192.168.2.0/24 [1/0] via 10.0.12.2
S     192.168.2.0/24 [5/0] via 10.0.13.2
```
Er staat telkens maar één van de twee in de tabel. R2 heeft ook een floating route nodig, anders is er geen terugweg. R3 heeft gewone routes nodig, want hij kent de LAN's niet.

## Casus 3: subnetten en OSPF
Je krijgt 192.168.50.0/24. LAN A heeft 100 hosts, LAN B 50 en LAN C 25. Er zijn twee links tussen routers.

```mermaid
flowchart LR
A[LAN A] --- R1
R1 --- R2
R2 --- B[LAN B]
R2 --- R3
R3 --- C[LAN C]
```
**Vraag.** Maak een adresplan, van groot naar klein, en configureer OSPF.

**Adresplan.** Zoek telkens het kleinste blok dat past.

| Netwerk | Nodig | Prefix | Bereik | Masker | Wildcard |
|---|---|---|---|---|---|
| LAN A | 100 | 192.168.50.0/25 | .0 tot .127 | 255.255.255.128 | 0.0.0.127 |
| LAN B | 50 | 192.168.50.128/26 | .128 tot .191 | 255.255.255.192 | 0.0.0.63 |
| LAN C | 25 | 192.168.50.192/27 | .192 tot .223 | 255.255.255.224 | 0.0.0.31 |
| R1-R2 | 2 | 192.168.50.224/30 | .224 tot .227 | 255.255.255.252 | 0.0.0.3 |
| R2-R3 | 2 | 192.168.50.228/30 | .228 tot .231 | 255.255.255.252 | 0.0.0.3 |

De router krijgt telkens het eerste hostadres van zijn LAN.

```text
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.50.1 255.255.255.128
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.50.225 255.255.255.252
 no shutdown
exit
router ospf 1
 router-id 1.1.1.1
 network 192.168.50.0 0.0.0.127 area 0
 network 192.168.50.224 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
```
```text
hostname R2
interface GigabitEthernet0/0
 ip address 192.168.50.129 255.255.255.192
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.50.226 255.255.255.252
 no shutdown
interface GigabitEthernet0/2
 ip address 192.168.50.229 255.255.255.252
 no shutdown
exit
router ospf 1
 router-id 2.2.2.2
 network 192.168.50.128 0.0.0.63 area 0
 network 192.168.50.224 0.0.0.3 area 0
 network 192.168.50.228 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
```
```text
hostname R3
interface GigabitEthernet0/0
 ip address 192.168.50.193 255.255.255.224
 no shutdown
interface GigabitEthernet0/1
 ip address 192.168.50.230 255.255.255.252
 no shutdown
exit
router ospf 1
 router-id 3.3.3.3
 network 192.168.50.192 0.0.0.31 area 0
 network 192.168.50.228 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
```
**Verwacht op R1**, met overal Gigabit (cost 1 per uitgaande interface):
```text
O     192.168.50.128/26 [110/2] via 192.168.50.226
O     192.168.50.192/27 [110/3] via 192.168.50.226
O     192.168.50.228/30 [110/2] via 192.168.50.226
```

## Casus 4: OSPF-storing
R1 heeft LAN 192.168.10.0/24 op G0/0, R2 heeft LAN 192.168.20.0/24 op G0/0. De link is 10.0.0.0/30 op G0/1. PC1 bereikt PC2 (192.168.20.10) niet.

```text
R1# show ip interface brief
GigabitEthernet0/0   192.168.10.1   YES manual up   up
GigabitEthernet0/1   10.0.0.1       YES manual up   up

R1# show ip ospf neighbor
(leeg)

R1# show running-config | section ospf
router ospf 1
 router-id 1.1.1.1
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.0.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0

R2# show ip interface brief
GigabitEthernet0/0   192.168.20.1   YES manual up   up
GigabitEthernet0/1   10.0.0.2       YES manual up   up

R2# show running-config | section ospf
router ospf 7
 router-id 2.2.2.2
 network 192.168.20.0 0.0.0.255 area 0
 network 10.0.0.0 0.0.0.3 area 1

PC2> ipconfig
IPv4 Address . . . : 192.168.20.10
Subnet Mask  . . . : 255.255.255.0
Default Gateway  . : 192.168.20.254
```
**Vraag.** Vind alle fouten, met bewijs en oplossing.

**Oplossing.**
1. **Area verschilt**: R1 heeft de link in area 0, R2 in area 1. Bewijs: beide `network`-regels voor 10.0.0.0. Daarom is er geen buur.
```text
R2(config)# router ospf 7
R2(config-router)# no network 10.0.0.0 0.0.0.3 area 1
R2(config-router)# network 10.0.0.0 0.0.0.3 area 0
```
2. **Foute gateway op PC2**: 192.168.20.254 bestaat niet, het moet 192.168.20.1 zijn. PC2 krijgt het request, maar raakt zijn antwoord niet kwijt.

**Geen fout**: het procesnummer 7. Dat is lokaal. **Verbetering**: `passive-interface GigabitEthernet0/0` op R2.

Controle: buur FULL, O-routes op beide routers, ping van PC1 naar PC2.

## Casus 5: DNS na een wijziging
De beheerder van `bakker.example` voegde een webshop toe. Sindsdien krijgt hij klachten.

```dns
$TTL 86400
@      IN SOA   ns1.bakker.example. admin.bakker.example. (
                2026120501 3600 900 604800 300 )
@      IN NS    ns1.bakker.example.
@      IN NS    ns2.bakker.example.
ns1    IN A     198.51.100.10
ns2    IN A     198.51.100.11
@      IN A     198.51.100.80
www    IN CNAME bakker.example.
shop   IN CNAME webhost.example.net
@      IN MX    10 198.51.100.25
```
```text
C:\> nslookup shop.bakker.example 198.51.100.10
*** ns1.bakker.example can't find shop.bakker.example: Non-existent domain

C:\> nslookup -type=CNAME shop.bakker.example 198.51.100.10
shop.bakker.example  canonical name = webhost.example.net.bakker.example

C:\> nslookup -type=CNAME shop.bakker.example 198.51.100.11
*** ns2.bakker.example can't find shop.bakker.example: Non-existent domain
```
De zone op ns2 (secondary) heeft serial 2026120501.

**Vraag.** Welke drie fouten zijn er? Schrijf de juiste regels.

**Oplossing.**
1. **Punt vergeten** achter `webhost.example.net`. De zone komt erachter. Bewijs: de tweede uitvoer.
2. **MX wijst naar een IP-adres**. Dat moet een naam zijn met een A-record. Hier wordt `198.51.100.25` zonder punt zelfs `198.51.100.25.bakker.example.`
3. **Serial niet verhoogd**. ns2 heeft dezelfde serial als ns1 en kopieert niet. Bewijs: ns2 kent `shop` helemaal niet.

```dns
                2026122801 3600 900 604800 300 )
shop   IN CNAME webhost.example.net.
@      IN MX    10 mail.bakker.example.
mail   IN A     198.51.100.25
```
Daarna `named-checkzone`, herstarten, en **beide** name servers testen. "Bestaat niet" blijft nog tot 300 seconden (negative TTL) in caches.

## Casus 6: HTTPS werkt niet
Op `www.lab.example` is een nieuw certificaat geïnstalleerd. Vandaag is het 28 december 2026.

```text
$ curl -I http://www.lab.example
HTTP/1.1 301 Moved Permanently
Location: https://www.lab.example/

$ curl -I https://www.lab.example
curl: (60) SSL certificate problem: unable to get local issuer certificate

$ curl -k -I https://www.lab.example
HTTP/1.1 502 Bad Gateway
Server: nginx

$ openssl x509 -in site.crt -noout -subject -issuer -dates -ext subjectAltName
subject=CN=www.lab.example
issuer=CN=Lab Intermediate CA
notBefore=Dec  1 00:00:00 2026 GMT
notAfter=Mar  1 00:00:00 2027 GMT
X509v3 Subject Alternative Name:
    DNS:www.lab.example
```
```nginx
server {
    listen 443 ssl;
    server_name www.lab.example;
    ssl_certificate     /etc/nginx/ssl/site.crt;
    ssl_certificate_key /etc/nginx/ssl/site.key;
    location / {
        proxy_pass http://localhost:8080;
    }
}
```
`site.crt` bevat één certificaat. De root van Lab staat in de trust store van de clients.

**Vraag.** Er zijn twee aparte problemen. Welke, en wat is in orde?

**Oplossing.**
- **In orde**: DNS en TCP (er komt antwoord), de redirect, de naam in de SAN en de datums.
- **Probleem 1, de keten**: het leaf-certificaat komt van een intermediate, maar nginx stuurt alleen de leaf. De client kan de keten naar de root niet maken. Oplossing: zet leaf en intermediate samen, in die volgorde.
```bash
cat site.crt intermediate.crt > fullchain.pem
```
Stel dan in: `ssl_certificate /etc/nginx/ssl/fullchain.pem;`
- **Probleem 2, de backend**: met `-k` slaan we de controle over en zien we een 502. nginx werkt dus, maar de applicatie op poort 8080 antwoordt niet goed of draait niet. Controleer de applicatie met `curl http://localhost:8080` op de server en bekijk de logs.

`curl -k` was hier een goede **test**, maar is geen oplossing.

## Casus 7: soms de oude pagina, soms uitgelogd
Een webshop staat achter een CDN. Klanten melden: "Ik zie de naam van iemand anders" en "Ik zie nog oude prijzen".

```http
GET /account HTTP/1.1
Host: shop.example
Cookie: sid=71ab

HTTP/1.1 200 OK
Cache-Control: public, max-age=3600
Age: 1200
Content-Type: text/html

<h1>Welkom Els</h1>
```
```http
GET /prijzen.json HTTP/1.1
Host: shop.example

HTTP/1.1 200 OK
Cache-Control: public, max-age=86400
ETag: "p17"
Age: 40000
```
De klant met `sid=71ab` heet Jan.

**Vraag.** Verklaar beide klachten en geef per URL een beter beleid.

**Oplossing.**
- `/account`: `public` laat de CDN de pagina van Els bewaren. `Age: 1200` bewijst dat dit een kopie van 20 minuten oud is. Jan krijgt dus de pagina van Els: een ernstig datalek. Beter: `Cache-Control: no-store`, of minstens `private, no-cache`. Wis ook de kopie in de CDN.
- `/prijzen.json`: 86400 s is een dag. De kopie is 40000 s oud, dus nog 46400 s (bijna 13 uur) vers. Er is een ETag, dus `no-cache` werkt goed: telkens een korte controle, meestal een 304. Mag het even verouderd zijn, dan kan `max-age=60`.

## Zo pak je het aan
Schrijf bij elke storing vier dingen op: **symptoom, bewijs, oorzaak, oplossing**. En eindig met **hoe je controleert** dat het opgelost is.

| Wat je ziet | Zoek bij |
|---|---|
| `Non-existent domain`, `Server failed` | DNS |
| timeout bij verbinden | routing, firewall, server uit |
| `Connection refused` | server bereikbaar, maar geen dienst op die poort |
| `SSL certificate problem` | keten, naam of datum |
| 3xx die blijft herhalen | redirectconfiguratie |
| 4xx | je request |
| 5xx | server of backend |

## Valkuilen
- Stoppen na de eerste fout. Er zijn er vaak meer.
- Een oorzaak noemen zonder bewijs uit de uitvoer.
- Iets "fout" noemen dat mag, zoals een ander OSPF-procesnummer.
- De terugweg vergeten.

## Onthoud
- Eerst de laagste laag die niet werkt.
- Een statuscode bewijst dat DNS, TCP en TLS gelukt zijn.
- Symptoom, bewijs, oorzaak, oplossing, controle.
