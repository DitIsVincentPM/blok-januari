---
title: DNS: opzoeking, records en zone files
group: DNS
basis: cursus
---
## In het kort
- **DNS** vertaalt namen naar IP-adressen en omgekeerd. Het is een gedistribueerde, hiërarchische database.
- Een **resolver** zoekt het antwoord voor jou op en onthoudt het. Een **authoritative server** kent de waarheid over één zone.
- De opzoeking loopt van rechts naar links: root, TLD, domein.
- De **TTL** zegt hoeveel seconden een antwoord bewaard mag worden.
- Een **zone file** bevat de resource records: SOA, NS, A, AAAA, CNAME, MX, TXT, en PTR voor de omgekeerde richting.

## Waarom DNS?
Vroeger stond alles in één bestand, `HOSTS.TXT`. Dat gaf vier problemen, en DNS heeft op elk een antwoord:

| Probleem | Antwoord van DNS |
|---|---|
| Naamconflicten in een platte lijst | hiërarchie: `gandalf.mit.edu` en `gandalf.stanford.edu` |
| Eén team beheert alles | **delegatie**: elke organisatie beheert haar eigen zone |
| Verouderde kopieën | vragen in plaats van kopiëren, met caching en TTL |
| Eén zwak punt | meerdere servers per zone |

Elke computer heeft nog een eigen `hosts`-bestand, en dat gaat **vóór** DNS.

## De hiërarchie
```mermaid
flowchart TD
R[". root"] --> BE[be]
R --> COM[com]
BE --> KDG[kdg]
COM --> G[google]
KDG --> W[www]
```
| Niveau | Beheerder |
|---|---|
| root `.` | IANA/ICANN, 13 namen `a` tot `m.root-servers.net` |
| TLD, bv. `.be` | een **registry** (DNS Belgium) |
| domein, bv. `kdg.be` | de eigenaar, die het huurt via een **registrar** |
| host, bv. `www` | de eigenaar beslist zelf |

Een **zone** is het stuk van de boom waarvoor één beheerder verantwoordelijk is. De ouder verwijst alleen door.

## Een opzoeking stap voor stap
```mermaid
sequenceDiagram
participant P as Jouw pc
participant R as Resolver
participant O as Root
participant T as Server van be
participant K as Server van kdg.be
P->>R: A-record van www.kdg.be?
R->>O: www.kdg.be?
O-->>R: weet ik niet, vraag de servers van be
R->>T: www.kdg.be?
T-->>R: vraag de servers van kdg.be
R->>K: www.kdg.be?
K-->>R: hier is het adres
R-->>P: hier is het adres, en ik onthoud het
```
- **Recursief**: jouw pc vraagt één keer en wil een volledig antwoord.
- **Iteratief**: de resolver loopt zelf de boom af en krijgt telkens een verwijzing.
- Met een cache slaat de resolver stappen over. Kent hij de servers van `be` al, dan vraagt hij niets meer aan de root.

Een authoritative server doet normaal **geen recursie**. Een server die dat voor iedereen doet, is een *open resolver* en wordt misbruikt voor DDoS-aanvallen.

DNS gebruikt **poort 53**. Standaard **UDP**: één vraag, één antwoord, geen handshake. **TCP** bij te grote antwoorden en bij zone transfers.

**TTL**: lang betekent weinig verkeer maar trage wijzigingen, kort omgekeerd. Verhuist een server? Verlaag de TTL op voorhand, minstens de oude TTL eerder.

## Recordtypes
| Type | Wat | Voorbeeld van data |
|---|---|---|
| A | naam naar IPv4 | `172.20.10.42` |
| AAAA | naam naar IPv6 | `2001:db8:acad::5` |
| CNAME | alias naar een andere **naam** | `frodo.middle-earth.inf.` |
| MX | mailserver + prioriteit (laagste eerst) | `10 mail.middle-earth.inf.` |
| NS | authoritative server van de zone | `ns1.middle-earth.inf.` |
| TXT | vrije tekst, bv. SPF | `"v=spf1 mx -all"` |
| PTR | IP naar naam | `gandalf.middle-earth.inf.` |
| SOA | beheerinfo van de zone, met serial | |

`v=spf1 mx -all` betekent: alleen de mailservers uit het MX-record mogen mail sturen voor dit domein.

