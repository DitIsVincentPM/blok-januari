---
title: Drielagenarchitectuur
group: M09 Architectuur
basis: oefeningen
---
## In het kort
- Je verdeelt de toepassing in lagen met elk één taak: **presentatie**, **business** (logica) en **persistentie** (opslag).
- Een oproep gaat van boven naar beneden: **controller, service, repository**. Nooit omgekeerd en nooit een laag overslaan.
- De business kent enkel **interfaces** van repositories. De databank hangt dus af van de business, niet omgekeerd.
- Domeinobjecten zoals `Sale` worden door de lagen gebruikt en bevatten hun eigen regels.

De opbouw volgt de POS-voorbeeldcode van de cursus. De slides waren niet beschikbaar.

## Waarom lagen?
Zonder lagen staat SQL naast schermcode en rekenregels. Wil je van databank wisselen, dan raak je alles aan. Met lagen:
- kan je één laag vervangen (webpagina in plaats van console, databank in plaats van geheugen);
- kan je de logica testen zonder scherm of databank;
- weet iedereen waar code hoort.

Dat is SRP en DIP, toegepast op de hele toepassing.

## De lagen
```mermaid
flowchart TB
subgraph P["Presentatie"]
R["Register (controller)"]
end
subgraph B["Business"]
SS["SaleService"]
PS["ProductService"]
end
subgraph D["Persistentie"]
SR["Sale repository"]
PR["Product repository"]
end
DB[("Databank")]
R --> SS
SS --> PS
SS --> SR
PS --> PR
SR --> DB
PR --> DB
```

| Laag | Klasse | Doet wel | Doet niet |
|---|---|---|---|
| Presentatie | **Controller** | vraag ontvangen, omzetten, service oproepen, resultaat teruggeven | rekenen, regels controleren, opslaan |
| Business | **Service** | de stappen van een use case coördineren, regels over meerdere objecten | SQL, tekst tonen |
| Domein | **Entiteiten** | eigen gegevens en regels (`Sale.getTotal()`) | repositories oproepen |
| Persistentie | **Repository** | opslaan, zoeken, verwijderen | businessbeslissingen nemen |

**Repository**: doet alsof het een verzameling objecten is (`insert`, `findById`, `delete`). De rest van de code weet niet of er een databank achter zit. Zet er geen logica in die je niet in een eenvoudige SQL-opdracht zou schrijven. "Zoek alle producten onder 10 euro" mag, "bereken de korting" niet.

**Domein apart of niet?** In de POS staan de entiteiten in een eigen package `domain`, dat door de lagen gebruikt wordt. Sommigen tekenen het als deel van de business. Beide zijn drie lagen; wees consequent.

**DTO** (Data Transfer Object): een object met enkel de gegevens die het scherm nodig heeft. In de POS geeft `Register` een `SaleDto` terug in plaats van de echte `Sale`. Zo kan het scherm het domeinobject niet wijzigen en hangt het er niet van af.

## Richting van de afhankelijkheden
```mermaid
classDiagram
class SaleService {
  +addSalesLineItem(sale, itemId, qty)
}
class SaleRepository {
  <<interface>>
  +insert(sale)
  +findById(id) Optional~Sale~
}
SaleService --> SaleRepository
SaleRepository <|.. SaleMemoryRepository
SaleRepository <|.. SaleDbRepository
```

Tijdens de uitvoering gaat de oproep van service naar databank. In de **code** wijst `SaleDbRepository` naar de interface. Dat is Dependency Inversion: de belangrijke logica hangt niet af van een technisch detail. (In de POS-code gebruikt de service de generieke `Repository<Long, Sale>`; het idee is hetzelfde.)

## Eén use case door alle lagen
```java
// domein
public class Product {
  private final long id; private final double price;
  public Product(long id, double price) { this.id = id; this.price = price; }
  public long getId() { return id; }
  public double getPrice() { return price; }
}
public class Sale {
  private final long id; private double total;
  public Sale(long id) { this.id = id; }
  public long getId() { return id; }
  public void addLine(Product p, int qty) {
    if (qty <= 0) throw new IllegalArgumentException("qty must be positive");
    total += p.getPrice() * qty;
  }
  public double getTotal() { return total; }
}

// persistentie: interfaces
public interface SaleRepository { void save(Sale sale); Optional<Sale> findById(long id); }
public interface ProductRepository { Optional<Product> findById(long id); }

// business
public class SaleService {
  private final SaleRepository sales;
  private final ProductRepository products;
  public SaleService(SaleRepository sales, ProductRepository products) {
    this.sales = sales;
    this.products = products;
  }
  public Sale enterItem(long saleId, long productId, int qty) {
    Sale sale = sales.findById(saleId).orElseThrow();
    Product product = products.findById(productId).orElseThrow();
    sale.addLine(product, qty);
    sales.save(sale);
    return sale;
  }
}

// presentatie
public record SaleDto(double total) {}
public class SaleController {
  private final SaleService service;
  public SaleController(SaleService service) { this.service = service; }
  public SaleDto enterItem(long saleId, long productId, int qty) {
    return new SaleDto(service.enterItem(saleId, productId, qty).getTotal());
  }
}
```

