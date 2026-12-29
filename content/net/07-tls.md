---
title: TLS: versleuteling, certificaten en handshake
group: TLS
basis: cursus
---
## In het kort
- **TLS** is de opvolger van SSL en zit achter `https://`. Het geeft **vertrouwelijkheid**, **integriteit** en **authenticatie**.
- **Asymmetrisch** (traag, sleutelpaar) dient in de handshake: identiteit bewijzen en een geheim afspreken. **Symmetrisch** (snel, één sleutel) versleutelt de data.
- Een **certificaat** koppelt een domeinnaam aan een publieke sleutel. Een **CA** zet er haar handtekening op.
- De browser volgt de **chain of trust**: website, intermediate, root in de trust store.
- TLS 1.3 is sneller (1 round trip) en veiliger dan TLS 1.2 (2 round trips).

## Plaats van TLS
TLS zit tussen de transportlaag (TCP) en de applicatielaag (HTTP). Wat de lagere lagen toevoegen, blijft dus zichtbaar:

| Informatie bij HTTPS | Zichtbaar voor een afluisteraar? |
|---|---|
| IP-adressen en poorten | ja |
| Domeinnaam | meestal ja, via SNI (en via gewone DNS) |
| Path, query, headers, cookies | nee |
| Inhoud van de pagina | nee |

## Symmetrisch en asymmetrisch
| | Symmetrisch | Asymmetrisch |
|---|---|---|
| Sleutels | één gedeelde geheime sleutel | publieke + private sleutel |
| Snelheid | zeer snel | traag |
| Probleem | hoe krijg je de sleutel veilig bij de ander? | te traag voor veel data |
| Voorbeelden | AES, ChaCha20 | RSA, ECC, Diffie-Hellman, ECDSA |
| Verouderd | DES, 3DES, RC4 | |

Met een sleutelpaar kan je twee dingen doen:

| Doel | Welke sleutel eerst? | Dan |
|---|---|---|
| **Geheimhouden** voor Y | publieke sleutel van **Y** | alleen Y opent met zijn private sleutel |
| **Bewijzen** dat X het stuurde | private sleutel van **X** | iedereen controleert met de publieke sleutel van X |

## Hashfuncties
Een hash is een vingerafdruk van vaste lengte. Vier eigenschappen:
- **Vaste lengte**: SHA-256 geeft altijd 256 bits, dus 64 hextekens.
- **Deterministisch**: zelfde invoer, zelfde hash.
- **Eenrichting**: niet terug te rekenen.
- **Lawine-effect**: één teken anders geeft een totaal andere hash.

```text
Netwerken -> a4ff55b344d7b7460e14449fab5107b4...
netwerken -> 15c8c040e1866dc0d30a6e3c791a4ca8...
```
SHA-256 en SHA-512 zijn standaard, MD5 en SHA-1 zijn gebroken. Voor **wachtwoorden** gebruik je bewust trage functies: Argon2, bcrypt of scrypt. Een snelle hash laat een aanvaller miljarden pogingen per seconde doen. Korte, bekende woorden vind je bovendien in een opzoektabel. De hash is dan niet teruggerekend, maar vooraf berekend.

**HMAC** is een hash met een geheime sleutel. Daarmee controleer je ook van wie het bericht komt.

**Digitale handtekening** = hash van de data, versleuteld met je **private** sleutel. De ontvanger berekent zelf de hash, opent de handtekening met de publieke sleutel en vergelijkt. Waarom een hash? Asymmetrisch werken op een groot bestand is te traag.

## Certificaten en de keten
Een certificaat (X.509) bevat: domeinnaam, eigenaar, geldigheid (van/tot), **publieke sleutel**, serienummer, uitgevende CA en de handtekening van die CA. De private sleutel zit er **nooit** in.

Browsers controleren de naam in **Subject Alternative Name (SAN)**. Alleen op de Common Name (CN) vertrouwen is verouderd.

```mermaid
flowchart TD
R[Root CA, self-signed, staat in de trust store] -->|ondertekent| I[Intermediate CA]
I -->|ondertekent| L[Leaf-certificaat van www.example.com]
```
De browser controleert van onder naar boven:
1. Wie gaf het leaf-certificaat uit? Controleer de handtekening met de publieke sleutel van de intermediate.
2. Wie ondertekende de intermediate? Controleer met de publieke sleutel van de root.
3. Staat die root in de **trust store**? Dan is de keten vertrouwd.
4. Klopt de naam en is de datum geldig?

De root blijft offline en zwaar beveiligd. Dagelijks werk doet de intermediate. De server moet **leaf én intermediate** meesturen. De root heeft de browser al.

**Een certificaat aanvragen**: maak een private sleutel en een **CSR** (Certificate Signing Request: publieke sleutel + identiteit, ondertekend met je private sleutel). De CA controleert of je het domein beheert, met een token op je site of een tijdelijk DNS-record, en geeft het certificaat terug. **ACME** automatiseert dit, bv. met certbot en Let's Encrypt.

**Self-signed**: ondertekend door de maker zelf, dus Issuer = Subject. Het versleutelt even goed, maar niemand bevestigt de identiteit. Prima voor lokale ontwikkeling, niet voor een publieke site. Een bedrijf kan ook een **interne PKI** maken: een eigen root-CA waarvan het certificaat op elk toestel in de trust store gezet wordt.

