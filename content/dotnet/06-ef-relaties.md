---
title: "EF Core deel 2: relaties en laden"
group: Entity Framework
basis: oefeningen
---
## In het kort
- Een relatie bestaat uit **navigatie-properties** in de klassen en een **vreemde sleutel** (FK) in de databank.
- Volgens de stijl van PracticeExam1 staat de FK niet in de klasse. Het is een **shadow property**, die je in `OnModelCreating` een naam geeft.
- `HasOne`/`HasMany` + `WithOne`/`WithMany` + `HasForeignKey` + `IsRequired` beschrijven de relatie (**Fluent API**).
- Gerelateerde objecten worden niet vanzelf geladen. Je vraagt ze met `Include` en `ThenInclude`.

De configuratiestijl komt uit de startcode van PracticeExam1; de rest is algemene EF-kennis, want de slides waren niet beschikbaar.

## Multipliciteit lezen
Bij `Shop 1 -- 0..* StockItem`: een voorraadlijn hoort bij precies één winkel, een winkel heeft nul of meer voorraadlijnen.

- Aan de kant met de FK staat het **afhankelijke** object (dependent). Hier: `StockItem`.
- Het andere is het **hoofdobject** (principal). Hier: `Shop`.
- Vuistregel: het object dat niet zonder het andere kan bestaan, krijgt de FK.

## Een-op-veel

```csharp
public class Shop
{
    public int Id { get; set; }
    public ICollection<StockItem> StockItems { get; set; }
}

public class StockItem
{
    public int Quantity { get; set; }

    [Required]
    public Shop Shop { get; set; }
}
```

```csharp
modelBuilder.Entity<Shop>()
    .HasMany(shop => shop.StockItems)
    .WithOne(stockItem => stockItem.Shop)
    .HasForeignKey("ShopId")
    .IsRequired();
```

Lees: een winkel heeft veel voorraadlijnen, elke lijn heeft één winkel, de FK heet `ShopId` en is verplicht. `ShopId` staat tussen aanhalingstekens omdat er geen property met die naam bestaat: dat is de shadow property.

Is de kant "0..1" in plaats van "1", dan laat je `[Required]` weg en zet je `.IsRequired(false)`.

## Een-op-een
Hier kan EF niet raden wie de FK krijgt. Jij moet het zeggen, met het type tussen `< >`. Voorbeeld: een persoon heeft 0..1 paspoort, een paspoort hoort bij precies 1 persoon.

```csharp
public class Person
{
    public int Id { get; set; }
    public Passport Passport { get; set; }
}

public class Passport
{
    public int Id { get; set; }

    [Required]
    public Person Person { get; set; }
}
```

```csharp
modelBuilder.Entity<Person>()
    .HasOne(person => person.Passport)
    .WithOne(passport => passport.Person)
    .HasForeignKey<Passport>("PersonId")
    .IsRequired();
```

EF zet op `PersonId` een unieke index, zodat een persoon geen twee paspoorten kan hebben. Dat een persoon er **geen** kan hebben, volgt vanzelf: er is dan gewoon geen rij in Passports. `IsRequired()` zegt enkel dat een paspoort altijd een persoon heeft.

Laat je de configuratie weg terwijl beide navigaties bestaan, dan kan EF het model niet opbouwen en krijg je een exception over de "dependent side".

## Veel-op-veel met koppelklasse
`Product * -- * Shop` met een hoeveelheid. De hoeveelheid hoort bij de combinatie, dus maak je er een klasse van: `StockItem`. Eén veel-op-veel wordt twee keer een-op-veel.

```mermaid
classDiagram
  Shop "1" -- "0..*" StockItem
  Product "1" -- "0..*" StockItem
  class StockItem {
    int Quantity
  }
```

De koppelklasse in PracticeExam1 heeft geen `Id`. De twee FK's samen vormen de sleutel:

```csharp
modelBuilder.Entity<StockItem>()
    .HasKey("ShopId", "ProductId");
```

Zo kan een product maar één keer per winkel voorkomen. Mag de combinatie wel herhaald worden, dan heeft de klasse een eigen `Id` nodig. Dat zie je bij `MaintenanceVisit`: een wagen kan meermaals naar dezelfde garage.

Schrijf de relaties vóór `HasKey` met namen van shadow properties: die properties ontstaan pas door `HasForeignKey`.

## Koppelen in de seeder
Zet de navigatie aan één kant. EF vult de FK en de andere kant in.

```csharp
passport1.Person = an;
passport2.Person = bert;

context.SaveChanges();
```

Doe dit vóór `SaveChanges`, want een verplichte FK mag niet leeg zijn.

## Laden van relaties

| Strategie | Hoe | Wanneer |
|---|---|---|
| Eager | `Include` / `ThenInclude` | je weet vooraf dat je het nodig hebt |
| Explicit | `_context.Entry(shop).Collection(s => s.StockItems).Load()` | achteraf, voor één object |
| Lazy | package met proxies en `virtual` navigaties | automatisch bij gebruik, extra query per object |

```csharp
return _context.Garages
    .Include(garage => garage.MaintenanceVisits)
        .ThenInclude(visit => visit.Car)
    .ToList();
```

- `Include` vertrekt altijd van het type van de query (`Garage`).
- `ThenInclude` gaat verder vanaf wat je net includeerde (`MaintenanceVisit`).
- Twee aparte takken: schrijf opnieuw `.Include(...)`.

"Zonder bijkomende databankbevragingen" in een opgave betekent dus `Include`. Laad je in een lus per winkel de voorraad, dan doe je 1 query voor de winkels plus N voor de voorraad: het **N+1-probleem**.

Zonder `Include` is een navigatie `null` (tenzij EF de objecten al kende). Met `Include` is een collectie zonder inhoud **leeg**, niet null.

## Zo pak je het aan
Een relatie uit een diagram toevoegen:
1. Lees beide multipliciteiten hardop. Wie kan niet zonder de ander? Die krijgt de FK.
2. Zet navigaties in **beide** klassen: enkel object bij 1 of 0..1, `ICollection` bij `*`.
3. Staat er 1 aan de overkant, dan komt `[Required]` op de navigatie in het afhankelijke object.
4. Fluent API in `OnModelCreating`, in dezelfde stijl als de bestaande relaties.
5. Vul de seeder aan vóór `SaveChanges`.
6. Voer de tests uit en start de applicatie.

## Valkuilen
- `HasForeignKey("PersonId")` zonder `<Passport>` bij een-op-een compileert niet.
- `[Required]` aan de verkeerde kant: dan kan een persoon zonder paspoort niet meer gevalideerd worden.
- `Include` na `ToList()`: compileert niet, want `Include` werkt op een query.
- Een FK-property `ShopId` in de klasse zetten terwijl de rest van de code shadow properties gebruikt.

## Onthoud
- FK bij het afhankelijke object, `[Required]` op zijn navigatie.
- Een-op-een: `HasForeignKey<Afhankelijk>("...Id")`.
- Koppelklasse met extra gegevens, sleutel = twee FK's of een eigen `Id`.
- `Include(...).ThenInclude(...).ToList()`.