```mermaid
sequenceDiagram
actor K as Kassier
participant C as :SaleController
participant S as :SaleService
participant SR as :SaleRepository
participant PR as :ProductRepository
participant V as sale:Sale
K->>C: enterItem(saleId, productId, qty)
C->>S: enterItem(saleId, productId, qty)
S->>SR: findById(saleId)
SR-->>S: sale
S->>PR: findById(productId)
PR-->>S: product
S->>V: addLine(product, qty)
S->>SR: save(sale)
S-->>C: sale
C->>V: getTotal()
C-->>K: saleDto
```

**Stateless controller.** De controller hierboven bewaart niets tussen twee oproepen en krijgt telkens het `saleId` mee. Zo kan één controller veel gebruikers bedienen en kan je meerdere servers naast elkaar draaien. Een *stateful* controller, zoals `Register` met een attribuut `Sale s`, onthoudt de lopende verkoop en werkt maar voor één kassa.

## Oefening 02: Addressbook
**Opgave.** Gegeven zijn diagrammen zonder lagen: `:Addressbook` maakt een `Person` (aggregate root) met een `Address`, en zoekt alle adressen met een postcode. Vorm om naar drie lagen, met klassediagram en packagediagram.

**Redenering.** De klasse `Addressbook` was tegelijk ontvanger, logica en opslag. Die drie taken verdeel je. `Person` is de root van het aggregaat, dus komt er **één** repository: `PersonRepository`. Geen `AddressRepository`, want een adres bestaat niet zonder persoon.

Persoon toevoegen:

```mermaid
sequenceDiagram
actor U as Gebruiker
participant C as :AddressbookController
participant S as :AddressbookService
participant P as p:Person
participant A as a:Address
participant R as :PersonRepository
U->>C: addPerson(nm, str, hNr, zip, city)
C->>S: addPerson(nm, str, hNr, zip, city)
S->>P: create(nm, str, hNr, zip, city)
P->>A: create(str, hNr, zip, city)
P->>P: addresses.add(a)
S->>R: insert(p)
R-->>S: p
S-->>C: p
C-->>U: p
```

Adressen zoeken op postcode:

```mermaid
sequenceDiagram
actor U as Gebruiker
participant C as :AddressbookController
participant S as :AddressbookService
participant R as :PersonRepository
participant P as p:Person
participant A as a:Address
U->>C: getAddresses(zip)
C->>S: getAddresses(zip)
S->>R: findAll()
R-->>S: persons
loop voor elke p in persons
S->>P: getAddresses(zip)
loop voor elke a in addresses
P->>A: getZip()
A-->>P: zip
end
P-->>S: passende adressen
end
S-->>C: adressen
C-->>U: adressen
```

De persoon filtert zijn eigen adressen: de service blijft uit de binnenkant van het aggregaat. Bij veel gegevens laat je de databank zoeken met `findByZip(zip)`; dat is een gewone `WHERE`.

```mermaid
classDiagram
class AddressbookController {
  +addPerson(nm, str, hNr, zip, city) Person
  +getAddresses(zip) List~Address~
}
class AddressbookService {
  +addPerson(nm, str, hNr, zip, city) Person
  +getAddresses(zip) List~Address~
}
class PersonRepository {
  <<interface>>
  +insert(p) Person
  +findAll() List~Person~
}
class Person {
  -String name
  +getAddresses(zip) List~Address~
}
class Address {
  -String street
  -String houseNr
  -String zip
  -String city
}
AddressbookController --> AddressbookService
AddressbookService --> PersonRepository
PersonRepository <|.. PersonMemoryRepository
AddressbookService ..> Person
PersonRepository ..> Person
Person *-- "*" Address : addresses
```

