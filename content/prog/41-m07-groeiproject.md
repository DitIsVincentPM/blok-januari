---
title: Groeiproject: XML en JSON
group: Module 7: XML en JSON
basis: cursus
---
## In het kort
Je schrijft je multiobject drie keer weg en leest het telkens terug: StAX schrijven met DOM lezen, JAXB, en Gson. Drie testen bewijzen dat het ingelezen object gelijk is aan het origineel. De voorbeelden hieronder gebruiken `Boek` en `Boeken`. Vertaal ze naar jouw klassen.

## Checklist
**Voorbereiding**
- [ ] Module `m7_xml_json` met `model` en `data` uit module 1, map `datafiles` **naast** `src`
- [ ] Dependencies voor JUnit, JAXB (runtime en api) en Gson, geen `mainClassName`

**StAX en DOM** (package `parsing`)
- [ ] `XxxStaxParser` met twee private attributen: multiobject en `XMLStreamWriter`
- [ ] Constructor met multiklasse en pad, die de writer klaarzet (liefst `IndentingXMLStreamWriter`)
- [ ] `staxWriteXML()` met een aparte private `writeElement`, één eigenschap als XML-attribuut, writer gesloten
- [ ] `XxxDomParser` met `static domReadXML(String fileName)` die een gevuld multiobject teruggeeft

**JAXB**
- [ ] Basisklasse: volgorde van de tags, `@XmlAttribute`, tagnamen met koppelteken, `@XmlJavaTypeAdapter` voor `LocalDate`, default constructor
- [ ] Multiklasse: `@XmlRootElement`, `ArrayList` in plaats van `TreeSet`, getter en setter voor de list, `@XmlElement` op de setter
- [ ] `XxxJaxbParser` met `JaxbWriteXml(String, Object)` en generieke `JaxbReadXml(String, Class<T>)`
- [ ] De XML heeft dezelfde inhoud als die van StAX

**Gson**
- [ ] `XxxGsonParser` met `writeJson` en `readJson`, plus `LocalDateGsonAdapter`

**Testen**
- [ ] `ParserTest` met `@BeforeEach` en de testen `testStaxDom`, `testJaxb`, `testGson`
- [ ] Testreport bekeken: welke technologie is het snelst?

## De fragmenten uitgelegd
### De basisklasse met JAXB-annotaties
```java
@XmlType(propOrder = {"titel", "verschenen", "aantalPaginas"})
public class Boek {
    private String titel;
    private Genre genre;
    private LocalDate verschenen;
    private int aantalPaginas;

    public Boek() { }                         // nodig voor JAXB

    public Boek(String titel, Genre genre, LocalDate verschenen, int aantalPaginas) {
        this.titel = titel;
        this.genre = genre;
        this.verschenen = verschenen;
        this.aantalPaginas = aantalPaginas;
    }

    @XmlAttribute                             // <boek genre="ROMAN">, dus niet in propOrder
    public void setGenre(Genre genre) { this.genre = genre; }

    @XmlJavaTypeAdapter(LocalDateXmlAdapter.class)
    public void setVerschenen(LocalDate verschenen) { this.verschenen = verschenen; }

    @XmlElement(name = "aantal-paginas")      // XML-conventie: kleine letters met koppelteken
    public void setAantalPaginas(int aantalPaginas) { this.aantalPaginas = aantalPaginas; }
    // setTitel, getters, equals, hashCode ...
}
```
Leg uit: `genre` is een attribuut en staat dus niet in `propOrder`. `aantalPaginas` staat er wel in, met de Java-naam.

### De multiklasse
```java
@XmlRootElement(name = "boeken")
public class Boeken {
    private List<Boek> boekList = new ArrayList<>();

    public List<Boek> getBoekList() { return boekList; }

    @XmlElement(name = "boek")
    public void setBoekList(List<Boek> boekList) { this.boekList = boekList; }
    // add, equals, hashCode ...
}
```
`TreeSet` wordt `ArrayList` zodat JAXB een `List` kan vullen. Gevolg dat je moet kunnen noemen: je verliest **uniciteit en sortering**. Wil je geen dubbels, dan controleer je dat zelf in `add` met `contains`.

### Schrijven met StAX
```java
private final Boeken boeken;
private final FileWriter bestand;
private final XMLStreamWriter writer;

public BoekenStaxParser(Boeken boeken, String pad) throws IOException, XMLStreamException {
    this.boeken = boeken;
    this.bestand = new FileWriter(pad, StandardCharsets.UTF_8);
    this.writer = new IndentingXMLStreamWriter(
            XMLOutputFactory.newInstance().createXMLStreamWriter(bestand));
}

public void staxWriteXML() throws XMLStreamException, IOException {
    writer.writeStartDocument();
    writer.writeStartElement("boeken");
    for (Boek boek : boeken.getBoekList()) {
        writeElement(boek);
    }
    writer.writeEndElement();
    writer.writeEndDocument();
    writer.close();
    bestand.close();                       // writer.close() sluit het bestand zelf niet
}

private void writeElement(Boek boek) throws XMLStreamException {
    writer.writeStartElement("boek");
    writer.writeAttribute("genre", boek.getGenre().name());        // meteen na de start-tag
    writeTag("titel", boek.getTitel());
    writeTag("verschenen", boek.getVerschenen().toString());
    writeTag("aantal-paginas", String.valueOf(boek.getAantalPaginas()));
    writer.writeEndElement();
}

private void writeTag(String naam, String waarde) throws XMLStreamException {
    writer.writeStartElement(naam);
    writer.writeCharacters(waarde);
    writer.writeEndElement();
}
```
`writeTag` vermijdt dat je voor elke eigenschap drie regels herhaalt. Alles gaat eerst naar `String`: `name()` voor een enum, `toString()` voor een datum, `String.valueOf` voor een getal. `IndentingXMLStreamWriter` zorgt enkel voor de layout.

