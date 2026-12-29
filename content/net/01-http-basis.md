---
title: HTTP: request, response en methods
group: HTTP
basis: cursus
---
## In het kort
- HTTP zit in de **applicatielaag** en werkt **client-server**: de client stuurt een **request**, de server antwoordt met een **response**.
- Een bericht bestaat uit een eerste regel, **headers**, een lege regel en eventueel een **body**.
- De **method** zegt wat je wil doen, de **statuscode** zegt hoe het afliep.
- HTTP is **stateless**: elke request staat op zichzelf.
- Elke nieuwe HTTP-versie loste het grootste probleem van de vorige op. Methods, headers en statuscodes bleven dezelfde.

## Wat gebeurt er als je een URL opent?
```mermaid
sequenceDiagram
participant C as Client
participant D as DNS-resolver
participant S as Webserver
C->>D: Welk IP-adres heeft www.example.com?
D-->>C: 203.0.113.10
C->>S: TCP-handshake op poort 443
C->>S: TLS-handshake bij https
C->>S: GET /index.html
S-->>C: 200 OK met de HTML
```
Onthoud de volgorde: **DNS, TCP, TLS, HTTP**. Zie je een statuscode, dan werkten de vorige stappen al. Standaardpoorten: 80 voor `http`, 443 voor `https`.

## Een URL ontleden
```text
https://api.example.com:8443/v1/users?page=2#results
scheme  host            poort path     query  fragment
```
Het **fragment** blijft in de browser. De server ziet alleen path en query, en de host in een header.

Een **URI** identificeert een resource. Een **URL** is een URI die ook zegt waar en hoe je ze ophaalt. Een **URN** is een URI met alleen een unieke naam, zoals `urn:isbn:9780134685991`.

Tekens die niet mogen of een speciale betekenis hebben, codeer je per UTF-8-byte als `%` + hex: spatie `%20`, `&` `%26`, `é` `%C3%A9`. Zonder codering leest de server bij `?q=R&D` twee parameters. Voor domeinnamen bestaat **punycode**: münchen.de wordt `xn--mnchen-3ya.de`.

## Anatomie van de berichten
```http
POST /customers HTTP/1.1
Host: api.webshop.com
Content-Type: application/json

{"name": "John Doe"}
```
- **Request line**: method, path en versie.
- **Headers**: `Naam: waarde`, één per regel. De naam is niet hoofdlettergevoelig.
- **Lege regel**: hier stoppen de headers.
- **Body**: de data. Een GET heeft er meestal geen.

```http
HTTP/1.1 201 Created
Location: /customers/42
```
De response begint met een **status line**: versie, statuscode en een korte tekst.

**Virtual hosting**: één server met één IP-adres kan veel websites aanbieden. Alleen de `Host`-header zegt welke je bedoelt. Daarom is hij verplicht sinds HTTP/1.1.

## Methods
| Method | Doel | Safe | Idempotent |
|---|---|---|---|
| GET | ophalen | ja | ja |
| HEAD | zoals GET, alleen headers | ja | ja |
| POST | nieuwe resource maken of actie starten | nee | **nee** |
| PUT | maken of **volledig** vervangen | nee | ja |
| DELETE | verwijderen | nee | ja |
| PATCH | gedeeltelijk aanpassen | nee | niet gegarandeerd |

- **Safe**: verandert niets op de server.
- **Idempotent**: herhalen geeft dezelfde toestand als één keer uitvoeren. "Volume op 20%" is idempotent, "volume 10% hoger" niet.

Idempotent gaat over de toestand, niet over het antwoord. De eerste DELETE geeft bv. 204 en de tweede 404, maar de resource is in beide gevallen weg.

**Waarom telt dat?** Valt het netwerk weg, dan weet je niet of je request uitgevoerd is. Een PUT stuur je gewoon opnieuw. Een POST die geld afhaalt, kan dan twee keer betalen.

POST stuur je naar de **collectie** (`/customers`): de server kiest het ID. PUT stuur je naar de **resource** (`/customers/42`) met de volledige nieuwe versie. Velden die je weglaat, verdwijnen.

