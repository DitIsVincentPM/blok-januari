const m = s => s.replaceAll('~', '`').trim() // ~ staat voor een backtick in de opgaven
export default [
  { id:'ord-sprint', lesson:'01-processen', title:'Het verloop van een sprint', type:'order',
    q:'Zet de gebeurtenissen rond één sprint in de juiste volgorde, van de voorbereiding tot de start van de volgende sprint.',
    hints:['De planning kan pas als de backlog geordend is.', 'Eerst het product tonen, dan pas de eigen werkwijze bespreken.'],
    steps:['De product owner ordent de product backlog, zodat de belangrijkste items bovenaan staan', '**Sprint planning**: het team kiest een sprint goal en neemt items op in de sprint backlog', 'De eerste **daily scrum** van de sprint', 'Het laatste gekozen item voldoet aan de Definition of Done: het increment is klaar', '**Sprint review**: het team toont het increment aan de belanghebbenden', '**Sprint retrospective**: het team kiest een verbetering voor zijn eigen werkwijze', 'De sprint planning van de volgende sprint begint'],
    why:'Review gaat over het **product**, retrospective over de **werkwijze**. De feedback uit de review kan de product backlog nog wijzigen vóór de volgende planning.' },

  { id:'ord-domein', lesson:'05-domeinmodel', title:'Stappenplan: van tekst naar domeinmodel', type:'order',
    q:'Je krijgt een casus op papier en moet er een domeinmodel van maken. Zet de stappen uit de les in volgorde. Elke stap bouwt voort op het resultaat van de vorige.',
    hints:['Je kan pas iets schrappen als je een lijst hebt.', 'Multipliciteiten zet je pas als alle associaties er staan, ook die van tussenklassen.'],
    steps:['Onderstreep alle zelfstandige naamwoorden in de casus', 'Schrap uit die lijst wat het systeem niet moet onthouden, en synoniemen', 'Beslis voor elk woord dat overblijft: klasse of attribuut van een klasse', 'Zoek de werkwoorden tussen je klassen en teken ze als associaties', 'Vervang een associatie waarvan je het verleden moet kennen door een tussenklasse met een periode', 'Zet bij elke associatie, ook die van de tussenklassen, de multipliciteit in twee richtingen', 'Controleer je afgewerkte model: kan je elke zin van de casus erin aanwijzen?'] },

  { id:'dom-film', lesson:'05-domeinmodel', title:'Domeinmodel: drie klassen', type:'uml',
    q:m(`
Teken je eerste domeinmodel, met gewone associaties (zonder pijl of ruit).

- Van een **film** kennen we de titel en de duur.
- Van een **zaal** kennen we het nummer en de capaciteit.
- Een **vertoning** heeft een tijdstip. Ze toont precies één film en vindt plaats in precies één zaal.
- Een film kan vaak vertoond worden. Een nieuwe film heeft misschien nog geen enkele vertoning.
- In een zaal vinden in de loop van de tijd veel vertoningen plaats. In een nieuwe zaal nog geen.`),
    hints:['Maak eerst de drie klassen met hun attributen.', 'Er zijn twee associaties, en beide komen toe bij Vertoning.', 'Sta op één film en kijk naar de overkant: hoeveel vertoningen zie je? Dat getal staat bij Vertoning.'],
    solution:{ classes:[{ name:'Film', attrs:['titel', 'duur'] }, { name:'Zaal', attrs:['nummer', 'capaciteit'] }, { name:'Vertoning', attrs:['tijdstip'] }],
      rels:[{ from:'Film', to:'Vertoning', type:'assoc', fm:'1', tm:'*', hint:'Sta op één object en tel aan de overkant.' }, { from:'Zaal', to:'Vertoning', type:'assoc', fm:'1', tm:'*', hint:'Sta op één object en tel aan de overkant.' }] },
    why:'Tussen Film en Zaal staat **geen** lijn: welke films in een zaal liepen, vind je via de vertoningen.' },

  { id:'seq-ketting', lesson:'09-sequentiediagrammen', title:'Kettingaanroep ontleden', type:'seq', parts:['UI', 'LabelPrinter', 'Bestelling', 'Klant', 'Adres'],
    q:m(`
Zet deze code om naar een sequentiediagram. ~UI~ roept ~printer.druk(bestelling)~ op.

~~~java
public class LabelPrinter {
    public void druk(Bestelling bestelling) {
        String stad = bestelling.getKlant().getAdres().getStad();
        System.out.println(stad);
    }
}
~~~

~getKlant()~ geeft een ~Klant~, ~getAdres()~ geeft een ~Adres~. De drie getters geven gewoon een attribuut terug. De ~println~ teken je niet. Schrijf op een pijl enkel ~methode(parameters)~, zonder ~resultaat =~ ervoor.`),
    hints:['Schrijf de ketting eerst uit in drie regels met tussenvariabelen.', 'In welke klasse staat de code van de drie aanroepen? Daar vertrekken alle drie de pijlen.'],
    solution:[{ from:'UI', to:'LabelPrinter', msg:'druk(bestelling)' }, { from:'LabelPrinter', to:'Bestelling', msg:'getKlant()' }, { from:'LabelPrinter', to:'Klant', msg:'getAdres()', hint:'De pijl vertrekt waar de code staat, niet bij het vorige object in de ketting.' }, { from:'LabelPrinter', to:'Adres', msg:'getStad()', hint:'De pijl vertrekt waar de code staat, niet bij het vorige object in de ketting.' }],
    why:'`LabelPrinter` kent nu drie andere klassen. Met `bestelling.getStad()` zou dat er één zijn: praat niet met vreemden (Law of Demeter).' },
]
