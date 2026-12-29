export default [
  { id:'ord-gherkin', lesson:'04-gherkin', title:'Een feature in de juiste volgorde', type:'order',
    q:'Zet de regels in volgorde tot een geldig feature-bestand met een user story, één Background en één scenario.',
    hints:['Bovenaan staat de user story: rol, doel, waarde.', 'De enige `Given` is de begintoestand en hoort in de Background, vóór het scenario.', 'Eén actie, dan pas de gevolgen.'],
    steps:['`Feature: Uitgeleend boek reserveren`', '`Als lid`', '`wil ik een uitgeleend boek reserveren`', '`zodat ik het krijg als het terug is`', '`Background:`', '`Given het boek "Dune" is uitgeleend aan "Bob"`', '`Scenario: Eerste reservatie`', '`When "An" het boek "Dune" reserveert`', '`Then krijgt "An" een reservatie voor "Dune"`', '`And staat "An" op plaats 1 in de wachtlijst`'] },
  { id:'ord-git', lesson:'32-git', title:'Van user story tot main', type:'order',
    q:'Je staat nog op een oude branch, zonder open wijzigingen. Je begint aan een nieuwe user story en werkt met een feature branch en een merge request. Zet de stappen in volgorde.',
    hints:['Je nieuwe branch moet vertrekken van de laatste versie van `main`.', 'Eerst stagen, dan committen, dan pas naar de server.'],
    steps:['`git switch main`', '`git pull`', '`git switch -c feature/zoeken`', 'De code voor de story schrijven', '`git add src`', '`git commit -m "Zoek boeken op titel"`', '`git push -u origin feature/zoeken`', 'In GitLab een merge request maken voor de gepushte branch', 'Een teamgenoot kijkt het merge request na en keurt het goed', 'Het merge request mergen naar `main`', 'De gemergede branch verwijderen'] },
  { id:'ord-lagen', lesson:'36-lagenarchitectuur', title:'Een oproep door de lagen', type:'order',
    q:'Een kassier geeft een product in. Het product zelf is al opgehaald en laten we weg. Zet de afhandeling door de drie lagen in volgorde, van klik tot antwoord op het scherm.',
    hints:['Naar beneden: controller, service, repository.', 'Je kan pas iets wijzigen nadat je het opgehaald hebt, en pas bewaren nadat het gewijzigd is.'],
    steps:['Het scherm roept `enterItem(saleId, qty)` op bij `SaleController`', '`SaleController` geeft de vraag door aan `SaleService`', '`SaleService` vraagt de verkoop op met `findById(saleId)`', '`SaleService` vraagt aan de gevonden `Sale` om een lijn toe te voegen', '`Sale` controleert `qty` en voegt daarna de lijn toe', '`SaleService` geeft de gewijzigde `Sale` aan `save(sale)`', 'De repository schrijft de gewijzigde verkoop naar de databank', '`SaleService` geeft de bewaarde `Sale` terug aan `SaleController`', '`SaleController` maakt er een `SaleDto` van en geeft die aan het scherm'] },
]
