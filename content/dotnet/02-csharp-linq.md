---
title: Lambda's, LINQ en extension methods
group: C#-kern
basis: algemeen
---
## In het kort
- Een **delegate** is een type voor een methode. `Func<...>` geeft iets terug, `Action<...>` niet.
- Een **lambda** `shop => shop.City == "Gent"` is een korte, naamloze methode.
- **LINQ** is het C#-equivalent van Java streams: `Where`, `Select`, `OrderBy`, `Any`, ...
- LINQ wordt **uitgesteld uitgevoerd**: pas bij `foreach`, `ToList()`, `Count()` en dergelijke gebeurt er iets.
- Een **extension method** voegt een methode toe aan een bestaand type, zonder dat type te wijzigen.

De slides waren niet beschikbaar; dit is algemene C#-kennis.

## Delegates en lambda's

```csharp
Func<int, int, int> som = (x, y) => x + y;      // laatste type = resultaat
Action<string> toon = t => Console.WriteLine(t); // geen resultaat
Func<Shop, bool> inGent = shop => shop.City == "Gent";

toon($"{som(2, 3)}");   // 5
```

Een lambda gebruikt variabelen van buiten op het moment dat ze **uitgevoerd** wordt:

```csharp
int factor = 2;
Func<int, int> maal = x => x * factor;
factor = 10;
Console.WriteLine(maal(3));   // 30
```

Een lambda als `shop => shop.StockItems` gebruik je ook in EF-configuratie en `Include`. Daar wijst ze een property aan.

## LINQ: de methodes die je nodig hebt

| Methode | Doet | Java |
|---|---|---|
| `Where(p)` | filteren | `filter` |
| `Select(f)` | omzetten, bv. naar DTO | `map` |
| `OrderBy`, `OrderByDescending`, `ThenBy` | sorteren | `sorted` |
| `Any()`, `Any(p)`, `All(p)` | true/false | `anyMatch`, `allMatch` |
| `Count()`, `Sum(f)`, `Max(f)`, `Average(f)` | samenvatten | |
| `First` / `FirstOrDefault` | eerste | `findFirst` |
| `Single` / `SingleOrDefault` | precies één | |
| `GroupBy(f)` | groeperen op `Key` | `groupingBy` |
| `ToList()` | nu uitvoeren, lijst maken | `toList` |

```csharp
var namen = shops
    .Where(shop => shop.ClosingHour >= 20)
    .OrderByDescending(shop => shop.ClosingHour)
    .Select(shop => shop.Name)
    .ToList();

foreach (var groep in shops.GroupBy(shop => shop.City))
{
    Console.WriteLine($"{groep.Key}: {groep.Count()}");
}
```

**First of Single?** `First` neemt het eerste en gooit een exception bij nul resultaten. `Single` gooit ook een exception bij meer dan één. De varianten met `OrDefault` geven bij nul resultaten `null` (of 0 bij een `int`). `SingleOrDefault` gooit nog steeds een exception bij meer dan één.

## Uitgestelde uitvoering

```csharp
var getallen = new List<int> { 1, 2, 3 };
var query = getallen.Where(g => g > 1);
getallen.Add(4);
Console.WriteLine(string.Join(",", query));   // 2,3,4
```

`query` is een recept, geen resultaat. Daarom kan je bij optionele criteria stap voor stap filters toevoegen, en is er op het einde één `ToList()`.

## IEnumerable en IQueryable
Beide kennen `Where` en `Select`, maar:
- `IQueryable<T>` (een `DbSet`): EF vertaalt de lambda naar **SQL**. De databank filtert.
- `IEnumerable<T>`: de lambda draait in **het geheugen**. Eerst komen alle rijen binnen.

```csharp
_context.Shops.Where(s => s.City == city).ToList();   // WHERE in SQL: goed
_context.Shops.ToList().Where(s => s.City == city);   // alles ophalen, dan pas filteren: slecht
```

## Extension methods
Regels: een `static` klasse, een `static` methode, en `this` voor de eerste parameter.

```csharp
namespace Part2.UI.CA;

public static class StringInfoExtensions
{
    public static string StringInfo(this Product product)
    {
        return $"{product.Id}. {product.Name}: {product.Price:0.00} euro";
    }
}
```

Aanroep: `product.StringInfo()`. Staat de klasse in een andere namespace, dan heb je een `using` nodig. LINQ zelf bestaat uit extension methods.

Waarom hier handig? De tekst voor de console hoort in de UI-laag, niet in de domeinklasse. Met een extension method in de UI blijft de aanroep kort en het domein schoon.

## Valkuilen
- `ToList()` te vroeg: de filter erna draait in het geheugen.
- `Max()` op een lege lijst van `int` gooit een exception.
- `this` vergeten: dan is het een gewone static methode.
- `Single` gebruiken waar meerdere resultaten kunnen zijn.

## Onthoud
- `Where` filtert, `Select` zet om, `ToList` voert uit.
- Filter vóór `ToList`.
- Extension method: static klasse, static methode, `this`.
