---
title: Caching: Cache-Control en ETag
group: HTTP
basis: cursus
---
## In het kort
- De browser bewaart kopieën van bestanden. Dat is sneller, spaart verkeer en ontlast de server.
- Drie fasen: **bewaren**, **vers?**, **hervalideren**.
- `Cache-Control: max-age=N` zegt hoeveel seconden een kopie vers is. In die tijd gaat er **geen enkele request** weg.
- Is de kopie oud, dan vraagt de browser met `If-None-Match: <ETag>` of ze nog klopt. Antwoord: `304` (ja, geen body) of `200` (nee, nieuwe body).
- `no-cache` = bewaren mag, maar altijd eerst vragen. `no-store` = nooit bewaren.

## De drie fasen
```mermaid
flowchart TD
A[Resource nodig] --> B{Kopie in cache?}
B -- nee --> C[GET, server stuurt 200 + body]
B -- ja --> D{Jonger dan max-age?}
D -- ja --> E[Kopie gebruiken, geen request]
D -- nee --> F[GET met If-None-Match]
F --> G{ETag nog gelijk?}
G -- ja --> H[304, kopie gebruiken]
G -- nee --> I[200, nieuwe body bewaren]
```

## Cache-Control
| Directive | Betekenis |
|---|---|
| `max-age=3600` | 3600 seconden (1 uur) vers |
| `no-cache` | bewaren mag, maar voor elk gebruik hervalideren |
| `no-store` | nergens bewaren, bv. bankgegevens |
| `public` | ook gedeelde caches (proxy, CDN) mogen bewaren |
| `private` | alleen de browser van deze gebruiker mag bewaren |
| `must-revalidate` | is de kopie oud, dan nooit zonder controle gebruiken |
| `immutable` | verandert niet zolang ze vers is, ook bij herladen niet hervalideren |

Waarom `private`? Een pagina met "Welkom An" mag niet in een CDN terechtkomen. Anders krijgt Bob de pagina van An.

## Validators: ETag en Last-Modified
Een **ETag** is een code voor één versie van een resource, zoals een vingerafdruk. Dit is echte uitvoer van de labserver:

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Content-Length: 52
Cache-Control: no-cache
ETag: "0197e2f614131d59"
Last-Modified: Mon, 28 Dec 2026 15:19:42 GMT
```
Bij de volgende keer stuurt de browser een **conditionele request**:
```http
GET /revalidate HTTP/1.1
Host: localhost:8000
If-None-Match: "0197e2f614131d59"
```
```http
HTTP/1.1 304 Not Modified
ETag: "0197e2f614131d59"
```
Er is geen body: dat is de winst. Er is wel een request nodig.

Het oudere alternatief is een datum: `Last-Modified` in de response, `If-Modified-Since` in de request. ETag is beter:
1. Een datum werkt maar tot op de seconde. Twee wijzigingen in dezelfde seconde zie je niet.
2. Een bestand dat ongewijzigd opnieuw opgeslagen wordt, krijgt een nieuwe datum. De ETag kan gelijk blijven.

Stuurt de client beide, dan heeft `If-None-Match` voorrang.

## Een tijdlijn
`/logo.png` heeft `Cache-Control: max-age=60` en `ETag: "v1"`. Op t = 100 s zet de beheerder een nieuw logo online (`"v2"`).

| Tijd | Request? | Header in de request | Antwoord | Wat ziet de gebruiker? |
|---|---|---|---|---|
| 0 s | ja | geen | 200, `"v1"` | v1 |
| 30 s | **nee** | | uit cache | v1 |
| 70 s | ja | `If-None-Match: "v1"` | 304 | v1 |
| 110 s | **nee** | | uit cache | **v1, dus verouderd** |
| 140 s | ja | `If-None-Match: "v1"` | 200, `"v2"` | v2 |

Bij 70 s maakt de 304 de kopie opnieuw vers, tot 130 s. Daarom ziet de gebruiker op 110 s nog het oude logo, hoewel het nieuwe al online staat. Dat is de prijs van `max-age`.

## Welk beleid kies je?
| Situatie | Header |
|---|---|
| Bestand met versie in de naam (`app.3f9a2c.js`) | `public, max-age=31536000, immutable` |
| Nieuwspagina, 30 seconden oud mag | `max-age=30` |
| Moet altijd actueel zijn, maar bandbreedte sparen | `no-cache` + ETag |
| Persoonlijke pagina, telkens controleren | `private, no-cache` |
| Bankgegevens | `no-store` |

Een versie in de bestandsnaam lost het probleem van de tijdlijn op: een nieuwe versie heeft een nieuwe URL, dus de oude kopie wordt nooit meer gebruikt.

## Zo pak je het aan
**Een tijdlijn invullen.**
1. Lees de directive. `no-store`: altijd volledig downloaden. `no-cache`: altijd hervalideren.
2. Bij `max-age`: noteer tot wanneer de kopie vers is (moment van ontvangst + max-age).
3. Ligt het bezoek ervoor? Geen request.
4. Ligt het erna? Request met `If-None-Match`. Gelijk: 304. Anders: 200 met nieuwe ETag.
5. Begin na elke 200 **of 304** een nieuwe versheidsperiode.

Zelf testen met curl: curl heeft **geen cache**, dus jij speelt de browser.
```bash
curl -i http://localhost:8000/revalidate
curl -i -H 'If-None-Match: "0197e2f614131d59"' http://localhost:8000/revalidate
```

## Valkuilen
- `no-cache` lezen als "niet cachen". Dat is `no-store`.
- Denken dat een verse kopie een 304 geeft. Een verse kopie geeft **geen request**.
- `max-age` in minuten rekenen. Het zijn seconden.
- Vergeten dat een 304 de kopie opnieuw vers maakt.
- De aanhalingstekens horen bij de ETag.
- Verwachten dat curl zelf iets cachet.

## Onthoud
- Bewaren, vers?, hervalideren.
- Vers = geen request. Oud = `If-None-Match`, dan 304 of 200.
- `no-cache` = altijd vragen, `no-store` = nooit bewaren.
- `private` = alleen browser, `public` = ook CDN.
