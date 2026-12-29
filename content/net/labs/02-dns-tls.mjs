export default [
  { id:'dns-opzoeking', lesson:'05-dns-zonefiles', title:'Een opzoeking van root tot domein', type:'order',
    q:'Je pc zoekt `www.kdg.be`. Alle caches zijn leeg. Zet de stappen in de juiste volgorde.',
    steps:['De pc kijkt in zijn eigen `hosts`-bestand', 'De pc vraagt de resolver om een volledig antwoord (recursief)', 'De resolver vraagt een root server', 'De root server verwijst naar de servers van `be`', 'De resolver vraagt een server van `be`', 'De server van `be` verwijst naar de servers van `kdg.be`', 'De resolver vraagt een name server van `kdg.be`', 'De name server van `kdg.be` geeft het A-record', 'De resolver onthoudt het antwoord en geeft het aan de pc'],
    why:'De pc vraagt één keer, de resolver loopt de boom af. Root en TLD kennen het adres niet, ze verwijzen door.' },
  { id:'recordtypes', lesson:'05-dns-zonefiles', title:'Welk recordtype?', type:'sort', bins:['A', 'AAAA', 'CNAME', 'MX', 'NS', 'PTR', 'SOA', 'TXT'],
    q:'Welk record heb je nodig?',
    items:[
      { t:'`web` heeft adres 198.51.100.7', bin:'A', why:'Naam naar IPv4.' }, { t:'`web` heeft adres 2001:db8::7', bin:'AAAA', why:'Naam naar IPv6.' }, { t:'`www` is een andere naam voor `web`', bin:'CNAME', why:'Een alias wijst naar een naam.' },
      { t:'Mail voor de zone gaat naar `mail`, met prioriteit 10', bin:'MX', why:'Laagste getal eerst.' }, { t:'`ns1` is authoritative voor de zone', bin:'NS', why:'Naam van de name server.' }, { t:'Bij 198.51.100.7 hoort de naam `web`', bin:'PTR', why:'De omgekeerde richting, in een `in-addr.arpa`-zone.' },
      { t:'De serial die secondary servers vergelijken', bin:'SOA', why:'Beheerinfo van de zone.' }, { t:'Alleen de eigen mailservers mogen mail sturen (SPF)', bin:'TXT', why:'`"v=spf1 mx -all"`.' },
    ] },
  { id:'zone-schrijven', lesson:'05-dns-zonefiles', title:'Schrijf een zone file', type:'zone', origin:'fietsen.example.', ask:'www.fietsen.example.',
    q:`Schrijf de zone file voor \`fietsen.example\`.

- Name server \`ns1\` op 203.0.113.10. Je kan de SOA zelf invullen, met een serial.
- De website staat op 203.0.113.80 en werkt als \`fietsen.example\` en als \`www.fietsen.example\`. \`www\` is een **alias**.
- Mail gaat eerst naar \`mail\` (203.0.113.25, prioriteit 10) en anders naar \`mail2\` (203.0.113.26, prioriteit 20).
- Alleen de mailservers uit het MX-record mogen mail versturen (SPF, tekst \`v=spf1 mx -all\`).`,
    starter:'$TTL 3600\n@      IN SOA   ns1.fietsen.example. admin.fietsen.example. (\n                2026122801 3600 900 604800 300 )\n; vul hier de andere records aan\n',
    hints:['Begin met het NS-record van de zone, en geef de name server ook een A-record.', 'Elk doel van NS en MX heeft een eigen A-record nodig.', 'Een volledige naam eindigt op een punt. Een korte naam krijgt de zone erachter.', '`@ IN MX 10 mail` en `www IN CNAME fietsen.example.`'],
    solution:`$TTL 3600
@      IN SOA   ns1.fietsen.example. admin.fietsen.example. (
                2026122801 3600 900 604800 300 )
@      IN NS    ns1.fietsen.example.
ns1    IN A     203.0.113.10
@      IN A     203.0.113.80
www    IN CNAME fietsen.example.
@      IN MX    10 mail.fietsen.example.
@      IN MX    20 mail2.fietsen.example.
mail   IN A     203.0.113.25
mail2  IN A     203.0.113.26
@      IN TXT   "v=spf1 mx -all"
`,
    goals:[
      { t:'q', name:'fietsen.example.', type:'NS', data:'ns1.fietsen.example.' }, { t:'q', name:'ns1.fietsen.example.', type:'A', data:'203.0.113.10' }, { t:'q', name:'fietsen.example.', type:'A', data:'203.0.113.80' },
      { t:'q', name:'www.fietsen.example.', type:'CNAME', data:'fietsen.example.' }, { t:'q', name:'www.fietsen.example.', type:'A', data:'203.0.113.80', text:'www.fietsen.example. lost op naar 203.0.113.80' },
      { t:'q', name:'fietsen.example.', type:'MX', data:['10 mail.fietsen.example.', '20 mail2.fietsen.example.'] }, { t:'q', name:'mail.fietsen.example.', type:'A', data:'203.0.113.25' }, { t:'q', name:'mail2.fietsen.example.', type:'A', data:'203.0.113.26' },
      { t:'q', name:'fietsen.example.', type:'TXT', data:'v=spf1 mx -all' },
    ] },
  { id:'zone-reverse', lesson:'05-dns-zonefiles', title:'Schrijf een reverse zone', type:'zone', origin:'30.168.192.in-addr.arpa.', ask:'10.30.168.192.in-addr.arpa.',
    q:`Schrijf de reverse zone voor 192.168.30.0/24. De naam van de zone is \`30.168.192.in-addr.arpa.\`

| Adres | Naam |
|---|---|
| 192.168.30.10 | \`ns1.atelier.example\` (ook de name server van deze zone) |
| 192.168.30.25 | \`mail.atelier.example\` |
| 192.168.30.80 | \`web.atelier.example\` |`,
    starter:'$TTL 3600\n@   IN SOA ns1.atelier.example. admin.atelier.example. (\n           2026122801 3600 900 604800 300 )\n',
    hints:['Vooraan staat alleen het laatste getal van het IP-adres.', 'Het type is PTR en de data is een volledige naam.', 'Zonder punt achteraan komt `30.168.192.in-addr.arpa.` achter de naam.'],
    solution:`$TTL 3600
@   IN SOA ns1.atelier.example. admin.atelier.example. (
           2026122801 3600 900 604800 300 )
@   IN NS  ns1.atelier.example.
10  IN PTR ns1.atelier.example.
25  IN PTR mail.atelier.example.
80  IN PTR web.atelier.example.
`,
    goals:[{ t:'q', name:'30.168.192.in-addr.arpa.', type:'NS', data:'ns1.atelier.example.' }, ...[[10, 'ns1'], [25, 'mail'], [80, 'web']].map(([n, h]) => ({ t:'q', name:`${n}.30.168.192.in-addr.arpa.`, type:'PTR', data:`${h}.atelier.example.`, text:`192.168.30.${n} geeft ${h}.atelier.example.` }))] },
  { id:'zone-storing', lesson:'06-dns-storingen', title:'Storing: de zone van de brouwerij', type:'zone', origin:'brouwerij.example.', ask:'shop.brouwerij.example.',
    q:`De beheerder van \`brouwerij.example\` voegde gisteren een webshop, mail en een intranet toe. Klachten: na een herstart van BIND werkt het hele domein niet meer. Er zitten **vier** fouten in, plus iets wat hij na elke wijziging vergeet.

Zo moet het zijn:
- \`shop\` is een alias naar \`winkel.hosting.example\`, bij een andere firma.
- Mail gaat naar \`mail\` op 198.51.100.25, met prioriteit 10.
- \`intranet\` staat op 198.51.100.42.
- \`www\` is een alias van de website op \`brouwerij.example\` zelf.
- De secondary heeft nog serial 2026122701 en moet de herstelde zone overnemen.

Verbeter de zone. De rest is juist.`,
    starter:`$TTL 86400
@         IN SOA   ns1.brouwerij.example. admin.brouwerij.example. (
                   2026122701 3600 900 604800 300 )
@         IN NS    ns1.brouwerij.example.
@         IN NS    ns2.brouwerij.example.
ns1       IN A     198.51.100.10
ns2       IN A     198.51.100.11
@         IN A     198.51.100.80
www       IN CNAME brouwerij.example
shop      IN CNAME winkel.hosting.example
@         IN MX    10 198.51.100.25
intranet  IN A     198.51.100.420
`,
    hints:['Klik op Controleer de zone. Eerst moet ze zonder fouten laden, pas dan zie je de volgende problemen.', 'MX wijst naar een naam, en die naam heeft een A-record nodig.', 'Kijk naar elke volledige naam: staat er een punt achteraan?', 'De secondary kopieert alleen bij een hogere serial.'],
    solution:`$TTL 86400
@         IN SOA   ns1.brouwerij.example. admin.brouwerij.example. (
                   2026122801 3600 900 604800 300 )
@         IN NS    ns1.brouwerij.example.
@         IN NS    ns2.brouwerij.example.
ns1       IN A     198.51.100.10
ns2       IN A     198.51.100.11
@         IN A     198.51.100.80
www       IN CNAME brouwerij.example.
shop      IN CNAME winkel.hosting.example.
@         IN MX    10 mail.brouwerij.example.
mail      IN A     198.51.100.25
intranet  IN A     198.51.100.42
`,
    goals:[
      { t:'q', name:'www.brouwerij.example.', type:'A', data:'198.51.100.80', text:'www lost op naar 198.51.100.80' }, { t:'q', name:'www.brouwerij.example.', type:'CNAME', data:'brouwerij.example.', text:'www is een alias van brouwerij.example.' }, { t:'q', name:'shop.brouwerij.example.', type:'CNAME', data:'winkel.hosting.example.', text:'shop is een alias naar de hostingfirma' },
      { t:'q', name:'brouwerij.example.', type:'MX', data:'10 mail.brouwerij.example.', text:'Mail gaat naar mail.brouwerij.example.' }, { t:'q', name:'mail.brouwerij.example.', type:'A', data:'198.51.100.25', text:'mail heeft een A-record' }, { t:'q', name:'intranet.brouwerij.example.', type:'A', data:'198.51.100.42', text:'intranet lost op naar 198.51.100.42' },
      { t:'q', name:'brouwerij.example.', type:'NS', data:['ns1.brouwerij.example.', 'ns2.brouwerij.example.'], text:'Er zijn nog altijd twee name servers' }, { t:'q', name:'brouwerij.example.', type:'A', data:'198.51.100.80', text:'De website zelf werkt nog' }, { t:'serial', gt:2026122701 },
    ],
    why:'Een syntaxfout blokkeert de hele zone. Een vergeten punt niet: die merk je pas als je de naam opvraagt. Controleer na een herstel dus altijd beide: laadt de zone, en klopt het antwoord?' },
  { id:'dns-ttl', lesson:'06-dns-storingen', title:'TTL en serial', type:'gen', gen:'dnsttl', q:'Lees de resterende TTL in de uitvoer van `dig` en bepaal de volgende serial. Antwoord in seconden, de serial zonder spaties.', hints:['De resolver telt de TTL af tot 0.', 'Serial: datum (jjjjmmdd) + volgnummer van twee cijfers.'] },
  { id:'dns-fouten', lesson:'06-dns-storingen', title:'Lees de foutmelding', type:'sort', bins:['NXDOMAIN', 'SERVFAIL', 'REFUSED', 'Timeout', 'NOERROR'],
    q:'Welke status verwacht je in elke situatie?',
    items:[
      { t:'Je tikt `wwww.kdg.be`, en die naam bestaat niet', bin:'NXDOMAIN', why:'Een duidelijk "bestaat niet".' }, { t:'Een validerende resolver vindt een ongeldige RRSIG', bin:'SERVFAIL', why:'Liever geen antwoord dan een vals.' },
      { t:'Alle name servers van het domein liggen plat, je resolver werkt', bin:'SERVFAIL', why:'De resolver krijgt geen bruikbaar antwoord.' }, { t:'Je vraagt `www.kdg.be` aan een server die alleen authoritative is voor een ander domein', bin:'REFUSED', why:'Hij doet geen recursie voor jou.' },
      { t:'Je pc heeft een DNS-adres ingesteld waar geen server staat', bin:'Timeout', why:'Er komt helemaal geen antwoord.' }, { t:'Je krijgt het oude adres, want het staat nog in de cache', bin:'NOERROR', why:'Technisch is het antwoord in orde, alleen verouderd.' },
    ] },
  { id:'tls-handshake', lesson:'07-tls', title:'De handshake van TLS 1.2', type:'order',
    q:'Een browser opent `https://www.example.com` met **TLS 1.2**. Zet de berichten in de juiste volgorde.',
    steps:['TCP: SYN, SYN-ACK, ACK', 'Client: `ClientHello` met versies, cipher suites en client random', 'Server: `ServerHello` met zijn keuze en server random', 'Server: `Certificate`', 'Server: `ServerHelloDone`', 'Client controleert het certificaat', 'Client: `ClientKeyExchange`', 'Client: `ChangeCipherSpec`, `Finished`', 'Server: `ChangeCipherSpec`, `Finished`', 'Client: versleutelde `GET /`'],
    why:'Twee round trips voor de eerste data. In TLS 1.3 stuurt de client zijn key share al mee in de `ClientHello`, en is het er één.' },
  { id:'tls-zichtbaar', lesson:'07-tls', title:'Wat ziet een afluisteraar?', type:'sort', bins:['Zichtbaar', 'Versleuteld'],
    q:'Iemand luistert mee op de wifi terwijl je `https://www.bank.example/saldo?id=7` opent met TLS 1.3. DNS gaat zonder DoT of DoH. Wat kan hij lezen?',
    items:[
      { t:'Het IP-adres van de server', bin:'Zichtbaar', why:'Staat in de IP-header, onder TLS.' }, { t:'De poort 443', bin:'Zichtbaar', why:'Staat in de TCP-header.' }, { t:'De naam `www.bank.example`', bin:'Zichtbaar', why:'Via SNI in de `ClientHello`, en via gewone DNS.' },
      { t:'Het path `/saldo`', bin:'Versleuteld', why:'Hoort bij HTTP.' }, { t:'De query `id=7`', bin:'Versleuteld', why:'Hoort bij HTTP.' }, { t:'De `Cookie`-header', bin:'Versleuteld', why:'Alle HTTP-headers zitten in TLS.' }, { t:'Het certificaat van de server', bin:'Versleuteld', why:'In TLS 1.3 is alles na de `ServerHello` versleuteld. In TLS 1.2 was het nog leesbaar.' },
    ] },
  { id:'tls-sleutels', lesson:'07-tls', title:'Welke sleutel gebruik je?', type:'sort', bins:['Publieke sleutel van An', 'Private sleutel van An', 'Publieke sleutel van Bob', 'Private sleutel van Bob'],
    q:'An en Bob hebben elk een sleutelpaar en kennen elkaars publieke sleutel.',
    items:[
      { t:'An versleutelt een geheim bericht voor Bob', bin:'Publieke sleutel van Bob', why:'Alleen Bob kan het dan openen.' }, { t:'Bob opent dat geheime bericht', bin:'Private sleutel van Bob', why:'Die heeft alleen Bob.' },
      { t:'An ondertekent een contract', bin:'Private sleutel van An', why:'Alleen An kan die handtekening zetten.' }, { t:'Bob controleert de handtekening van An', bin:'Publieke sleutel van An', why:'Iedereen kan controleren.' },
    ] },
]