### Lezen met DOM
```java
public static Boeken domReadXML(String pad) throws Exception {
    Document doc = DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(new File(pad));
    Boeken boeken = new Boeken();
    NodeList nodes = doc.getDocumentElement().getChildNodes();
    for (int i = 0; i < nodes.getLength(); i++) {
        if (nodes.item(i).getNodeType() != Node.ELEMENT_NODE) continue;   // witruimte is ook een node
        Element e = (Element) nodes.item(i);
        boeken.getBoekList().add(new Boek(
                tekst(e, "titel"),
                Genre.valueOf(e.getAttribute("genre")),
                LocalDate.parse(tekst(e, "verschenen")),
                Integer.parseInt(tekst(e, "aantal-paginas"))));
    }
    return boeken;
}

private static String tekst(Element e, String tag) {
    return e.getElementsByTagName(tag).item(0).getTextContent();
}
```

### JAXB, generiek
```java
public static void jaxbWriteXml(String pad, Object root) throws JAXBException {
    Marshaller m = JAXBContext.newInstance(root.getClass()).createMarshaller();
    m.setProperty(Marshaller.JAXB_FORMATTED_OUTPUT, true);
    m.marshal(root, new File(pad));
}

public static <T> T jaxbReadXml(String pad, Class<T> type) throws JAXBException {
    Unmarshaller u = JAXBContext.newInstance(type).createUnmarshaller();
    return type.cast(u.unmarshal(new File(pad)));
}
```
`<T>` maakt de leesmethode bruikbaar voor elke multiklasse. De `Class<T>`-parameter is nodig omdat `T` tijdens het uitvoeren niet meer bestaat: JAXB moet weten welke klasse het moet maken. `type.cast` is een veilige cast zonder warning.

### Gson
```java
private static final Gson GSON = new GsonBuilder()
        .setPrettyPrinting()
        .registerTypeAdapter(LocalDate.class, new LocalDateGsonAdapter().nullSafe())
        .create();

public static void writeJson(Boeken boeken, String pad) throws IOException {
    try (FileWriter w = new FileWriter(pad, StandardCharsets.UTF_8)) {
        GSON.toJson(boeken, w);
    }
}

public static Boeken readJson(String pad) throws IOException {
    try (FileReader r = new FileReader(pad, StandardCharsets.UTF_8)) {
        return GSON.fromJson(r, Boeken.class);
    }
}
```
Schrijf je het multiobject weg, dan begint het bestand met `{` en zit de array onder `"boekList"`. Schrijf je enkel de `List` weg, dan begint het met `[`.

## Dit kan je gevraagd worden
Dit zijn oefenvragen op maat van de opgave, geen lijst van echte examenvragen.
1. **Voeg een eigenschap toe** (bv. `prijs`) en zorg dat alle testen groen blijven. Plaatsen: veld, getter en setter, constructor, `propOrder`, `writeElement`, `domReadXML`, `Data`. Gson hoeft niets extra.
2. **Maak van een element een attribuut** (of omgekeerd). Verplaats de annotatie, haal de naam uit `propOrder`, pas StAX en DOM aan.
3. **Schrijf alleen een deel weg**, bv. alle romans, naar een JSON-array.
4. **Laat een eigenschap weg** uit de XML en JSON.
5. **Lees met StAX in plaats van DOM.** Loop over de events en onthoud in welk element je zit.
6. **Bewijs dat je test iets waard is.** Zie de eerste typische fout.

## Typische fouten
- **Een test die te snel groen is.** Vergelijkt `equals` van je basisklasse alleen de naam, dan slaagt `assertEquals(origineel, ingelezen)` ook als alle andere velden verkeerd ingelezen zijn. Vergelijk dan per object ook de andere eigenschappen, of vergelijk de `toString()`.
- **Een getter die een kopie van de list teruggeeft.** JAXB kan bij het lezen de lijst uit de getter opvullen. Is dat een kopie, dan blijft je object leeg. In onze proef gaf dat een lege lijst zonder foutmelding.
- **Geen encoding meegeven aan `FileWriter`.** Voor Java 18 gebruikt die de standaard van het systeem. Op Windows leest een parser accenten dan verkeerd of gooit hij een fout. Geef `StandardCharsets.UTF_8` mee.
- **`writer.close()` alleen.** Dat sluit de onderliggende `FileWriter` niet. Sluit die ook.
- **Working directory.** `"datafiles/..."` is relatief. Via Gradle is dat de modulemap, in IntelliJ soms de projectmap.
- **Setters die streng valideren.** De lege constructor en JAXB lopen daar ook door. Een ongeldige standaardwaarde gooit dan een exception.

## Onthoud
- Wijzig je een eigenschap, loop dan altijd dezelfde weg: model, `propOrder`, StAX, DOM, data, test.
- `TreeSet` naar `ArrayList`: uniciteit en volgorde zijn weg.
- `Class<T>` is nodig door type erasure.
