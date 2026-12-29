const g = (id, lesson, title, gen, q) => ({ id, lesson, title, type:'gen', gen, q })
const reeks = 'Je krijgt telkens nieuwe getallen. Los er 3 na elkaar juist op.'
const BOOT = '30-theorie-basis-en-booten', IO = '31-theorie-io-beheer', DISK = '32-theorie-schijven-en-raid', FS = '33-theorie-bestandssystemen', MEM = '34-theorie-geheugen-laden-en-partities', VM = '35-theorie-segmentatie-paging-virtueel', PROC = '36-theorie-processen-en-scheduling', IPC = '37-theorie-ipc-threads-deadlock', UI = '38-theorie-ui-en-virtualisatie'
const naar = (bin, ...l) => l.map(([t, why]) => ({ t, bin, why }))

export default [
  // ---- les 30 ----
  g('eenheden', BOOT, 'KB, KiB, MB, MiB omzetten', 'cs-eenheden', `Reken om tussen decimale eenheden (K = 1000) en binaire eenheden (Ki = 1024). Een rekenmachine mag. ${reeks}`),
  g('adres-8086', BOOT, 'Fysiek adres bij de 8086', 'cs-8086', `Bereken het fysieke adres uit CS en IP. Werk in hexadecimaal, met of zonder \`0x\` vooraan. ${reeks}`),
  { id:'order-boot', lesson:BOOT, title:'Opstarten met BIOS', type:'order',
    q:'Zet de stappen in de juiste volgorde, van het inschakelen van een x86-pc met **BIOS** en een **MBR** tot een werkend besturingssysteem.',
    steps:['De firmware in ROM voert POST uit: de hardware wordt getest', 'BIOS leest de eerste sector van de schijf (de MBR) en zet die op RAM-adres `7C00`', 'BIOS springt naar `7C00`: de code uit de MBR wordt uitgevoerd', 'De code uit de MBR laadt de rest van de boot-loader uit de volgende sectoren', 'De boot-loader leest het filesysteem en laadt de kernel van schijf naar RAM', 'De boot-loader start de kernel', 'Het volledige OS komt op: processen starten, filesystemen mounten, netwerk configureren'],
    why:'BIOS kent enkel sectoren, geen bestanden. Daarom laadt BIOS nooit zelf de kernel. In 446 bytes past geen volledige boot-loader, dus laadt dat stukje eerst de rest.' },
  // ---- les 31 ----
  g('vram', IO, 'Adres van een pixel of karakter', 'cs-vram', `Bereken de offset en het RAM-adres in de VRAM. Het hex-adres mag met of zonder \`0x\`. ${reeks}`),
  g('buffer', IO, 'Circulaire buffer', 'cs-buffer', `Reken modulo N. ${reeks}`),
  { id:'sort-io', lesson:IO, title:'Polling, interrupts of DMA?', type:'sort', q:'Bij welke I/O-techniek hoort elke uitspraak? Kies telkens de techniek waarvoor de uitspraak **typisch** is.', bins:['Programmed I/O', 'Interrupt-driven I/O', 'DMA'],
    items:[
      ...naar('Programmed I/O', ['Een `do while`-lus leest steeds opnieuw het statusregister', 'Dat is polling.'], ['De processor doet niets nuttigs zolang er geen toets ingedrukt is', 'De processor blijft vragen of er data is.']),
      ...naar('Interrupt-driven I/O', ['De keyboard controller geeft een signaal op een pin van de CPU zodra een toets ingedrukt is', 'Dat signaal is de interrupt.'], ['De CPU zoekt in een tabel het adres van de ISR van het toetsenbord', 'De interrupttabel koppelt een interruptnummer aan het adres van de ISR.'], ['De ISR leest elke toetsaanslag en zet die in een circulaire buffer', 'De processor kopieert hier dus nog zelf, maar enkel als er iets is.']),
      ...naar('DMA', ['Een aparte controller neemt de bus over en verplaatst de data', 'De processor kan de bus dan niet tegelijk gebruiken.'], ['De processor geeft enkel de opdracht (wat, waar, hoeveel) en doet daarna iets anders', 'De controller doet het kopiëren.'], ['De beste keuze om grote hoeveelheden data van schijf naar RAM te brengen', 'Met interrupts alleen moet de processor nog elk stukje zelf kopiëren.'])] },
  // ---- les 32 ----
  g('raid', DISK, 'RAID: capaciteit en kapotte schijven', 'cs-raid', `Bereken de bruikbare capaciteit en hoeveel schijven er stuk mogen. ${reeks}`),
  g('pariteit', DISK, 'Een kapotte schijf reconstrueren', 'cs-pariteit', `Dit type vraag staat bij de herhalingsvragen van de slides. ${reeks}`),
  // ---- les 33 ----
  g('intern', FS, 'Interne fragmentatie berekenen', 'cs-intern', `Antwoord met gewone getallen in bytes, zonder punten. ${reeks}`),
  g('fat', FS, 'Een FAT lezen en een bestand toevoegen', 'cs-fat', `Volg de ketting in de FAT en voeg een bestand toe. ${reeks}`),
  g('inode', FS, 'Inodes: maximale bestandsgrootte', 'cs-inode', `Antwoord met gewone getallen, zonder punten. Een rekenmachine mag. ${reeks}`),
  // ---- les 34 ----
  g('fit', MEM, 'First-fit, best-fit en next-fit', 'cs-fit', `Kies het vrije blok voor een nieuw proces. ${reeks}`),
  // ---- les 35 ----
  g('segment', VM, 'Adresvertaling bij segmentatie', 'cs-segment', `Splits het logische adres, controleer de lengte en vertaal. Hex mag met of zonder \`0x\`. ${reeks}`),
  g('paging', VM, 'Adresvertaling bij paging', 'cs-paging', `Splits het logische adres in page en offset en vertaal. Hex mag met of zonder \`0x\`. ${reeks}`),
  g('lru', VM, 'Paginavervanging: langst niet gebruikt', 'cs-lru', `Speel voor besturingssysteem: welke page moet weg? De slides noemen deze strategie, maar werken er geen oefening over uit. ${reeks}`),
  // ---- les 36 ----
  g('sched-np', PROC, 'Scheduling: FCFS, SPN en HRRN', 'cs-sched-np', `Teken eerst het schema op papier. De drie strategieën zijn non pre-emptive: je kiest enkel als een proces klaar is. Rond niet af. ${reeks}`),
  g('sched-srt', PROC, 'Scheduling: Shortest Remaining Time', 'cs-srt', `Teken eerst het schema op papier. Beslis opnieuw bij elke aankomst en telkens als een proces klaar is. Rond niet af. ${reeks}`),
  g('sched-rr', PROC, 'Scheduling: round-robin', 'cs-rr', `Teken eerst het schema op papier en houd de queue bij. Rond niet af. ${reeks}`),
  { id:'order-switch', lesson:PROC, title:'Pre-emptive context switch', type:'order',
    q:'De time-slice van proces A is op en het OS schakelt over naar proces B. Zet de stappen in de volgorde van de slides.',
    steps:['Een interrupt onderbreekt proces A', 'De processor gaat naar kernel mode', 'Registers en geheugenconfiguratie van A worden bewaard in het PCB van A', 'Het PCB van A komt in de juiste queue', 'De scheduler zoekt een nieuw proces: B', 'Het PCB van B krijgt de toestand Running', 'De registers worden geladen uit het PCB van B', 'De timer wordt gezet voor de volgende context switch', 'De processor gaat naar user mode', 'Sprong naar het juiste adres in B'],
    why:'De logica: eerst alles van A bewaren, dan pas B kiezen en laden. Pas helemaal op het einde verlaat de processor kernel mode.' },
  // ---- les 37 ----
  { id:'sort-ipc', lesson:IPC, title:'Pipe, message queue of shared memory?', type:'sort', q:'Bij welke vorm van IPC in Unix hoort elke uitspraak?', bins:['Pipe', 'Message queue', 'Shared memory'],
    items:[
      ...naar('Pipe', ['`cat bestand | grep class`', 'Het teken `|` maakt een pipe.'], ['Koppelt stdout van een proces aan stdin van een ander', 'De data gaat er FIFO door, via een circulaire buffer in het OS.']),
      ...naar('Message queue', ['Een ontvanger kan enkel berichten van een bepaald type ophalen', 'Dat is de parameter `type` van `msgrcv`.'], ['`msgget`, `msgsnd` en `msgrcv`', 'De calls beginnen met `msg`.'], ['Je bekijkt ze met `ipcs -q`', 'De `q` staat voor queue.']),
      ...naar('Shared memory', ['De page tables van twee processen wijzen naar dezelfde frames', 'Zo zien beide processen dezelfde bytes.'], ['`shmget`, daarna `shmat` om het op een adres te mappen', 'De calls beginnen met `shm`.'], ['Na het opzetten lees en schrijf je met gewone variabelen of pointers, zonder call per bericht', 'Het is gewoon geheugen. Je moet de toegang wel zelf synchroniseren.'])] },
  { id:'sort-deadlock', lesson:IPC, title:'Deadlock mogelijk of niet?', type:'sort',
    q:'Twee threads T1 en T2 lopen door elkaar, in eender welke volgorde. `s1` en `s2` zijn semaforen met **startwaarde 1**, tenzij anders vermeld. `w` = `sem_wait`, `p` = `sem_post`. Kan het gebeuren dat een thread **eeuwig blijft wachten**?', bins:['Kan vastlopen', 'Loopt nooit vast'],
    items:[
      ...naar('Kan vastlopen', ['T1: `w(s1) w(s2) p(s2) p(s1)`<br>T2: `w(s2) w(s1) p(s1) p(s2)`', 'De semaforen worden in een andere volgorde genomen. T1 houdt s1 en wacht op s2, T2 omgekeerd: een kring.'], ['T1: `w(s1) w(s2) p(s1) p(s2)`<br>T2: `w(s2) w(s1) p(s2) p(s1)`', 'De volgorde van de posts redt je niet: beide threads kunnen al vastzitten aan hun tweede wait.'], ['T1: `w(s1) p(s1)`<br>T2: `w(s1) p(s1)`<br>met **startwaarde 0**', 'Beide threads wachten op een post die pas na hun eigen wait komt.'], ['T1: `w(s1)`<br>T2: `w(s1) p(s1)`', 'T1 geeft s1 nooit vrij. Komt T1 eerst, dan wacht T2 eeuwig.']),
      ...naar('Loopt nooit vast', ['T1: `w(s1) w(s2) p(s2) p(s1)`<br>T2: `w(s1) w(s2) p(s2) p(s1)`', 'Zelfde volgorde in beide threads: er kan geen kring ontstaan.'], ['T1: `w(s1) p(s1) w(s2) p(s2)`<br>T2: `w(s2) p(s2) w(s1) p(s1)`', 'Een thread houdt nooit een semafoor vast terwijl hij op de andere wacht.'], ['T1: `w(s1) w(s2) p(s1) p(s2)`<br>T2: `w(s1) p(s1)`', 'T2 vraagt enkel s1. T1 krijgt s2 altijd, en geeft daarna s1 vrij.'])],
    why:'Zoek naar een kring: houdt elke thread iets vast waar de andere op wacht? Laat alle threads de semaforen in dezelfde volgorde nemen, dan kan die kring niet ontstaan.' },
  // ---- les 38 ----
  { id:'sort-virtualisatie', lesson:UI, title:'Welke soort virtualisatie?', type:'sort', q:'Bij welke soort virtualisatie hoort elke uitspraak?', bins:['Type 1', 'Type 2', 'Paravirtualisatie', 'OS-virtualisatie'],
    items:[
      ...naar('Type 1', ['Full virtualisatie waarbij de hypervisor rechtstreeks op de hardware draait', 'Dat heet ook bare metal.'], ['VMware ESX', 'ESX is een bare metal hypervisor.']),
      ...naar('Type 2', ['De hypervisor is een programma op een gewoon host OS', 'Dat heet ook hosted.'], ['VirtualBox op je Windows-laptop', 'Windows is hier het host OS.']),
      ...naar('Paravirtualisatie', ['De kernel van het guest OS is aangepast om met de hypervisor samen te werken', 'De applicaties in de guest hoeven niet aangepast te worden.'], ['Xen, het voorbeeld uit de cursus', 'Xen staat in de cursus als voorbeeld van paravirtualisatie.']),
      ...naar('OS-virtualisatie', ['Alle geïsoleerde omgevingen delen 1 kernel', 'Daarom kan een container geen ander OS draaien dan de host.'], ['Docker en LXD', 'Dat zijn containers.'])] },
]
