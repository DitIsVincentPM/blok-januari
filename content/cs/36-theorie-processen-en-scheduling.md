---
title: Processen, fork en scheduling
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Een **proces** is een programma in uitvoering: code, data, stack en toestand (context).
- De context zit in het **PCB** (Process Control Block). Wisselen van proces heet **context switch**.
- Vijf toestanden: new, ready, running, blocked, exit.
- In Linux start je een programma met **fork** (kopieer mezelf) en **exec** (vervang mijn code).
- De **scheduler** (dispatcher) kiest het volgende proces: FCFS, SPN, SRT, HRRN of round-robin.

**Multiprocessing**: verschillende processen "tegelijk". **Multi-user**: verschillende gebruikers "tegelijk". Op een processor is dat snel afwisselen. De dispatcher is code van het OS die tussen de processen door draait.

## PCB en toestanden
Het PCB bevat o.a. de laatst uitgevoerde instructie, de registerwaarden, de geheugenconfiguratie (segment/page table), het proces-id, open files en netwerkverbindingen, kindprocessen, starttijd en processortijd.

```mermaid
stateDiagram-v2
  [*] --> New
  New --> Ready: admit
  Ready --> Running: dispatch
  Running --> Ready: timeout
  Running --> Blocked: event wait
  Blocked --> Ready: event occurs
  Running --> Exit: release
  Exit --> [*]
```

| Overgang | Wanneer |
|---|---|
| admit | het OS laat het nieuwe proces toe |
| dispatch | de scheduler geeft het de processor |
| timeout | de time-slice is op |
| event wait | het wacht op I/O of een andere gebeurtenis |
| event occurs | de I/O is klaar |
| release | het proces is afgelopen |

Van blocked ga je **nooit rechtstreeks** naar running. Drie toestanden zijn minstens nodig om "wacht op de processor" (ready) te onderscheiden van "wacht op I/O" (blocked). Het OS houdt een ready queue bij en een wachtrij per gebeurtenis.

**Lab**: `ps aux` of `top` toont processen met hun toestand: `R` running of klaar, `S` slapend, `D` wachtend op I/O (niet onderbreekbaar), `T` gestopt, `Z` zombie. `pstree` toont ouders en kinderen. **Idle time** is de tijd waarin de processor niets te doen heeft: zie `id` in `top`.

## fork en exec
- `int fork()` kopieert het huidige proces: code, data, stack en PCB. Beide gaan verder **na** de fork. Het kind krijgt returnwaarde **0**, de ouder het **proces-id van het kind**.
- `exec("executable")` vervangt de code door die van een ander programma en reset stack en data. Het proces-id blijft hetzelfde. Lukt exec, dan komt het nooit terug.

Typ je `xload` in bash, dan doet bash eerst fork en doet het kind exec van xload.

### forkdemo.c
```c
void doe_berekening(int i) {
    printf("start van proces %d\n", i);
    int t;
    for(t=0; t<5; t++) {
        sleep(1);
        printf("proces %d: teller=%d\n", i, t);
    }
}
int main() {
    int i;
    for(i=0; i<10; i++) {
        int f = fork();          // 1
        if (f==0) {              // 2
            doe_berekening(i);
            return 0;            // 3
        }
    }
    sleep(3);                    // 4
    execl("/bin/ps","ps", "-f", NULL);        // 5
    printf("Dit wordt niet meer uitgevoerd!"); // 6
}
```
1. Tien keer een kind maken. Elk kind heeft een eigen kopie van `i`.
2. Enkel in het kind is `f` nul.
3. **Cruciaal**: het kind stopt hier. Zonder `return` zou het de lus voortzetten en zelf kinderen maken.
4. De ouder doet niets in de `if` en wacht 3 seconden.
5. De ouder wordt het programma `ps -f`. De lijst toont de kinderen, want die lopen 5 seconden. `ps` heeft hetzelfde proces-id als de ouder, dus de kinderen hebben dat als PPID.
6. Wordt nooit uitgevoerd: de code is vervangen (tenzij `execl` mislukt).

**Uitvoer**: 10 keer "start van proces", daarna elke seconde een reeks tellers van 0 tot 4, samen 60 regels van de kinderen, met rond seconde 3 de uitvoer van `ps`. De volgorde tussen processen ligt **niet vast**: de scheduler beslist. De ouder wacht niet op de kinderen, dus de shellprompt kan al verschijnen terwijl kinderen nog printen.

### forkbomb.c
```c
int main() {
    while(1){
        fork();
        printf("Child started!\n");
    }
}
```
Er is geen `if`, dus ouder **en** kind gaan de lus verder in. Na n rondes zijn er 2^n processen. De proceslijst en het geheugen raken vol en het systeem loopt vast. Voer dit enkel uit in een VM, met een limiet op het aantal processen (`ulimit -u`).

## Context switch

