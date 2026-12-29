---
title: Persistentie, van klassen naar tabellen
group: M12 Persistentie
basis: oefeningen
---
## In het kort
- **Persistentie**: gegevens bewaren zodat ze er na het afsluiten nog zijn, hier in een relationele databank.
- Een **logisch datamodel** toont tabellen, kolommen, primaire sleutels (PK) en vreemde sleutels (FK).
- Objecten verwijzen naar elkaar met referenties en lijsten, tabellen met sleutels. Die vertaling heet **object-relational mapping**.
- Overerving bestaat niet in een relationele databank. Je kiest uit drie manieren.

De slides waren niet beschikbaar. De regels zijn vakkennis; de diagrammen van de oefeningen en de POS-code komen uit de cursus.

## De regels
| In het klassediagram | In de databank |
|---|---|
| klasse | tabel |
| attribuut | kolom |
| object zonder natuurlijke sleutel | extra kolom `id` als PK |
| 1 op veel | FK aan de **veel**-kant |
| veel op veel | **tussentabel** met twee FK's, samen de PK |
| 1 op 1 | FK met `UNIQUE` aan één kant, of samen in één tabel |
| value object (`Period`, `Money`) | kolommen in de tabel van de eigenaar |
| enumeratie | tekstkolom met een `CHECK`, of een opzoektabel |
| associatieklasse | tussentabel met extra kolommen |
| minimum 1 | FK `NOT NULL` |
| minimum 0 | FK mag `NULL` zijn |
| statisch attribuut, berekend attribuut | meestal niet bewaren |

## Overerving
| Manier | Tabellen | Goed | Minder goed |
|---|---|---|---|
| **Single table** | één tabel met een kolom `type` | snel, eenvoudig | lege kolommen, `NOT NULL` lukt niet per subklasse |
| **Joined** | superklasse + een tabel per subklasse, met dezelfde PK | geen lege kolommen, FK naar de superklasse kan | joins nodig |
| **Table per class** | een tabel per concrete klasse | geen joins per type | gemeenschappelijke kolommen herhaald, geen gewone FK naar de superklasse |

Vuistregel: weinig eigen attributen in de subklassen, dan single table. Veel verschillende attributen, dan joined.

## Aggregaat en repository
Je bewaart een aggregaat via zijn root. In de POS bewaart `SaleDbRepository.insert` de `Sale` én zijn lijnen, in twee tabellen. Er is geen repository voor `SalesLineItem`.

```mermaid
erDiagram
  sales ||--|{ sales_line_items : bevat
  product_descriptions ||--o{ sales_line_items : verkocht_in
  sales {
    int id PK
    boolean is_complete
    decimal amount_payed
    string locale
  }
  sales_line_items {
    int sales_id PK, FK
    int sli_id PK
    int qty
    int prod_id FK
  }
  product_descriptions {
    int item_id PK
    string description
    decimal price
  }
```
`Payment` heeft geen eigen tabel: het is 1 op 1 en bestaat uit één bedrag. De PK van een lijn is samengesteld: een lijn bestaat enkel binnen een verkoop. De service kent enkel de repository-interface, dus een versie in het geheugen en een met JDBC zijn verwisselbaar.

## Oefening 01: Customer
Gegeven: `Customer` 1-1 `Subscription` (`duration:Period`, `type` BRONZE, SILVER of GOLD), `Customer` veel-veel `Address`, `Address` veel-1 `Town`, `Town` veel-1 `Province`, en elke `Town` heeft één `mayor` die een `Customer` is.

**Deel 1, logisch datamodel:**

```mermaid
erDiagram
  customers ||--|| subscriptions : heeft
  customers ||--o{ customer_addresses : heeft
  addresses ||--o{ customer_addresses : van
  towns ||--o{ addresses : ligt_in
  provinces ||--o{ towns : ligt_in
  customers ||--o| towns : burgemeester
  customers {
    int customer_id PK
    string last_name
    string first_name
    string email
  }
  subscriptions {
    int customer_id PK, FK
    date from_date
    date to_date
    string type
  }
  customer_addresses {
    int customer_id PK, FK
    int address_id PK, FK
  }
  addresses {
    int address_id PK
    string street
    string number
    int town_id FK
  }
  towns {
    int town_id PK
    string zipcode
    string name
    int province_id FK
    int mayor_id FK
  }
  provinces {
    int province_id PK
    string name
  }
```
Beslissingen:
- `Period` is een datatype: twee kolommen, geen tabel.
- `subscriptions.customer_id` is tegelijk PK en FK. Zo dwing je 1 op 1 af.
- `zipcode` is geen PK: meerdere gemeenten kunnen dezelfde postcode hebben.
- `mayor_id` is `UNIQUE NOT NULL`. In de opgave staat aan beide kanten 1; letterlijk zou elke klant burgemeester zijn. Ik lees het als: een gemeente heeft precies één burgemeester, een klant is er van hoogstens één.

