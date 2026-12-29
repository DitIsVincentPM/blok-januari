---
title: Cookies, sessies en authenticatie
group: HTTP
basis: cursus
---
## In het kort
- HTTP is stateless. Een **cookie** laat de client bij elke request een geheugensteun meesturen.
- De server geeft een cookie met `Set-Cookie` (response). De browser stuurt ze terug met `Cookie` (request).
- Een **sessie**: na de login krijg je een willekeurig token. De server onthoudt welk token bij wie hoort.
- Wie het token heeft, **is** de gebruiker. Daarom `Secure`, `HttpOnly` en `SameSite`.
- Authenticatie kan ook met de header `Authorization`: **Basic** (Base64, geen versleuteling) of **Bearer** (token).

## Hoe een sessie werkt
```mermaid
sequenceDiagram
participant B as Browser
participant S as Server
B->>S: POST /login met naam en wachtwoord
Note over S: controleert, maakt token, bewaart token bij alice
S-->>B: 303, Location /dashboard, Set-Cookie session=9f2c
B->>S: GET /dashboard met Cookie session=9f2c
Note over S: zoekt token op, vindt alice
S-->>B: 200 OK, dashboard van Alice
```
Het wachtwoord reist één keer, het token bij **elke** request. In de headers:

```http
Set-Cookie: session=9f2c; Path=/; SameSite=Lax; HttpOnly
```
```http
Cookie: session=9f2c
```
Let op het verschil: `Set-Cookie` bevat attributen, `Cookie` bevat alleen naam en waarde. Meerdere cookies zetten doe je met meerdere `Set-Cookie`-headers. Terugsturen gebeurt in één header: `Cookie: a=1; b=2`.

## Attributen
| Attribuut | Betekenis | Zonder |
|---|---|---|
| `Max-Age` / `Expires` | levensduur in seconden / einddatum | **sessiecookie**: weg als de browser sluit |
| `Domain` | ook naar subdomeinen sturen | alleen naar de host die ze zette |
| `Path` | alleen naar URL's onder dit pad | afgeleid van het pad dat ze zette |
| `Secure` | alleen via HTTPS | ook leesbaar via HTTP |
| `HttpOnly` | JavaScript kan ze niet lezen | leesbaar via `document.cookie` |
| `SameSite` | meesturen vanaf andere sites? | browsers zoals Chrome nemen `Lax` |

`SameSite=Strict`: nooit vanaf een andere site. `Lax`: alleen als je een link volgt. `None`: altijd, en dan is `Secure` verplicht.

Welke aanval houdt welk attribuut tegen?

| Aanval | Bescherming |
|---|---|
| Meelezen op een open wifi | `Secure` + HTTPS |
| Script op de pagina steelt de cookie (XSS) | `HttpOnly` |
| Andere site stuurt een request in jouw naam (CSRF) | `SameSite` |
| Gestolen token blijft bruikbaar | korte levensduur, uitloggen aan de serverkant |

Een goede sessiecookie:
```http
Set-Cookie: sessionid=8f3a9c; Max-Age=3600; Path=/; Secure; HttpOnly; SameSite=Lax
```

## Uitloggen
De server doet twee dingen: hij **verwijdert het token** uit zijn eigen lijst, en hij stuurt de cookie opnieuw met `Max-Age=0`, zodat de browser ze vergeet. Het eerste is het belangrijkste. Een dief heeft een eigen kopie van de cookie; alleen de server kan die waardeloos maken.

## Met curl
`-c jar.txt` bewaart cookies in een bestand, `-b jar.txt` stuurt ze mee.
```bash
curl -c jar.txt -d 'username=alice&password=wonderland' http://localhost:8000/login
curl -b jar.txt http://localhost:8000/dashboard
curl -H "Cookie: session=9f2c" http://localhost:8000/dashboard
```
Het laatste commando toont het gevaar: met alleen het token ben je Alice, zonder haar wachtwoord en vanaf elk toestel.

## Authenticatie met headers
```mermaid
sequenceDiagram
participant C as Client
participant S as Server
C->>S: GET /rapport
S-->>C: 401 met WWW-Authenticate Basic
C->>S: GET /rapport met Authorization Basic
S-->>C: 200 OK
```
- **Basic**: `gebruiker:wachtwoord` in Base64. `dXNlcjpwYXNzd29yZA==` is gewoon `user:password`. Base64 is een schrijfwijze, **geen versleuteling**. Gebruik Basic dus alleen over HTTPS.
- **Bearer**: `Authorization: Bearer <token>`. Een token dat je vooraf kreeg. Het kan beperkt zijn in tijd en rechten, en je kan het apart intrekken zonder je wachtwoord te wijzigen.

| Code | Betekenis |
|---|---|
| 401 + `WWW-Authenticate` | bewijs ontbreekt of is fout |
| 403 | bewijs is goed, rechten ontbreken |
| 407 + `Proxy-Authenticate` | zoals 401, maar voor een proxy |

## Tracking met third-party cookies
Een **first-party cookie** hoort bij het domein in je adresbalk. Een **third-party cookie** komt van een ander domein dat iets op de pagina laadt.

`nieuws.be` en `webshop.be` tonen allebei een advertentie van `ads.tracker.com`. Je browser stuurt telkens dezelfde cookie `id=u77` naar de tracker, samen met `Referer`. De tracker weet dus dat dezelfde persoon op beide sites was en bouwt een profiel op. Safari, Firefox en Brave blokkeren dit standaard, Chrome niet.

In de EU mag een site zonder toestemming alleen **strikt noodzakelijke** cookies plaatsen (login, winkelmandje). Voor analytics en advertenties is toestemming nodig.

## Zo pak je het aan
**"Ik ben ingelogd maar krijg 401."**
1. Kwam er een `Set-Cookie` in het antwoord op de login?
2. Stuurt de browser een `Cookie` mee in de volgende request?
3. Zo nee: controleer host, `Path`, `Secure` (HTTP?), `SameSite` en vervaldatum.
4. Zo ja: klopt de naam en de waarde? Kent de server het token nog?

Voorbeeld: login op `http://127.0.0.1:8000` lukt, maar `http://localhost:8000/dashboard` geeft 401. In de request staat geen `Cookie`. De cookie hoort bij de host `127.0.0.1`. `localhost` is voor de browser een andere host. Oplossing: overal dezelfde naam gebruiken.

## Valkuilen
- `Set-Cookie` en `Cookie` verwisselen.
- Denken dat `Secure` de cookie versleutelt. Het zorgt dat ze alleen via HTTPS reist.
- Denken dat `HttpOnly` betekent "alleen via HTTP". Het betekent: niet voor JavaScript.
- Een sessiecookie (geen vervaldatum) verwarren met een cookie die een sessie-ID bevat. Dat kan samengaan, maar hoeft niet.
- Base64 versleuteling noemen.

## Onthoud
- `Set-Cookie` = server geeft, `Cookie` = client toont.
- Token gestolen = sessie gestolen.
- `Secure` HTTPS, `HttpOnly` geen JavaScript, `SameSite` geen andere sites.
- Uitloggen = token op de server schrappen.
- 401 wie ben je, 403 je mag niet.
