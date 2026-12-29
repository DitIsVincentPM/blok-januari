---
title: DNS: betrouwbaar, veilig en storingen zoeken
group: DNS
basis: cursus
---
## In het kort
- Minstens **twee name servers** per zone. De **secondary** kopieert de zone als de **serial** hoger is.
- **Split-horizon**: dezelfde naam, een ander antwoord naargelang wie het vraagt. BIND doet dat met ACL's en views.
- **DNSSEC** ondertekent antwoorden (echt en ongewijzigd). Het versleutelt niets.
- **DoT** en **DoH** versleutelen de vraag onderweg.
- Bij een storing volg je de vraag: hosts, cache, resolver, andere resolver, bron.

## Primary en secondary
```mermaid
sequenceDiagram
participant P as Primary ns1
participant S as Secondary ns2
P->>S: NOTIFY, mijn zone is gewijzigd
S->>P: Geef je SOA
P-->>S: serial 2026122802
Note over S: hoger dan de mijne
S->>P: Zone transfer AXFR via TCP
P-->>S: volledige zone
```
Je past alleen de primary aan. Vergeet je de serial te verhogen, dan geeft de primary het nieuwe adres en de secondary het oude. Bezoekers komen dan **soms** op de verkeerde server. "Soms" is typisch voor dit probleem.

**Anycast**: veel servers delen hetzelfde IP-adres en de routers sturen je naar de dichtstbijzijnde. Zo zitten achter de 13 rootnamen meer dan duizend servers.

## Split-horizon: ACL's en views
Een medewerker moet `www` op het interne adres bereiken, een bezoeker op het publieke. Interne namen hoeven buiten niet te bestaan.

```text
acl kantoor { !10.99.0.0/16; 10.0.0.0/8; };

view "intern" {
    match-clients { kantoor; };
    recursion yes;
    zone "middle-earth.inf" { type primary; file "/var/lib/bind/db.intern"; };
};
view "extern" {
    match-clients { any; };
    recursion no;
    zone "middle-earth.inf" { type primary; file "/var/lib/bind/db.extern"; };
};
```
- De server kijkt naar het **bron-IP-adres** van de vraag.
- **ACL**: van boven naar onder, de eerste regel die past beslist. `!` is een weigering. Hier hoort het gastennetwerk 10.99.0.0/16 er dus niet bij.
- **Views**: de eerste view die past, wint. De view met `any` staat daarom altijd **laatst**.
- Zodra je views gebruikt, moet **elke** zone in een view staan.

| Client | View | Waarom |
|---|---|---|
| 10.1.2.3 | intern | past op 10.0.0.0/8 |
| 10.99.0.5 | extern | eerst geweigerd door `!`, dan `any` |
| 203.0.113.7 | extern | alleen `any` past |

## DNSSEC
Een gewoon DNS-antwoord bevat geen bewijs van de afzender. Wie een resolver een vals antwoord laat geloven, stuurt alle gebruikers naar een nagemaakte site. DNSSEC zet een **digitale handtekening** bij de records.

| Begrip | Rol |
|---|---|
| **ZSK** (Zone Signing Key) | ondertekent de records van de zone |
| **KSK** (Key Signing Key) | ondertekent de sleutels van de zone |
| `DNSKEY` | publieke sleutels, in de zone zelf |
| `RRSIG` | handtekening bij een set records |
| `DS` | hash van de KSK, bij de **ouder** |
| `NSEC` / `NSEC3` | ondertekend bewijs dat iets **niet** bestaat |

De **chain of trust**: de resolver kent alleen de sleutel van de root. De root bevestigt `.be` via een DS-record, `.be` bevestigt `kdg.be`, en die sleutel bevestigt het antwoord. Klopt één schakel niet, dan geeft een validerende resolver **SERVFAIL**. Liever geen antwoord dan een vals.

Waarom twee sleutels? De ZSK kan je vaak vervangen zonder iets aan de ouder te vragen. Alleen bij een nieuwe KSK moet het DS-record bij de ouder mee veranderen.

Op 5 mei 2026 viel zo een groot deel van `.de` weg: bij een ZSK-wissel klopte maar ongeveer 1 op 3 handtekeningen. Ook domeinen **zonder** DNSSEC werden onbereikbaar, want ook "dit domein is niet ondertekend" is een ondertekend antwoord van `.de`.

## Privacy: DoT en DoH
Gewone DNS is leesbaar voor iedereen onderweg, ook als de site HTTPS gebruikt.

