---
title: "EF Core deel 1: context, CRUD en queries"
group: Entity Framework
basis: algemeen
---
## In het kort
- **Entity Framework Core** (EF) is een ORM: het zet objecten om naar tabelrijen en terug, zoals JPA/Hibernate bij Java.
- De **DbContext** is je sessie met de databank. Elke **DbSet** staat voor een tabel.
- **Code First**: jij schrijft de klassen, EF maakt de databank.
- `Add`, `Remove` en wijzigingen worden pas bewaard bij `SaveChanges()`.
- De context onthoudt welke objecten hij geladen heeft: **change tracking**.

De slides waren niet beschikbaar. De codestijl komt uit PracticeExam1, de uitleg is algemene kennis over EF Core 10.

## De DbContext

```csharp
public class Part2DbContext : DbContext
{
    public DbSet<Shop> Shops { get; set; }
    public DbSet<Product> Products { get; set; }

    public Part2DbContext(DbContextOptions options) : base(options)
    {
    }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        optionsBuilder.LogTo(message => Debug.WriteLine(message), LogLevel.Information);
    }
}
```

- De **provider** bepaalt welke databank: `UseSqlite("Data Source=../Part2Db.db")` uit het package `Microsoft.EntityFrameworkCore.Sqlite`.
- `LogTo` toont de SQL in het debugvenster. Zo zie je of je één of tien queries doet.

In een console-applicatie maak je de context zelf in `Program.cs`. In een webapplicatie registreer je hem:

```csharp
builder.Services.AddDbContext<Part3DbContext>(options => options.UseSqlite("Data Source=../Part3Db.db"));
builder.Services.AddScoped<IRepository, Repository>();
builder.Services.AddScoped<IManager, Manager>();
```

## De databank maken
`Database.EnsureCreated()` maakt de databank als ze niet bestaat en geeft dan `true`. `EnsureDeleted()` verwijdert ze. De startcode doet beide bij elke start en vult daarna met `DataSeeder.Seed(context)`.

`EnsureCreated` past een **bestaande** databank niet aan. Wijzig je een klasse, dan moet de databank eerst weg.

## Conventies
- Een property `Id` (of `ShopId` in `Shop`) wordt de primaire sleutel. Een `int` sleutel wordt door de databank gegenereerd.
- `int` wordt een verplichte kolom, `int?` een optionele.
- `[Required]` op een string maakt de kolom NOT NULL. Met `Nullable` uit is een string zonder dat attribuut optioneel.

EF gebruikt `[Required]` en `[StringLength]` dus voor het **schema**, maar voert ze niet uit als validatie bij `SaveChanges`. Valideren blijft werk van de BL.

## CRUD in de repository

```csharp
public IEnumerable<Shop> ReadShops()
{
    return _context.Shops.ToList();
}

public Shop ReadShopById(int id)
{
    return _context.Shops.Find(id);        // null als het id niet bestaat
}

public void CreateShop(Shop shop)
{
    _context.Shops.Add(shop);
    _context.SaveChanges();                // vanaf hier is shop.Id ingevuld
}

public void UpdateShop(Shop shop)
{
    _context.Shops.Update(shop);
    _context.SaveChanges();
}

public void DeleteShop(Shop shop)
{
    _context.Shops.Remove(shop);
    _context.SaveChanges();
}
```

`Find` kijkt eerst of het object al in de context zit en gaat pas daarna naar de databank. `Find` kan je niet combineren met `Include`; gebruik dan `SingleOrDefault(shop => shop.Id == id)`.

## Change tracking
Elk object dat EF kent, heeft een toestand:

| Toestand | Hoe | `SaveChanges` doet |
|---|---|---|
| Added | `Add` | INSERT |
| Unchanged | net gelezen | niets |
| Modified | property gewijzigd, of `Update` | UPDATE |
| Deleted | `Remove` | DELETE |
| Detached | onbekend bij de context | niets |

```csharp
var shop = _context.Shops.Find(1);
shop.City = "Gent";          // EF merkt dit op
_context.SaveChanges();      // UPDATE, zonder Update() te roepen
```

Gevolgen:
- Lees je twee keer dezelfde rij, dan krijg je **hetzelfde object**. Verbanden tussen geladen objecten legt EF zelf. Daarom zegt vraag 4 van PracticeExam1 dat de console de voorraad ook toont als je eerder het voorraadoverzicht opvroeg.
- `context.ChangeTracker.Clear()` op het einde van de seeder laat de context alles vergeten.
- `AsNoTracking()` leest zonder bijhouden: sneller, maar enkel voor alleen-lezen.

## Queries
EF vertaalt LINQ naar SQL op het moment dat je het resultaat opvraagt.

```csharp
return _context.DeliveryVans
    .Where(van => van.MaxLoadKg >= 900)
    .OrderBy(van => van.LicensePlate)
    .ToList();
```

Een methode die EF niet naar SQL kan vertalen, zoals je eigen `StringInfo()`, mag niet in een `Where`. Je krijgt dan een `InvalidOperationException`.

### Optionele criteria
Bouw de query op in stappen. Voorbeeld met bestelwagens:

```csharp
public IEnumerable<DeliveryVan> ReadDeliveryVansBy(string platePart, int? minimumLoadKg)
{
    IQueryable<DeliveryVan> query = _context.DeliveryVans;

    if (!string.IsNullOrWhiteSpace(platePart))
    {
        query = query.Where(van => van.LicensePlate.Contains(platePart));
    }

    if (minimumLoadKg.HasValue)
    {
        query = query.Where(van => van.MaxLoadKg >= minimumLoadKg.Value);
    }

    return query.ToList();
}
```

- Twee keer `Where` betekent EN.
- Het type is `IQueryable<DeliveryVan>`. Met `var query = _context.DeliveryVans;` krijg je een `DbSet`, en dan compileert `query = query.Where(...)` niet.
- Er is één databankquery, bij `ToList()`. Geen resultaat geeft een lege lijst, nooit null.

## Zo pak je het aan
Een ophaalvraag:
1. Onderstreep: wat geef ik terug, welke filters, welke zijn optioneel, telt de grens mee, welke relaties moeten mee?
2. Schrijf de repositorymethode: `IQueryable`, filters, `Include` indien nodig, `ToList()`.
3. Zet de handtekening in `IRepository` en `IManager`, laat de manager doorgeven.
4. Roep aan in de UI en vergelijk met de voorbeelden in de opgave.

## Valkuilen
- `SaveChanges()` vergeten: geen fout, maar niets bewaard.
- `ToList()` voor `Where`.
- Sorteren op een `decimal` (zoals `Price`) in SQLite: de provider ondersteunt dat niet en gooit een exception. Sorteer dan na `ToList()`.
- `IEnumerable` in plaats van `IQueryable` als type van de query: de filters draaien dan in het geheugen.
- Een databankbestand dat nog open staat in een databanktool: `EnsureDeleted` kan mislukken.

## Onthoud
- DbSet = tabel, `Add` + `SaveChanges`.
- `Find(id)` geeft null als er niets is.
- Gelezen object wijzigen + `SaveChanges` = UPDATE.
- Optionele filters: `IQueryable`, `if`, `Where`, op het einde `ToList()`.