Packagediagram (streepjespijl = "gebruikt"):

```mermaid
flowchart TB
P["presentation: AddressbookController"] -.-> B["business: AddressbookService"]
B -.-> R["persistence: PersonRepository, PersonMemoryRepository"]
P -.-> D["domain: Person, Address"]
B -.-> D
R -.-> D
```

```java
public record Address(String street, String houseNr, String zip, String city) {}
public class Person {
  private final String name;
  private final List<Address> addresses = new ArrayList<>();
  public Person(String name, String street, String houseNr, String zip, String city) {
    this.name = name;
    addresses.add(new Address(street, houseNr, zip, city));
  }
  public List<Address> getAddresses(String zip) {
    return addresses.stream().filter(a -> a.zip().equals(zip)).toList();
  }
}
public interface PersonRepository { Person insert(Person p); List<Person> findAll(); }

public class AddressbookService {
  private final PersonRepository persons;
  public AddressbookService(PersonRepository persons) { this.persons = persons; }

  public Person addPerson(String nm, String str, String hNr, String zip, String city) {
    return persons.insert(new Person(nm, str, hNr, zip, city));
  }
  public List<Address> getAddresses(String zip) {
    return persons.findAll().stream()
        .flatMap(p -> p.getAddresses(zip).stream())   // lijst van lijsten wordt één lijst
        .toList();
  }
}
```

## Oefening 03: Drill in drie lagen
**Opgave.** Drill is het oefenexamensysteem uit de cursus. Herwerk `geefExamenVakken()` en `startExamen(examen)` naar drie lagen. Uit de contracten: de student is gekend; `startExamen` maakt een deelname, verbindt ze met de student en selecteert het nodige aantal vragen uit de pool van het examen.

De klassen hieronder zijn mijn eigen keuze op basis van die contracten, geen officiële oplossing.

```mermaid
sequenceDiagram
actor ST as Student
participant C as :ExamenController
participant S as :ExamenService
participant SR as :StudentRepository
participant ER as :ExamenRepository
participant E as examen:Examen
participant D as d:ExamenDeelname
participant DR as :DeelnameRepository
ST->>C: startExamen(studentId, examenId)
C->>S: startExamen(studentId, examenId)
S->>SR: findById(studentId)
SR-->>S: student
S->>ER: findById(examenId)
ER-->>S: examen
S->>E: selecteerVragen()
E-->>S: vragen
S->>D: create(student, examen, vragen)
S->>DR: insert(d)
S-->>C: d
C-->>ST: d
```

**Waarom zo?** `Examen` kent zijn vragenpool en het nodige aantal, dus **Information Expert** (GRASP): het selecteert zelf. De service coördineert enkel. Drie aggregaten geven drie repositories. `geefExamenVakken()` loopt gelijk: controller, service, `ExamenRepository.findAll()`, en de service groepeert per vak tot `Map<Vak, Collection<Examen>>`.

## Valkuilen
- De controller laten praten met een repository "omdat het maar een getter is". Dan sla je een laag over.
- Rekenlogica in de service die in het domeinobject hoort. Dan worden je entiteiten lege dozen.
- Een repository per klasse in plaats van per aggregaat.
- De interface tekenen zonder implementatie, of de pijl van de interface naar de implementatie laten wijzen.
- Methoden in het sequentiediagram die in het klassediagram ontbreken.

## Zo pak je het aan
Een diagram zonder lagen omvormen:
1. Zoek wie de systeemoproep ontvangt. Zet daar een **controller** met dezelfde methode.
2. Maak een **service** met dezelfde methode. De controller geeft enkel door.
3. Zoek de aggregate roots. Voor elke root die je ophaalt of bewaart: een **repository-interface**.
4. Vervang "zoek in de lijst" door `findBy...` en "voeg toe aan de lijst" door `insert`.
5. Laat rekenwerk en regels bij de **domeinobjecten**.
6. Neem alle berichten over als methode in het **klassediagram** van de ontvanger.
7. Groepeer in packages en controleer dat alle pijlen naar beneden of naar `domain` gaan.

Uitgewerkt: zie oefening 02 hierboven.

## Onthoud
- Controller ontvangt, service coördineert, domein beslist over zichzelf, repository bewaart.
- Eén repository per aggregate root, achter een interface.
- Uitvoering gaat naar beneden, de implementatie van de opslag wijst naar de interface.
- Stateless controller: id's meegeven, niets onthouden.
- DTO: enkel wat het scherm nodig heeft.
