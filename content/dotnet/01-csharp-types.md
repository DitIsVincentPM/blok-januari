---
title: C# voor wie Java kent: types en properties
group: C#-kern
basis: algemeen
---
## In het kort
- C# lijkt sterk op Java. De verschillen die je op het examen nodig hebt: **properties** in plaats van getters en setters, **nullable value types** (`int?`), `out` bij `TryParse`, en `==` op strings.
- Een **class** is een reference type, een **struct** (ook `int`, `decimal`, `bool`, `DateTime`) en een **enum** zijn value types.
- Parameters gaan standaard **by value**: de methode krijgt een kopie. Bij een class is dat een kopie van de *referentie*, dus het object zelf wordt gedeeld.
- `ref` en `out` geven de variabele zelf door.

De slides van dit vak waren niet beschikbaar. Deze les is algemene C#-kennis, gekozen op wat de code van PracticeExam1 gebruikt.

## Java naast C#

| Java | C# |
|---|---|
| `package` / `import` | `namespace` / `using` |
| `extends`, `implements` | `:` voor beide, bv. `class Manager : IManager` |
| `final` veld | `readonly` |
| `getName()` / `setName()` | property `Name` |
| `List<T>` (interface), `ArrayList<T>` | `IList<T>` (interface), `List<T>` (klasse) |
| `Map<K,V>` / `HashMap` | `IDictionary<K,V>` / `Dictionary<K,V>` |
| `Optional<Integer>` of `Integer` null | `int?` |
| `s.equals("x")` | `s == "x"` |
| `for (Shop s : shops)` | `foreach (var s in shops)` |
| `String.format(...)` | `$"{shop.Name} in {shop.City}"` |

Conventies: methodes en properties in **PascalCase**, private velden `_camelCase`, interfaces beginnen met `I`.

## Properties
Een property ziet er van buiten uit als een veld, maar achter de schermen zijn het een get- en een set-methode.

```csharp
public class Shop
{
    public int Id { get; set; }              // auto-property
    public string Name { get; set; }
    public int OpeningHour { get; set; }
    public int ClosingHour { get; set; }

    // berekende property: enkel een getter, geen opslag
    public int HoursOpen => ClosingHour - OpeningHour;
}
```

Je maakt een object met een **object initializer**. Dat vervangt een lange constructor, en het is precies de stijl van de managers en de `DataSeeder` in PracticeExam1.

```csharp
var shop = new Shop
{
    Name = "Dorpswinkel",
    City = "Lier",
    OpeningHour = 9,
    ClosingHour = 17
};
```

Waarom overal properties en geen publieke velden? Entity Framework, model binding en validatie-attributen werken standaard met properties. Een publiek veld wordt genegeerd.

## Value types en reference types

```csharp
struct Punt { public int X { get; set; } }

var p1 = new Punt { X = 1 };
var p2 = p1;     // volledige kopie, want struct
p2.X = 9;
Console.WriteLine($"{p1.X} {p2.X}");   // 1 9
```

Was `Punt` een `class`, dan wezen `p1` en `p2` naar hetzelfde object en stond er `9 9`.

## By value en by reference

```csharp
void Hernoem(Shop s)        { s.Name = "Nieuw"; }
void Vervang(Shop s)        { s = new Shop { Name = "Ander" }; }
void VervangRef(ref Shop s) { s = new Shop { Name = "Ander" }; }

var w = new Shop { Name = "Oud" };
Hernoem(w);         // w.Name is "Nieuw": zelfde object aangepast
Vervang(w);         // w.Name is nog "Nieuw": enkel de lokale kopie wijst elders heen
VervangRef(ref w);  // w.Name is "Ander": de variabele w zelf is gewijzigd
```

- `ref`: de variabele moet al een waarde hebben; de methode mag lezen en schrijven.
- `out`: de methode **moet** een waarde toekennen. Zo geeft een methode een extra resultaat terug.
- Je schrijft het sleutelwoord ook bij de aanroep.

De bekendste `out` is `TryParse`: het geeft `true` of `false` in plaats van een exception.

```csharp
if (int.TryParse(Console.ReadLine(), out var hour))
{
    Console.WriteLine(hour + 1);
}
else
{
    Console.WriteLine("Geen geheel getal.");   // hour is hier 0
}
```

## Null en nullable
Een `int` kan niet null zijn, een `int?` wel. Gebruik `int?` voor "niet ingevuld".

```csharp
int? hour = null;
Console.WriteLine(hour.HasValue);   // False
Console.WriteLine(hour ?? 24);      // 24: ?? geeft de waarde rechts als links null is
Console.WriteLine(hour >= 3);       // False: vergelijken met null geeft false

Shop shop = null;
Console.WriteLine(shop?.Name ?? "geen winkel");  // ?. stopt bij null in plaats van te crashen
```

`hour.Value` op een lege `int?` gooit een `InvalidOperationException`. Controleer dus eerst.

In de projecten van PracticeExam1 staat `<Nullable>disable</Nullable>`. Je schrijft daar gewoon `string` (geen `string?`), en een string kan altijd null zijn. `int?` werkt los van die instelling.

## Collections
- `List<T>`: `Add`, `Remove`, `Count`, index `[0]`.
- `ICollection<T>`: interface met `Add`, `Remove` en `Count`. Gebruikt voor navigatie-properties: `public ICollection<StockItem> StockItems { get; set; }`.
- `IEnumerable<T>`: je kan er enkel over itereren. Het terugkeertype van repository- en managermethodes in PracticeExam1.

Een `ICollection` property begint op `null` als niemand ze vult. `StringInfo` in Part2 controleert daarom eerst op `shop.StockItems == null`.

## Valkuilen
- `Count` is een property op een `List`, `Count()` is een LINQ-methode op elke `IEnumerable`.
- `int` voor een niet-ingevuld veld: je krijgt 0 en kan "niet ingevuld" niet van "0" onderscheiden.
- Denken dat een class by reference wordt doorgegeven. De referentie wordt gekopieerd; opnieuw toekennen in de methode heeft buiten geen effect.
- Bedragen als `double`. Gebruik `decimal` met het achtervoegsel `m`: `1.29m`.

## Onthoud
- `{ get; set; }`, object initializer, `_repository` als `private readonly` veld.
- struct kopieert, class deelt.
- `ref` = lezen en schrijven, `out` = moet toekennen.
- `int?` met `HasValue`, `Value`, `??`; `?.` tegen null.