**Deel 2, ontwerpklassediagram:** elk persistent gegeven moet een plaats hebben. Voeg dus de id's toe aan `Address` (`addressId`), `Town` (`townId`), `Province` (`provinceId`), en geef navigatierichting en zichtbaarheid. De tussentabel wordt **geen** klasse: in Java is dat een `List<Address>`.

```mermaid
classDiagram
class Customer {
  -int customerId
  -String lastName
  -String firstName
  -String email
}
class Subscription {
  -Period duration
  -SubscriptionType type
}
class Address {
  -int addressId
  -String street
  -String number
}
class Town {
  -int townId
  -String zipcode
  -String name
}
class Province {
  -int provinceId
  -String name
}
Customer --> "1" Subscription
Customer --> "*" Address : addresses
Address --> "1" Town
Town --> "1" Province
Town --> "1" Customer : mayor
```

## Oefening 02: Bankrekening
Gegeven: `Bank` 1-veel `Rekening` (abstract; `ZichtRekening` en `SpaarRekening`), `Rekening` 1-veel `Verrichting`, `Rekening` veel-veel `RekeningHouder`, `RekeningHouder` 1-1 `Adres`, en een spaarrekening heeft één zichtrekening als `tegenrekening`. `Bedrag` is een datatype met bedrag en munt.

Keuze: **single table**, want de subklassen hebben nauwelijks eigen gegevens.

```mermaid
erDiagram
  banken ||--o{ rekeningen : beheert
  rekeningen ||--o{ verrichtingen : heeft
  rekeningen ||--|{ rekening_houders : van
  houders ||--|{ rekening_houders : bezit
  rekeningen |o--o{ rekeningen : tegenrekening
  banken {
    int bank_id PK
    long volgend_rekeningnummer
  }
  rekeningen {
    long rekeningnummer PK
    string type
    decimal saldo_bedrag
    string saldo_munt
    decimal max_afname
    long tegenrekening_nr FK
    int bank_id FK
  }
  verrichtingen {
    long verrichting_id PK
    long rekeningnummer FK
    decimal bedrag
    date datum
    string resultaat
  }
  rekening_houders {
    long rekeningnummer PK, FK
    long houder_id PK, FK
  }
  houders {
    long id PK
    string naam
    string straat
    string huisnummer
    string postcode
    string gemeente
  }
```
Beslissingen:
- `type` is `ZICHT` of `SPAAR` (`CHECK`). `tegenrekening_nr` en `max_afname` zijn enkel ingevuld bij `SPAAR`.
- `Bedrag` wordt twee kolommen. `Adres` is 1 op 1 en zit in `houders`; een aparte tabel met een unieke FK is ook juist.
- De onderstreepte (statische) attributen `RENTE` en `INLEGCADEAU` zijn constanten van de klasse en bewaar je niet per rekening. Moeten ze zonder nieuwe code kunnen wijzigen, dan komt er een parametertabel. `MAXAFNAME` is in de opgave niet onderstreept, dus is het hier een kolom.
- Gebruik `decimal` voor geld, geen `double`: die rondt binair af.

Alternatief met joined: `rekeningen` plus `spaarrekeningen(rekeningnummer PK en FK, max_afname, tegenrekening_nr NOT NULL)` en `zichtrekeningen(rekeningnummer PK en FK)`. Voordeel: de verplichte tegenrekening kan je afdwingen, en de FK wijst echt naar een zichtrekening.

## Valkuilen
- De FK aan de 1-kant zetten. Een cel kan geen lijst bevatten.
- Een tabel maken voor `Period` of `Bedrag`.
- De tussentabel vergeten bij veel op veel, of ze een losse id geven zonder uniekheid op het paar.
- In een klassediagram FK's als attribuut zetten (`int townId` in `Address`). Daar teken je een associatie.
- Single table kiezen zonder de lege kolommen te vermelden.

## Zo pak je het aan
1. Entiteiten worden tabellen, datatypes kolommen.
2. Kies per tabel een PK; geen goede kandidaat, dan een `id`.
3. Overloop elke associatie: 1-veel, veel-veel of 1-1, en plaats de FK.
4. Kies een manier voor overerving en motiveer.
5. Zet minimum 1 om naar `NOT NULL`.
6. Controle: kan je elk object volledig terug opbouwen uit de tabellen?

Oefening 01 en 02 zijn de uitgewerkte voorbeelden.

## Onthoud
- FK aan de veel-kant, tussentabel bij veel-veel, UNIQUE bij 1-1.
- Value object = kolommen.
- Overerving: single table (type-kolom), joined (gedeelde PK), table per class.
- Eén repository per aggregaat, alle tabellen van het aggregaat samen.
