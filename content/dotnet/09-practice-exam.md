---
title: PracticeExam1 aanpakken
group: Examen
basis: oefeningen
---
## In het kort
- Eén solution met drie losse applicaties: 3 + 7 + 10 = 20 punten, negen vragen, 120 minuten.
- Je vult bestaande code aan. De startcode toont de stijl die ze verwachten: volg die.
- **Code die niet compileert, wordt niet nagekeken.** Bouw na elke vraag.
- Geslaagde tests garanderen niet alle punten: de afspraken uit de cursus tellen ook mee.

Maak het examen eerst zelf en lees de oplossingen daarna. Dit zijn eigen uitwerkingen, geen officiële modeloplossingen. Vraag 2 tot 8 zijn uitgevoerd in de echte examensolution met .NET 10: alle tests van Part2 en Part3 slagen, en de console geeft voor vraag 3 en 4 de verwachte uitvoer. Vraag 9 is uitgevoerd met een repository in het geheugen.

## Vooraf, met internet
De projecten gebruiken NuGet-packages. Op het examen heb je geen netwerk. Open `PracticeExam1.sln` thuis minstens één keer, laat de packages binnenhalen, bouw alles en start Part2 en Part3. Zet daarna je wifi uit en bouw opnieuw. Lukt dat, dan staan de packages van dit oefenexamen op je laptop.

## Tijdverdeling

| Wat | Punten | Minuten |
|---|---|---|
| Alles lezen, bouwen, tests één keer draaien | | 5 |
| Vraag 1: N-Layer-fouten | 3 | 12 |
| Vraag 2: relatie een-op-een | 2 | 12 |
| Vraag 3: `Include` | 2 | 10 |
| Vraag 4: optionele filters | 2 | 12 |
| Vraag 5: `IValidatableObject` | 1 | 5 |
| Vraag 6: formulier | 4 | 25 |
| Vraag 7: detailpagina | 2 | 8 |
| Vraag 8: GET-endpoint | 2 | 8 |
| Vraag 9: `.http`-berichten | 2 | 8 |
| Reserve, alles bouwen, nalezen | | 15 |

Volgorde: begin met vraag 7, 8 en 9 als web je beter ligt; de delen staan los van elkaar. Binnen Part2 komt vraag 2 **eerst**, want een foute relatie laat alle tests van Part2 falen. Zit je vast, zet je code terug naar iets wat compileert en ga door.

## Vraag 1: drie N-Layer-fouten
Techniek: loop Domain, DAL, BL en UI af en vergelijk met Part2 en Part3, die de afspraken wel volgen.

**1. `Console.WriteLine` in `Manager.AddBike`.** Uitvoer hoort in de UI. Verwijder de regel in de BL en toon de melding in `ConsoleUi.HandleNewBike`:

```csharp
var bike = _manager.AddBike(frameNumber, type, dailyPriceEuros, rentalStationId);
Console.WriteLine($"Fiets {bike.FrameNumber} toegevoegd met id {bike.Id}.");
```

**2. `ToString` met schermtekst in `Bike`.** "euro per dag" is presentatie en hoort niet in het domein. Verwijder de override en maak in `Part1/UI-CA` een extension method, zoals in Part2:

```csharp
using Part1.BL.Domain;

namespace Part1.UI.CA;

public static class StringInfoExtensions
{
    public static string StringInfo(this Bike bike)
    {
        return $"{bike.FrameNumber}: {bike.Type}, {bike.DailyPriceEuros} euro per dag";
    }
}
```

In `ShowBikes`: `Console.WriteLine(bike.StringInfo());`. Vergeet je dat, dan print de console enkel de klassenaam.

**3. `AddBike` in de repository.** De DAL gebruikt `Read` en `Create`. Hernoem in `IRepository`, `Repository` en de aanroep in `Manager` naar `CreateBike`. In de manager blijft het `AddBike`.

De drie fouten zijn hier afgeleid door te vergelijken met de andere delen; het document zelf geeft geen oplossing.

## Vraag 2: Shop 1 -- 0..1 DeliveryVan
Een bestelwagen hoort bij precies één winkel, een winkel heeft er nul of één. `DeliveryVan` is dus afhankelijk en krijgt de FK.

```csharp
// Shop
public DeliveryVan DeliveryVan { get; set; }

// DeliveryVan
[Required]
public Shop Shop { get; set; }
```

```csharp
// Part2DbContext.OnModelCreating
modelBuilder.Entity<Shop>()
    .HasOne(shop => shop.DeliveryVan)
    .WithOne(deliveryVan => deliveryVan.Shop)
    .HasForeignKey<DeliveryVan>("ShopId")
    .IsRequired();
```

