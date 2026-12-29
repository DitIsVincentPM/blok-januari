---
title: Naslag voor het openboekexamen
group: Examen
basis: oefeningen
---
## In het kort
Kopieerbare patronen, in de stijl van PracticeExam1. Gebruik `Book` (boek), `Author` en `Library` als plaatshouder en vervang de namen. Zorg dat deze pagina **offline** opent voor je naar het examen vertrekt.

| Ik moet... | Ga naar |
|---|---|
| iets ophalen of bewaren | Een functie door alle lagen, Queries |
| een relatie leggen | Relaties |
| een regel afdwingen | Validatie |
| een pagina of formulier maken | MVC |
| een endpoint of `.http` schrijven | Web API |
| een foutmelding begrijpen | Foutmeldingen |

## Een functie door alle lagen
```csharp
// DAL/IRepository.cs
IEnumerable<Book> ReadBooksBy(string title, int? minimumPages);
// DAL/EF/Repository.cs
public IEnumerable<Book> ReadBooksBy(string title, int? minimumPages)
{
    IQueryable<Book> query = _context.Books;
    if (!string.IsNullOrEmpty(title))
    {
        query = query.Where(book => book.Title == title);
    }
    if (minimumPages.HasValue)
    {
        query = query.Where(book => book.Pages >= minimumPages.Value);
    }
    return query.ToList();
}
// BL/IManager.cs
IEnumerable<Book> GetBooksBy(string title, int? minimumPages);
// BL/Manager.cs
public IEnumerable<Book> GetBooksBy(string title, int? minimumPages)
{
    return _repository.ReadBooksBy(title, minimumPages);
}
```

Toevoegen in de BL:
```csharp
public Book AddBook(string title, int authorId)
{
    var book = new Book
    {
        Title = title,
        Author = _repository.ReadAuthorById(authorId)
    };
    Validator.ValidateObject(book, new ValidationContext(book), validateAllProperties: true);
    _repository.CreateBook(book);
    return book;
}
```

## Queries
```csharp
using Microsoft.EntityFrameworkCore;   // nodig voor Include

_context.Books.ToList();
_context.Books.Find(id);
_context.Books.Include(b => b.Author).SingleOrDefault(b => b.Id == id);
_context.Authors.Include(a => a.Books).ThenInclude(b => b.Library).ToList();
_context.Books.Where(b => b.Title.Contains(tekst)).OrderBy(b => b.Title).ToList();
_context.Books.Where(b => b.Author.Id == authorId).ToList();   // filteren op relatie
_context.Authors.Where(a => a.Books.Any(b => b.Pages > 500)).ToList();
_context.Books.Count(b => b.Pages > 100);
```

CRUD:
```csharp
_context.Books.Add(book);     _context.SaveChanges();
_context.Books.Update(book);  _context.SaveChanges();
_context.Books.Remove(book);  _context.SaveChanges();
```

## Relaties
```csharp
// 1 op veel: Author 1 -- 0..* Book
modelBuilder.Entity<Author>()
    .HasMany(author => author.Books)
    .WithOne(book => book.Author)
    .HasForeignKey("AuthorId")
    .IsRequired();              // 0..1 in plaats van 1: .IsRequired(false)

// 1 op 1: Person 1 -- 0..1 Passport (FK bij Passport)
modelBuilder.Entity<Person>()
    .HasOne(person => person.Passport)
    .WithOne(passport => passport.Person)
    .HasForeignKey<Passport>("PersonId")
    .IsRequired();

// veel op veel met koppelklasse: twee keer 1 op veel, daarna de sleutel
modelBuilder.Entity<LibraryBook>()
    .HasKey("LibraryId", "BookId");
```
In het domein: `ICollection<Book> Books` aan de 1-kant, `[Required] public Author Author` aan de veel-kant.

## Validatie
```csharp
[Required]
[StringLength(50, MinimumLength = 2)]
[Range(1, 100, ErrorMessage = "Geef een getal van 1 tot 100.")]
```
Meerdere properties:
```csharp
public class Loan : IValidatableObject
{
    public DateTime From { get; set; }
    public DateTime Until { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Until <= From)
        {
            yield return new ValidationResult("De einddatum moet na de begindatum liggen.",
                [nameof(From), nameof(Until)]);
        }
    }
}
```

## Console en extension method
```csharp
public static class StringInfoExtensions
{
    public static string StringInfo(this Book book)
    {
        return $"{book.Id}. {book.Title}";
    }
}
```
```csharp
int? pages = null;
if (int.TryParse(text, out var number)) { pages = number; }

try { _manager.AddBook(title, authorId); }
catch (ValidationException exception) { Console.WriteLine(exception.Message); }
```