| | DNS over TLS | DNS over HTTPS |
|---|---|---|
| Poort | 853 | 443 |
| Opvallend? | ja, eigen poort, makkelijk te blokkeren | nee, lijkt op gewoon webverkeer |

Je resolver ziet je vragen nog altijd. Vergelijk goed: **DNSSEC = echt, DoT/DoH = geheim onderweg.**

## Foutmeldingen lezen
| nslookup zegt | Status | Eerste vermoeden |
|---|---|---|
| Non-existent domain | NXDOMAIN | tikfout of record vergeten |
| Server failed | SERVFAIL | DNSSEC-fout, of name servers van het domein plat |
| Query refused | REFUSED | server doet geen recursie voor jou |
| Request timed out | geen | verkeerd DNS-adres, firewall, server plat |
| naam zonder adres | NODATA | de naam bestaat, dit type niet |
| verkeerd adres | NOERROR | cache, hosts-bestand, split-horizon of blokkering |

## dig-uitvoer lezen
```text
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 4711
;; flags: qr rd ra; QUERY: 1, ANSWER: 2, AUTHORITY: 0, ADDITIONAL: 1

;; QUESTION SECTION:
;www.middle-earth.inf.          IN  A

;; ANSWER SECTION:
www.middle-earth.inf.    3412   IN  CNAME  middle-earth.inf.
middle-earth.inf.        3412   IN  A      172.20.10.100

;; SERVER: 172.20.10.1#53(172.20.10.1) (UDP)
```
- `status`: het resultaat.
- Flags: `qr` = antwoord, `rd` = recursie gevraagd, `ra` = recursie beschikbaar, **`aa` = authoritative answer**, `ad` = DNSSEC gecontroleerd. Hier geen `aa`, dus het komt van een resolver.
- Kolommen: naam, **resterende TTL**, klasse, type, data. 3412 is minder dan 3600, dus het zat al 188 seconden in de cache.
- `SERVER`: wie antwoordde.

`dig +trace www.kdg.be` toont elke stap van root tot domein. In `nslookup` heet een antwoord zonder `aa`: `Non-authoritative answer`.

## Zo pak je het aan
**Volg de vraag.**

| Stap | Vraag | Commando in Windows |
|---|---|---|
| 1 | Staat de naam vast op mijn pc? | `type C:\Windows\System32\drivers\etc\hosts` |
| 2 | Heb ik een oud antwoord? | `ipconfig /displaydns`, wissen met `ipconfig /flushdns` |
| 3 | Welke resolver, wat zegt hij? | `ipconfig /all`, `nslookup naam` |
| 4 | Ligt het aan mijn resolver? | `nslookup naam 1.1.1.1` |
| 5 | Wat zegt de bron? | `nslookup -type=NS domein`, dan `nslookup naam <ns>` |

**Belangrijk**: `nslookup` slaat stap 1 en 2 over. Je browser en `ping` gebruiken het hosts-bestand en de cache wel.

Voorbeeld: "De website is gisteren verhuisd naar 203.0.113.20, maar ik zie de oude."
```text
C:\> ipconfig /displaydns
     Record Name . . . . . : www.middle-earth.inf
     Time To Live  . . . . : 79215
     A (Host) Record . . . : 198.51.100.20

C:\> nslookup www.middle-earth.inf ns1.middle-earth.inf
Address:  203.0.113.20
```
De bron geeft het nieuwe adres, dus de zone is juist. De pc heeft het oude nog 79215 seconden (22 uur) in de cache. Oplossing: `ipconfig /flushdns`. Voor een volgende keer: TTL vooraf verlagen.

## Valkuilen
- Denken dat DNSSEC versleutelt.
- NXDOMAIN en SERVFAIL verwisselen. NXDOMAIN is een duidelijk "bestaat niet", SERVFAIL is "ik kreeg geen bruikbaar antwoord".
- Vertrouwen op `nslookup` als alleen de browser fout gaat. Kijk dan in het hosts-bestand.
- De view met `any` bovenaan zetten: dan krijgt iedereen die.
- `!`-regels na de brede regel zetten: dan hebben ze geen effect.

## Onthoud
- Hogere serial = secondary kopieert via TCP.
- Eerste regel in de ACL en eerste view die past, winnen.
- ZSK records, KSK sleutels, DS bij de ouder, RRSIG handtekening, NSEC bestaat niet.
- NXDOMAIN tikfout, SERVFAIL DNSSEC of servers plat, REFUSED geen recursie, timeout onbereikbaar.
- Hosts, cache, resolver, andere resolver, bron.