```csharp
// DataSeeder, op de plaats van de TODO
van1.Shop = southShop;
van2.Shop = northShop;
van3.Shop = villageShop;
```

Let op: `van3` hoort bij de Dorpswinkel (`villageShop`), niet bij de derde winkel in de code.

## Vraag 3: voorraadoverzicht
"Zonder bijkomende databankbevragingen" = eager loading. Nieuwe methodes in vier bestanden plus de UI.

```csharp
// IRepository
IEnumerable<Shop> ReadShopsWithStock();

// Repository (bovenaan: using Microsoft.EntityFrameworkCore;)
public IEnumerable<Shop> ReadShopsWithStock()
{
    return _context.Shops
        .Include(shop => shop.StockItems)
            .ThenInclude(stockItem => stockItem.Product)
        .ToList();
}

// IManager
IEnumerable<Shop> GetShopsWithStock();

// Manager
public IEnumerable<Shop> GetShopsWithStock()
{
    return _repository.ReadShopsWithStock();
}

// ConsoleUi.ShowStockOverview
foreach (var shop in _manager.GetShopsWithStock())
{
    Console.WriteLine(shop.StringInfo());
}
```

`StringInfo` toont de voorraadlijnen al, dus geen tweede lus. Vergeet je `ThenInclude`, dan kan er "onbekend product" staan. Een lege tabel geeft via `ToList()` vanzelf een lege lijst.

## Vraag 4: winkels zoeken
Sleutelwoorden: optioneel, exacte overeenkomst, "dat uur zelf telt mee" (`>=`).

```csharp
// Repository
public IEnumerable<Shop> ReadShopsBy(string city, int? minimumClosingHour)
{
    IQueryable<Shop> query = _context.Shops;

    if (!string.IsNullOrEmpty(city))
    {
        query = query.Where(shop => shop.City == city);
    }

    if (minimumClosingHour.HasValue)
    {
        query = query.Where(shop => shop.ClosingHour >= minimumClosingHour.Value);
    }

    return query.ToList();
}
```

De manager krijgt `GetShopsBy` met dezelfde parameters en geeft door. In de UI zet je de tekst om:

```csharp
int? closingHour = null;
if (!string.IsNullOrWhiteSpace(closingHourText))
{
    if (!int.TryParse(closingHourText, out var hour))
    {
        Console.WriteLine("Geef een geheel getal als uur.");
        return;
    }

    closingHour = hour;
}

foreach (var shop in _manager.GetShopsBy(city, closingHour))
{
    Console.WriteLine(shop.StringInfo());
}
```

Test met de vier voorbeelden uit de opgave. Doe dat meteen na het opstarten: open je eerst het voorraadoverzicht, dan toont zoeken ook de voorraad, omdat de context die al geladen heeft. Er is geen testklasse voor vragen 3 en 4.

## Vraag 5: openingsuren
Twee properties in één regel, dus `IValidatableObject` op `Shop`. De manager valideert al.

```csharp
public class Shop : IValidatableObject
{
    // ... bestaande properties

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (ClosingHour <= OpeningHour)
        {
            yield return new ValidationResult(
                "Het sluitingsuur moet later zijn dan het openingsuur.",
                [nameof(OpeningHour), nameof(ClosingHour)]);
        }
    }
}
```

12 tot 12 moet ook geweigerd worden: er is een test voor.

## Vraag 6: formulier
Maak `Models/NewMaintenanceVisitViewModel.cs`:

```csharp
public class NewMaintenanceVisitViewModel
{
    [Required]
    public DateTime? Date { get; set; }

    [Required]
    [Range(0, 1000000)]
    public int? MileageKm { get; set; }

    [Required]
    public int? CarId { get; set; }

    [Required]
    public int? GarageId { get; set; }

    public IEnumerable<Car> Cars { get; set; }
    public IEnumerable<Garage> Garages { get; set; }
}
```

De controller:

```csharp
[HttpGet]
public IActionResult Add()
{
    var viewModel = new NewMaintenanceVisitViewModel();
    FillLists(viewModel);
    return View(viewModel);
}

[HttpPost]
public IActionResult Add(NewMaintenanceVisitViewModel viewModel)
{
    if (!ModelState.IsValid)
    {
        FillLists(viewModel);
        return View(viewModel);
    }

    _manager.AddMaintenanceVisit(viewModel.CarId.Value, viewModel.GarageId.Value,
        viewModel.Date.Value, viewModel.MileageKm.Value);
    return RedirectToAction("Index", "Home");
}

private void FillLists(NewMaintenanceVisitViewModel viewModel)
{
    viewModel.Cars = _manager.GetCars();
    viewModel.Garages = _manager.GetGarages();
}
```

