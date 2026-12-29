---
title: Headers, curl, REST en proxies
group: HTTP
basis: cursus
---
## In het kort
- Headers zijn metadata: wie vraagt wat, wat zit er in de body, wat mag de cache doen.
- Met `curl` stuur en lees je requests zelf. `-v` toont alles, `-i` headers + body, `-I` alleen headers.
- Een redirect is een 3xx-code + `Location`. Een browser volgt vanzelf, curl alleen met `-L`.
- **REST** koppelt CRUD aan HTTP-methods: resources zijn zelfstandige naamwoorden in de URL.
- Een **proxy** is een tussenpersoon. Forward werkt voor de clients, reverse voor de servers, transparent onzichtbaar in het netwerk.

## Belangrijke headers
| Header | Richting | Betekenis |
|---|---|---|
| `Host` | request | voor welke website |
| `User-Agent` | request | welke software vraagt het |
| `Accept`, `Accept-Language` | request | gewenst formaat en taal |
| `Referer` | request | van welke pagina je komt |
| `Authorization` | request | bewijs van wie je bent |
| `Content-Type` | beide | formaat van de body (MIME type), bv. `application/json` |
| `Content-Length` | beide | aantal bytes van de body |
| `Location` | response | waar je naartoe moet |
| `Strict-Transport-Security` | response | gebruik voortaan altijd HTTPS |

Onbekende headers worden **genegeerd**. Zo kan elke applicatie eigen headers toevoegen zonder oude software te breken. Vroeger begonnen die met `X-`; dat wordt sinds 2012 afgeraden.

## curl
| Optie | Doet |
|---|---|
| `-v` | alles tonen: regels met `>` stuur jij, regels met `<` komen van de server |
| `-i` | response headers + body |
| `-I` | HEAD-request: alleen headers |
| `-H "Naam: waarde"` | header meesturen |
| `-d "data"` | body sturen, wordt vanzelf POST; `-d "@bestand.json"` leest uit een bestand |
| `-X PUT` | andere method kiezen |
| `-L` | redirects volgen |
| `-o bestand` | opslaan in een bestand |
| `-u user:pw` | Basic authentication |

```bash
curl -i -H "Content-Type: application/json" -d "@student.json" https://api.example.com/students
```
Zonder die `-H` stuurt curl `Content-Type: application/x-www-form-urlencoded`. De server leest je JSON dan als formulierdata.

In Windows PowerShell is `curl` een alias voor een ander commando. Typ daar `curl.exe`.

## Redirects
```http
HTTP/1.1 301 Moved Permanently
Location: https://www.example.com/
```
301 is definitief, 302 tijdelijk, 303 betekent "haal het elders op met een GET". 307 en 308 zijn zoals 302 en 301, maar de method blijft gegarandeerd dezelfde.

## REST
REST zet CRUD-operaties om naar HTTP:

| CRUD | Method | Voorbeeld | Typische code |
|---|---|---|---|
| Create | POST | `POST /users` | 201 |
| Read | GET | `GET /users/1` | 200 |
| Update | PUT | `PUT /users/1` | 200 |
| Delete | DELETE | `DELETE /users/1` | 204 |

Een goede REST API:
- heeft **resources als URL's** met zelfstandige naamwoorden: `/users/1`, niet `/getUser?id=1`;
- gebruikt de methods volgens hun betekenis: een GET wijzigt niets;
- geeft passende statuscodes;
- kan dezelfde resource in verschillende **representaties** geven, bv. JSON of XML;
- is **stateless**: elke request bevat alles wat nodig is, ook de authenticatie.

De server mag dus gerust data bewaren. Stateless gaat over de sessie tussen requests, niet over de database.

**Conflicten vermijden.** Twee mensen lezen versie 1 van een document en slaan allebei op. Zonder controle verdwijnt de eerste wijziging. Een API kan daarom eisen dat je de revisie meestuurt die je gelezen hebt. Klopt die niet meer, dan krijg je `409 Conflict`. Dit heet optimistic concurrency control. Los het op door opnieuw te lezen, je wijziging te verwerken en opnieuw te sturen.

## Proxies
| | Forward | Reverse | Transparent |
|---|---|---|---|
| Staat bij | de clients | de servers | het netwerk (router, firewall) |
| Werkt voor | de clients | de servers | de netwerkbeheerder |
| Wie weet het? | de client (ingesteld) | de server, niet de client | meestal niemand |
| Taken | toegangscontrole, caching | load balancing, TLS offloading, routeren, caching | filteren, loggen |
| Voorbeeld | Squid | nginx, HAProxy, Cloudflare | firewall van een school |

```mermaid
flowchart LR
C[Client 81.82.3.4] --> P[Reverse proxy 10.0.0.5]
P --> A[Backend 1]
P --> B[Backend 2]
```
- **TLS offloading**: de proxy handelt HTTPS af en praat intern gewoon HTTP.
- **Load balancing**: requests verdelen, bv. om de beurt (round robin).
- **CDN**: reverse proxies met cache, verspreid over de wereld. De gebruiker praat met de dichtstbijzijnde.
- **X-Forwarded-For**: de backend ziet als bron-IP alleen de proxy. De proxy zet daarom het IP-adres van de client in deze header. Een client kan hem zelf ook invullen, dus vertrouw hem alleen als hij van je eigen proxy komt.

```nginx
server {
    listen 443 ssl;
    server_name example.com;
    ssl_certificate     /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```
Lees dit zo: nginx ontvangt HTTPS voor `example.com` en stuurt elk path door naar de applicatie op poort 8080. Hij geeft de oorspronkelijke host en het IP-adres van de client mee.

## Zo pak je het aan
**Een REST API ontwerpen of verbeteren.**
1. Zoek de zelfstandige naamwoorden: dat zijn de resources.
2. Maak een collectie (`/orders`) en een item (`/orders/7`).
3. Kies per actie de method: lezen GET, maken POST, vervangen PUT, verwijderen DELETE.
4. Kies de statuscode bij succes en bij fouten.

Voorbeeld: een kaartspel-API trekt kaarten met `GET /deck/abc/draw?count=2`. Dat is fout: twee keer dezelfde GET geeft andere kaarten, dus GET wijzigt de toestand. Beter:

| Actie | REST |
|---|---|
| Nieuw deck | `POST /decks` |
| Twee kaarten trekken | `POST /decks/abc/draws` met `{"count": 2}` |
| Deck bekijken | `GET /decks/abc` |

## Valkuilen
- `-i` en `-I` verwisselen: `-I` stuurt een HEAD.
- `curl -X HEAD` gebruiken: curl wacht dan op een body die nooit komt.
- `Content-Type` vergeten bij JSON.
- X-Forwarded-For bevat het **IP-adres van de client**, niet de hostnaam. Eén slide zegt "hostname"; de latere slides leggen het juist uit.
- Forward en reverse verwisselen. Vraag altijd: voor wie werkt hij?

## Onthoud
- 3xx + `Location` = redirect. curl volgt met `-L`.
- REST: naamwoorden in de URL, werkwoord is de method.
- 409 = botst met de huidige toestand, opnieuw lezen.
- Forward = clients, reverse = servers, transparent = netwerk.
