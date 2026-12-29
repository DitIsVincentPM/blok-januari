const m = s => s.replaceAll('~', '`').trim() // ~ staat voor een backtick in de opgaven
const r = String.raw, COMPILE = 'Zolang de gevraagde types nog niet bestaan, geven de tests een compileerfout. Dat is normaal: die verdwijnt als je klaar bent.'
const VELDEN = r`  static List<Field> velden(Class<?> c) {
    return Arrays.stream(c.getDeclaredFields()).filter(f -> !Modifier.isStatic(f.getModifiers()) && !f.isSynthetic()).toList();
  }`
export default [
  { id:'java-geld', lesson:'06-ddd', title:'Value object: Geld', type:'java',
    q:m(`
~Geld~ is nu een gewone klasse die iedereen kan wijzigen. Maak er een echt **value object** van.

1. De klasse is ~final~, alle attributen zijn ~private final~, er zijn geen setters.
2. De constructor ~Geld(long cent, String munt)~ controleert zijn invoer: een negatief bedrag, of een munt die ~null~ of leeg is (ook enkel spaties), geeft een ~IllegalArgumentException~. Nul cent mag.
3. ~plus(Geld ander)~ en ~maal(int factor)~ geven een **nieuw** object terug en veranderen niets aan de bestaande objecten.
4. ~plus~ met een andere munt geeft een ~IllegalArgumentException~.
5. Twee objecten met hetzelfde bedrag en dezelfde munt zijn gelijk (~equals~ en ~hashCode~).

~getCent()~ en ~getMunt()~ blijven bestaan. Een ~record~ mag ook, als je die twee methoden behoudt.`),
    hints:['Begin met `final` en verwijder de setters. De compiler toont dan wat nog moet wijzigen.', '`return new Geld(cent + ander.cent, munt);`', 'Strings vergelijk je met `equals`, niet met `==`. `Objects.hash(cent, munt)` maakt een hashcode.'],
    files:{ 'Geld.java':r`public class Geld {
  private long cent;
  private String munt;

  public Geld(long cent, String munt) {
    this.cent = cent;
    this.munt = munt;
  }

  public long getCent() { return cent; }
  public String getMunt() { return munt; }
  public void setCent(long cent) { this.cent = cent; }
  public void setMunt(String munt) { this.munt = munt; }

  public Geld plus(Geld ander) {
    this.cent += ander.cent;
    return this;
  }

  public Geld maal(int factor) {
    this.cent *= factor;
    return this;
  }
}
` },
    solution:{ 'Geld.java':r`import java.util.Objects;

public final class Geld {
  private final long cent;
  private final String munt;

  public Geld(long cent, String munt) {
    if (cent < 0) throw new IllegalArgumentException("Bedrag mag niet negatief zijn");
    if (munt == null || munt.isBlank()) throw new IllegalArgumentException("Munt is verplicht");
    this.cent = cent;
    this.munt = munt;
  }

  public long getCent() { return cent; }
  public String getMunt() { return munt; }

  public Geld plus(Geld ander) {
    if (!munt.equals(ander.munt)) throw new IllegalArgumentException("Verschillende munten");
    return new Geld(cent + ander.cent, munt);
  }

  public Geld maal(int factor) {
    return new Geld(cent * factor, munt);
  }

  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Geld)) return false;
    Geld ander = (Geld) o;
    return cent == ander.cent && munt.equals(ander.munt);
  }

  @Override
  public int hashCode() { return Objects.hash(cent, munt); }

  @Override
  public String toString() { return cent + " cent " + munt; }
}
` },
    tests:r`import java.lang.reflect.*;
import java.util.*;

public class Tests {
${VELDEN}
  static Geld eur(long cent) { return new Geld(cent, new String("EUR")); }

  public static void main(String[] args) {
    T.ok("de klasse is final", () -> Modifier.isFinal(Geld.class.getModifiers()));
    T.ok("alle attributen zijn private final", () -> velden(Geld.class).stream().allMatch(f -> Modifier.isPrivate(f.getModifiers()) && Modifier.isFinal(f.getModifiers())));
    T.ok("er zijn geen setters", () -> Arrays.stream(Geld.class.getDeclaredMethods()).noneMatch(x -> x.getName().startsWith("set")));
    T.eq("getters", "350 EUR", () -> eur(350).getCent() + " " + eur(350).getMunt());
    T.eq("nul cent mag", 0L, () -> eur(0).getCent());
    T.gooit("negatief bedrag", IllegalArgumentException.class, () -> eur(-1));
    T.gooit("munt null", IllegalArgumentException.class, () -> new Geld(1, null));
    T.gooit("munt met enkel spaties", IllegalArgumentException.class, () -> new Geld(1, "  "));
    T.eq("plus telt op", 500L, () -> eur(350).plus(eur(150)).getCent());
    T.eq("maal vermenigvuldigt", 1050L, () -> eur(350).maal(3).getCent());
    T.eq("plus en maal laten de oude objecten met rust", "350 150", () -> {
      Geld a = eur(350), b = eur(150);
      a.plus(b); a.maal(3);
      return a.getCent() + " " + b.getCent();
    });
    T.gooit("plus met een andere munt", IllegalArgumentException.class, () -> eur(1).plus(new Geld(1, "USD")));
    T.ok("zelfde waarde is gelijk", () -> eur(350).equals(eur(350)));
    T.ok("ander bedrag of andere munt is niet gelijk", () -> !eur(350).equals(eur(351)) && !eur(350).equals(new Geld(350, "USD")));
    T.ok("niet gelijk aan null of een ander type", () -> !eur(350).equals(null) && !eur(350).equals("350 EUR"));
    T.eq("een HashSet herkent dubbels", 1, () -> new HashSet<>(List.of(eur(350), eur(100).plus(eur(250)))).size());
  }
}
`,
    why:'Bestaat een `Geld`-object, dan is het geldig. Geen enkele andere klasse moet dat nog controleren, en delen is veilig omdat niemand het kan wijzigen.' },

  { id:'java-aggregaat', lesson:'11-controller-aggregaat-service', title:'Aggregaat: de kassabon bewaakt zijn regels', type:'java',
    q:m(`
~Kassabon~ is de aggregate root, ~Bonlijn~ hoort erin. Nu kan iedereen de lijnen rechtstreeks aanpassen. Laat de root zijn regels bewaken:

1. ~voegToe(product, aantal, centPerStuk)~: een aantal kleiner dan 1 of een negatieve prijs geeft een ~IllegalArgumentException~. Er komt dan geen lijn bij.
2. ~sluitAf()~: een lege bon afsluiten geeft een ~IllegalStateException~.
3. Op een afgesloten bon geven ~voegToe~ en nog eens ~sluitAf~ een ~IllegalStateException~.
4. ~getLijnen()~ geeft de lijnen terug, maar wie die lijst probeert te wijzigen, verandert de bon **niet**.
5. Alle attributen van ~Kassabon~ en ~Bonlijn~ zijn ~private~. Een ~Bonlijn~ kan na het maken niet meer wijzigen: attributen ~final~, geen setters.
6. Enkel code in hetzelfde package mag een ~Bonlijn~ maken: haar constructor is niet ~public~.

~getTotaal()~ geeft de som in cent, ~isAfgesloten()~ of de bon dicht is.`),
    hints:['Controleer eerst alles, wijzig pas daarna.', '`List.copyOf(lijnen)` of `Collections.unmodifiableList(lijnen)`.', 'Een constructor zonder `public`, `protected` of `private` is zichtbaar in het package.'],
    files:{ 'Kassabon.java':r`import java.util.*;

public class Kassabon {
  public List<Bonlijn> lijnen = new ArrayList<>();
  public boolean afgesloten;

  public void voegToe(String product, int aantal, long centPerStuk) {
    lijnen.add(new Bonlijn(product, aantal, centPerStuk));
  }

  public void sluitAf() { afgesloten = true; }
  public boolean isAfgesloten() { return afgesloten; }
  public List<Bonlijn> getLijnen() { return lijnen; }

  public long getTotaal() {
    long som = 0;
    for (Bonlijn lijn : lijnen) som += lijn.getSubtotaal();
    return som;
  }
}
`, 'Bonlijn.java':r`public class Bonlijn {
  private String product;
  private int aantal;
  private long centPerStuk;

  public Bonlijn(String product, int aantal, long centPerStuk) {
    this.product = product;
    this.aantal = aantal;
    this.centPerStuk = centPerStuk;
  }

  public String getProduct() { return product; }
  public int getAantal() { return aantal; }
  public void setAantal(int aantal) { this.aantal = aantal; }
  public long getSubtotaal() { return aantal * centPerStuk; }
}
` },
    solution:{ 'Kassabon.java':r`import java.util.*;

public class Kassabon {
  private final List<Bonlijn> lijnen = new ArrayList<>();
  private boolean afgesloten;

  public void voegToe(String product, int aantal, long centPerStuk) {
    controleerOpen();
    if (aantal < 1) throw new IllegalArgumentException("Aantal moet minstens 1 zijn");
    if (centPerStuk < 0) throw new IllegalArgumentException("Prijs mag niet negatief zijn");
    lijnen.add(new Bonlijn(product, aantal, centPerStuk));
  }

  public void sluitAf() {
    controleerOpen();
    if (lijnen.isEmpty()) throw new IllegalStateException("Een lege bon kan je niet afsluiten");
    afgesloten = true;
  }

  private void controleerOpen() {
    if (afgesloten) throw new IllegalStateException("De bon is al afgesloten");
  }

  public boolean isAfgesloten() { return afgesloten; }
  public List<Bonlijn> getLijnen() { return List.copyOf(lijnen); }

  public long getTotaal() {
    long som = 0;
    for (Bonlijn lijn : lijnen) som += lijn.getSubtotaal();
    return som;
  }
}
`, 'Bonlijn.java':r`public class Bonlijn {
  private final String product;
  private final int aantal;
  private final long centPerStuk;

  Bonlijn(String product, int aantal, long centPerStuk) {
    this.product = product;
    this.aantal = aantal;
    this.centPerStuk = centPerStuk;
  }

  public String getProduct() { return product; }
  public int getAantal() { return aantal; }
  public long getSubtotaal() { return aantal * centPerStuk; }
}
` },
    tests:r`import java.lang.reflect.*;
import java.util.*;

public class Tests {
${VELDEN}
  static Kassabon bon() {
    Kassabon b = new Kassabon();
    b.voegToe("koffie", 2, 250);
    b.voegToe("taart", 1, 400);
    return b;
  }
  static void probeer(Runnable r) { try { r.run(); } catch (RuntimeException e) { /* weigeren mag */ } }

  public static void main(String[] args) {
    T.eq("totaal van twee lijnen", 900L, () -> bon().getTotaal());
    T.eq("gratis product mag", 0L, () -> { Kassabon b = new Kassabon(); b.voegToe("water", 1, 0); return b.getTotaal(); });
    T.gooit("aantal 0", IllegalArgumentException.class, () -> bon().voegToe("thee", 0, 200));
    T.gooit("negatieve prijs", IllegalArgumentException.class, () -> bon().voegToe("thee", 1, -1));
    T.eq("geweigerde lijn komt er niet bij", 2, () -> {
      Kassabon b = bon();
      probeer(() -> b.voegToe("thee", 0, 200));
      probeer(() -> b.voegToe("thee", 1, -1));
      return b.getLijnen().size();
    });
    T.gooit("lege bon afsluiten", IllegalStateException.class, () -> new Kassabon().sluitAf());
    T.ok("bon met lijnen afsluiten lukt", () -> { Kassabon b = bon(); b.sluitAf(); return b.isAfgesloten(); });
    T.gooit("voegToe na afsluiten", IllegalStateException.class, () -> { Kassabon b = bon(); b.sluitAf(); b.voegToe("thee", 1, 200); });
    T.gooit("twee keer afsluiten", IllegalStateException.class, () -> { Kassabon b = bon(); b.sluitAf(); b.sluitAf(); });
    T.eq("de lijst wijzigen raakt de bon niet", 900L, () -> {
      Kassabon b = bon();
      probeer(() -> b.getLijnen().clear());
      probeer(() -> b.getLijnen().remove(0));
      return b.getTotaal();
    });
    T.ok("alle attributen van Kassabon zijn private", () -> velden(Kassabon.class).stream().allMatch(f -> Modifier.isPrivate(f.getModifiers())));
    T.ok("alle attributen van Bonlijn zijn private final", () -> velden(Bonlijn.class).stream().allMatch(f -> Modifier.isPrivate(f.getModifiers()) && Modifier.isFinal(f.getModifiers())));
    T.ok("Bonlijn heeft geen setters", () -> Arrays.stream(Bonlijn.class.getDeclaredMethods()).noneMatch(x -> x.getName().startsWith("set")));
    T.eq("Bonlijn heeft geen publieke constructor", 0, () -> Bonlijn.class.getConstructors().length);
  }
}
` },

  { id:'java-strategy', lesson:'33-gof-structuur-gedrag', title:'Refactor een if-ketting naar Strategy', type:'java',
    q:m(`
Elke nieuwe verzendwijze vraagt nu een extra ~else if~ in ~Verzendservice~. Vervang de ketting door het pattern **Strategy**.

- Interface ~Verzendwijze~ met precies één methode: ~double kost(double kg)~.
- Drie klassen die ze implementeren, met een constructor zonder parameters: ~Standaard~, ~Expres~ en ~Afhalen~. Het gedrag blijft zoals in de startcode.
- ~Verzendservice~ krijgt haar strategie via de constructor ~Verzendservice(Verzendwijze wijze)~. Met ~setWijze(Verzendwijze wijze)~ kan je ze later wisselen.
- ~bereken(double kg)~ delegeert naar de strategie. De oude methode met ~String soort~ verdwijnt.

De tests voegen zelf een nieuwe verzendwijze toe, zonder ~Verzendservice~ te wijzigen. ${COMPILE}`),
    hints:['Elke tak van de if-ketting wordt de body van `kost` in een eigen klasse.', '`Verzendservice` heeft één attribuut van het type `Verzendwijze` en geen enkele `if` meer.', 'Methoden uit een interface zijn `public`, dus schrijf je ook in de klasse `public double kost(double kg)`.'],
    files:{ 'Verzendservice.java':r`public class Verzendservice {
  public double bereken(double kg, String soort) {
    if (soort.equals("STANDAARD")) {
      return kg <= 2 ? 5 : 8;
    } else if (soort.equals("EXPRES")) {
      return 10 + 2 * kg;
    } else if (soort.equals("AFHALEN")) {
      return 0;
    }
    throw new IllegalArgumentException("Onbekende soort: " + soort);
  }
}
`, 'Verzendwijze.java':'// Schrijf hier de interface Verzendwijze.\n', 'Standaard.java':'// Schrijf hier de klasse Standaard.\n', 'Expres.java':'// Schrijf hier de klasse Expres.\n', 'Afhalen.java':'// Schrijf hier de klasse Afhalen.\n' },
    solution:{ 'Verzendservice.java':r`public class Verzendservice {
  private Verzendwijze wijze;

  public Verzendservice(Verzendwijze wijze) { this.wijze = wijze; }

  public void setWijze(Verzendwijze wijze) { this.wijze = wijze; }

  public double bereken(double kg) { return wijze.kost(kg); }
}
`, 'Verzendwijze.java':r`public interface Verzendwijze {
  double kost(double kg);
}
`, 'Standaard.java':r`public class Standaard implements Verzendwijze {
  public double kost(double kg) { return kg <= 2 ? 5 : 8; }
}
`, 'Expres.java':r`public class Expres implements Verzendwijze {
  public double kost(double kg) { return 10 + 2 * kg; }
}
`, 'Afhalen.java':r`public class Afhalen implements Verzendwijze {
  public double kost(double kg) { return 0; }
}
` },
    tests:r`import java.util.*;

public class Tests {
  // Een nieuwe strategie, bedacht na het schrijven van Verzendservice.
  static class Drone implements Verzendwijze {
    public double kost(double kg) { return 100 * kg; }
  }

  public static void main(String[] args) {
    T.ok("Verzendwijze is een interface", () -> Verzendwijze.class.isInterface());
    T.eq("standaard tot en met 2 kg", 5.0, () -> new Verzendservice(new Standaard()).bereken(2));
    T.eq("standaard boven 2 kg", 8.0, () -> new Verzendservice(new Standaard()).bereken(2.1));
    T.eq("expres van 3 kg", 16.0, () -> new Verzendservice(new Expres()).bereken(3));
    T.eq("afhalen is gratis", 0.0, () -> new Verzendservice(new Afhalen()).bereken(50));
    T.eq("nieuwe strategie zonder wijziging", 150.0, () -> new Verzendservice(new Drone()).bereken(1.5));
    T.eq("ook een lambda is een strategie", 7.0, () -> new Verzendservice(kg -> kg + 4).bereken(3));
    T.eq("wisselen tijdens de uitvoering", "5.0 0.0", () -> {
      Verzendservice s = new Verzendservice(new Standaard());
      double eerst = s.bereken(1);
      s.setWijze(new Afhalen());
      return eerst + " " + s.bereken(1);
    });
    T.ok("bereken krijgt geen String meer", () -> Arrays.stream(Verzendservice.class.getDeclaredMethods()).noneMatch(x -> List.of(x.getParameterTypes()).contains(String.class)));
  }
}
`,
    why:'De client kiest de strategie, `Verzendservice` voert ze enkel uit. Open voor uitbreiding, gesloten voor wijziging.' },

  { id:'java-observer', lesson:'33-gof-structuur-gedrag', title:'Observer: de thermometer kent zijn luisteraars niet', type:'java',
    q:m(`
~Thermometer~ maakt nu zelf een ~Scherm~ en een ~Alarm~. Elk nieuw toestel vraagt een wijziging in ~Thermometer~. Pas **Observer** toe.

- Interface ~TemperatuurLuisteraar~ met precies één methode: ~void gewijzigd(double oud, double nieuw)~.
- ~Scherm~ en ~Alarm~ implementeren die interface. Hun gedrag blijft gelijk: het scherm toont de nieuwe temperatuur, het alarm staat aan als de nieuwe temperatuur hoger is dan 30.
- ~Thermometer~ heeft een constructor zonder parameters en begint op 20.0. Hij krijgt ~abonneer(luisteraar)~ en ~zegOp(luisteraar)~.
- ~setTemperatuur~ verwittigt alle luisteraars, **nadat** de temperatuur gewijzigd is. Is de nieuwe waarde gelijk aan de oude, dan verwittigt hij niemand.
- ~Thermometer~ heeft geen attribuut van het type ~Scherm~ of ~Alarm~.
- Een luisteraar mag zich afmelden terwijl hij verwittigd wordt. De andere luisteraars krijgen de melding dan nog altijd.

${COMPILE}`),
    hints:['Bewaar een `List<TemperatuurLuisteraar>`.', 'Onthoud de oude waarde in een lokale variabele vóór je ze overschrijft.', 'Een lijst wijzigen terwijl je erover loopt, geeft een `ConcurrentModificationException`. Loop over een kopie.'],
    files:{ 'Thermometer.java':r`public class Thermometer {
  private double temperatuur = 20.0;
  private final Scherm scherm = new Scherm();
  private final Alarm alarm = new Alarm();

  public double getTemperatuur() { return temperatuur; }

  public void setTemperatuur(double nieuw) {
    temperatuur = nieuw;
    scherm.toon(nieuw);
    alarm.controleer(nieuw);
  }
}
`, 'TemperatuurLuisteraar.java':'// Schrijf hier de interface TemperatuurLuisteraar.\n', 'Scherm.java':r`public class Scherm {
  private String tekst = "";

  public void toon(double temperatuur) { tekst = temperatuur + " graden"; }
  public String getTekst() { return tekst; }
}
`, 'Alarm.java':r`public class Alarm {
  private boolean aan;

  public void controleer(double temperatuur) { aan = temperatuur > 30; }
  public boolean isAan() { return aan; }
}
` },
    solution:{ 'Thermometer.java':r`import java.util.*;

public class Thermometer {
  private final List<TemperatuurLuisteraar> luisteraars = new ArrayList<>();
  private double temperatuur = 20.0;

  public void abonneer(TemperatuurLuisteraar luisteraar) { luisteraars.add(luisteraar); }
  public void zegOp(TemperatuurLuisteraar luisteraar) { luisteraars.remove(luisteraar); }

  public double getTemperatuur() { return temperatuur; }

  public void setTemperatuur(double nieuw) {
    if (nieuw == temperatuur) return;
    double oud = temperatuur;
    temperatuur = nieuw;
    for (TemperatuurLuisteraar l : List.copyOf(luisteraars)) {
      l.gewijzigd(oud, nieuw);
    }
  }
}
`, 'TemperatuurLuisteraar.java':r`public interface TemperatuurLuisteraar {
  void gewijzigd(double oud, double nieuw);
}
`, 'Scherm.java':r`public class Scherm implements TemperatuurLuisteraar {
  private String tekst = "";

  public void gewijzigd(double oud, double nieuw) { tekst = nieuw + " graden"; }
  public String getTekst() { return tekst; }
}
`, 'Alarm.java':r`public class Alarm implements TemperatuurLuisteraar {
  private boolean aan;

  public void gewijzigd(double oud, double nieuw) { aan = nieuw > 30; }
  public boolean isAan() { return aan; }
}
` },
    tests:r`import java.lang.reflect.*;
import java.util.*;

public class Tests {
${VELDEN}
  public static void main(String[] args) {
    T.eq("scherm toont de nieuwe temperatuur", "21.5 graden", () -> {
      Thermometer t = new Thermometer(); Scherm s = new Scherm();
      t.abonneer(s); t.setTemperatuur(21.5);
      return s.getTekst();
    });
    T.eq("alarm: 30 is uit, 31 is aan, 25 is weer uit", "false true false", () -> {
      Thermometer t = new Thermometer(); Alarm a = new Alarm(); t.abonneer(a);
      t.setTemperatuur(30); String uit = "" + a.isAan();
      t.setTemperatuur(31); uit += " " + a.isAan();
      t.setTemperatuur(25); return uit + " " + a.isAan();
    });
    T.eq("elke luisteraar krijgt oud en nieuw", List.of("a 20.0 22.0", "b 20.0 22.0"), () -> {
      Thermometer t = new Thermometer(); List<String> log = new ArrayList<>();
      t.abonneer((oud, nieuw) -> log.add("a " + oud + " " + nieuw));
      t.abonneer((oud, nieuw) -> log.add("b " + oud + " " + nieuw));
      t.setTemperatuur(22); Collections.sort(log);
      return log;
    });
    T.eq("melding komt na de wijziging", List.of(23.0), () -> {
      Thermometer t = new Thermometer(); List<Double> gezien = new ArrayList<>();
      t.abonneer((oud, nieuw) -> gezien.add(t.getTemperatuur()));
      t.setTemperatuur(23);
      return gezien;
    });
    T.eq("zelfde temperatuur geeft geen melding", 1, () -> {
      Thermometer t = new Thermometer(); List<Double> log = new ArrayList<>();
      t.abonneer((oud, nieuw) -> log.add(nieuw));
      t.setTemperatuur(20.0); t.setTemperatuur(24); t.setTemperatuur(24);
      return log.size();
    });
    T.eq("na zegOp geen melding meer", "24.0 graden", () -> {
      Thermometer t = new Thermometer(); Scherm s = new Scherm();
      t.abonneer(s); t.setTemperatuur(24); t.zegOp(s); t.setTemperatuur(25);
      return s.getTekst();
    });
    T.eq("afmelden tijdens de melding", "1 2 2", () -> {
      Thermometer t = new Thermometer(); int[] n = new int[3];
      t.abonneer(new TemperatuurLuisteraar() {
        public void gewijzigd(double oud, double nieuw) { n[0]++; t.zegOp(this); }
      });
      t.abonneer((oud, nieuw) -> n[1]++);
      t.abonneer((oud, nieuw) -> n[2]++);
      t.setTemperatuur(1); t.setTemperatuur(2);
      return n[0] + " " + n[1] + " " + n[2];
    });
    T.ok("Thermometer kent geen Scherm of Alarm", () -> velden(Thermometer.class).stream().noneMatch(f -> f.getType() == Scherm.class || f.getType() == Alarm.class));
  }
}
` },

  { id:'java-di', lesson:'38-dependency-injection', title:'Van hard gecodeerde new naar constructor-injectie', type:'java',
    q:m(`
~HerinneringService~ maakt zelf een databank- en een mailobject. Je kan haar daardoor niet testen zonder echte databank. Herwerk naar **constructor-injectie**.

- Interface ~AfspraakRepository~: ~List<Afspraak> findByDatum(LocalDate datum)~.
- Interface ~Melder~: ~void meld(String email, String tekst)~.
- ~MySqlAfspraakRepository~ en ~SmtpMelder~ implementeren elk hun interface.
- ~HerinneringService(AfspraakRepository afspraken, Melder melder)~ bewaart beide in ~private final~ attributen van het **interfacetype**. Er staat geen ~new~ van een hulpobject meer in de klasse.
- Het gedrag van ~herinner(datum)~ blijft: elke afspraak van die dag die niet geannuleerd is, krijgt een melding met de tekst ~Herinnering: ~ gevolgd door de omschrijving, bijvoorbeeld ~Herinnering: tandarts~. De methode geeft het aantal verstuurde meldingen terug.

De tests geven een nep-repository en een nep-melder mee. ${COMPILE}`),
    hints:['Zet de methodekoppen van de twee concrete klassen in de interfaces.', 'Vergeet `import java.time.LocalDate;` en `import java.util.List;` niet in de interface.', 'Vervang `= new ...()` bij de attributen door toekenningen in de constructor.'],
    support:{ 'Afspraak.java':r`import java.time.LocalDate;

public record Afspraak(LocalDate datum, String email, String omschrijving, boolean geannuleerd) {}
` },
    files:{ 'HerinneringService.java':r`import java.time.LocalDate;

public class HerinneringService {
  private final MySqlAfspraakRepository afspraken = new MySqlAfspraakRepository();
  private final SmtpMelder melder = new SmtpMelder();

  public int herinner(LocalDate datum) {
    int aantal = 0;
    for (Afspraak a : afspraken.findByDatum(datum)) {
      if (!a.geannuleerd()) {
        melder.meld(a.email(), "Herinnering: " + a.omschrijving());
        aantal++;
      }
    }
    return aantal;
  }
}
`, 'AfspraakRepository.java':'// Schrijf hier de interface AfspraakRepository.\n', 'Melder.java':'// Schrijf hier de interface Melder.\n', 'MySqlAfspraakRepository.java':r`import java.time.LocalDate;
import java.util.List;

public class MySqlAfspraakRepository {
  public List<Afspraak> findByDatum(LocalDate datum) {
    throw new IllegalStateException("Geen verbinding met de databank");
  }
}
`, 'SmtpMelder.java':r`public class SmtpMelder {
  public void meld(String email, String tekst) {
    throw new IllegalStateException("Geen verbinding met de mailserver");
  }
}
` },
    solution:{ 'HerinneringService.java':r`import java.time.LocalDate;

public class HerinneringService {
  private final AfspraakRepository afspraken;
  private final Melder melder;

  public HerinneringService(AfspraakRepository afspraken, Melder melder) {
    this.afspraken = afspraken;
    this.melder = melder;
  }

  public int herinner(LocalDate datum) {
    int aantal = 0;
    for (Afspraak a : afspraken.findByDatum(datum)) {
      if (!a.geannuleerd()) {
        melder.meld(a.email(), "Herinnering: " + a.omschrijving());
        aantal++;
      }
    }
    return aantal;
  }
}
`, 'AfspraakRepository.java':r`import java.time.LocalDate;
import java.util.List;

public interface AfspraakRepository {
  List<Afspraak> findByDatum(LocalDate datum);
}
`, 'Melder.java':r`public interface Melder {
  void meld(String email, String tekst);
}
`, 'MySqlAfspraakRepository.java':r`import java.time.LocalDate;
import java.util.List;

public class MySqlAfspraakRepository implements AfspraakRepository {
  public List<Afspraak> findByDatum(LocalDate datum) {
    throw new IllegalStateException("Geen verbinding met de databank");
  }
}
`, 'SmtpMelder.java':r`public class SmtpMelder implements Melder {
  public void meld(String email, String tekst) {
    throw new IllegalStateException("Geen verbinding met de mailserver");
  }
}
` },
    tests:r`import java.lang.reflect.*;
import java.time.LocalDate;
import java.util.*;

public class Tests {
${VELDEN}
  static final LocalDate DAG = LocalDate.of(2027, 1, 26);

  // Fake: een repository die een lijst in het geheugen gebruikt.
  static class NepRepository implements AfspraakRepository {
    final List<Afspraak> alle = new ArrayList<>();
    public List<Afspraak> findByDatum(LocalDate datum) {
      return alle.stream().filter(a -> a.datum().equals(datum)).toList();
    }
  }
  static NepRepository repo() {
    NepRepository r = new NepRepository();
    r.alle.add(new Afspraak(DAG, "an@x.be", "tandarts", false));
    r.alle.add(new Afspraak(DAG, "bob@x.be", "kapper", true));
    r.alle.add(new Afspraak(DAG.plusDays(1), "cas@x.be", "garage", false));
    r.alle.add(new Afspraak(DAG, "dee@x.be", "oogarts", false));
    return r;
  }

  public static void main(String[] args) {
    T.eq("juiste personen krijgen de juiste tekst", List.of("an@x.be Herinnering: tandarts", "dee@x.be Herinnering: oogarts"), () -> {
      List<String> verstuurd = new ArrayList<>();          // spy
      new HerinneringService(repo(), (email, tekst) -> verstuurd.add(email + " " + tekst)).herinner(DAG);
      return verstuurd;
    });
    T.eq("geeft het aantal meldingen terug", 2, () -> new HerinneringService(repo(), (email, tekst) -> { }).herinner(DAG));
    T.eq("dag zonder afspraken", 0, () -> new HerinneringService(repo(), (email, tekst) -> { }).herinner(DAG.plusYears(1)));
    T.ok("attributen zijn private final", () -> velden(HerinneringService.class).stream().allMatch(f -> Modifier.isPrivate(f.getModifiers()) && Modifier.isFinal(f.getModifiers())));
    T.ok("attributen hebben het interfacetype", () -> {
      var types = velden(HerinneringService.class).stream().map(Field::getType).toList();
      return types.contains(AfspraakRepository.class) && types.contains(Melder.class) && !types.contains(MySqlAfspraakRepository.class) && !types.contains(SmtpMelder.class);
    });
    T.ok("er is geen constructor zonder parameters", () -> Arrays.stream(HerinneringService.class.getDeclaredConstructors()).noneMatch(c -> c.getParameterCount() == 0));
    T.ok("de echte klassen implementeren de interfaces", () -> AfspraakRepository.class.isAssignableFrom(MySqlAfspraakRepository.class) && Melder.class.isAssignableFrom(SmtpMelder.class));
  }
}
`,
    why:'**Inversion**: de service hangt af van interfaces. **Injection**: iemand anders geeft de objecten mee. In een Spring-toepassing is dat de container, in de test ben jij dat.' },

  { id:'java-steps', lesson:'40-cucumber', title:'Step definitions schrijven', type:'java',
    q:m(`
Schrijf de step definitions voor deze feature. ~Spaarkaart~ is gegeven en af.

~~~gherkin
Feature: Gratis koffie met een spaarkaart

  Scenario: Genoeg stempels
    Given een spaarkaart met 12 stempels
    When de klant een gratis koffie vraagt
    Then heeft de kaart nog 2 stempels

  Scenario: Te weinig stempels
    Given een spaarkaart met 9 stempels
    When de klant een gratis koffie vraagt
    Then wordt de vraag geweigerd met "Te weinig stempels"
    And heeft de kaart nog 9 stempels
~~~

- Schrijf vier publieke methoden in ~SpaarkaartSteps~, met ~@Given~, ~@When~ of ~@Then~ en de tekst van de stap. Gebruik ~{int}~ en ~{string}~ voor de waarden.
- ~wisselIn()~ gooit een ~IllegalStateException~ als er te weinig stempels zijn. Vang die op in de ~When~ en controleer de boodschap in de ~Then~.
- Controleer met ~Assertions.assertEquals(verwacht, werkelijk)~.

Cucumber zelf zit niet in deze oefenomgeving. ~MiniCucumber~ bootst na wat je nodig hebt: tekst koppelen aan methoden, parameters doorgeven en een nieuw stepobject per scenario. De tests laten ook scenario's met een **foute** verwachting lopen: die moeten falen.`),
    hints:['Deel de kaart en de exception tussen de stappen via attributen.', '`@Given("een spaarkaart met {int} stempels")` hoort bij een methode met één parameter `int aantal`.', 'Schrijf in de `When`: `try { kaart.wisselIn(); } catch (IllegalStateException e) { fout = e; }`'],
    support:{ 'Spaarkaart.java':r`public class Spaarkaart {
  private int stempels;

  public Spaarkaart(int stempels) { this.stempels = stempels; }

  public int getStempels() { return stempels; }

  /** Ruilt 10 stempels voor een gratis koffie. */
  public void wisselIn() {
    if (stempels < 10) throw new IllegalStateException("Te weinig stempels");
    stempels -= 10;
  }
}
`, 'Given.java':'import java.lang.annotation.*;\n\n@Retention(RetentionPolicy.RUNTIME)\npublic @interface Given { String value(); }\n', 'When.java':'import java.lang.annotation.*;\n\n@Retention(RetentionPolicy.RUNTIME)\npublic @interface When { String value(); }\n', 'Then.java':'import java.lang.annotation.*;\n\n@Retention(RetentionPolicy.RUNTIME)\npublic @interface Then { String value(); }\n',
      'Assertions.java':r`import java.util.Objects;

public class Assertions {
  public static void assertEquals(Object verwacht, Object werkelijk) {
    if (!Objects.equals(verwacht, werkelijk)) throw new AssertionError("verwacht " + verwacht + " maar kreeg " + werkelijk);
  }
}
`, 'MiniCucumber.java':r`import java.lang.reflect.*;
import java.util.*;
import java.util.regex.*;

/** Voert de stappen van één scenario uit op een nieuw stepobject. */
public class MiniCucumber {
  static String tekst(Method m) {
    if (m.isAnnotationPresent(Given.class)) return m.getAnnotation(Given.class).value();
    if (m.isAnnotationPresent(When.class)) return m.getAnnotation(When.class).value();
    if (m.isAnnotationPresent(Then.class)) return m.getAnnotation(Then.class).value();
    return null;
  }

  public static void voerUit(Class<?> steps, String... stappen) throws Throwable {
    Constructor<?> c = steps.getDeclaredConstructor();
    c.setAccessible(true);
    Object doel = c.newInstance();
    for (String stap : stappen) {
      String zin = stap.replaceFirst("^(Given|When|Then|And|But) ", "");
      boolean gevonden = false;
      for (Method m : steps.getDeclaredMethods()) {
        if (tekst(m) == null) continue;
        String patroon = ("\\Q" + tekst(m) + "\\E").replace("{int}", "\\E(-?\\d+)\\Q").replace("{string}", "\\E(\"[^\"]*\")\\Q");
        Matcher x = Pattern.compile(patroon).matcher(zin);
        if (!x.matches()) continue;
        Object[] args = new Object[x.groupCount()];
        for (int i = 0; i < args.length; i++) {
          String g = x.group(i + 1);
          args[i] = g.startsWith("\"") ? (Object) g.substring(1, g.length() - 1) : (Object) Integer.valueOf(g);
        }
        m.setAccessible(true);
        try { m.invoke(doel, args); }
        catch (InvocationTargetException e) { throw e.getCause(); }
        gevonden = true;
        break;
      }
      if (!gevonden) throw new NoSuchMethodException("Geen step definition voor: " + zin);
    }
  }
}
` },
    files:{ 'SpaarkaartSteps.java':r`public class SpaarkaartSteps {
  private Spaarkaart kaart;

  @Given("een spaarkaart met {int} stempels")
  public void eenSpaarkaart(int aantal) {
    // vul aan
  }

  // schrijf hier de andere step definitions
}
` },
    solution:{ 'SpaarkaartSteps.java':r`public class SpaarkaartSteps {
  private Spaarkaart kaart;
  private IllegalStateException fout;

  @Given("een spaarkaart met {int} stempels")
  public void eenSpaarkaart(int aantal) { kaart = new Spaarkaart(aantal); }

  @When("de klant een gratis koffie vraagt")
  public void vraagtKoffie() {
    try {
      kaart.wisselIn();
    } catch (IllegalStateException e) {
      fout = e;
    }
  }

  @Then("heeft de kaart nog {int} stempels")
  public void heeftNog(int verwacht) { Assertions.assertEquals(verwacht, kaart.getStempels()); }

  @Then("wordt de vraag geweigerd met {string}")
  public void geweigerd(String boodschap) { Assertions.assertEquals(boodschap, fout.getMessage()); }
}
` },
    tests:r`public class Tests {
  static final String VRAAG = "When de klant een gratis koffie vraagt";

  // Lukt het scenario? Een ontbrekende step definition is altijd een fout.
  static boolean slaagt(String... stappen) throws Throwable {
    try { MiniCucumber.voerUit(SpaarkaartSteps.class, stappen); return true; }
    catch (NoSuchMethodException e) { throw e; }
    catch (Throwable e) { return false; }
  }
  static void scenario(String naam, String... stappen) {
    T.eq(naam, "geslaagd", () -> {
      try { MiniCucumber.voerUit(SpaarkaartSteps.class, stappen); return "geslaagd"; }
      catch (Throwable e) { return e.toString(); }
    });
  }
  static void moetFalen(String naam, String... stappen) {
    T.ok(naam, () -> {
      try { return !slaagt(stappen); }
      catch (Throwable e) { throw new Exception(e.getMessage()); }
    });
  }

  public static void main(String[] args) {
    scenario("scenario Genoeg stempels", "Given een spaarkaart met 12 stempels", VRAAG, "Then heeft de kaart nog 2 stempels");
    scenario("scenario Te weinig stempels", "Given een spaarkaart met 9 stempels", VRAAG, "Then wordt de vraag geweigerd met \"Te weinig stempels\"", "And heeft de kaart nog 9 stempels");
    scenario("grens: precies 10 stempels", "Given een spaarkaart met 10 stempels", VRAAG, "Then heeft de kaart nog 0 stempels");
    moetFalen("foute verwachting: verkeerd aantal", "Given een spaarkaart met 12 stempels", VRAAG, "Then heeft de kaart nog 3 stempels");
    moetFalen("foute verwachting: verkeerde boodschap", "Given een spaarkaart met 9 stempels", VRAAG, "Then wordt de vraag geweigerd met \"Kaart vervallen\"");
    moetFalen("foute verwachting: er werd niet geweigerd", "Given een spaarkaart met 12 stempels", VRAAG, "Then wordt de vraag geweigerd met \"Te weinig stempels\"");
  }
}
`,
    why:'Een `Then` die niets controleert, slaagt altijd en bewijst dus niets. Daarom liet de test je steps ook op foute verwachtingen los.' },

  { id:'java-state', lesson:'61-oefenexamen-2', title:'HerstelPunt: State in plaats van if op status', type:'java',
    q:m(`
In ~Herstelling~ staat in elke methode dezelfde soort ~if~ op de status. Herwerk naar het pattern **State** en voeg meteen een nieuwe toestand toe.

| Toestand | Toegelaten | Volgende toestand |
|---|---|---|
| ~Aangemeld~ (begin) | ~start~ | ~InHerstelling~ |
| ~Aangemeld~ | ~annuleer~ (**nieuw**) | ~Geannuleerd~ |
| ~InHerstelling~ | ~voegOnderdeelToe~ | blijft ~InHerstelling~ |
| ~InHerstelling~ | ~werkAf~ | ~Klaar~ |
| ~Klaar~ | ~haalAf~ | ~Afgehaald~ |

Al de rest geeft een ~IllegalStateException~ en verandert niets.

- Interface ~Status~ met **default**-methoden die allemaal een ~IllegalStateException~ gooien: ~start()~, ~werkAf()~, ~haalAf()~ en ~annuleer()~ geven een ~Status~ terug, ~voegOnderdeelToe(Herstelling h, String onderdeel)~ geeft niets terug.
- Vijf klassen die ~Status~ implementeren, elk met een constructor zonder parameters. Ze staan samen in ~Toestanden.java~, dus zonder ~public~ voor ~class~.
- ~Herstelling~ heeft één attribuut van het type ~Status~ en een ~getStatus()~ die het teruggeeft. Ze heeft geen ~String~, ~boolean~ of enum meer voor de status, en geen enkele ~if~.
- ~getOnderdelen()~ geeft een kopie. ~registreer(String onderdeel)~ (zonder ~public~) voegt echt toe en is enkel bedoeld voor de toestanden.

${COMPILE}`),
    hints:['Elke toestand overschrijft enkel wat er wél mag. De rest erft ze van de interface.', 'In `Herstelling`: `public void start() { status = status.start(); }`. Gooit de toestand een exception, dan gebeurt de toekenning niet.', '`status.voegOnderdeelToe(this, onderdeel)`: de herstelling geeft zichzelf mee, en `InHerstelling` roept `h.registreer(onderdeel)` op.'],
    files:{ 'Herstelling.java':r`import java.util.*;

public class Herstelling {
  private String status = "AANGEMELD";
  private final List<String> onderdelen = new ArrayList<>();

  public void start() {
    if (status.equals("AANGEMELD")) status = "IN_HERSTELLING";
    else throw new IllegalStateException("start kan nu niet");
  }

  public void voegOnderdeelToe(String onderdeel) {
    if (status.equals("IN_HERSTELLING")) onderdelen.add(onderdeel);
    else throw new IllegalStateException("onderdeel toevoegen kan nu niet");
  }

  public void werkAf() {
    if (status.equals("IN_HERSTELLING")) status = "KLAAR";
    else throw new IllegalStateException("afwerken kan nu niet");
  }

  public void haalAf() {
    if (status.equals("KLAAR")) status = "AFGEHAALD";
    else throw new IllegalStateException("afhalen kan nu niet");
  }

  public List<String> getOnderdelen() { return onderdelen; }
}
`, 'Status.java':'// Schrijf hier de interface Status met default-methoden.\n', 'Toestanden.java':'// Schrijf hier: class Aangemeld, InHerstelling, Klaar, Afgehaald en Geannuleerd (zonder public).\n' },
    solution:{ 'Herstelling.java':r`import java.util.*;

public class Herstelling {
  private Status status = new Aangemeld();
  private final List<String> onderdelen = new ArrayList<>();

  public void start()    { status = status.start(); }
  public void werkAf()   { status = status.werkAf(); }
  public void haalAf()   { status = status.haalAf(); }
  public void annuleer() { status = status.annuleer(); }
  public void voegOnderdeelToe(String onderdeel) { status.voegOnderdeelToe(this, onderdeel); }

  void registreer(String onderdeel) { onderdelen.add(onderdeel); }

  public Status getStatus() { return status; }
  public List<String> getOnderdelen() { return List.copyOf(onderdelen); }
}
`, 'Status.java':r`public interface Status {
  default Status start()    { throw new IllegalStateException("start kan nu niet"); }
  default Status werkAf()   { throw new IllegalStateException("afwerken kan nu niet"); }
  default Status haalAf()   { throw new IllegalStateException("afhalen kan nu niet"); }
  default Status annuleer() { throw new IllegalStateException("annuleren kan nu niet"); }
  default void voegOnderdeelToe(Herstelling h, String onderdeel) {
    throw new IllegalStateException("onderdeel toevoegen kan nu niet");
  }
}
`, 'Toestanden.java':r`class Aangemeld implements Status {
  public Status start()    { return new InHerstelling(); }
  public Status annuleer() { return new Geannuleerd(); }
}

class InHerstelling implements Status {
  public void voegOnderdeelToe(Herstelling h, String onderdeel) { h.registreer(onderdeel); }
  public Status werkAf() { return new Klaar(); }
}

class Klaar implements Status {
  public Status haalAf() { return new Afgehaald(); }
}

class Afgehaald implements Status { }

class Geannuleerd implements Status { }
` },
    tests:r`import java.lang.reflect.*;
import java.util.*;

public class Tests {
${VELDEN}
  static final List<String> ACTIES = List.of("start", "voegOnderdeelToe", "werkAf", "haalAf", "annuleer");

  static void doe(Herstelling h, String actie) {
    switch (actie) {
      case "start" -> h.start();
      case "voegOnderdeelToe" -> h.voegOnderdeelToe("scherm");
      case "werkAf" -> h.werkAf();
      case "haalAf" -> h.haalAf();
      default -> h.annuleer();
    }
  }
  static Herstelling na(String... acties) {
    Herstelling h = new Herstelling();
    for (String a : acties) doe(h, a);
    return h;
  }
  static String toestand(Herstelling h) { return h.getStatus().getClass().getSimpleName(); }

  // Probeert elke actie vanuit een toestand en geeft terug welke lukten.
  static List<String> toegelaten(String... weg) {
    List<String> gelukt = new ArrayList<>();
    for (String a : ACTIES) {
      Herstelling h = na(weg);
      String voor = toestand(h) + h.getOnderdelen();
      try { doe(h, a); gelukt.add(a); }
      catch (IllegalStateException e) {
        if (!voor.equals(toestand(h) + h.getOnderdelen())) gelukt.add(a + " weigerde maar wijzigde toch iets");
      }
    }
    return gelukt;
  }

  public static void main(String[] args) {
    T.eq("normaal verloop", "Aangemeld InHerstelling Klaar Afgehaald", () -> toestand(na()) + " " + toestand(na("start")) + " " + toestand(na("start", "werkAf")) + " " + toestand(na("start", "werkAf", "haalAf")));
    T.eq("annuleren", "Geannuleerd", () -> toestand(na("annuleer")));
    T.eq("wat mag in Aangemeld", List.of("start", "annuleer"), () -> toegelaten());
    T.eq("wat mag in InHerstelling", List.of("voegOnderdeelToe", "werkAf"), () -> toegelaten("start"));
    T.eq("wat mag in Klaar", List.of("haalAf"), () -> toegelaten("start", "werkAf"));
    T.eq("wat mag in Afgehaald", List.of(), () -> toegelaten("start", "werkAf", "haalAf"));
    T.eq("wat mag in Geannuleerd", List.of(), () -> toegelaten("annuleer"));
    T.eq("onderdelen worden bewaard", List.of("scherm", "scherm"), () -> na("start", "voegOnderdeelToe", "voegOnderdeelToe", "werkAf").getOnderdelen());
    T.eq("getOnderdelen geeft een kopie", 1, () -> {
      Herstelling h = na("start", "voegOnderdeelToe");
      try { h.getOnderdelen().clear(); } catch (UnsupportedOperationException e) { /* weigeren mag */ }
      return h.getOnderdelen().size();
    });
    T.gooit("een nieuwe toestand weigert standaard alles", IllegalStateException.class, () -> new Status() { }.werkAf());
    T.ok("een toestand kent haar opvolger", () -> new Aangemeld().start() instanceof InHerstelling);
    T.ok("Herstelling bewaart een Status en geen tekst, boolean of enum", () -> {
      var types = velden(Herstelling.class).stream().map(Field::getType).toList();
      return types.contains(Status.class) && types.stream().noneMatch(t -> t == String.class || t == boolean.class || t.isEnum());
    });
  }
}
`,
    why:'De nieuwe toestand `Geannuleerd` kostte één klasse en één methode in `Aangemeld`. In de oude versie moest je elke `if` nakijken. Het is State en geen Strategy: de herstelling gaat zelf over naar de volgende toestand.' },
]
