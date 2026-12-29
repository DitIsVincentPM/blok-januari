const m = s => s.replaceAll('~', '`').trim() // ~ staat voor een backtick in de opgaven
const maak = (from, to, p = '') => ({ from, to, kind:'create', msg:`${to}(${p})`, alt:['', 'create', 'new', `new ${to}`, `create ${to}`] })
const NIET = 'Een `new` teken je met de soort **maakt object**.'
export default [
  { id:'seq-loop', lesson:'09-sequentiediagrammen', title:'Loop met een aanroep in een aanroep', type:'seq', parts:['UI', 'Bestelling', 'Bestellijn', 'Product', 'Korting'],
    q:m(`
~UI~ roept ~bestelling.getTotaal()~ op. Teken alles wat er dan gebeurt, ook wat binnen de andere methoden gebeurt. Schrijf op een pijl enkel ~methode(parameters)~, zonder ~resultaat =~ ervoor.

~~~java
public class Bestelling {
    private List<Bestellijn> lijnen;
    private Korting korting;

    public double getTotaal() {
        double som = 0;
        for (Bestellijn lijn : lijnen) {
            som += lijn.getSubtotaal();
        }
        return korting.pasToe(som);
    }
}
public class Bestellijn {
    private Product product;
    private int aantal;

    public double getSubtotaal() {
        return product.getPrijs() * aantal;
    }
}
~~~

~getPrijs()~ geeft gewoon een attribuut terug, en ~pasToe~ roept niets anders op.`),
    hints:['Een `for` wordt een loop. Wat staat er in de lus, en wat erna?', 'Tijdens `getSubtotaal()` loopt de code van Bestellijn. Wie stuurt dan het bericht `getPrijs()`?'],
    solution:[{ from:'UI', to:'Bestelling', msg:'getTotaal()' }, { kind:'loop', msg:'voor elke lijn in lijnen' }, { from:'Bestelling', to:'Bestellijn', msg:'getSubtotaal()' }, { from:'Bestellijn', to:'Product', msg:'getPrijs()', hint:'In welke klasse staat deze regel code?' }, { kind:'end' }, { from:'Bestelling', to:'Korting', msg:'pasToe(som)', hint:'Staat deze regel in of na de lus?' }] },

  { id:'seq-alt', lesson:'09-sequentiediagrammen', title:'alt, else en een nieuw object', type:'seq', parts:['UI', 'Parkeergarage', 'Overzicht', 'Ticket', 'Parkeerplaats', 'Slagboom', 'Infobord'],
    q:m(`
~UI~ roept ~garage.rijBinnen(nummerplaat)~ op. Zet de code om naar een sequentiediagram. Schrijf op een pijl enkel ~methode(parameters)~, zonder ~resultaat =~ ervoor. ${NIET.replaceAll('`', '~')}

~~~java
public class Parkeergarage {
    private Overzicht overzicht;
    private Slagboom slagboom;
    private Infobord bord;

    public void rijBinnen(String nummerplaat) {
        Parkeerplaats plaats = overzicht.zoekVrijePlaats();
        if (plaats != null) {
            Ticket ticket = new Ticket(nummerplaat, plaats);
            plaats.bezet();
            slagboom.open();
        } else {
            bord.toonVolzet();
        }
    }
}
~~~

De constructor van ~Ticket~ en de andere methoden roepen niets op.`),
    hints:['Er is een `else`, dus is het een `alt` en geen `opt`.', 'Je zoekt de plaats vóór je weet welke tak je neemt: die pijl staat boven het kader.', 'Vergeet het einde van het kader niet.'],
    solution:[{ from:'UI', to:'Parkeergarage', msg:'rijBinnen(nummerplaat)' }, { from:'Parkeergarage', to:'Overzicht', msg:'zoekVrijePlaats()' }, { kind:'alt', msg:'plaats gevonden' }, maak('Parkeergarage', 'Ticket', 'nummerplaat, plaats'), { from:'Parkeergarage', to:'Parkeerplaats', msg:'bezet()' }, { from:'Parkeergarage', to:'Slagboom', msg:'open()' }, { kind:'else', msg:'geen plaats' }, { from:'Parkeergarage', to:'Infobord', msg:'toonVolzet()' }, { kind:'end' }] },

  { id:'ssd-ticket', lesson:'07-ssd-contracten', title:'SSD: treintickets kopen', type:'seq', returns:true, parts:['Reiziger', 'Systeem', 'Betaaldienst'],
    q:m(`
Teken het systeemsequentiediagram van dit scenario, **met** antwoordpijlen.

1. De reiziger start een aankoop. Hij krijgt daar nog geen antwoord op.
2. Voor elke rit die hij wil, kiest hij een ticket. Telkens krijgt hij het tussentotaal terug.
3. Als hij alles gekozen heeft, bevestigt hij de aankoop. Hij krijgt het totaal terug.
4. Hij betaalt met zijn kaart. Het systeem laat eerst de externe betaaldienst het bedrag afschrijven en krijgt daarvan een bevestiging. Pas daarna krijgt de reiziger zijn tickets als antwoord op het betalen.

Ga ervan uit dat de betaling altijd lukt. Gebruik deze operaties (alfabetisch): ~betaal(kaart)~, ~bevestigAankoop()~, ~kiesTicket(bestemming, aantal)~, ~schrijfAf(kaart, bedrag)~, ~startAankoop()~.

Teken een antwoordpijl telkens als er volgens de tekst iets terugkomt. De tekst op een antwoordpijl kies je zelf.`),
    hints:['"Voor elke rit" is een loop. Het antwoord met het tussentotaal hoort er ook in.', 'Eén operatie gaat niet van de reiziger naar het systeem, maar van het systeem naar buiten.', 'Er zijn vier antwoordpijlen.'],
    solution:[{ from:'Reiziger', to:'Systeem', msg:'startAankoop()' }, { kind:'loop', msg:'voor elke rit' }, { from:'Reiziger', to:'Systeem', msg:'kiesTicket(bestemming, aantal)' }, { from:'Systeem', to:'Reiziger', kind:'return', msg:'tussentotaal' }, { kind:'end' }, { from:'Reiziger', to:'Systeem', msg:'bevestigAankoop()' }, { from:'Systeem', to:'Reiziger', kind:'return', msg:'totaal' }, { from:'Reiziger', to:'Systeem', msg:'betaal(kaart)' }, { from:'Systeem', to:'Betaaldienst', msg:'schrijfAf(kaart, bedrag)' }, { from:'Betaaldienst', to:'Systeem', kind:'return', msg:'bevestiging' }, { from:'Systeem', to:'Reiziger', kind:'return', msg:'tickets' }],
    why:'Elke pijl van de reiziger naar het systeem is een **systeemoperatie** en wordt later een methode van een controller. Het systeem blijft één zwarte doos: geen databank en geen klassen.' },

  { id:'seq-aggregaat', lesson:'11-controller-aggregaat-service', title:'Ontwerp zelf: de root bewaakt haar lijnen', type:'seq', parts:['UI', 'RekeningController', 'Rekening', 'Rekeninglijn', 'Gerecht'],
    q:m(`
Nu zonder code: je ontwerpt zelf. Een ober voegt een gerecht toe aan de rekening van een tafel.

~~~mermaid
classDiagram
class RekeningController {
  +voegToe(rekening, gerecht, aantal)
}
class Rekening {
  <<aggregate root>>
  -totaal
  +voegToe(gerecht, aantal)
}
class Rekeninglijn {
  -aantal
  ~getSubtotaal()
}
class Gerecht {
  -prijs
  +getPrijs()
}
RekeningController ..> Rekening
Rekening "1" *--> "*" Rekeninglijn
Rekeninglijn "*" --> "1" Gerecht
~~~

- ~UI~ roept ~voegToe(rekening, gerecht, aantal)~ op bij de controller. De controller geeft het bericht door aan de root.
- **Creator**: de klasse die de lijnen bevat, maakt de nieuwe lijn. ${NIET.replaceAll('`', '~')}
- Daarna vraagt de rekening aan die nieuwe lijn één keer het subtotaal, om haar attribuut ~totaal~ bij te werken.
- **Information Expert**: de lijn kent het aantal en het gerecht, en vraagt pas tijdens ~getSubtotaal()~ de prijs op.

Het toevoegen aan de lijst en het bijwerken van het eigen attribuut teken je niet.`).replace('  `getSubtotaal()\n', '  ~getSubtotaal()\n'),
    hints:['Van buiten het aggregaat komt er geen pijl toe bij Rekeninglijn.', 'De controller rekent niet en maakt niets: hij heeft maar één uitgaande pijl.', 'Vijf stappen, zonder kaders.'],
    solution:[{ from:'UI', to:'RekeningController', msg:'voegToe(rekening, gerecht, aantal)' }, { from:'RekeningController', to:'Rekening', msg:'voegToe(gerecht, aantal)' }, { ...maak('Rekening', 'Rekeninglijn', 'gerecht, aantal'), hint:'Creator: wie bevat de lijnen?' }, { from:'Rekening', to:'Rekeninglijn', msg:'getSubtotaal()' }, { from:'Rekeninglijn', to:'Gerecht', msg:'getPrijs()', hint:'Wie heeft de gegevens voor het subtotaal?' }] },

  { id:'seq-lagen', lesson:'36-lagenarchitectuur', title:'Controller, service, repository', type:'seq', parts:['UI', 'LidController', 'LidService', 'LidRepository', 'Lid', 'Abonnement'],
    q:m(`
~UI~ roept ~controller.verleng(lidId)~ op. Volg de oproep door alle lagen. Schrijf op een pijl enkel ~methode(parameters)~, zonder ~resultaat =~ ervoor.

~~~java
public class LidController {
    private final LidService service;
    public void verleng(long lidId) { service.verleng(lidId); }
}
public class LidService {
    private final LidRepository leden;
    public void verleng(long lidId) {
        Lid lid = leden.findById(lidId);
        if (lid.isActief()) {
            lid.verleng();
            leden.save(lid);
        }
    }
}
public class Lid {
    private boolean actief;
    private Abonnement abonnement;
    public boolean isActief() { return actief; }
    public void verleng() { abonnement.voegJaarToe(); }
}
~~~

~findById~ geeft altijd een bestaand lid terug. Wat er binnen de repository en binnen ~voegJaarToe()~ gebeurt, teken je niet.`),
    hints:['Het gevonden lid komt terug bij de service. De service praat er daarna zelf mee.', 'Drie verschillende klassen hebben een methode `verleng`. Kijk telkens naar het type van de variabele vóór de punt.', 'Een `if` zonder `else` is een opt.'],
    solution:[{ from:'UI', to:'LidController', msg:'verleng(lidId)' }, { from:'LidController', to:'LidService', msg:'verleng(lidId)' }, { from:'LidService', to:'LidRepository', msg:'findById(lidId)' }, { from:'LidService', to:'Lid', msg:'isActief()', hint:'De repository geeft het lid enkel terug. Wie stelt de vraag?' }, { kind:'opt', msg:'lid is actief' }, { from:'LidService', to:'Lid', msg:'verleng()' }, { from:'Lid', to:'Abonnement', msg:'voegJaarToe()' }, { from:'LidService', to:'LidRepository', msg:'save(lid)' }, { kind:'end' }] },

  { id:'fiets-seq', lesson:'60-oefenexamen-1', title:'FietsDepot: reserveren door alle lagen', type:'seq', parts:['Website', 'VerhuurController', 'VerhuurService', 'KlantRepository', 'VerhuringRepository', 'FietsRepository', 'Verhuring', 'Fiets', 'Model', 'Verhuurlijn'],
    q:m(`
Examenniveau. ~Website~ roept ~controller.reserveer(klantId, framenummers, periode)~ op. Een fiets die in die periode niet vrij is, wordt overgeslagen. Schrijf op een pijl enkel ~methode(parameters)~, zonder ~resultaat =~ ervoor. ${NIET.replaceAll('`', '~')}

~~~java
public class VerhuurController {
    private final VerhuurService service;
    public void reserveer(long klantId, List<String> framenummers, Periode periode) {
        service.reserveer(klantId, framenummers, periode);
    }
}
public class VerhuurService {
    private final KlantRepository klanten;
    private final FietsRepository fietsen;
    private final VerhuringRepository verhuringen;

    public void reserveer(long klantId, List<String> framenummers, Periode periode) {
        Klant klant = klanten.findById(klantId);
        Verhuring verhuring = new Verhuring(klant, periode);
        for (String nummer : framenummers) {
            boolean vrij = verhuringen.isVrij(nummer, periode);
            if (vrij) {
                Fiets fiets = fietsen.findById(nummer);
                verhuring.voegToe(fiets);
            }
        }
        verhuringen.save(verhuring);
    }
}
public class Verhuring {
    private final List<Verhuurlijn> lijnen = new ArrayList<>();
    public void voegToe(Fiets fiets) {
        double prijs = fiets.getDagprijs();
        lijnen.add(new Verhuurlijn(fiets, prijs));
    }
}
public class Fiets {
    private Model model;
    public double getDagprijs() { return model.getDagprijs(); }
}
~~~

Niet te tekenen: ~lijnen.add~, wat er binnen de repositories gebeurt, en de constructors zelf (die roepen niets op).`),
    hints:['Werk regel per regel in de service en spring in een methode zodra ze opgeroepen wordt.', 'De opt zit volledig binnen de loop. Je sluit dus twee kaders na elkaar.', 'Tijdens `voegToe` is Verhuring aan het woord, tijdens `getDagprijs` eerst Verhuring en dan Fiets.'],
    solution:[{ from:'Website', to:'VerhuurController', msg:'reserveer(klantId, framenummers, periode)' }, { from:'VerhuurController', to:'VerhuurService', msg:'reserveer(klantId, framenummers, periode)' }, { from:'VerhuurService', to:'KlantRepository', msg:'findById(klantId)' }, maak('VerhuurService', 'Verhuring', 'klant, periode'), { kind:'loop', msg:'voor elk framenummer' }, { from:'VerhuurService', to:'VerhuringRepository', msg:'isVrij(nummer, periode)' }, { kind:'opt', msg:'vrij' }, { from:'VerhuurService', to:'FietsRepository', msg:'findById(nummer)' }, { from:'VerhuurService', to:'Verhuring', msg:'voegToe(fiets)' }, { from:'Verhuring', to:'Fiets', msg:'getDagprijs()' }, { from:'Fiets', to:'Model', msg:'getDagprijs()' }, maak('Verhuring', 'Verhuurlijn', 'fiets, prijs'), { kind:'end' }, { kind:'end' }, { from:'VerhuurService', to:'VerhuringRepository', msg:'save(verhuring)' }],
    why:'`Verhuring` maakt haar eigen lijnen (Creator). De zoekvraag over alle verhuringen heen gaat via de repository. Bewaren gebeurt één keer, na de lus, voor het hele aggregaat.' },

  { id:'herstel-seq', lesson:'61-oefenexamen-2', title:'HerstelPunt: herstelling afwerken en melden', type:'seq', parts:['Balie', 'HerstellingController', 'HerstellingService', 'HerstellingRepository', 'Herstelling', 'Status', 'KlaarMelding'],
    q:m(`
Examenniveau, zonder code. Teken het sequentiediagram van ~werkAf(id)~ voor **HerstelPunt**, in drie lagen.

- De ~Balie~ stuurt ~werkAf(id)~ naar ~HerstellingController~. Die geeft hetzelfde bericht door aan ~HerstellingService~.
- De service haalt de herstelling op bij ~HerstellingRepository~ met ~findById(id)~.
- De service vraagt aan de gevonden ~Herstelling~ om zichzelf af te werken: ~werkAf()~.
- Het ontwerp gebruikt **State**: de herstelling beslist niet zelf maar geeft ~werkAf()~ door aan haar huidige ~Status~. De nieuwe toestand die terugkomt, teken je niet.
- Daarna bewaart de service de herstelling via dezelfde repository met ~save(herstelling)~.
- Pas na het bewaren verwittigt de service elke aangesloten ~KlaarMelding~ met ~herstellingKlaar(herstelling)~ (**Observer**).

Ga ervan uit dat alles lukt: fouten teken je niet.`),
    hints:['Wie coördineert? Daar vertrekken de meeste pijlen.', '"Elke aangesloten melding" wijst op een kader.', 'De mail hoort niet in het domeinobject: de meldingen vertrekken bij de service.'],
    solution:[{ from:'Balie', to:'HerstellingController', msg:'werkAf(id)' }, { from:'HerstellingController', to:'HerstellingService', msg:'werkAf(id)' }, { from:'HerstellingService', to:'HerstellingRepository', msg:'findById(id)' }, { from:'HerstellingService', to:'Herstelling', msg:'werkAf()' }, { from:'Herstelling', to:'Status', msg:'werkAf()' }, { from:'HerstellingService', to:'HerstellingRepository', msg:'save(herstelling)' }, { kind:'loop', msg:'voor elke melding' }, { from:'HerstellingService', to:'KlaarMelding', msg:'herstellingKlaar(herstelling)' }, { kind:'end' }],
    why:'Melden vóór het bewaren is een fout: mislukt het bewaren, dan kreeg de klant al een mail over een toestel dat volgens het systeem nog niet klaar is.' },
]