In de view vervang je `@model dynamic` door `@model NewMaintenanceVisitViewModel` en vul je enkel attributen aan. Datum en wagen als voorbeeld; kilometerstand en garage gaan net zo:

```html
<div class="mb-3">
    <label asp-for="Date" class="form-label">Datum</label>
    <input asp-for="Date" class="form-control" />
    <span asp-validation-for="Date" class="text-danger"></span>
</div>
<div class="mb-3">
    <label asp-for="CarId" class="form-label">Wagen</label>
    <select asp-for="CarId" class="form-select"
            asp-items="@(new SelectList(Model.Cars, "Id", "LicensePlate"))"></select>
    <span asp-validation-for="CarId" class="text-danger"></span>
</div>
```

Let op de volgorde bij `AddMaintenanceVisit`: `carId, garageId, date, mileageKm`. Wissel je wagen en garage om, dan compileert het gewoon.

## Vraag 7: detailpagina
```csharp
[HttpGet]
public IActionResult Details(int id)
{
    var car = _manager.GetCarById(id);
    if (car == null)
    {
        return NotFound();
    }

    return View(car);
}
```

Zet bovenaan de view `@model Part3.BL.Domain.Car` en vul elke `<li>` aan met `@Model.LicensePlate`, `@Model.Brand`, `@Model.Model` en `@Model.BuildYear`. De Tesla heeft geen cilinderinhoud; de screenshot toont "niet van toepassing":

```html
<li><span class="fw-bold">Cilinderinhoud:</span> @(Model.EngineCapacityCc?.ToString() ?? "niet van toepassing")</li>
```

## Vraag 8: alle garages
Het `.http`-bericht bestaat al, het endpoint niet. Voeg toe aan `GaragesController`:

```csharp
[HttpGet]
public IActionResult GetGarages()
{
    var garages = _manager.GetGarages();
    if (!garages.Any())
    {
        return NoContent();
    }

    return Ok(garages.Select(garage => new GarageDto
    {
        Id = garage.Id,
        Name = garage.Name,
        City = garage.City
    }));
}
```

De opgave toont "enkel de body van de succesresponse". Dat is een hint dat er nog een ander geval is: geen garages.

## Vraag 9: berichten voor CreateGarage
De methode geeft 201 via `CreatedAtAction`. Door `[ApiController]` en de attributen op `CreateGarageDto` is ook 400 mogelijk.

```http
### 201 Created
POST http://localhost:5000/api/garages
Content-Type: application/json
Accept: application/json

{
  "name": "Garage Noord",
  "city": "Antwerpen"
}

### 400 Bad Request: naam is verplicht
POST http://localhost:5000/api/garages
Content-Type: application/json
Accept: application/json

{
  "name": "",
  "city": "Antwerpen"
}
```

Een verkeerd `Content-Type` geeft nog 415. Die komt van het framework, niet van deze methode. Of de verbeteraar dat bericht verwacht, staat niet in de opgave; het toevoegen kost je een halve minuut:

```http
### 415 Unsupported Media Type
POST http://localhost:5000/api/garages
Content-Type: text/plain

Garage Noord
```

## Zo pak je het aan
Per vraag dezelfde cyclus:
1. Lees de vraag twee keer en onderstreep grenzen ("telt mee"), lege gevallen en "nieuwe methodes".
2. Zoek in dezelfde solution een voorbeeld van wat je moet maken en kopieer die stijl.
3. Schrijf van binnen naar buiten: domein, DAL, BL, UI.
4. Bouw. Draai de tests of de voorbeelden.
5. Lees je code nog één keer na op afspraken: naamgeving, juiste laag, DTO of view model.

## Valkuilen
- Bestaande methodes wijzigen waar "nieuwe methodes" gevraagd wordt.
- Testprojecten aanpassen, of de HTML-structuur van het formulier.
- Vertrouwen op groene tests bij vraag 1: die controleren enkel dat het toevoegen blijft werken.
- De applicatie nog laten draaien: bouwen kan dan mislukken omdat bestanden vergrendeld zijn.

## Onthoud
- 6 minuten per punt.
- Part2: eerst vraag 2.
- Compileert altijd.
- Tests groen is niet klaar: check de afspraken.