| | Non pre-emptive | Pre-emptive |
|---|---|---|
| Wie stopt? | het proces zelf: einde of wachten op I/O | het OS onderbreekt, bv. na een time-slice |
| Voordeel | heel eenvoudig | geen proces kan de processor vasthouden |
| Nadeel | een proces in een oneindige lus blokkeert alles | meer overhead |
| Voorbeeld | Windows 3.11, Mac OS9 | huidige Windows en Linux |

Stappen bij pre-emptive: interrupt, naar kernel mode, registers en geheugenconfiguratie bewaren in het PCB, PCB in de juiste queue, nieuw proces kiezen, zijn PCB op running zetten, registers laden, timer zetten, naar user mode, springen naar het juiste adres.

**Online scheduling**: jobs in de foreground, met interactie. **Batch scheduling**: lange jobs in de background, zonder interactie.

## Scheduling-strategieën
Doelen: eerlijk verdelen, geen **uithongering** (starvation: een proces komt nooit aan de beurt), weinig overhead, prioriteiten respecteren. Per proces: `w` = tijd gewacht, `e` = tijd uitgevoerd, `s` = totale nodige tijd (een schatting).

| Strategie | Kies | Pre-emptive | Voordeel | Nadeel |
|---|---|---|---|---|
| FCFS | grootste w | nee | lange processen sneller klaar | korte wachten soms lang |
| SPN | kleinste s | nee | snellere response | s moet gekend zijn, uithongering |
| SRT | kleinste s - e | ja, bij aankomst van een korter proces | zoals SPN | zoals SPN |
| HRRN | grootste (w+s)/s | nee | kort gaat voor, maar lang wachten telt ook | s moet geschat worden |
| Round-robin | volgende in de queue | ja, na elke time-slice | goede response, rechtvaardig | I/O-gebonden processen krijgen minder tijd |

Enkel round-robin is geschikt voor online scheduling. Linux: pre-emptive round-robin met prioriteiten. `PR = NI + 20`, met NI van -20 tot +19. **Lager is hogere prioriteit**. Aanpassen met `nice` en `renice`. De time-slice is van de grootteorde milliseconden.

## Zo pak je het aan: een schedule tekenen
1. Maak een tabel met aankomst en s.
2. Zet de tijd op 0. Beslis op elk beslismoment: bij non pre-emptive enkel als een proces **klaar** is, bij SRT ook bij elke **aankomst**, bij RR na elke slice.
3. Bekijk alleen processen die al aangekomen zijn.
4. Teken een balk per stuk.
5. Doorlooptijd = einde - aankomst. Wachttijd = doorlooptijd - s.

Afspraak voor RR hier: komt een proces aan op het moment dat een slice eindigt, dan gaat het nieuwe voor in de queue. Volg op een toets de afspraak uit de opgave.

**Uitgewerkt**: A(0, 3), B(2, 6), C(4, 4), D(6, 5), E(8, 2), genoteerd als (aankomst, s).

```text
FCFS   A 0-3 | B 3-9 | C 9-13 | D 13-18 | E 18-20
SPN    A 0-3 | B 3-9 | E 9-11 | C 11-15 | D 15-20
SRT    A 0-3 | B 3-4 | C 4-8 | E 8-10 | B 10-15 | D 15-20
HRRN   A 0-3 | B 3-9 | C 9-13 | E 13-15 | D 15-20
RR q=4 A 0-3 | B 3-7 | C 7-11 | D 11-15 | B 15-17 | E 17-19 | D 19-20
```

- **SPN**, t = 9: C (4), D (5) en E (2) wachten. E is het kortst.
- **SRT**, t = 4: B heeft nog 5 nodig, C maar 4. B wordt onderbroken.
- **HRRN**, t = 9: C = (5+4)/4 = 2,25; D = (3+5)/5 = 1,6; E = (1+2)/2 = 1,5. C wint. Op t = 13: D = (7+5)/5 = 2,4; E = (5+2)/2 = 3,5. E wint.

| | A | B | C | D | E | Gemiddelde wachttijd |
|---|---|---|---|---|---|---|
| FCFS | 0 | 1 | 5 | 7 | 10 | 4,6 |
| SPN | 0 | 1 | 7 | 9 | 1 | 3,6 |
| SRT | 0 | 7 | 0 | 9 | 0 | 3,2 |
| HRRN | 0 | 1 | 5 | 9 | 5 | 4,0 |
| RR q=4 | 0 | 9 | 3 | 9 | 9 | 6,0 |

## Valkuilen
- Bij SPN een proces kiezen dat nog niet aangekomen is.
- Bij SRT vergelijken met de totale s in plaats van de resterende tijd.
- De returnwaarden van fork omdraaien: 0 is het **kind**.
- Een vaste uitvoervolgorde beloven bij meerdere processen.
- Slurm staat in de slides als "niet te kennen".

## Onthoud
- fork: kopie, 0 in het kind. exec: vervangen, keert niet terug.
- n keer fork zonder `if`: 2^n processen.
- Blocked gaat naar ready, niet naar running.
- SRT en RR zijn pre-emptive. FCFS, SPN en HRRN niet.
- `PR = NI + 20`, laag = belangrijk.