## MVC
```csharp
[HttpGet]
public IActionResult Details(int id)
{
    var book = _manager.GetBookById(id);
    if (book == null) { return NotFound(); }
    return View(book);
}

[HttpGet]
public IActionResult Add()
{
    return View(new NewBookViewModel { Authors = _manager.GetAuthors() });
}

[HttpPost]
public IActionResult Add(NewBookViewModel viewModel)
{
    if (!ModelState.IsValid)
    {
        viewModel.Authors = _manager.GetAuthors();
        return View(viewModel);
    }
    var book = _manager.AddBook(viewModel.Title, viewModel.AuthorId.Value);
    return RedirectToAction("Details", new { id = book.Id });
}
```
```csharp
public class NewBookViewModel
{
    [Required] [StringLength(50)] public string Title { get; set; }
    [Required] public int? AuthorId { get; set; }
    public IEnumerable<Author> Authors { get; set; }
}
```
```html
@model NewBookViewModel
<form asp-action="Add" method="post">
    <label asp-for="Title">Titel</label>
    <input asp-for="Title" />
    <span asp-validation-for="Title"></span>

    <select asp-for="AuthorId" asp-items="@(new SelectList(Model.Authors, "Id", "Name"))"></select>
    <span asp-validation-for="AuthorId"></span>
    <button type="submit">Toevoegen</button>
</form>

@foreach (var author in Model.Authors)
{
    <a asp-controller="Author" asp-action="Details" asp-route-id="@author.Id">@author.Name</a>
}
@(Model.Title ?? "onbekend")
```

## Web API
```csharp
[ApiController]
[Route("api/[controller]")]
public class BooksController : ControllerBase
{
    private readonly IManager _manager;

    public BooksController(IManager manager) { _manager = manager; }

    [HttpGet]
    public IActionResult GetBooks()
    {
        var books = _manager.GetBooks();
        if (!books.Any()) { return NoContent(); }
        return Ok(books.Select(book => new BookDto { Id = book.Id, Title = book.Title }));
    }

    [HttpGet("{id}")]
    public IActionResult GetBook(int id)
    {
        var book = _manager.GetBookById(id);
        if (book == null) { return NotFound(); }
        return Ok(new BookDto { Id = book.Id, Title = book.Title });
    }

    [HttpPost]
    public IActionResult CreateBook(CreateBookDto dto)
    {
        var book = _manager.AddBook(dto.Title, dto.AuthorId);
        return CreatedAtAction(nameof(GetBook), new { id = book.Id },
            new BookDto { Id = book.Id, Title = book.Title });
    }
}
```
```http
### Boek toevoegen
POST http://localhost:5000/api/books
Content-Type: application/json
Accept: application/json

{
  "title": "Dracula",
  "authorId": 1
}
```

## Foutmeldingen

| Melding of gedrag | Waarschijnlijke oorzaak |
|---|---|
| `The dependent side could not be determined` | een-op-een zonder `HasForeignKey<T>` |
| `NOT NULL constraint failed: X.YId` | verplichte relatie niet ingevuld, bv. in de seeder |
| `UNIQUE constraint failed` | tweede rij met dezelfde sleutel of een-op-een-FK |
| `Unable to resolve service for type` | niet geregistreerd in `Program.cs` |
| `The view 'X' was not found` | map of bestandsnaam klopt niet met controller en action |
| `NullReferenceException` in een view | `View()` zonder model, of navigatie niet geladen |
| `ArgumentNullException` met `items` bij `SelectList` | lijst niet opnieuw gevuld na een fout |
| `does not implement interface member` | methode wel in de interface, niet in de klasse |
| 404 op je pagina | action ontbreekt of URL klopt niet |
| 405 | URL bestaat, maar niet voor deze HTTP-methode |
| 415 | `Content-Type: application/json` ontbreekt |

## Zoeken in Rider
- Dubbele Shift: alles zoeken. Ctrl+Shift+F: tekst in alle bestanden, bv. `TODO`.
- Shift+F6: hernoemen, ook in de interface.
- Alt+Enter: `using` toevoegen of interface implementeren.

Dit zijn de standaardsneltoetsen; je eigen instelling kan verschillen.

## Valkuilen
- Kopiëren en één naam vergeten te vervangen. Bouw meteen na het plakken.
- `using Microsoft.EntityFrameworkCore;` ontbreekt: `Include` is dan onbekend.
- Meer tijd kwijt aan zoeken dan aan schrijven. Kijk eerst in de startcode zelf.

## Onthoud
- Bouwen, testen, afspraken nalezen.
- Alles wat je wil gebruiken moet lokaal staan, ook je NuGet-packages.
