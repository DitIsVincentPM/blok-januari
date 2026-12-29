---
title: "ASP.NET MVC: pagina's en formulieren"
group: Web
basis: algemeen
---
## In het kort
- **Model**: de gegevens. **View**: een `.cshtml`-pagina. **Controller**: ontvangt het request, roept de manager aan en kiest de view.
- De URL `/Car/Details/1` roept `CarController.Details(1)` op.
- **Tag helpers** (`asp-for`, `asp-items`, `asp-validation-for`) koppelen HTML aan je view model.
- Een formulier heeft twee actions: een `[HttpGet]` die toont en een `[HttpPost]` die verwerkt.
- Vragen 6 en 7 van PracticeExam1 (samen 6 punten) gaan hierover.

De slides waren niet beschikbaar; de uitleg is algemene kennis, in de stijl van de startcode. De codepatronen zijn getest met .NET 10.

## Routing

```csharp
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");
```

| URL | Methode |
|---|---|
| `/` | `HomeController.Index()` |
| `/MaintenanceVisit/Add` | `MaintenanceVisitController.Add()` |
| `/Car/Details/3` | `CarController.Details(3)` |

De parameter moet `id` heten, want zo heet hij in het patroon. De view zoekt MVC zelf: `Views/Car/Details.cshtml`, dus map = controller, bestand = action.

## Een detailpagina

```csharp
public class GarageController : Controller
{
    private readonly IManager _manager;

    public GarageController(IManager manager)   // komt uit dependency injection
    {
        _manager = manager;
    }

    [HttpGet]
    public IActionResult Details(int id)
    {
        var garage = _manager.GetGarageById(id);
        if (garage == null)
        {
            return NotFound();       // 404
        }

        return View(garage);         // model meegeven
    }
}
```

```html
@model Part3.BL.Domain.Garage
@{
    ViewData["Title"] = "Garage";
}

<h2>@Model.Name</h2>
<p>Gemeente: @Model.City</p>
```

**Razor**: `@` schakelt van HTML naar C#.
- `@model` (kleine letter, bovenaan) legt het **type** vast. `@Model` is de **waarde**.
- Een uitdrukking met spaties of operatoren zet je tussen haakjes: `@(Model.EngineCapacityCc?.ToString() ?? "niet van toepassing")`.
- `@if (...) { }` en `@foreach (var x in Model.Items) { <li>@x.Name</li> }`.
- Razor zet tekst veilig om (HTML-encoding), dus invoer met `<script>` wordt niet uitgevoerd.

## View model
Een **view model** is een klasse die precies bevat wat één pagina nodig heeft. Voor een formulier is dat beter dan de domeinklasse: `MaintenanceVisit` heeft een `Car`-object, terwijl het formulier enkel een `CarId` opstuurt.

Voorbeeld: een reservatie toevoegen met een aantal personen en een gekozen zaal.

```csharp
public class NewReservationViewModel
{
    [Required]
    public DateTime? Date { get; set; }

    [Required]
    [Range(1, 200)]
    public int? AmountOfPeople { get; set; }

    [Required]
    public int? RoomId { get; set; }

    public IEnumerable<Room> Rooms { get; set; }   // enkel voor de keuzelijst
}
```

Waarom `int?` met `[Required]`? Een leeg formulier toont dan lege velden in plaats van `0` of `1/01/0001`, en een leeg veld geeft een duidelijke "required"-fout. Neem de `[Range]` uit het domein over, anders gooit de manager een `ValidationException` en krijgt de gebruiker een foutpagina.

## Formulier

```html
@model NewReservationViewModel

<form asp-action="Add" method="post">
    <div class="mb-3">
        <label asp-for="AmountOfPeople" class="form-label">Aantal personen</label>
        <input asp-for="AmountOfPeople" class="form-control" />
        <span asp-validation-for="AmountOfPeople" class="text-danger"></span>
    </div>
    <div class="mb-3">
        <label asp-for="RoomId" class="form-label">Zaal</label>
        <select asp-for="RoomId" class="form-select"
                asp-items="@(new SelectList(Model.Rooms, "Id", "Name"))"></select>
        <span asp-validation-for="RoomId" class="text-danger"></span>
    </div>
    <button type="submit">Toevoegen</button>
</form>
```

- `asp-for` maakt `id`, `name`, `type` en `value`. Tekst die je zelf in het label zet, blijft staan.
- `asp-items` maakt de `<option>`s. `SelectList(lijst, waarde, tekst)`: `Id` wordt verstuurd, `Name` wordt getoond.
- `asp-validation-for` toont de fout van dat veld.
- `<select>` heeft altijd een aparte sluittag nodig.

Tag helpers werken door `@addTagHelper *, Microsoft.AspNetCore.Mvc.TagHelpers` in `_ViewImports.cshtml`.

## Verwerken: model binding en ModelState

```csharp
[HttpGet]
public IActionResult Add()
{
    return View(new NewReservationViewModel { Rooms = _manager.GetRooms() });
}

[HttpPost]
public IActionResult Add(NewReservationViewModel viewModel)
{
    if (!ModelState.IsValid)
    {
        viewModel.Rooms = _manager.GetRooms();   // opnieuw vullen
        return View(viewModel);                  // ingevulde waarden blijven staan
    }

    _manager.AddReservation(viewModel.RoomId.Value, viewModel.Date.Value, viewModel.AmountOfPeople.Value);
    return RedirectToAction("Index", "Home");
}
```

Wat er gebeurt:
1. **Model binding** koppelt formuliervelden op naam aan properties: `RoomId=2` wordt `viewModel.RoomId`.
2. De attributen worden gecontroleerd. Fouten komen in **ModelState**.
3. Bij fouten toon je dezelfde view opnieuw. De keuzelijst zat niet in het formulier, dus `Rooms` is null en moet je opnieuw vullen.
4. Bij succes: redirect. Zo stuurt vernieuwen (F5) het formulier niet nog eens. Dit heet **Post/Redirect/Get**.

## Zo pak je het aan
1. Schrijf het view model: per veld een nullable property met de attributen, plus de lijsten.
2. GET-action: lijsten vullen, `View(viewModel)`.
3. View: `@model` aanpassen, `asp-for` op label, input en select, `asp-validation-for` op de span. De structuur niet wijzigen.
4. POST-action: `ModelState`, lijsten, manager, redirect.
5. Test: leeg verzenden, grenswaarde, geldig.

## Valkuilen
- Lijsten niet opnieuw vullen na een fout: `ArgumentNullException` in de view.
- `[HttpGet]` en `[HttpPost]` weglaten bij twee actions met dezelfde naam: MVC weet niet welke te kiezen en geeft een ambiguïteitsfout.
- `@model dynamic` laten staan: `asp-for` kan daar niet mee werken.
- `return View()` zonder model: `Model` is null.
- De manager een tweede keer aanroepen voor hetzelfde object. De tests tellen aanroepen.

## Onthoud
- GET toont, POST verwerkt.
- `ModelState.IsValid`, fout: lijsten + `View(viewModel)`, goed: `RedirectToAction`.
- `asp-for`, `asp-items`, `asp-validation-for`.
- Details: null is `NotFound()`.
