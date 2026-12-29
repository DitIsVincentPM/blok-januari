// start = configuratie bij het begin, solution = commando's per toestel. Doelen worden berekend, zie GOAL in site/labs-net.js.
const M24 = '255.255.255.0', M30 = '255.255.255.252'
const ifs = o => Object.entries(o).flatMap(([i, [ip, m]]) => [`interface ${i}`, `ip address ${ip} ${m}`, 'no shutdown', 'exit'])
const cfg = (...c) => ['enable', 'configure terminal', ...c, 'end', 'copy running-config startup-config']

export default [
  { id:'subnet', lesson:'08-cisco-statische-routes', title:'Subnetten rekenen', type:'gen', gen:'subnet', q:'Bereken het netwerk uit een hostadres. Schrijf adressen als `192.168.5.64`, zonder prefix.', hints:['Blokgrootte = 256 min het laatste getal van het masker.', 'Zoek het grootste veelvoud van de blokgrootte dat niet groter is dan het hostgetal.'] },
  { id:'longest-match', lesson:'08-cisco-statische-routes', title:'Welke route wint?', type:'gen', gen:'lpm', q:'Zoek voor elk pakket de route die de router kiest.', hints:['Bepaal per route van welk tot welk adres ze loopt.', 'De langste prefix wint. AD en metric spelen dan geen rol.'] },
  { id:'ios-interfaces', lesson:'08-cisco-statische-routes', title:'Simulator 1: interfaces instellen', type:'ios',
    q:`R1 komt uit de doos. Geef hem de naam \`R1\`, stel beide interfaces in volgens de adrestabel, en bewaar de configuratie. Daarna moet PC1 PC2 kunnen bereiken.

De pc's zijn al ingesteld. Je hebt hier geen routes nodig: R1 kent beide netwerken vanzelf.`,
    devices:{ R1:{ ifs:['g0/0', 'g0/1'] }, PC1:{ pc:['192.168.10.10/24', '192.168.10.1'] }, PC2:{ pc:['192.168.20.10/24', '192.168.20.1'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'PC2']], pos:{ PC1:[0, 0], R1:[1.25, 0], PC2:[2.5, 0] },
    plan:[['R1', 'g0/0', '192.168.10.1/24'], ['R1', 'g0/1', '192.168.20.1/24'], ['PC1', '', '192.168.10.10/24', '192.168.10.1'], ['PC2', '', '192.168.20.10/24', '192.168.20.1']],
    goals:[{ t:'host', on:'R1', name:'R1' }, { t:'if', on:'R1', if:'g0/0', ip:'192.168.10.1/24' }, { t:'if', on:'R1', if:'g0/1', ip:'192.168.20.1/24' }, { t:'ping', from:'PC1', to:'PC2' }, { t:'saved', on:'R1' }],
    hints:['Van `>` naar `#` met `enable`, dan `configure terminal`.', 'Per interface: `interface g0/0`, `ip address <ip> <masker>`, en zet ze aan.', 'Een interface staat standaard uit: `no shutdown`.', 'Bewaren doe je in `#`: `copy running-config startup-config`.'],
    solution:{ R1:cfg('hostname R1', ...ifs({ 'g0/0':['192.168.10.1', M24], 'g0/1':['192.168.20.1', M24] })) },
    why:'Controleer altijd met `show ip interface brief`: status en protocol moeten allebei up zijn. Pas dan verschijnt het netwerk als C in `show ip route`.' },
  { id:'ios-statisch', lesson:'08-cisco-statische-routes', title:'Simulator 2: statische routes tussen twee routers', type:'ios',
    q:`De interfaces staan aan en de adressen kloppen. PC1 en PC2 bereiken elkaar nog niet, want geen van beide routers kent het LAN van de andere.

Voeg op elke router **één** statische route toe naar het LAN aan de overkant, en bewaar op beide.`,
    devices:{ R1:{ ifs:['g0/0', 'g0/1'], start:['hostname R1', ...ifs({ 'g0/0':['192.168.10.1', M24], 'g0/1':['10.0.12.1', M30] })] }, R2:{ ifs:['g0/0', 'g0/1'], start:['hostname R2', ...ifs({ 'g0/0':['192.168.20.1', M24], 'g0/1':['10.0.12.2', M30] })] }, PC1:{ pc:['192.168.10.10/24', '192.168.10.1'] }, PC2:{ pc:['192.168.20.10/24', '192.168.20.1'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/0', 'PC2']], pos:{ PC1:[0, 0], R1:[1, 0], R2:[2, 0], PC2:[3, 0] },
    plan:[['R1', 'g0/0', '192.168.10.1/24'], ['R1', 'g0/1', '10.0.12.1/30'], ['R2', 'g0/0', '192.168.20.1/24'], ['R2', 'g0/1', '10.0.12.2/30'], ['PC1', '', '192.168.10.10/24', '192.168.10.1'], ['PC2', '', '192.168.20.10/24', '192.168.20.1']],
    goals:[{ t:'route', on:'R1', net:'192.168.20.0/24', code:'S' }, { t:'route', on:'R2', net:'192.168.10.0/24', code:'S' }, { t:'maxstatic', on:'R1', n:1 }, { t:'maxstatic', on:'R2', n:1 }, { t:'ping', from:'PC1', to:'PC2' }, { t:'saved' }],
    hints:['`show ip route` toont welke netwerken een router kent. Welk netwerk ontbreekt?', 'De next hop is het adres van de **buur** op de gedeelde link.', '`ip route <doelnetwerk> <subnetmasker> <next hop>` in globale configuratie.', 'Een ping heeft ook een terugweg nodig: vergeet R2 niet.'],
    solution:{ R1:cfg('ip route 192.168.20.0 255.255.255.0 10.0.12.2'), R2:cfg('ip route 192.168.10.0 255.255.255.0 10.0.12.1') } },
  { id:'ios-default', lesson:'08-cisco-statische-routes', title:'Simulator 3: standaardroutes met drie routers', type:'ios',
    q:`R1 is een filiaal met één uitgang. R2 is het hoofdkantoor en hangt aan de provider (ISP). Alle interfaces zijn ingesteld. WEB staat voor een server op het internet.

Zorg met **zo weinig mogelijk** statische routes dat beide LAN's elkaar en WEB bereiken:
- R1: één standaardroute.
- R2: een route naar het LAN van R1 en een standaardroute naar de provider.
- ISP: één route die beide LAN's samen dekt.

Bewaar op elke router. (NAT laten we weg.)`,
    devices:{
      R1:{ ifs:['g0/0', 'g0/1'], start:['hostname R1', ...ifs({ 'g0/0':['172.24.1.1', M24], 'g0/1':['10.5.5.1', M30] })] },
      R2:{ ifs:['g0/0', 'g0/1', 'g0/2'], start:['hostname R2', ...ifs({ 'g0/0':['172.24.2.1', M24], 'g0/1':['10.5.5.2', M30], 'g0/2':['203.0.113.6', M30] })] },
      ISP:{ ifs:['g0/0', 'g0/2'], start:['hostname ISP', ...ifs({ 'g0/0':['198.51.100.1', M24], 'g0/2':['203.0.113.5', M30] })] },
      PC1:{ pc:['172.24.1.10/24', '172.24.1.1'] }, PC2:{ pc:['172.24.2.10/24', '172.24.2.1'] }, WEB:{ pc:['198.51.100.80/24', '198.51.100.1'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/0', 'PC2'], ['R2 g0/2', 'ISP g0/2'], ['ISP g0/0', 'WEB']], pos:{ PC1:[0, 1], R1:[0, 0], R2:[1.2, 0], PC2:[1.2, 1], ISP:[2.4, 0], WEB:[2.4, 1] },
    plan:[['R1', 'g0/0', '172.24.1.1/24'], ['R1', 'g0/1', '10.5.5.1/30'], ['R2', 'g0/0', '172.24.2.1/24'], ['R2', 'g0/1', '10.5.5.2/30'], ['R2', 'g0/2', '203.0.113.6/30'], ['ISP', 'g0/0', '198.51.100.1/24'], ['ISP', 'g0/2', '203.0.113.5/30'], ['PC1', '', '172.24.1.10/24', '172.24.1.1'], ['PC2', '', '172.24.2.10/24', '172.24.2.1'], ['WEB', '', '198.51.100.80/24', '198.51.100.1']],
    goals:[{ t:'route', on:'R1', net:'0.0.0.0/0', code:'S', text:'R1 heeft een standaardroute' }, { t:'route', on:'R2', net:'0.0.0.0/0', code:'S', via:'203.0.113.5', text:'R2 heeft een standaardroute naar de provider' }, { t:'maxstatic', on:'R1', n:1 }, { t:'maxstatic', on:'R2', n:2 }, { t:'maxstatic', on:'ISP', n:1 }, { t:'ping', from:'PC1', to:'PC2' }, { t:'ping', from:'PC1', to:'WEB' }, { t:'ping', from:'PC2', to:'WEB' }, { t:'saved' }],
    hints:['Een standaardroute heeft netwerk én masker 0.0.0.0.', 'R2 kent het LAN van R1 niet, en zijn standaardroute wijst de andere kant op.', 'De ISP moet de weg terug kennen. 172.24.1.0/24 en 172.24.2.0/24 passen samen in 172.24.0.0/16.'],
    solution:{ R1:cfg('ip route 0.0.0.0 0.0.0.0 10.5.5.2'), R2:cfg('ip route 172.24.1.0 255.255.255.0 10.5.5.1', 'ip route 0.0.0.0 0.0.0.0 203.0.113.5'), ISP:cfg('ip route 172.24.0.0 255.255.0.0 203.0.113.6') },
    why:'Probeer op PC1 eens `tracert 172.24.9.9`. Dat netwerk bestaat niet, maar valt wel in de /16 van de ISP: R2 en de ISP sturen het pakket naar elkaar tot de TTL op is.' },
  { id:'ios-terugweg', lesson:'08-cisco-statische-routes', title:'Simulator 4, storing: ping zonder antwoord', type:'ios',
    q:`PC1 bereikt PC3 niet. De adrestabel is juist, en een collega zweert dat hij alle routes ingetypt heeft. Er zitten **twee** fouten in de routing, op verschillende routers.

Zoek ze met \`ping\`, \`traceroute\`, \`show ip route\` en \`show running-config\`. Herstel alleen wat fout is en bewaar. Een foute route mag niet in de configuratie blijven staan.`,
    devices:{
      R1:{ ifs:['g0/0', 'g0/1'], start:['hostname R1', ...ifs({ 'g0/0':['192.168.1.1', M24], 'g0/1':['10.0.12.1', M30] }), 'ip route 0.0.0.0 0.0.0.0 10.0.12.2'] },
      R2:{ ifs:['g0/1', 'g0/2'], start:['hostname R2', ...ifs({ 'g0/1':['10.0.12.2', M30], 'g0/2':['10.0.23.1', M30] }), 'ip route 192.168.3.0 255.255.255.0 10.0.23.2'] },
      R3:{ ifs:['g0/0', 'g0/2'], start:['hostname R3', ...ifs({ 'g0/0':['192.168.3.1', M24], 'g0/2':['10.0.23.2', M30] }), 'ip route 0.0.0.0 0.0.0.0 10.0.32.1'] },
      PC1:{ pc:['192.168.1.10/24', '192.168.1.1'] }, PC3:{ pc:['192.168.3.10/24', '192.168.3.1'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/2', 'R3 g0/2'], ['R3 g0/0', 'PC3']], pos:{ PC1:[0, 1], R1:[0, 0], R2:[1.2, 0], R3:[2.4, 0], PC3:[2.4, 1] },
    plan:[['R1', 'g0/0', '192.168.1.1/24'], ['R1', 'g0/1', '10.0.12.1/30'], ['R2', 'g0/1', '10.0.12.2/30'], ['R2', 'g0/2', '10.0.23.1/30'], ['R3', 'g0/0', '192.168.3.1/24'], ['R3', 'g0/2', '10.0.23.2/30'], ['PC1', '', '192.168.1.10/24', '192.168.1.1'], ['PC3', '', '192.168.3.10/24', '192.168.3.1']],
    goals:[{ t:'ping', from:'R2', to:'PC3', text:'R2 bereikt PC3 (dit werkt al: hou het zo)' }, { t:'ping', from:'PC1', to:'PC3' }, { t:'ping', from:'PC3', to:'PC1' }, { t:'maxstatic', on:'R1', n:1 }, { t:'maxstatic', on:'R2', n:2 }, { t:'maxstatic', on:'R3', n:1 }, { t:'saved' }],
    hints:['Vergelijk op R3 de routes in `show running-config` met die in `show ip route`. Wat ontbreekt in de tabel?', 'Een route verschijnt alleen als haar next hop bereikbaar is. Vergelijk het adres met de adrestabel.', 'De heenweg is nu in orde. Hoe raakt het antwoord van R3 voorbij R2 naar PC1?', 'R2 heeft geen route naar 192.168.1.0/24.'],
    solution:{ R2:cfg('ip route 192.168.1.0 255.255.255.0 10.0.12.1'), R3:cfg('no ip route 0.0.0.0 0.0.0.0 10.0.32.1', 'ip route 0.0.0.0 0.0.0.0 10.0.23.1') },
    why:'**Bewijs 1**: op R3 staat de standaardroute wel in de config, niet in de tabel. De next hop 10.0.32.1 is een tikfout voor 10.0.23.1. **Bewijs 2**: R2 kent 192.168.1.0/24 niet, dus het antwoord naar PC1 stopt daar. Een ping heeft een weg heen én terug nodig.' },
  { id:'wildcard', lesson:'09-ospf-troubleshooting', title:'Wildcards voor OSPF', type:'gen', gen:'wildcard', q:'Reken een interface-adres om naar een `network`-regel.', hints:['Trek elk getal van het subnetmasker af van 255.', 'Gebruik het netwerkadres, niet het adres van de interface.'] },
  { id:'ospf-kost', lesson:'09-ospf-troubleshooting', title:'OSPF-kost berekenen', type:'gen', gen:'ospfkost', q:'Tel de cost van elke uitgaande interface op, ook die naar het LAN.', hints:['100 / 10 Mbps = 10. Alles vanaf 100 Mbps kost 1.', 'De AD van OSPF is 110.'] },
  { id:'ios-ospf', lesson:'09-ospf-troubleshooting', title:'Simulator 5: OSPF op drie routers', type:'ios',
    q:`Alle interfaces zijn ingesteld. Zet OSPF op in **area 0**, zonder statische routes:
- router-id's: R1 = 1.1.1.1, R2 = 2.2.2.2, R3 = 3.3.3.3;
- elke router kondigt **al zijn eigen** netwerken aan;
- de LAN-interface (G0/0) van R1 en R3 is passive;
- bewaar op elke router.

Let op de maskers: de LAN's zijn geen /24.`,
    devices:{
      R1:{ ifs:['g0/0', 'g0/1'], start:['hostname R1', ...ifs({ 'g0/0':['172.16.1.65', '255.255.255.192'], 'g0/1':['10.0.12.1', M30] })] },
      R2:{ ifs:['g0/1', 'g0/2'], start:['hostname R2', ...ifs({ 'g0/1':['10.0.12.2', M30], 'g0/2':['10.0.23.1', M30] })] },
      R3:{ ifs:['g0/0', 'g0/2'], start:['hostname R3', ...ifs({ 'g0/0':['172.16.3.33', '255.255.255.224'], 'g0/2':['10.0.23.2', M30] })] },
      PC1:{ pc:['172.16.1.70/26', '172.16.1.65'] }, PC3:{ pc:['172.16.3.40/27', '172.16.3.33'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/2', 'R3 g0/2'], ['R3 g0/0', 'PC3']], pos:{ PC1:[0, 1], R1:[0, 0], R2:[1.2, 0], R3:[2.4, 0], PC3:[2.4, 1] },
    plan:[['R1', 'g0/0', '172.16.1.65/26'], ['R1', 'g0/1', '10.0.12.1/30'], ['R2', 'g0/1', '10.0.12.2/30'], ['R2', 'g0/2', '10.0.23.1/30'], ['R3', 'g0/0', '172.16.3.33/27'], ['R3', 'g0/2', '10.0.23.2/30'], ['PC1', '', '172.16.1.70/26', '172.16.1.65'], ['PC3', '', '172.16.3.40/27', '172.16.3.33']],
    goals:[...[1, 2, 3].map(n => ({ t:'rid', on:'R' + n, id:`${n}.${n}.${n}.${n}` })), { t:'neighbor', a:'R1', b:'R2' }, { t:'neighbor', a:'R2', b:'R3' }, { t:'route', on:'R1', net:'172.16.3.32/27', code:'O' }, { t:'route', on:'R3', net:'172.16.1.64/26', code:'O' }, { t:'passive', on:'R1', if:'g0/0' }, { t:'passive', on:'R3', if:'g0/0' }, { t:'ping', from:'PC1', to:'PC3' }, ...[1, 2, 3].map(n => ({ t:'maxstatic', on:'R' + n, n:0 })), { t:'saved' }],
    hints:['Schrijf per router eerst de eigen netwerken op, met prefix en wildcard.', '172.16.1.65/26 zit in het blok dat begint op 64. Wildcard 0.0.0.63.', '172.16.3.33/27 zit in het blok dat begint op 32. Wildcard 0.0.0.31.', '`router ospf 1`, `router-id`, dan per netwerk `network <netwerk> <wildcard> area 0`.'],
    solution:{ R1:cfg('router ospf 1', 'router-id 1.1.1.1', 'network 172.16.1.64 0.0.0.63 area 0', 'network 10.0.12.0 0.0.0.3 area 0', 'passive-interface g0/0'), R2:cfg('router ospf 1', 'router-id 2.2.2.2', 'network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.23.0 0.0.0.3 area 0'), R3:cfg('router ospf 1', 'router-id 3.3.3.3', 'network 172.16.3.32 0.0.0.31 area 0', 'network 10.0.23.0 0.0.0.3 area 0', 'passive-interface g0/0') },
    why:'Kijk naar `show ip route` op R1: het LAN van R3 heeft `[110/3]`. Drie uitgaande Gigabit-interfaces, elk cost 1.' },
  { id:'ios-ospf-area', lesson:'09-ospf-troubleshooting', title:'Simulator 6, storing: area en wildcard', type:'ios',
    q:`Alles hoort in **area 0** te zitten, maar PC1 bereikt PC3 niet. De adressen zijn juist en alle interfaces staan aan. Er zitten **twee** fouten in de OSPF-configuratie.

Werk van buur naar route: \`show ip ospf neighbor\`, \`show ip route ospf\`, \`show running-config | section ospf\`. Geen statische routes. Bewaar je herstel.`,
    devices:{
      R1:{ ifs:['g0/0', 'g0/1'], start:['hostname R1', ...ifs({ 'g0/0':['192.168.1.1', M24], 'g0/1':['10.1.12.1', M30] }), 'router ospf 1', 'router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255 area 0', 'network 10.1.12.0 0.0.0.3 area 0', 'passive-interface g0/0'] },
      R2:{ ifs:['g0/1', 'g0/2'], start:['hostname R2', ...ifs({ 'g0/1':['10.1.12.2', M30], 'g0/2':['10.1.23.1', M30] }), 'router ospf 5', 'router-id 2.2.2.2', 'network 10.1.12.0 0.0.0.3 area 1', 'network 10.1.23.0 0.0.0.3 area 0'] },
      R3:{ ifs:['g0/0', 'g0/2'], start:['hostname R3', ...ifs({ 'g0/0':['192.168.3.129', '255.255.255.128'], 'g0/2':['10.1.23.2', M30] }), 'router ospf 1', 'router-id 3.3.3.3', 'network 192.168.3.0 0.0.0.127 area 0', 'network 10.1.23.0 0.0.0.3 area 0', 'passive-interface g0/0'] },
      PC1:{ pc:['192.168.1.10/24', '192.168.1.1'] }, PC3:{ pc:['192.168.3.140/25', '192.168.3.129'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/2', 'R3 g0/2'], ['R3 g0/0', 'PC3']], pos:{ PC1:[0, 1], R1:[0, 0], R2:[1.2, 0], R3:[2.4, 0], PC3:[2.4, 1] },
    plan:[['R1', 'g0/0', '192.168.1.1/24'], ['R1', 'g0/1', '10.1.12.1/30'], ['R2', 'g0/1', '10.1.12.2/30'], ['R2', 'g0/2', '10.1.23.1/30'], ['R3', 'g0/0', '192.168.3.129/25'], ['R3', 'g0/2', '10.1.23.2/30'], ['PC1', '', '192.168.1.10/24', '192.168.1.1'], ['PC3', '', '192.168.3.140/25', '192.168.3.129']],
    goals:[{ t:'neighbor', a:'R1', b:'R2' }, { t:'neighbor', a:'R2', b:'R3' }, { t:'route', on:'R1', net:'192.168.3.128/25', code:'O' }, { t:'route', on:'R3', net:'192.168.1.0/24', code:'O' }, { t:'ping', from:'PC1', to:'PC3' }, ...[1, 2, 3].map(n => ({ t:'maxstatic', on:'R' + n, n:0 })), { t:'saved' }],
    hints:['R2 ziet maar één buur. Vergelijk de `network`-regels voor die link op R1 en R2.', 'Na het herstel van de buur kent R1 het LAN van R3 nog altijd niet. Welke router moet dat LAN aankondigen?', 'R3 heeft adres 192.168.3.129/25. In welk blok valt 129?', 'Verwijder een foute regel met `no network ...` en typ de juiste.'],
    solution:{ R2:cfg('router ospf 5', 'no network 10.1.12.0 0.0.0.3 area 1', 'network 10.1.12.0 0.0.0.3 area 0'), R3:cfg('router ospf 1', 'no network 192.168.3.0 0.0.0.127 area 0', 'network 192.168.3.128 0.0.0.127 area 0') },
    why:'**Fout 1**: R2 had de link naar R1 in area 1, dus geen buur. **Fout 2**: 192.168.3.0 met wildcard 0.0.0.127 dekt .0 tot .127, en .129 valt erbuiten. R2 en R3 waren wel FULL, maar het LAN werd niet aangekondigd. **Geen fout**: procesnummer 5 op R2, dat is lokaal.' },
  { id:'ios-ospf-passive', lesson:'09-ospf-troubleshooting', title:'Simulator 7, storing: buren die er niet komen', type:'ios',
    q:`Drie routers met OSPF in area 0. Geen enkel LAN bereikt een ander LAN. De adressen zijn juist. Er zitten **drie** fouten in, op elke link of router een andere soort.

Elke LAN-interface (G0/0) hoort passive te zijn, de links tussen routers niet. De router-id's horen 1.1.1.1, 2.2.2.2 en 3.3.3.3 te zijn. Herstel alles zonder statische routes en bewaar.`,
    devices:{
      R1:{ ifs:['g0/0', 'g0/1'], start:['hostname R1', ...ifs({ 'g0/0':['10.10.1.1', M24], 'g0/1':['10.9.12.1', M30] }), 'router ospf 1', 'router-id 1.1.1.1', 'network 10.10.1.0 0.0.0.255 area 0', 'network 10.9.12.0 0.0.0.3 area 0', 'passive-interface g0/1'] },
      R2:{ ifs:['g0/0', 'g0/1', 'g0/2'], start:['hostname R2', ...ifs({ 'g0/0':['10.10.2.1', M24], 'g0/1':['10.9.12.2', M30], 'g0/2':['10.9.23.1', M30] }), 'router ospf 1', 'router-id 2.2.2.2', 'network 10.9.12.0 0.0.0.3 area 0', 'network 10.9.23.0 0.0.0.3 area 0', 'passive-interface g0/0'] },
      R3:{ ifs:['g0/0', 'g0/2'], start:['hostname R3', ...ifs({ 'g0/0':['10.10.3.1', M24], 'g0/2':['10.9.23.2', M30] }), 'router ospf 1', 'router-id 2.2.2.2', 'network 10.10.3.0 0.0.0.255 area 0', 'network 10.9.23.0 0.0.0.3 area 0', 'passive-interface g0/0'] },
      PC1:{ pc:['10.10.1.10/24', '10.10.1.1'] }, PC2:{ pc:['10.10.2.10/24', '10.10.2.1'] }, PC3:{ pc:['10.10.3.10/24', '10.10.3.1'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/0', 'PC2'], ['R2 g0/2', 'R3 g0/2'], ['R3 g0/0', 'PC3']], pos:{ PC1:[0, 1], R1:[0, 0], R2:[1.2, 0], PC2:[1.2, 1], R3:[2.4, 0], PC3:[2.4, 1] },
    plan:[['R1', 'g0/0', '10.10.1.1/24'], ['R1', 'g0/1', '10.9.12.1/30'], ['R2', 'g0/0', '10.10.2.1/24'], ['R2', 'g0/1', '10.9.12.2/30'], ['R2', 'g0/2', '10.9.23.1/30'], ['R3', 'g0/0', '10.10.3.1/24'], ['R3', 'g0/2', '10.9.23.2/30'], ['PC1', '', '10.10.1.10/24', '10.10.1.1'], ['PC2', '', '10.10.2.10/24', '10.10.2.1'], ['PC3', '', '10.10.3.10/24', '10.10.3.1']],
    goals:[{ t:'neighbor', a:'R1', b:'R2' }, { t:'neighbor', a:'R2', b:'R3' }, ...[1, 2, 3].map(n => ({ t:'rid', on:'R' + n, id:`${n}.${n}.${n}.${n}` })), ...[1, 2, 3].map(n => ({ t:'passive', on:'R' + n, if:'g0/0' })), { t:'ping', from:'PC1', to:'PC2' }, { t:'ping', from:'PC1', to:'PC3' }, { t:'ping', from:'PC2', to:'PC3' }, ...[1, 2, 3].map(n => ({ t:'maxstatic', on:'R' + n, n:0 })), { t:'saved' }],
    hints:['`show ip protocols` toont de router-id, de netwerken en de passive interfaces van elke router.', 'Op de link R1-R2 stuurt één kant geen Hello\'s.', 'Twee routers met dezelfde naam worden geen buren.', 'Zijn alle buren FULL en ontbreekt er nog een LAN? Zoek de router die het niet aankondigt.'],
    solution:{ R1:cfg('router ospf 1', 'no passive-interface g0/1', 'passive-interface g0/0'), R2:cfg('router ospf 1', 'network 10.10.2.0 0.0.0.255 area 0'), R3:cfg('router ospf 1', 'router-id 3.3.3.3') },
    why:'**R1**: passive stond op de link in plaats van op het LAN. **R3**: dezelfde router-id als R2, dus geen buur. **R2**: het eigen LAN stond niet in een `network`-regel. Op een echte router wordt een nieuwe router-id pas actief na `clear ip ospf process` of een herstart.' },
  { id:'ios-casus', lesson:'11-casussen', title:'Simulator 8, casus: de reserveweg die niet werkt', type:'ios',
    q:`Een bedrijf gebruikt statische routes. Verkeer tussen PC1 en SRV loopt via de link **R1-R2**. Valt die uit, dan moet alles automatisch via **R3** gaan.

Nu bereikt PC1 de server helemaal niet, en bij de laatste test werkte de reserveweg evenmin. De adrestabel toont hoe het hoort. Er zitten **vier** fouten in: op een toestel, een interface en in de routes.

De reserveroutes (floating) krijgen op R1 en R2 administratieve afstand **5**. De routes van R3 zijn al juist. Bewaar op elke router.`,
    devices:{
      R1:{ ifs:['g0/0', 'g0/1', 'g0/2'], start:['hostname R1', ...ifs({ 'g0/0':['192.168.7.1', M24], 'g0/1':['10.7.12.1', M30], 'g0/2':['10.7.13.1', M30] }), 'ip route 192.168.8.0 255.255.255.0 10.7.12.2', 'ip route 192.168.8.0 255.255.255.0 10.7.13.2'] },
      R2:{ ifs:['g0/0', 'g0/1', 'g0/2'], start:['hostname R2', ...ifs({ 'g0/0':['192.168.8.1', M24], 'g0/1':['10.7.12.2', M30], 'g0/2':['10.7.23.1', M30] }), 'ip route 192.168.7.0 255.255.255.0 10.7.12.1'] },
      R3:{ ifs:['g0/1', 'g0/2'], start:['hostname R3', ...ifs({ 'g0/1':['10.7.23.2', M30], 'g0/2':['10.7.13.2', M30] }), 'interface g0/2', 'shutdown', 'exit', 'ip route 192.168.7.0 255.255.255.0 10.7.13.1', 'ip route 192.168.8.0 255.255.255.0 10.7.23.1'] },
      PC1:{ pc:['192.168.7.10/24', '192.168.7.1'] }, SRV:{ pc:['192.168.8.10/24', '192.168.8.254'] } },
    links:[['PC1', 'R1 g0/0'], ['R1 g0/1', 'R2 g0/1'], ['R2 g0/0', 'SRV'], ['R1 g0/2', 'R3 g0/2'], ['R3 g0/1', 'R2 g0/2']], pos:{ PC1:[0, 0], R1:[1, 0], R2:[2.4, 0], SRV:[3.4, 0], R3:[1.7, 1.35] },
    plan:[['R1', 'g0/0', '192.168.7.1/24'], ['R1', 'g0/1', '10.7.12.1/30'], ['R1', 'g0/2', '10.7.13.1/30'], ['R2', 'g0/0', '192.168.8.1/24'], ['R2', 'g0/1', '10.7.12.2/30'], ['R2', 'g0/2', '10.7.23.1/30'], ['R3', 'g0/1', '10.7.23.2/30'], ['R3', 'g0/2', '10.7.13.2/30'], ['PC1', '', '192.168.7.10/24', '192.168.7.1'], ['SRV', '', '192.168.8.10/24', '192.168.8.1']],
    goals:[{ t:'pc', on:'SRV', ip:'192.168.8.10/24', gw:'192.168.8.1' }, { t:'if', on:'R3', if:'g0/2', ip:'10.7.13.2/30' }, { t:'route', on:'R1', net:'192.168.8.0/24', via:'10.7.12.2', only:true, text:'R1 gebruikt normaal alleen de route via R2' }, { t:'route', on:'R2', net:'192.168.7.0/24', via:'10.7.12.1', only:true, text:'R2 gebruikt normaal alleen de route via R1' }, { t:'ping', from:'PC1', to:'SRV' }, { t:'route', on:'R1', net:'192.168.8.0/24', via:'10.7.13.2', ad:5, only:true, down:'R1 g0/1', text:'Valt R1-R2 uit, dan neemt de reserveroute [5/0] van R1 over' }, { t:'route', on:'R2', net:'192.168.7.0/24', via:'10.7.23.2', ad:5, only:true, down:'R1 g0/1', text:'Valt R1-R2 uit, dan neemt de reserveroute [5/0] van R2 over' }, { t:'path', from:'PC1', to:'SRV', via:['R3'], down:'R1 g0/1', text:'Valt R1-R2 uit, dan bereikt PC1 de server via R3' }, { t:'saved' }],
    hints:['Begin onderaan: `show ip interface brief` op elke router en `ipconfig` op SRV en PC1.', 'Op een pc stel je adressen in met `ipconfig <ip> <masker> <gateway>`.', 'Twee statische routes met dezelfde AD geven load balancing, geen reserve. De AD typ je achter de next hop.', 'Test zelf: zet G0/1 van R1 uit met `shutdown`, kijk naar `show ip route` en ping. Zet ze daarna weer aan.', 'Ook het antwoord heeft een reserveweg nodig. Welke route mist R2?'],
    solution:{ SRV:['ipconfig 192.168.8.10 255.255.255.0 192.168.8.1'], R3:cfg('interface g0/2', 'no shutdown'), R1:cfg('no ip route 192.168.8.0 255.255.255.0 10.7.13.2', 'ip route 192.168.8.0 255.255.255.0 10.7.13.2 5'), R2:cfg('ip route 192.168.7.0 255.255.255.0 10.7.23.2 5') },
    why:'1. SRV had gateway .254 in plaats van .1: het antwoord raakte niet weg. 2. G0/2 van R3 stond uit. 3. R1 had twee routes met AD 1: load balancing in plaats van reserve. 4. R2 had geen reserveroute, dus na uitval was er geen terugweg.' },
]
