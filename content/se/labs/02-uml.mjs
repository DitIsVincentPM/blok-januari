const m = s => s.replaceAll('~', '`').trim() // ~ staat voor een backtick in de opgaven
const I = 'interface'
export default [
  { id:'dom-historiek', lesson:'05-domeinmodel', title:'Verbeter het model: historiek', type:'uml',
    q:m(`
Je krijgt een domeinmodel waarin elke medewerker bij één afdeling hoort. De personeelsdienst wil ook deze vraag kunnen beantwoorden: *"Op welke afdeling werkte An op 1 maart 2024, en wat verdiende ze toen?"* Dat kan nu niet.

Verbeter het model:

- Voeg een klasse **Tewerkstelling** toe met een ~periode~ en een ~loon~. Het loon wordt per tewerkstelling afgesproken.
- Een tewerkstelling hoort bij precies één medewerker en bij precies één afdeling.
- Een medewerker staat pas in het systeem vanaf zijn eerste tewerkstelling. Later kunnen er meer bijkomen.
- Een afdeling kan veel tewerkstellingen hebben. Een nieuwe afdeling heeft er nog geen.
- Teken gewone associaties en laat geen verband staan dat je uit de rest kan afleiden.`),
    hints:['De tussenklasse komt tussen Medewerker en Afdeling.', 'De oude rechtstreekse lijn is nu overbodig: verwijder ze.'],
    start:{ classes:[{ name:'Medewerker', attrs:['naam'], methods:[] }, { name:'Afdeling', attrs:['code'], methods:[] }], rels:[{ from:'Medewerker', to:'Afdeling', type:'assoc', fm:'*', tm:'1' }] },
    solution:{ classes:[{ name:'Medewerker', attrs:['naam'] }, { name:'Afdeling', attrs:['code'] }, { name:'Tewerkstelling', attrs:['periode', 'loon'] }],
      rels:[{ from:'Medewerker', to:'Tewerkstelling', type:'assoc', fm:'1', tm:'1..*', hint:'Kan een medewerker in het systeem staan zonder tewerkstelling?' }, { from:'Afdeling', to:'Tewerkstelling', type:'assoc', fm:'1', tm:'*' }] },
    why:'De huidige afdeling vind je via de tewerkstelling die nu loopt. Een extra lijn van Medewerker naar Afdeling zou dezelfde informatie twee keer bewaren.' },

  { id:'dcd-code', lesson:'10-ontwerpklassediagram', title:'Van Java-code naar klassendiagram', type:'uml',
    q:m(`
Teken het ontwerpklassendiagram van deze code.

~~~java
public interface Betaalbaar {
    double getPrijs();
}
public abstract class Activiteit implements Betaalbaar {
    private String naam;
    protected double basisprijs;
}
public class Workshop extends Activiteit {
    private double materiaalkost;
    public double getPrijs() { return basisprijs + materiaalkost; }
}
public class Lezing extends Activiteit {
    private Spreker spreker;          // altijd ingevuld
    public double getPrijs() { return basisprijs; }
}
public class Spreker {
    private String specialiteit;
}
public class Programma {
    private List<Activiteit> activiteiten = new ArrayList<>();
    public void voegToe(Activiteit a) { activiteiten.add(a); }
    public double getTotaal() { /* som van getPrijs() van elke activiteit */ }
}
public class ProgrammaPrinter {
    public void druk(Programma programma) { System.out.println(programma.getTotaal()); }
}
~~~

Afspraken:

- Zet een methode in elke klasse waar ze in de code staat. Types en zichtbaarheid mag je weglaten.
- Heeft een klasse een attribuut van een andere klasse uit de code, teken dan een **associatie met pijl**, met de multipliciteit aan de pijlpunt. Het hoeft dan niet ook nog als attribuut.
- Gebruikt een klasse een andere enkel als parameter, teken dan een **afhankelijkheid** (stippelpijl).
- Eén lijn per paar klassen: heb je al een volle pijl, dan komt er geen stippelpijl bij.`),
    hints:['Begin met `extends` en `implements`: driehoeken wijzen naar het algemene.', 'Welke twee klassen hebben een attribuut van een andere klasse uit de code?', '`ProgrammaPrinter` bewaart het programma niet.'],
    solution:{ classes:[{ name:'Betaalbaar', stereo:I, methods:['+getPrijs() double'] }, { name:'Activiteit', stereo:'abstract', attrs:['-naam: String', '#basisprijs: double'] }, { name:'Workshop', attrs:['-materiaalkost: double'], methods:['+getPrijs() double'] }, { name:'Lezing', methods:['+getPrijs() double'] }, { name:'Spreker', attrs:['-specialiteit: String'] }, { name:'Programma', methods:['+voegToe(a: Activiteit) void', '+getTotaal() double'] }, { name:'ProgrammaPrinter', methods:['+druk(programma: Programma) void'] }],
      rels:[{ from:'Activiteit', to:'Betaalbaar', type:'impl', hint:'Kijk naar extends en implements.' }, { from:'Workshop', to:'Activiteit', type:'inherit' }, { from:'Lezing', to:'Activiteit', type:'inherit' }, { from:'Lezing', to:'Spreker', type:'nav', alt:['agg'], tm:'1' }, { from:'Programma', to:'Activiteit', type:'nav', alt:['agg', 'comp'], tm:'*', hint:'Een List is nul of meer.' }, { from:'ProgrammaPrinter', to:'Programma', type:'dep', hint:'Attribuut of enkel parameter?' }] } },

  { id:'dcd-rol', lesson:'10-ontwerpklassediagram', title:'Verbeter het ontwerp: rol in plaats van overerving', type:'uml',
    q:m(`
Een dierentuin heeft verzorgers en gidsen. In het gegeven ontwerp zijn dat subklassen van ~Medewerker~. Nu wordt verzorger An óók gids, en Bob stopt als gids en wordt verzorger. Een object kan niet van klasse veranderen, dus dit ontwerp werkt niet.

Verbeter het:

- ~Medewerker~ (~naam~) blijft één object en **heeft** rollen.
- Voeg een abstracte klasse ~Rol~ toe met een ~beginDatum~.
- ~Verzorger~ (~diploma~) en ~Gids~ (~talen~) worden soorten rollen.
- Een medewerker heeft altijd minstens één rol en kan er meerdere tegelijk hebben. Een rol hoort bij precies één medewerker.
- De medewerker kent zijn rollen, een rol kent haar medewerker niet. Teken dat verband als **associatie met pijl**.`),
    hints:['Verwijder eerst de twee overervingen die niet kloppen.', '"Is een" geldt nu tussen Gids en Rol, "heeft een" tussen Medewerker en Rol.'],
    start:{ classes:[{ name:'Medewerker', attrs:['naam'], methods:[] }, { name:'Verzorger', attrs:['diploma'], methods:[] }, { name:'Gids', attrs:['talen'], methods:[] }], rels:[{ from:'Verzorger', to:'Medewerker', type:'inherit' }, { from:'Gids', to:'Medewerker', type:'inherit' }] },
    solution:{ classes:[{ name:'Medewerker', attrs:['naam'] }, { name:'Rol', stereo:'abstract', attrs:['beginDatum'] }, { name:'Verzorger', attrs:['diploma'] }, { name:'Gids', attrs:['talen'] }],
      rels:[{ from:'Medewerker', to:'Rol', type:'nav', alt:['agg', 'comp'], fm:'1', tm:'1..*' }, { from:'Verzorger', to:'Rol', type:'inherit' }, { from:'Gids', to:'Rol', type:'inherit' }] },
    why:'Bob van rol wisselen is nu een rol verwijderen en een andere toevoegen. Het object `Medewerker` en alle verwijzingen ernaar blijven bestaan.' },

  { id:'uml-dip', lesson:'30-solid', title:'Verbeter het ontwerp: Dependency Inversion', type:'uml',
    q:m(`
Het gegeven diagram hoort bij deze code:

~~~java
public class ReservatieService {
    private final SmtpMelder melder = new SmtpMelder();
    private final MySqlOpslag opslag = new MySqlOpslag();

    public void reserveer(Reservatie r) {
        opslag.bewaar(r);
        melder.meld(r);
    }
}
~~~

De service hangt vast aan twee concrete klassen. Pas **Dependency Inversion** toe:

- Maak een interface ~Melder~ met de methode ~meld~ en een interface ~Opslag~ met de methode ~bewaar~.
- ~ReservatieService~ heeft enkel nog attributen van die twee interfacetypes (associatie met pijl). Ze krijgt de objecten via haar constructor.
- ~SmtpMelder~ en ~MySqlOpslag~ blijven bestaan en implementeren de interfaces.
- Er komt een tweede manier van melden bij: ~SmsMelder~.

De klasse ~Reservatie~ en de constructor teken je niet. In ~SmsMelder~ hoef je de methode niet te herhalen.`),
    hints:['Naar welke klassen mag er vanuit ReservatieService nog een pijl vertrekken?', 'De stippellijn met driehoek vertrekt bij de concrete klasse en wijst naar de interface.'],
    start:{ classes:[{ name:'ReservatieService', attrs:[], methods:['+reserveer(r)'] }, { name:'SmtpMelder', attrs:[], methods:['+meld(r)'] }, { name:'MySqlOpslag', attrs:[], methods:['+bewaar(r)'] }], rels:[{ from:'ReservatieService', to:'SmtpMelder', type:'nav' }, { from:'ReservatieService', to:'MySqlOpslag', type:'nav' }] },
    solution:{ classes:[{ name:'ReservatieService', methods:['+reserveer(r)'] }, { name:'Melder', stereo:I, methods:['+meld(r)'] }, { name:'Opslag', stereo:I, methods:['+bewaar(r)'] }, { name:'SmtpMelder', methods:['+meld(r)'] }, { name:'SmsMelder' }, { name:'MySqlOpslag', methods:['+bewaar(r)'] }],
      rels:[{ from:'ReservatieService', to:'Melder', type:'nav', alt:['agg'] }, { from:'ReservatieService', to:'Opslag', type:'nav', alt:['agg'] }, { from:'SmtpMelder', to:'Melder', type:'impl' }, { from:'SmsMelder', to:'Melder', type:'impl' }, { from:'MySqlOpslag', to:'Opslag', type:'impl' }] },
    why:'Eerst wees de pijl van de service naar het technische detail. Nu wijst het detail naar de interface: de afhankelijkheid is omgekeerd. `SmsMelder` toevoegen raakte de service niet (OCP).' },

  { id:'uml-isp', lesson:'31-solid-oefeningen', title:'Verbeter het ontwerp: te brede interface', type:'uml',
    q:m(`
In het gegeven diagram moet elk toestel de brede interface ~MediaSpeler~ implementeren. Een ~Radio~ gooit daardoor een ~UnsupportedOperationException~ in ~speelVideo~ en ~neemOp~.

| Toestel | speelAudio | speelVideo | neemOp |
|---|---|---|---|
| ~Radio~ | ja | nee | nee |
| ~Televisie~ | ja | ja | nee |
| ~Recorder~ | ja | nee | ja |

De ~Wekker~ heeft een attribuut waarmee hij 's morgens geluid afspeelt. Hij gebruikt enkel ~speelAudio~.

Pas **Interface Segregation** toe:

- Vervang ~MediaSpeler~ door drie interfaces met elk één methode: ~AudioSpeler~ (~speelAudio~), ~VideoSpeler~ (~speelVideo~) en ~Opnemer~ (~neemOp~). Ze erven niet van elkaar.
- Elk toestel implementeert enkel wat het kan.
- ~Wekker~ hangt af van zo weinig mogelijk (associatie met pijl).

De methoden hoef je in de toestellen niet te herhalen.`),
    hints:['Verwijder de klasse MediaSpeler: haar relaties verdwijnen dan mee.', 'Tel de ja-vakjes in de tabel: zoveel implementatiepijlen heb je nodig.'],
    start:{ classes:[{ name:'MediaSpeler', stereo:I, attrs:[], methods:['+speelAudio()', '+speelVideo()', '+neemOp()'] }, ...['Radio', 'Televisie', 'Recorder', 'Wekker'].map(name => ({ name, attrs:[], methods:[] }))], rels:[...['Radio', 'Televisie', 'Recorder'].map(from => ({ from, to:'MediaSpeler', type:'impl' })), { from:'Wekker', to:'MediaSpeler', type:'nav' }] },
    solution:{ classes:[{ name:'AudioSpeler', stereo:I, methods:['+speelAudio()'] }, { name:'VideoSpeler', stereo:I, methods:['+speelVideo()'] }, { name:'Opnemer', stereo:I, methods:['+neemOp()'] }, { name:'Radio' }, { name:'Televisie' }, { name:'Recorder' }, { name:'Wekker' }],
      rels:[{ from:'Radio', to:'AudioSpeler', type:'impl' }, { from:'Televisie', to:'AudioSpeler', type:'impl' }, { from:'Televisie', to:'VideoSpeler', type:'impl' }, { from:'Recorder', to:'AudioSpeler', type:'impl' }, { from:'Recorder', to:'Opnemer', type:'impl' }, { from:'Wekker', to:'AudioSpeler', type:'nav', alt:['agg'] }] },
    why:'De lege of gooiende methoden zijn weg, en daarmee ook het Liskov-probleem. Wijzigt `neemOp`, dan merken de radio en de wekker daar niets van.' },

  { id:'uml-factory', lesson:'34-gof-creatie', title:'Factory: de client kent de klassen niet', type:'uml',
    q:m(`
Een tandarts stuurt herinneringen. Afhankelijk van het kanaal wordt een mail of een sms gemaakt. De klasse ~Herinnering~ mag de concrete klassen niet kennen.

- Interface ~Melding~ met de methode ~verstuur~. Er zijn twee implementaties: ~MailMelding~ en ~SmsMelding~.
- ~MeldingFactory~ heeft een statische methode ~maak(kanaal)~. Die maakt met ~new~ een van de twee en geeft ze terug als ~Melding~.
- ~Herinnering~ roept in haar constructor ~MeldingFactory.maak(kanaal)~ op. Ze bewaart het resultaat in een attribuut van het type ~Melding~. De factory zelf bewaart ze niet.

Teken een attribuut als **associatie met pijl**. Teken het gebruik zonder te bewaren (~new~ of een statische oproep) als **afhankelijkheid**. Voor het returntype van ~maak~ teken je geen extra lijn. De methode ~verstuur~ hoef je in de implementaties niet te herhalen.`),
    hints:['Er vertrekken twee pijlen bij Herinnering, elk van een ander soort.', 'Wie schrijft `new MailMelding()`? Alleen die klasse hangt ervan af.'],
    solution:{ classes:[{ name:'Melding', stereo:I, methods:['+verstuur()'] }, { name:'MailMelding' }, { name:'SmsMelding' }, { name:'MeldingFactory', methods:['+maak(kanaal)$ Melding'] }, { name:'Herinnering' }],
      rels:[{ from:'MailMelding', to:'Melding', type:'impl' }, { from:'SmsMelding', to:'Melding', type:'impl' }, { from:'MeldingFactory', to:'MailMelding', type:'dep' }, { from:'MeldingFactory', to:'SmsMelding', type:'dep' }, { from:'Herinnering', to:'MeldingFactory', type:'dep' }, { from:'Herinnering', to:'Melding', type:'nav', alt:['agg', 'comp'] }] },
    why:'De keuze staat op één plaats. Een nieuw kanaal betekent een nieuwe klasse en één aanpassing in de factory; `Herinnering` blijft dicht. Het is geen Abstract Factory, want er is maar één soort product.' },

  { id:'uml-adapter', lesson:'35-gof-oefeningen', title:'Adapter: een externe bibliotheek inpassen', type:'uml',
    q:m(`
~RouteService~ (methode ~plan~) werkt met een attribuut van het interfacetype ~Kaartdienst~. Die interface heeft één methode: ~berekenAfstand(van, naar)~, in kilometer.

Je koopt de bibliotheek ~GeoLib~. Die klasse heeft enkel ~distanceInMeters(a, b)~. Je mag ~GeoLib~ **niet** wijzigen, en ~RouteService~ en ~Kaartdienst~ ook niet.

Teken het klassendiagram met een **object adapter** ~GeoLibAdapter~:

- hij is bruikbaar als ~Kaartdienst~;
- hij bewaart een ~GeoLib~-object als attribuut en geeft het werk eraan door.

Teken attributen van een ander type als **associatie met pijl**. Zet in elke klasse de methoden die ze zelf heeft, ook ~berekenAfstand~ in de adapter.`),
    hints:['Wijs eerst de rollen toe: client, target, adapter en adaptee.', 'De adapter heeft twee lijnen: één naar wat men verwacht en één naar wat je hebt.', 'Een object adapter erft niet van de bibliotheekklasse.'],
    solution:{ classes:[{ name:'RouteService', methods:['+plan()'] }, { name:'Kaartdienst', stereo:I, methods:['+berekenAfstand(van, naar) double'] }, { name:'GeoLibAdapter', methods:['+berekenAfstand(van, naar) double'] }, { name:'GeoLib', methods:['+distanceInMeters(a, b) int'] }],
      rels:[{ from:'RouteService', to:'Kaartdienst', type:'nav', alt:['agg'] }, { from:'GeoLibAdapter', to:'Kaartdienst', type:'impl' }, { from:'GeoLibAdapter', to:'GeoLib', type:'nav', alt:['agg', 'comp'], hint:'Delegatie is een attribuut, geen overerving.' }] },
    why:'Rollen: `RouteService` is de client, `Kaartdienst` de target, `GeoLib` de adaptee. In `berekenAfstand` staat enkel de vertaling: `return geoLib.distanceInMeters(van, naar) / 1000.0;`' },

  { id:'uml-tabellen', lesson:'41-persistentie', title:'Terug van tabellen naar klassen', type:'uml',
    q:m(`
Een collega gaf je enkel dit logisch datamodel. Teken het **domeinmodel** dat erbij hoort, met gewone associaties zonder richting.

~~~text
cursussen(cursus_id PK, titel)
lesgevers(lesgever_id PK, specialiteit)
cursus_lesgevers(cursus_id PK FK, lesgever_id PK FK)
lokalen(lokaal_id PK, code)
sessies(sessie_id PK, datum, cursus_id FK NOT NULL, lokaal_id FK NULL)
deelnemers(deelnemer_id PK, naam)
inschrijvingen(cursus_id PK FK, deelnemer_id PK FK, betaald)
~~~

- Klassen heten zoals de tabel, in het enkelvoud: ~Cursus~, ~Lesgever~, ~Lokaal~, ~Sessie~, ~Deelnemer~, ~Inschrijving~.
- Id's en vreemde sleutels horen niet in een domeinmodel. De andere kolommen worden attributen.
- Een tussentabel **zonder** extra kolommen wordt geen klasse maar een associatie. Een tussentabel **met** een extra kolom wordt wel een klasse.
- Dat er minstens één rij moet zijn, kan je in deze tabellen niet zien. Schrijf aan een veel-kant dus altijd ~*~.`),
    hints:['De kant met de vreemde sleutel is de veel-kant.', '`NOT NULL` wordt `1`, `NULL` wordt `0..1`.', 'Welke van de twee tussentabellen heeft een kolom die geen sleutel is?'],
    solution:{ classes:[{ name:'Cursus', attrs:['titel'] }, { name:'Lesgever', attrs:['specialiteit'] }, { name:'Lokaal', attrs:['code'] }, { name:'Sessie', attrs:['datum'] }, { name:'Deelnemer', attrs:['naam'] }, { name:'Inschrijving', attrs:['betaald'] }],
      rels:[{ from:'Cursus', to:'Lesgever', type:'assoc', fm:'*', tm:'*' }, { from:'Cursus', to:'Sessie', type:'assoc', alt:['comp', 'agg'], fm:'1', tm:'*' }, { from:'Lokaal', to:'Sessie', type:'assoc', fm:'0..1', tm:'*', hint:'Mag lokaal_id leeg zijn?' }, { from:'Cursus', to:'Inschrijving', type:'assoc', alt:['comp', 'agg'], fm:'1', tm:'*' }, { from:'Deelnemer', to:'Inschrijving', type:'assoc', alt:['comp', 'agg'], fm:'1', tm:'*' }] } },

  { id:'fiets-domein', lesson:'60-oefenexamen-1', title:'FietsDepot: domeinmodel op examenniveau', type:'uml',
    q:m(`
Teken het domeinmodel van **FietsDepot**.

> Elke **vestiging** heeft een naam en een adres. Een **fiets** heeft een framenummer, staat in precies één vestiging en is van precies één **model** (merk, naam, dagprijs). Een nieuwe vestiging kan nog leeg zijn, en van een nieuw model zijn er misschien nog geen fietsen. Sommige fietsen zijn een **EBike**; daarvan houdt men ook de batterijcapaciteit bij.
>
> Een **klant** (naam, email) kan zich registreren zonder iets te huren en kan later vaak huren. Een **verhuring** hoort bij één klant, geldt voor een periode en bevat één of meer fietsen. Bij het terugbrengen noteert men de datum (~teruggebrachtOp~).
>
> De prijs van een model kan later wijzigen. Daarom bestaat een verhuring uit een **verhuurlijn** per gehuurde fiets, met de dagprijs op het moment van de reservatie. Een fiets kan in de loop van de tijd in veel verhuurlijnen voorkomen, of nog in geen enkele.
>
> Per verhuurlijn registreert men hoogstens één keer **schade** (omschrijving, kost).

Afspraken: adres en periode zijn attributen. Verhuurlijnen en schade bestaan niet zonder de verhuring: teken die twee verbanden als **compositie**. De andere verbanden zijn gewone associaties of overerving.`),
    hints:['Er zijn acht klassen.', 'De dagprijs komt twee keer voor: de huidige prijs en de prijs van toen.', 'Een verhuring kent haar fietsen via de lijnen. Een extra lijn van Verhuring naar Fiets is dubbel.', 'Bij compositie is het geheel het beginpunt (from).'],
    solution:{ classes:[{ name:'Vestiging', attrs:['naam', 'adres'] }, { name:'Model', alt:['Fietsmodel'], attrs:['merk', 'naam', 'dagprijs'] }, { name:'Fiets', attrs:['framenummer'] }, { name:'EBike', alt:['ElektrischeFiets'], attrs:['batterijcapaciteit'] }, { name:'Klant', attrs:['naam', 'email'] }, { name:'Verhuring', attrs:['periode', 'teruggebrachtOp'] }, { name:'Verhuurlijn', alt:['Verhuringlijn', 'Verhuringslijn'], attrs:['dagprijs'] }, { name:'Schade', alt:['Schademelding', 'Schadegeval'], attrs:['omschrijving', 'kost'] }],
      rels:[{ from:'Vestiging', to:'Fiets', type:'assoc', alt:['agg'], fm:'1', tm:'*' }, { from:'Model', to:'Fiets', type:'assoc', fm:'1', tm:'*' }, { from:'EBike', to:'Fiets', type:'inherit' }, { from:'Klant', to:'Verhuring', type:'assoc', fm:'1', tm:'*' }, { from:'Verhuring', to:'Verhuurlijn', type:'comp', fm:'1', tm:'1..*' }, { from:'Fiets', to:'Verhuurlijn', type:'assoc', fm:'1', tm:'*' }, { from:'Verhuurlijn', to:'Schade', type:'comp', fm:'1', tm:'0..1' }] } },

  { id:'fiets-korting', lesson:'60-oefenexamen-1', title:'FietsDepot: kortingen met Strategy en Composite', type:'uml',
    q:m(`
Marketing van FietsDepot bedenkt vaak nieuwe kortingen, en kortingen kunnen gecombineerd worden. Teken het klassendiagram van de oplossing.

- ~PrijsService~ heeft een methode ~bereken~. Ze heeft als attribuut precies één korting en weet niet welke soort het is.
- De interface ~Korting~ heeft de methode ~pasToe~.
- Er zijn drie gewone kortingen: ~LangeDuurKorting~, ~PercentageKorting~ en ~VasteKorting~.
- ~GecombineerdeKorting~ is zelf ook bruikbaar als korting. Ze bevat nul of meer kortingen van eender welke soort, ook andere gecombineerde. Met ~voegToe~ komt er een bij.

Teken het attribuut van ~PrijsService~ als **associatie met pijl** en de inhoud van ~GecombineerdeKorting~ als **aggregatie**, telkens met de multipliciteit aan de kant van de korting. De methode ~pasToe~ hoef je in de vier klassen niet te herhalen.`),
    hints:['Verwisselbare berekeningen achter één interface: Strategy.', 'Bij Composite heeft de groep twee lijnen naar dezelfde interface: "is een" en "bevat veel".'],
    solution:{ classes:[{ name:'PrijsService', methods:['+bereken(basis, dagen) double'] }, { name:'Korting', stereo:I, methods:['+pasToe(prijs, dagen) double'] }, { name:'LangeDuurKorting' }, { name:'PercentageKorting' }, { name:'VasteKorting' }, { name:'GecombineerdeKorting', methods:['+voegToe(k: Korting) void'] }],
      rels:[{ from:'PrijsService', to:'Korting', type:'nav', alt:['agg'], tm:'1' }, { from:'LangeDuurKorting', to:'Korting', type:'impl' }, { from:'PercentageKorting', to:'Korting', type:'impl' }, { from:'VasteKorting', to:'Korting', type:'impl' }, { from:'GecombineerdeKorting', to:'Korting', type:'impl', hint:'Deze klasse heeft twee verschillende lijnen naar Korting.' }, { from:'GecombineerdeKorting', to:'Korting', type:'agg', alt:['nav', 'comp'], tm:'*', hint:'Deze klasse heeft twee verschillende lijnen naar Korting.' }] },
    why:'**Strategy**: `PrijsService` gebruikt een verwisselbare berekening. **Composite**: een groep kortingen gedraagt zich als één korting. Een nieuwe actie is een nieuwe klasse (OCP).' },
]
