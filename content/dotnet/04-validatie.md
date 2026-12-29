---
title: Validatie met DataAnnotations en IValidatableObject
group: Architectuur
basis: oefeningen
---
## In het kort
- Regels over **één property** zet je als attribuut op de domeinklasse: `[Required]`, `[StringLength]`, `[Range]`.
- Regels over **meerdere properties** schrijf je met `IValidatableObject`.
- De **BL** voert de controle uit met `Validator`, net voor het bewaren.
- Mislukt de controle, dan vliegt er een `ValidationException`; de UI vangt die op.

Opgebouwd uit de startcode van PracticeExam1 en Prak EF-Basics; de theorieslides waren niet beschikbaar.

## Attributen

```csharp
using System.ComponentModel.DataAnnotations;

public class Shop
{
    public int Id { get; set; }

    [Required]
    [StringLength(50)]
    public string Name { get; set; }

    [Range(0, 23)]
    public int OpeningHour { get; set; }
}
```

| Attribuut | Betekenis |
|---|---|
| `[Required]` | niet null; bij een string ook niet leeg of enkel spaties |
| `[StringLength(15, MinimumLength = 2)]` | maximum, optioneel minimum |
| `[Range(1, 100)]` | grenzen tellen mee |
| `[RegularExpression("...")]` | patroon |
| `[EmailAddress]` | vorm van een e-mailadres |

Eigen boodschap: `[Range(0, 23, ErrorMessage = "Geef een uur van 0 tot 23.")]`.

**Belangrijk:** behalve `[Required]` keuren deze attributen `null` goed. En `[Required]` op een gewone `int` doet niets nuttigs in de `Validator`, want een `int` is nooit null.

## Attributen doen niets uit zichzelf
Iemand moet ze controleren. In de BL is dat de `Validator`:

```csharp
Validator.ValidateObject(shop, new ValidationContext(shop), validateAllProperties: true);
_repository.CreateShop(shop);
```

`ValidateObject` gooit een `ValidationException` met de **eerste** fout. Wil je alle fouten, gebruik dan `TryValidateObject`:

```csharp
var errors = new List<ValidationResult>();
if (!Validator.TryValidateObject(shop, new ValidationContext(shop), errors, validateAllProperties: true))
{
    throw new ValidationException(string.Join('|', errors.Select(error => error.ErrorMessage)));
}
```

Zonder `validateAllProperties: true` controleert .NET enkel `[Required]`. Een `ClosingHour` van 99 met `[Range(1, 24)]` komt er dan gewoon door. Dit is een klassieke fout.

In ASP.NET MVC en Web API voert het framework dezelfde attributen uit bij het binnenkomen van een request. Zie de lessen over MVC en Web API.

## Regels over meerdere properties
Een attribuut op één property kent de andere niet. Laat de klasse daarom `IValidatableObject` implementeren. Voorbeeld: een reservatie moet eindigen na het begin.

```csharp
public class Reservation : IValidatableObject
{
    public int Id { get; set; }
    public DateTime Start { get; set; }
    public DateTime End { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (End <= Start)
        {
            yield return new ValidationResult(
                "Het einde moet later zijn dan het begin.",
                [nameof(Start), nameof(End)]);
        }
    }
}
```

- `yield return` geeft één element van de `IEnumerable` terug en gaat daarna verder. Geen fout = lege reeks.
- De tweede parameter noemt de betrokken properties. MVC kan de fout zo bij het juiste veld tonen.
- Aan de manager verander je niets: `Validator.ValidateObject` roept `Validate` zelf op.

**Volgorde:** `Validate` wordt pas uitgevoerd als alle attributen in orde zijn. Ontbreekt de naam én klopt het uur niet, dan krijg je eerst enkel de fout over de naam.

## De UI vangt op

```csharp
try
{
    var shop = _manager.AddShop(name, city, openingHour, closingHour);
    Console.WriteLine($"Winkel {shop.Name} toegevoegd met id {shop.Id}.");
}
catch (ValidationException exception)
{
    Console.WriteLine($"De winkel werd niet toegevoegd: {exception.Message}");
}
```

## Waarom in het domein en niet in de UI?
Een regel zoals "sluiten na openen" geldt voor elke winkel, of die nu via de console, de website of de API binnenkomt. In het domein staat hij één keer. Een `if` in `ConsoleUi` slaat de API over.

## Zo pak je het aan
1. Gaat de regel over één property? Attribuut. Over meerdere? `IValidatableObject`.
2. Noteer de grens: mag gelijk ook? "Later dan" betekent dat `<=` fout is.
3. Schrijf de foutvoorwaarde, dus het omgekeerde van de regel.
4. Kijk na of de manager `ValidateObject` met `validateAllProperties: true` oproept vóór de `Create`.
5. Test een geldig, een ongeldig en een grensgeval.

## Valkuilen
- `<` in plaats van `<=`: 12 tot 12 glipt erdoor.
- `[Required]` vergeten naast `[StringLength]`: null is dan geldig.
- Valideren na het bewaren.
- Een gewone `Exception` gooien: de UI vangt enkel `ValidationException`.

## Onthoud
- Attribuut voor één property, `IValidatableObject` voor meerdere.
- `Validator.ValidateObject(x, new ValidationContext(x), validateAllProperties: true);`
- Eerst attributen, dan pas `Validate`.
