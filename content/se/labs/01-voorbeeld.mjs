export default [
  { id:'domein-bib', lesson:'05-domeinmodel', title:'Domeinmodel: bibliotheek', type:'uml',
    q:'Teken het domeinmodel. Een **lid** (naam, lidnummer) kan meerdere **ontleningen** hebben. Een ontlening (datum) hoort bij precies één lid en gaat over precies één **exemplaar**. Een exemplaar (code) kan in de loop van de tijd vaak ontleend worden, of nog nooit. Van een **boek** (titel, isbn) bezit de bibliotheek één of meer exemplaren.',
    hints:['Een domeinmodel heeft attributen zonder types en geen methoden.'],
    solution:{ classes:[{ name:'Lid', attrs:['naam', 'lidnummer'] }, { name:'Ontlening', alt:['Uitlening'], attrs:['datum'] }, { name:'Exemplaar', attrs:['code'] }, { name:'Boek', attrs:['titel', 'isbn'] }],
      rels:[{ from:'Lid', to:'Ontlening', type:'assoc', alt:['nav'], fm:'1', tm:'*' }, { from:'Ontlening', to:'Exemplaar', type:'assoc', alt:['nav'], fm:'*', tm:'1' }, { from:'Boek', to:'Exemplaar', type:'assoc', alt:['agg', 'comp'], fm:'1', tm:'1..*' }] } },
  { id:'seq-ontleen', lesson:'09-sequentiediagrammen', title:'Sequentiediagram uit code: ontlenen', type:'seq', parts:['UI', 'OntleenController', 'Catalogus', 'Exemplaar'],
    q:'Zet deze code om naar een sequentiediagram.\n\n```java\n// UI: controller.ontleen(code)\npublic void ontleen(String code) {\n    Exemplaar e = catalogus.zoek(code);\n    if (e.isVrij()) {\n        e.markeerOntleend();\n    }\n}\n```',
    solution:[{ from:'UI', to:'OntleenController', msg:'ontleen(code)' }, { from:'OntleenController', to:'Catalogus', msg:'zoek(code)' }, { from:'OntleenController', to:'Exemplaar', msg:'isVrij()' }, { kind:'opt', msg:'vrij' }, { from:'OntleenController', to:'Exemplaar', msg:'markeerOntleend()' }, { kind:'end' }] },
]