## Statuscodes
| Klasse | Betekenis |
|---|---|
| 1xx | ontvangen, gaat verder |
| 2xx | gelukt |
| 3xx | nog een stap nodig (andere URL of eigen cache) |
| 4xx | fout die de client kan oplossen |
| 5xx | fout bij de server |

| Code | Naam | Wanneer |
|---|---|---|
| 200 / 201 / 204 | OK / Created / No Content | gelukt / gemaakt / gelukt zonder body |
| 301 / 302 / 303 | Moved Permanently / Found / See Other | definitief / tijdelijk / elders ophalen met GET |
| 304 | Not Modified | je kopie in de cache is nog goed |
| 400 | Bad Request | ongeldige syntax |
| 401 | Unauthorized | niet aangemeld: wie ben je? |
| 403 | Forbidden | gekend, maar geen rechten |
| 404 | Not Found | resource bestaat niet |
| 409 | Conflict | botst met de huidige toestand, bv. oude revisie |
| 500 | Internal Server Error | fout in de applicatie |
| 502 | Bad Gateway | proxy kreeg een ongeldig antwoord van de backend |
| 503 | Service Unavailable | tijdelijk overbelast of in onderhoud |
| 504 | Gateway Timeout | proxy wachtte te lang op de backend |

## HTTP-versies
| Versie | Wat is nieuw? | Probleem dat bleef |
|---|---|---|
| 0.9 (1991) | één regel GET, alleen HTML | geen metadata |
| 1.0 (1996) | headers, statuscodes, Content-Type | nieuwe TCP-verbinding per request |
| 1.1 (1997) | verbinding blijft open, `Host` verplicht | één request tegelijk per verbinding |
| 2 (2015) | multiplexing, binair, headercompressie | verloren TCP-pakket blokkeert alle streams |
| 3 (2022) | QUIC over **UDP**, TLS 1.3 ingebouwd | |

**Head-of-line blocking** betekent dat het eerste in de rij alles erachter ophoudt. Bij HTTP/1.1 is dat een trage response. HTTP/2 stuurt responses door elkaar over één verbinding (**multiplexing**), maar TCP levert alle bytes in volgorde af. Eén verloren pakket houdt dus alle streams tegen. **QUIC** regelt de betrouwbaarheid per stream, zodat alleen de getroffen stream wacht. Een QUIC-verbinding heeft ook een eigen connection ID en overleeft een wissel van wifi naar 4G.

## Zo pak je het aan
**Een uitwisseling lezen.**
1. Welke method en welk path?
2. Welke `Host`?
3. Welke klasse van statuscode? Zo weet je aan welke kant je zoekt.
4. Welke header hoort daarbij? `Location` bij 3xx, `WWW-Authenticate` bij 401.
5. Besluit in één zin.

Uitgewerkt met het voorbeeld hierboven: een POST naar `/customers` op `api.webshop.com`. 201 is 2xx, dus gelukt, en er is iets gemaakt. `Location` zegt waar. Besluit: klant 42 is aangemaakt en is op te halen met `GET /customers/42`.

## Valkuilen
- 401 (wie ben je?) en 403 (je mag niet) verwisselen.
- Bij 404 denken dat de server plat ligt. Hij antwoordde net.
- Bij 502 of 504 de proxy verdenken. Het probleem zit erachter.
- PUT gebruiken om één veld te wijzigen: de rest verdwijnt.
- Denken dat HTTP/3 over TCP loopt.
- Eén slide zegt 1977 bij HTTP/1.1. Dat is een tikfout voor 1997.

## Onthoud
- DNS, TCP, TLS, HTTP.
- Eerste regel, headers, lege regel, body.
- Idempotent: GET, HEAD, PUT, DELETE. Niet: POST.
- 2xx gelukt, 3xx elders, 4xx client, 5xx server.
- 1.1 open verbinding, 2 multiplexing, 3 QUIC over UDP.