## Een zone file lezen
```dns
$TTL 3600
@        IN SOA   ns1.middle-earth.inf. admin.middle-earth.inf. (
                  2026120101 ; serial
                  3600       ; refresh
                  900        ; retry
                  604800     ; expire
                  300 )      ; negative TTL
@        IN NS    ns1.middle-earth.inf.
ns1      IN A     172.20.10.10
@        IN A     172.20.10.100
www      IN CNAME middle-earth.inf.
@        IN MX    10 mail.middle-earth.inf.
mail     IN A     172.20.10.25
gandalf  IN A     172.20.10.42
@        IN TXT   "v=spf1 mx -all"
```
- `$TTL`: standaard-TTL voor records zonder eigen TTL.
- `@`: de naam van de zone zelf, hier `middle-earth.inf.`
- **Naam zonder punt achteraan**: de zone komt erachter. `gandalf` wordt `gandalf.middle-earth.inf.`
- **Naam met punt**: volledig, er komt niets bij.
- **Serial**: versienummer. Verhoog het na **elke** wijziging. Gebruikelijk: datum + volgnummer.
- **Negative TTL**: hoelang "bestaat niet" onthouden wordt.
- `admin.middle-earth.inf.` is een mailadres: de eerste punt staat voor `@`.

**Regels**: MX en NS wijzen naar een **naam**, nooit naar een IP-adres. Een naam met een CNAME mag geen andere records hebben. Daarom kan `@` geen CNAME zijn: daar staan al SOA en NS.

## Glue records
`kdg.be` heeft als name server `ns1.kdg.be`. Om die te vinden moet je `kdg.be` kennen, en omgekeerd. De ouder (`.be`) lost dat op door het IP-adres van `ns1.kdg.be` meteen mee te geven. Dat A-record bij de ouder is een **glue record**. Nodig als de name server **binnen** het eigen domein ligt.

## Authoritative server met BIND
`named.conf.local` koppelt een zone aan een bestand. Hier wordt bepaald wat `@` is:
```text
zone "middle-earth.inf" {
    type primary;
    file "/var/lib/bind/db.middle-earth.inf";
};
```
In `named.conf.options` staat of de server recursie doet:
```text
options {
    recursion no;          // alleen authoritative
    allow-query { any; };
};
```
Wil je dat interne clients ook de rest van het internet vinden via jouw server, dan stuur je door naar een resolver:
```text
recursion yes;
allow-recursion { 127.0.0.1; 172.20.10.0/24; };
forwarders { 192.168.1.1; };
forward only;
```
Controleer altijd vóór een herstart:
```bash
named-checkconf /etc/bind/named.conf
named-checkzone middle-earth.inf /var/lib/bind/db.middle-earth.inf
```

## Reverse zone
Voor IP naar naam draai je het netwerkdeel om en zet je er `in-addr.arpa` achter. `172.20.10.0/24` wordt zone `10.20.172.in-addr.arpa`. Waarom omgekeerd? Een DNS-naam wordt specifieker van rechts naar links, een IP-adres van links naar rechts.

```dns
$TTL 3600
@   IN SOA ns1.middle-earth.inf. admin.middle-earth.inf. (
           2026120101 3600 900 604800 300 )
@   IN NS  ns1.middle-earth.inf.
10  IN PTR ns1.middle-earth.inf.
42  IN PTR gandalf.middle-earth.inf.
```
Hier is de punt achteraan extra belangrijk: zonder punt krijg je `gandalf.middle-earth.inf.10.20.172.in-addr.arpa.`

## Zo pak je het aan
**Een zone file schrijven.** Opdracht: domein `shop.example`, name server `ns1` op 198.51.100.10, website op 198.51.100.80 (ook met `www`), mail via `mail` op 198.51.100.25 en reservemail via `mail2` op 198.51.100.26.

1. `$TTL`, SOA met serial, eindig namen met een punt.
2. NS-record **en** het A-record van die name server.
3. A-records voor de hosts en voor `@`.
4. Aliassen als CNAME.
5. MX met prioriteit, en controleer dat elk doel een A-record heeft.
6. Loop alle namen af: volledige naam? Dan een punt.

```dns
$TTL 3600
@      IN SOA   ns1.shop.example. admin.shop.example. (
                2026122801 3600 900 604800 300 )
@      IN NS    ns1.shop.example.
ns1    IN A     198.51.100.10
@      IN A     198.51.100.80
www    IN CNAME shop.example.
@      IN MX    10 mail.shop.example.
@      IN MX    20 mail2.shop.example.
mail   IN A     198.51.100.25
mail2  IN A     198.51.100.26
```

## Valkuilen
- **Punt vergeten**: `www IN CNAME middle-earth.inf` wijst naar `middle-earth.inf.middle-earth.inf.` De controle klaagt niet.
- **Serial vergeten te verhogen**: secondary servers nemen de wijziging niet over.
- **Syntaxfout** zoals `172.20.10.420`: de **hele zone** wordt niet geladen, niet alleen dat record.
- MX naar een IP-adres laten wijzen.
- Denken dat de root het adres van `www.kdg.be` kent. Hij verwijst alleen door.

## Onthoud
- Resolver zoekt en onthoudt, authoritative weet.
- Pc vraagt recursief, resolver iteratief.
- Punt = volledig, geen punt = zone erachter. `@` = de zone.
- Serial verhogen, `named-checkzone`, herstarten.
- MX: laagste getal eerst.
- UDP 53, TCP bij groot of zone transfer.
