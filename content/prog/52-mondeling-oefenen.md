---
title: Mondeling oefenen
group: Mondeling examen
basis: cursus
---
## In het kort
- Het examen verloopt **aan de hand van je groeiproject**. Volgens de evaluatiepagina kan je gevraagd worden om code uit te leggen, aan te passen of toe te voegen.
- De volledige leerstof telt, behalve slides met het label "extra".
- Modules die je niet uitwerkte, kosten punten: met 8 van de 10 modules kan je nog maximaal 16 op 20 halen. Let op: het groeiproject telt 10 modules (m1 tot m10), de cursus 12 weken.
- Zonder groeiproject mag je niet deelnemen.

De 20 vragen hieronder gaan over modules 1 tot 12. Het zijn oefenvragen, geen echte examenvragen. Antwoord eerst **luidop**, kijk dan pas naar het model.

## Zo pak je het aan: een fragment uitleggen
Ga van groot naar klein. Lees de code niet regel per regel voor.

1. **Doel**: "Deze methode doet ..." in één zin.
2. **Plaats**: in welke klasse of laag zit ze, wie roept ze op?
3. **In en uit**: parameters, returnwaarde, exceptions.
4. **Verloop**: de twee of drie belangrijke stappen.
5. **Waarom zo**: de keuze en een alternatief. Hier toon je dat je het begrijpt.
6. **Randgeval**: wat bij `null`, leeg, een duplicaat, meerdere threads?

### Uitgewerkt voorbeeld
```java
public List<Boek> getBoekenDuurderDan(double prijs) {
    return boekDao.getAllBoeken().stream()
            .filter(b -> b.getPrijs() > prijs)
            .collect(Collectors.toList());
}
```
> "Deze methode geeft alle boeken boven een bepaalde prijs. Ze zit in de service-laag en wordt opgeroepen door de presenter. Er komt een prijs binnen en er gaat een lijst buiten. Ik haal alle boeken op via de DAO, die ik als interface geïnjecteerd kreeg, filter ze met een stream en verzamel ze in een nieuwe lijst. De lambda is een `Predicate<Boek>`. Ik filter hier in Java omdat er weinig data is. Bij een grote tabel zou ik een `WHERE` in de query zetten. Is er niets gevonden, dan krijg je een lege lijst en geen `null`."

## Zo pak je het aan: live code aanpassen
1. Herhaal de vraag in je eigen woorden.
2. Zeg **welke bestanden** je zal wijzigen voor je begint te typen.
3. Begin bij het model of de interface en laat de compiler je de rest tonen.
4. Maak de kleinste versie die werkt, run ze of run een test.
5. Loop je vast, zeg dan wat je probeert en wat je verwacht.

## Voorbereiding
- [ ] Alle 10 modules compileren en draaien vanuit Gradle
- [ ] Per module kan je in 2 minuten vertellen wat ze doet en waarom
- [ ] Je weet welk bestand bij welke opdracht hoort
- [ ] Van elke lambda kan je de functionele interface noemen
- [ ] Van elke gebruikte collection kan je zeggen: volgorde, duplicaten, Big O, thread-safe
- [ ] Je hebt per module minstens één aanpasopdracht zonder hulp gemaakt

## Valkuilen
- Beschrijven wat er staat ("hier staat een for-lus") in plaats van wat het bereikt.
- Code verdedigen die je niet begrijpt. Zeg eerlijk wat je weet en redeneer hardop verder.
- "Dat deed IntelliJ" als uitleg voor `equals` en `hashCode`.
- Een Big O noemen zonder reden. Zeg erbij waar de stappen vandaan komen.

## Onthoud
Doel, plaats, in en uit, verloop, waarom, randgeval.
