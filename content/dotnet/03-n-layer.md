---
title: N-Layer: lagen, afspraken en fouten opsporen
group: Architectuur
basis: oefeningen
---
## In het kort
- De applicatie bestaat uit projecten: **UI** (console `UI-CA` of web `UI-MVC`), **BL** (business logic), **DAL** (data access) en **Domain**.
- De UI spreekt de BL aan via `IManager`, de BL spreekt de DAL aan via `IRepository`.
- Elke laag heeft één taak. Vraag 1 van PracticeExam1 (3 punten) laat je drie plaatsen zoeken waar dat niet klopt.

De theorieslides waren niet beschikbaar. De afspraken hieronder zijn afgeleid uit de startcode van PracticeExam1 en van Prak EF-Basics.

## De lagen

```mermaid
flowchart TD
  UI["UI-CA of UI-MVC: ConsoleUi, controllers, views"] --> BL["BL: IManager, Manager"]
  BL --> DAL["DAL: IRepository, EF/Repository, EF/DbContext"]
  UI --> DOM["Domain: entiteiten"]
  BL --> DOM
  DAL --> DOM
```

| Laag | Wel | Niet |
|---|---|---|
| UI | invoer vragen, uitvoer tonen, exceptions omzetten naar meldingen | domeinregels, EF-queries |
| BL | object maken, valideren, repository aanroepen | `Console`, HTML, `DbContext` |
| DAL | lezen en schrijven in de databank | regels, uitvoer |
| Domain | entiteiten, validatieregels | tekst voor het scherm, databankcode |

Een pijl is een **projectreferentie** in het `.csproj`. Domain verwijst naar niemand. De DAL kent de BL niet.

```xml
<ItemGroup>
  <ProjectReference Include="..\DAL\DAL.csproj" />
  <ProjectReference Include="..\Domain\Domain.csproj" />
</ItemGroup>
```

Let op de namespaces: het project heet `Domain`, maar de namespace is `Part1.BL.Domain`.

## Waarom interfaces?
`Manager` kent alleen `IRepository`. Of daar een `MemoryRepository` of een EF-`Repository` achter zit, maakt niet uit. In Prak EF-Basics vervang je zo het geheugen door een databank zonder de BL aan te raken.

```csharp
public class Manager : IManager
{
    private readonly IRepository _repository;

    public Manager(IRepository repository)   // dependency injection via de constructor
    {
        _repository = repository;
    }
}
```

Enkel `Program.cs` kiest de concrete klassen en knoopt alles aan elkaar:

```csharp
var repository = new Repository(context);
var manager = new Manager(repository);
var consoleUi = new ConsoleUi(manager);
consoleUi.Run();
```

`Program.cs` in de UI gebruikt dus wel `Part1.DAL.EF`. Dat is in alle drie de delen van het examen zo en is geen fout.

## Naamgeving per laag

| Actie | BL (`IManager`) | DAL (`IRepository`) |
|---|---|---|
| lezen | `GetBikes`, `GetCarById` | `ReadBikes`, `ReadCarById` |
| maken | `AddBike` | `CreateBike` |
| wijzigen | `ChangeBike` | `UpdateBike` |
| verwijderen | `RemoveBike` | `DeleteBike` |

De rijen lezen en maken zie je in de startcode. Voor wijzigen en verwijderen toont PracticeExam1 geen voorbeeld: `Update` en `Delete` volgen uit CRUD, de BL-namen `Change` en `Remove` zijn een gangbare keuze. Controleer die twee in je eigen cursusmateriaal.

## Een nieuwe functie toevoegen
Bijna elke vraag loopt door dezelfde vijf plaatsen:

1. `IRepository`: `IEnumerable<Bike> ReadBikesByType(BikeType type);`
2. `Repository`: de EF-query, met `ToList()`.
3. `IManager`: `IEnumerable<Bike> GetBikesByType(BikeType type);`
4. `Manager`: `return _repository.ReadBikesByType(type);`
5. UI: `_manager.GetBikesByType(type)` aanroepen en tonen.

Ook als de manager enkel doorgeeft, ga je door de BL. De UI roept nooit de repository aan.

## Zo pak je het aan
Fouten zoeken zoals in vraag 1. Loop elk project af met een vaste vraag:

1. **`.csproj`-bestanden**: verwijst een laag naar iets wat ze niet mag kennen?
2. **Domain**: zit er tekst voor het scherm in (`ToString` met opmaak), of databankcode?
3. **DAL**: heten de methodes `Read`/`Create`/`Update`/`Delete`? Zit er een regel of `Console` in?
4. **BL**: zoek op `Console`. Zoek op `DbContext`. Wordt er gevalideerd? Gebruikt ze `IRepository` en niet `Repository`?
5. **UI**: gebruikt `ConsoleUi` `IManager`? Staan er domeinregels of queries in?

Voorbeeld met een andere applicatie:

```csharp
// BL
public Book AddBook(string title)
{
    var book = new Book { Title = title };
    Validator.ValidateObject(book, new ValidationContext(book), validateAllProperties: true);
    _repository.CreateBook(book);
    Console.WriteLine("Boek bewaard");   // fout: uitvoer in de BL
    return book;
}
```

Verbetering: haal de `Console.WriteLine` weg. De manager geeft het boek al terug, dus de UI doet:

```csharp
var book = _manager.AddBook(title);
Console.WriteLine($"Boek {book.Title} toegevoegd met id {book.Id}.");
```

De gebruiker ziet nog altijd hetzelfde, en een webapplicatie kan dezelfde manager gebruiken.

## Valkuilen
- De melding weghalen uit de BL maar ze niet in de UI zetten. De werking moet dezelfde blijven.
- Een methode hernoemen in de klasse maar niet in de interface. Gebruik **Rename** in Rider (Shift+F6): dat past alles aan.
- De tests van vraag 1 controleren enkel of toevoegen nog werkt. Ze slagen ook zonder dat je iets verbetert.

## Onthoud
- UI naar BL naar DAL, iedereen naar Domain, nooit terug.
- BL: Get/Add. DAL: Read/Create.
- `Console` enkel in de UI, EF enkel in de DAL.
- Interface eerst, dan klasse.
