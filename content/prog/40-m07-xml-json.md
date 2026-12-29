---
title: XML en JSON: leerstof
group: Module 7: XML en JSON
basis: cursus
---
## In het kort
- XML en JSON zijn **tekstformaten** om data uit te wisselen tussen programma's, los van taal of databank.
- XML lees en schrijf je **manueel** (DOM, StAX) of via **automatische binding** (JAXB).
- DOM laadt het hele document als boom in het geheugen. StAX loopt er als een stroom van events door.
- JAXB en Gson zetten objecten rechtstreeks om. JAXB stuur je met annotaties, Gson werkt zonder.
- Geen van beide kent `LocalDate` op een bruikbare manier: daarvoor schrijf je een **adapter**.

## Well-formed en valid
```xml
<?xml version="1.0" encoding="UTF-8"?>
<boeken>
  <boek genre="ROMAN">
    <titel>De Aanslag</titel>
    <aantal-paginas>254</aantal-paginas>
  </boek>
</boeken>
```
Een document is **well-formed** als het de syntaxregels volgt: exact één root-element, elke start-tag heeft een end-tag, alles is correct genest. Attributen staan enkel in de start-tag. Conventie voor tags: kleine letters met een koppelteken.

Een document is **valid** als het bovendien voldoet aan een XML-schema (`.xsd`). Dat schema legt bijvoorbeeld vast hoeveel keer een element mag voorkomen of hoe lang een waarde mag zijn. Valid betekent dus altijd ook well-formed, omgekeerd niet.

## De technieken naast elkaar

| | DOM | StAX | JAXB | Gson |
|---|---|---|---|---|
| Formaat | XML | XML | XML | JSON |
| Aanpak | boom in geheugen | stroom van events (pull) | binding via annotaties | binding via velden |
| Lezen | `DocumentBuilder.parse` | `XMLEventReader` | `Unmarshaller` | `fromJson` |
| Schrijven | `Transformer` | `XMLStreamWriter` | `Marshaller` | `toJson` |
| Sterk in | heen en weer navigeren | grote bestanden | weinig code | weinig code, compact |
| Nadeel | veel geheugen | je houdt zelf bij waar je zit | annotaties en lege constructor nodig | geen schema |

**Pull** betekent dat jouw code telkens om het volgende event vraagt met `nextEvent()`. Bij een push-API zoals SAX roept de parser jouw code op.

### DOM lezen
De stappen: `DocumentBuilder` maken, bestand parsen tot `Document`, root opvragen, over de kinderen lopen. Witruimte tussen de tags is ook een node (tekst), dus je moet filteren op `ELEMENT_NODE`. Alles komt binnen als `String`, dus je converteert zelf met `Integer.parseInt`, `LocalDate.parse` en `valueOf` voor een enum.

### StAX lezen
```java
static int telGenre(String pad, String genre) throws Exception {
    int aantal = 0;
    XMLEventReader reader = XMLInputFactory.newInstance()
            .createXMLEventReader(new FileReader(pad, StandardCharsets.UTF_8));
    while (reader.hasNext()) {
        XMLEvent event = reader.nextEvent();                     // pull: wij vragen het volgende event
        if (event.isStartElement()) {
            StartElement start = event.asStartElement();
            if (start.getName().getLocalPart().equals("boek")
                    && start.getAttributeByName(new QName("genre")).getValue().equals(genre)) {
                aantal++;
            }
        }
    }
    reader.close();
    return aantal;
}
```

### JAXB
**Marshalling** is Java naar XML, **unmarshalling** is XML naar Java.

| Annotatie | Betekenis |
|---|---|
| `@XmlRootElement(name = "boeken")` | klasse kan root zijn, als enige verplicht |
| `@XmlType(propOrder = {...})` | volgorde van de child-elementen, met de **Java-namen** van de properties |
| `@XmlElement(name = "aantal-paginas")` | andere tagnaam |
| `@XmlAttribute` | attribuut in de start-tag in plaats van een element |
| `@XmlJavaTypeAdapter(X.class)` | eigen omzetting voor een type |

JAXB heeft een **constructor zonder parameters** nodig, want het maakt eerst een leeg object en vult dat daarna via de setters. Zonder verdere annotatie neemt het publieke velden en getter/setter-paren.

Valideren: `unmarshaller.setSchema(schema)` plus `setEventHandler(event -> ...)`. Geeft de handler `true` terug, dan gaat het verwerken verder. Bij `false` volgt een exception.

### Gson
JSON kent objecten `{ }` met name-value pairs en arrays `[ ]`. Waarden zijn getal, string, boolean, array, object of `null`. Er zijn geen attributen en geen end-tags.

Gson leest de **velden** rechtstreeks: geen annotaties, geen getters en geen lege constructor verplicht. `@SerializedName("breedte")` geeft een veld een andere naam in de JSON.

Voor een `List` lees je volgens de slides een array in, want `List<Boek>.class` bestaat niet (generics verdwijnen bij het compileren):
```java
Boek[] array = GSON.fromJson(json, Boek[].class);
List<Boek> lijst = new ArrayList<>(Arrays.asList(array));
```

## Valkuilen
- `propOrder` moet **alle** elementen noemen en geen attributen. Anders krijg je een `IllegalAnnotationsException`.
- Een attribuut schrijf je bij StAX meteen na `writeStartElement`. Na `writeCharacters` is het te laat.
- Gson zonder `LocalDate`-adapter geeft op Java 17 een `JsonIOException`: Gson mag niet aan de private velden van `LocalDate`.
- Zeg niet dat JSON-data "altijd met `{` begint": een lijst begint met `[`.

## Onthoud
- Well-formed = syntax, valid = volgens schema.
- DOM = boom, StAX = stroom, JAXB en Gson = automatische binding.
- JAXB: lege constructor + `@XmlRootElement`. Gson: geen van beide nodig.
- `LocalDate`: `XmlAdapter<String, LocalDate>` en `TypeAdapter<LocalDate>`.
