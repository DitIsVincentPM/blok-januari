---
title: "Web API: REST, DTO's en HTTP-berichten"
group: Web
basis: algemeen
---
## In het kort
- Een **Web API** geeft gegevens terug (JSON), geen HTML.
- **REST**: de URL noemt het ding (`/api/garages`), de HTTP-methode zegt wat je doet (GET, POST, PUT, DELETE).
- De **statuscode** vertelt hoe het afliep.
- Je geeft een **DTO** terug, nooit de domeinklasse.
- Vragen 8 en 9 van PracticeExam1 (samen 4 punten) gaan hierover.

De slides waren niet beschikbaar. De statuscodes hieronder zijn gecontroleerd door de startcode van Part3 te draaien met een repository in het geheugen.

## REST en statuscodes

| Doel | Request | Succes | Fout |
|---|---|---|---|
| alle garages | `GET /api/garages` | 200, of 204 als er geen zijn | |
| één garage | `GET /api/garages/1` | 200 | 404 |
| garage maken | `POST /api/garages` | 201 + `Location` | 400 |
| garage wijzigen | `PUT /api/garages/1` | 204 | 400, 404 |
| garage verwijderen | `DELETE /api/garages/1` | 204 | 404 |

Zet geen werkwoord in de URL: `/api/garages/getAll` is geen REST.

| Code | Helper in de controller |
|---|---|
| 200 OK | `Ok(data)` |
| 201 Created | `CreatedAtAction(...)` |
| 204 No Content | `NoContent()` |
| 400 Bad Request | `BadRequest()` of automatisch |
| 404 Not Found | `NotFound()` |

De test bij vraag 8 verwacht bij een lege databank een "lege" response. In REST is 204 daar de gebruikelijke code voor.

## Een API-controller

```csharp
[ApiController]
[Route("api/[controller]")]
public class CarsController : ControllerBase
{
    private readonly IManager _manager;

    public CarsController(IManager manager)
    {
        _manager = manager;
    }

    [HttpGet]
    public IActionResult GetCars()
    {
        var cars = _manager.GetCars();
        if (!cars.Any())
        {
            return NoContent();
        }

        return Ok(cars.Select(car => new CarDto
        {
            Id = car.Id,
            LicensePlate = car.LicensePlate
        }));
    }
}
```

- `ControllerBase` is de controller zonder views.
- `[controller]` wordt de klassenaam zonder "Controller": `CarsController` wordt `api/Cars`. Hoofdletters maken in de URL niet uit.
- `[HttpGet("{id}")]` voegt een stuk toe aan de route: `api/cars/3`.
- `[ApiController]` valideert de body automatisch. Bij een fout krijgt de client 400 en wordt je methode **niet** uitgevoerd. `ModelState` controleren hoeft hier dus niet.
- JSON gebruikt camelCase: `LicensePlate` wordt `licensePlate`.

## Waarom een DTO?
Een **Data Transfer Object** bevat enkel wat de client nodig heeft.
- Geen overbodige of geheime gegevens.
- Geen cirkel: `Garage` heeft `MaintenanceVisits`, die weer een `Garage` hebben. De JSON-omzetter kan daarop vastlopen.
- Je domein kan wijzigen zonder dat de API verandert.

## Aanmaken met POST

```csharp
[HttpPost]
public IActionResult CreateGarage(CreateGarageDto dto)
{
    var garage = _manager.AddGarage(dto.Name, dto.City);

    return CreatedAtAction(nameof(GetGarage), new { id = garage.Id }, new GarageDto
    {
        Id = garage.Id, Name = garage.Name, City = garage.City
    });
}
```

`CreatedAtAction` geeft 201, zet de URL van de nieuwe garage in de header `Location` en stuurt de DTO mee. De invoer-DTO heeft geen `Id`: dat kiest de databank.

## .http-bestanden
Rider en Visual Studio voeren zulke berichten uit. De regels:

```http
### Wagen toevoegen: 201
POST http://localhost:5000/api/cars
Content-Type: application/json
Accept: application/json

{
  "licensePlate": "1-ABC-123"
}

### Alle wagens
GET http://localhost:5000/api/cars
Accept: application/json
```

- `###` scheidt berichten.
- Eerste regel: methode en volledige URL. Daaronder de headers.
- Dan een **lege regel**, dan pas de body.
- `Content-Type` = wat ik stuur. `Accept` = wat ik wil krijgen.
- Zonder `Content-Type: application/json` antwoordt de API met **415 Unsupported Media Type**.

## fetch vanuit JavaScript
PracticeExam1 vraagt dit niet. Deze basisvorm volstaat als je het toch nodig hebt:

```javascript
async function loadGarages() {
    const response = await fetch('/api/garages', { headers: { Accept: 'application/json' } });
    if (response.status === 204) return [];
    if (!response.ok) throw new Error('Status ' + response.status);
    return await response.json();
}

async function addGarage(name, city) {
    return await fetch('/api/garages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, city })
    });
}
```

`fetch` gooit geen fout bij 400 of 404. Controleer daarom `response.ok`. Bij 204 is er geen body, dus `response.json()` zou mislukken.

## Zo pak je het aan
Statuscodes van een methode bepalen, zoals in vraag 9:
1. Lees elke `return`: welke helper, dus welke code?
2. Staat er `[ApiController]` en heeft de DTO attributen? Dan is 400 mogelijk, ook al staat het niet in de methode.
3. Schrijf per code een bericht. Voor 400 breek je precies één regel, bv. een lege naam.
4. Voer uit en vergelijk.

## Valkuilen
- De domeinklasse teruggeven met `Ok(garages)`.
- Een lege lijst met 200 teruggeven waar "geen inhoud" verwacht wordt.
- 200 in plaats van 201 na aanmaken.
- Geen lege regel tussen headers en body.

## Onthoud
- GET 200/204/404, POST 201/400, PUT en DELETE 204/404.
- DTO via `Select(... => new Dto { ... })`.
- `[ApiController]` = automatische 400.