## De handshake
Eerst altijd de TCP three-way handshake: SYN, SYN-ACK, ACK.

### TLS 1.2
```mermaid
sequenceDiagram
participant C as Client
participant S as Server
C->>S: ClientHello met versies, cipher suites, client random
S-->>C: ServerHello met keuze en server random
S-->>C: Certificate
S-->>C: ServerHelloDone
Note over C: controleert certificaat
C->>S: ClientKeyExchange
Note over C,S: beide berekenen het master secret
C->>S: ChangeCipherSpec, Finished
S-->>C: ChangeCipherSpec, Finished
```
- De twee **randoms** zorgen dat elke sessie andere sleutels heeft.
- **ChangeCipherSpec**: "vanaf nu stuur ik versleuteld."
- **Finished**: controle dat niemand aan de handshake knoeide.
- Optioneel vraagt de server met `CertificateRequest` ook een certificaat van de client.

`ClientKeyExchange` staat niet als aparte stap op de slides. Daar heet het samen "gemeenschappelijk geheim berekenen".

### TLS 1.3
```mermaid
sequenceDiagram
participant C as Client
participant S as Server
C->>S: ClientHello + key share
S-->>C: ServerHello + key share, dan versleuteld Certificate, CertificateVerify, Finished
Note over C: controleert certificaat, handtekening en Finished
C->>S: Finished + eerste applicatiedata
```
- De client **gokt** welke sleuteluitwisseling de server wil en stuurt zijn key share meteen mee. Dat spaart een round trip.
- Na de ServerHello is de rest van de handshake al versleuteld, ook het certificaat.
- **CertificateVerify**: de server ondertekent de handshake met zijn private sleutel. Zo bewijst hij dat het certificaat van hem is.
- Onveilige opties zijn weg: RSA-sleuteluitwisseling, RC4, SHA-1, MD5 en compressie.

### SNI
Bij virtual hosting staat de gevraagde site in de `Host`-header, maar die is versleuteld. De server moet het juiste certificaat al vroeger kiezen. Daarom stuurt de client de naam leesbaar mee in de ClientHello: **Server Name Indication**. In Wireshark vind je die met `tls.handshake.type == 1`, onder `server_name`.

## HTTPS in nginx
```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout server.key -out server.crt \
  -subj "/CN=nw2.kdg.be" \
  -addext "subjectAltName=DNS:nw2.kdg.be,IP:127.0.0.1"
openssl x509 -in server.crt -noout -text
```
`-x509` maakt meteen een certificaat in plaats van een CSR, `-nodes` zet geen wachtwoord op de sleutel, `-newkey rsa:2048` maakt een nieuw sleutelpaar.

```nginx
server {
    listen 443 ssl;
    server_name nw2.kdg.be;
    ssl_certificate     /etc/nginx/ssl/server.crt;
    ssl_certificate_key /etc/nginx/ssl/server.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    location / {
        root /usr/share/nginx/html;
    }
}
server {
    listen 80;
    server_name nw2.kdg.be;
    return 301 https://$host$request_uri;
}
```
Het tweede blok stuurt alle HTTP door naar HTTPS. Bij een echt certificaat bevat `ssl_certificate` de volledige keten: eerst de leaf, dan de intermediate.

`curl -k` slaat de controle van het certificaat over. Handig bij een test, gevaarlijk in het echt: je weet niet meer met wie je praat.

## Zo pak je het aan
**Een certificaatfout onderzoeken.** Deze meldingen komen uit een eigen test met `openssl verify`:

| Melding | Oorzaak | Oplossing |
|---|---|---|
| `self-signed certificate` | geen CA in de keten | certificaat van een CA, of de eigen root vertrouwen |
| `unable to get local issuer certificate` | intermediate ontbreekt of root onbekend | volledige keten instellen in nginx |
| `certificate has expired` | datum voorbij (of klok fout) | vernieuwen, automatiseren met ACME |
| `hostname mismatch` | naam staat niet in de SAN | certificaat met de juiste SAN |

Stappen: (1) lees Issuer en Subject, (2) lees Not Before en Not After, (3) zoek de naam in de SAN, (4) kijk of de intermediate meegestuurd wordt.

Voorbeeld: een site werkt in de browser, maar een script meldt `unable to get local issuer certificate`. De datum en de naam kloppen. De server stuurt alleen het leaf-certificaat. De browser kan de intermediate soms zelf vinden of kent hem nog; het script niet. Oplossing: `fullchain.pem` instellen in plaats van alleen het leaf-certificaat.

## Valkuilen
- **Publiek en private omwisselen**: geheimhouden doe je met de publieke sleutel van de ontvanger, ondertekenen met je eigen private sleutel.
- Denken dat de data met RSA versleuteld wordt. De data gaat symmetrisch.
- Self-signed "onversleuteld" noemen.
- Denken dat een hangslotje betekent dat de site eerlijk is. Het zegt alleen dat je met dat domein praat.
- Denken dat HTTPS de domeinnaam verbergt.
- Hashen en versleutelen verwarren: een hash kan niet terug.

## Onthoud
- Vertrouwelijkheid, integriteit, authenticatie.
- Handshake asymmetrisch, data symmetrisch.
- Handtekening = hash + private sleutel.
- Leaf, intermediate, root in de trust store. Server stuurt leaf + intermediate.
- 1.2 is 2 round trips, 1.3 is 1 round trip.
- SNI = domeinnaam leesbaar in de ClientHello.
