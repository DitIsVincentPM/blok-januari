---
title: IPC, threads, semaforen en deadlock
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Processen hebben afgeschermd geheugen. Om te communiceren gebruiken ze **IPC**: pipes, message queues of shared memory.
- **Threads** van een proces delen code en data, maar hebben elk een eigen **stack**.
- Een **critical section** mag maar door een thread tegelijk uitgevoerd worden. Een **semafoor** regelt dat.
- **Deadlock**: processen of threads wachten in een kring op elkaar en geraken nooit verder.

## IPC in Unix
**Pipe**: koppelt stdout van een proces aan stdin van een ander: `cat bestand | grep 'class' | sort`. FIFO, met een circulaire buffer in het OS. In C via `pipe()`.

**Message queue**:

| Call | Doet |
|---|---|
| `msgget(key, flags)` | maakt of opent een queue, geeft het id |
| `msgsnd(qid, message, size, flags)` | stuurt een bericht |
| `msgrcv(qid, message, maxSize, type, flags)` | haalt een bericht op |
| `msgctl(qid, cmd, data)` | o.a. queue verwijderen |

Type bij `msgrcv`: `0` = het oudste bericht (FIFO), groter dan 0 = eerste bericht van dat type, kleiner dan 0 = bericht met het laagste type (prioriteit).

**Shared memory**: `shmget` (maken), `shmat` (mappen op een adres), gebruiken, `shmdt` (unmappen), `shmctl` (o.a. verwijderen). Het OS laat de page tables van twee processen naar **dezelfde frames** wijzen. Dit geheugen blijft bestaan als een proces stopt.

Windows kent o.a. pipes, het clipboard en files.

### server.c en client.c
```c
// server.c
#define MSGKEY 123
struct msgform { long type; char message[255]; };

int main() {
    int msgid=msgget(MSGKEY, 511 | IPC_CREAT);                        // 1
    printf("Message queue %d gecreëerd. Nu wachten...\n", msgid);
    struct msgform message;
    int result = msgrcv(msgid, &message, 255, 0, 0);                  // 2
    printf("Bericht ontvangen: %s\n", message.message);
    msgctl(msgid, IPC_RMID, 0);                                       // 3
}
```
```c
// client.c, zelfde MSGKEY en struct
int main() {
    int msgid=msgget(MSGKEY,511);                                     // 4
    printf("Ga nu een bericht sturen op de queue...\n");
    struct msgform message;
    message.type = 1;                                                 // 5
    strcpy(message.message, "Hello, world!");
    msgsnd(msgid,&message,255,0);                                     // 6
}
```
1. Maak de queue met sleutel 123. `511` is octaal `0777`: iedereen mag lezen en schrijven. `IPC_CREAT` maakt ze aan als ze niet bestaat.
2. Wacht (blokkeert) tot er een bericht is. Type 0: het eerste bericht. De slide gebruikt hier type 1; dat werkt ook, want de client stuurt type 1. 255 is de grootte van de tekst, zonder het veld `type`.
3. Verwijder de queue. Anders blijft ze bestaan na het programma.
4. Dezelfde sleutel geeft dezelfde queue. Geen `IPC_CREAT`: de server moet eerst gestart zijn.
5. Het type moet groter dan 0 zijn.
6. Verstuur. De server wordt wakker.

**Uitvoer server**: `Message queue ... gecreëerd. Nu wachten...` en na het starten van de client `Bericht ontvangen: Hello, world!`. Start je de client eerst, dan mislukt `msgget` (geeft -1) en komt er niets aan. De client controleert dat niet en print toch zijn regel.

**Lab**: `ipcs -q` toont de queues terwijl de server wacht, met sleutel `0x0000007b` (123). Na afloop is de queue weg.

## Threads
Processen starten en wisselen duurt "lang" en IPC is omslachtig als taken dezelfde variabelen nodig hebben. Een **thread** is een light-weight process binnen een proces.

| Gedeeld door threads | Eigen per thread |
|---|---|
| code-segment | stack: lokale variabelen, parameters |
| data-segment: globale variabelen, heap | registers en program counter |

| | User-level (N:1) | Kernel-level (1:1) |
|---|---|---|
| Scheduling | in het proces zelf, kernel weet van niets | door het OS |
| Voordeel | snel, geen switch naar kernel mode | OS plant threads apart, over meerdere cores |
| Nadeel | wacht het proces, dan wachten alle threads; maar 1 core | trager: switch naar kernel mode |

**Hybrid (M:N)** combineert beide, maar is complexer.

### threadvb.c
```c
pthread_t tid1, tid2;
char bericht[30];                       // globaal, dus gedeeld

void* doThread1(void *arg) {
    printf("\n Thread 1 stuurt door naar thread 2\n");
    strcpy(bericht,"Bericht van thread 1");
    sleep(10);
}
void* doThread2(void *arg) {
    sleep(10);                          // geeft thread 1 tijd om te schrijven
    printf(" Thread 2 ontvangt : %s\n", bericht);
}
int main(void) {
    pthread_create(&tid1, NULL, &doThread1, NULL);   // start thread 1
    printf("\n Thread 1 created\n");
    pthread_create(&tid2, NULL, &doThread2, NULL);
    printf("\n Thread 2 created\n");
    pthread_join(tid1, NULL);           // wacht tot thread 1 klaar is
    pthread_join(tid2, NULL);
    printf("\n Threads done!\n");
    return 0;
}
```
Compileren: `gcc threadvb.c -o threadvb -pthread`. Eerst verschijnen de "created"-regels en "Thread 1 stuurt door", in een **niet vaste volgorde**. Na ongeveer 10 seconden (niet 20, de threads slapen tegelijk): `Thread 2 ontvangt : Bericht van thread 1` en als laatste `Threads done!`, omdat main op beide wacht. Er is geen IPC nodig: `bericht` staat in het gedeelde datasegment.

**Lab**: `ps -eLf` of `top -H` toont threads.

## Multi-processor
Meerdere cores delen meestal het RAM. Er is een ready-queue voor meerdere processoren en het OS doet **load-balancing**: het werk verdelen.

- **Master-slave**: de master draait de kernel en doet scheduling. Eenvoudig, maar de master kan een bottleneck worden.
- **SMP (symmetric)**: de kernel kan op elke processor draaien en elke processor doet eigen scheduling. Vraagt veel synchronisatie in de kernel.
- Supercomputers met duizenden cores gebruiken **distributed memory**, omdat de verbinding naar gedeeld geheugen de flessenhals wordt.

## Gelijktijdigheid: gelijktijdig.c
```c
char naam[10];                          // gedeeld
void* doThread1(void *arg) {
    scanf("%s",naam);  sleep(3);  printf("%s\n",naam);
}
void* doThread2(void *arg) {
    sleep(2);  scanf("%s",naam);  printf("%s\n",naam);
}
```
Typ meteen `Jan`, en tussen seconde 2 en 3 `Piet`:

| Tijd | Gebeurtenis | naam |
|---|---|---|
| 0 | thread 1 leest Jan en slaapt 3 s | Jan |
| 2+ | thread 2 leest Piet en print Piet | Piet |
| 3 | thread 1 wordt wakker en print | **Piet** |

Uitvoer: `Piet` en `Piet`. Jan is overschreven. Typ je Piet pas na seconde 3, dan krijg je wel Jan en Piet. Het resultaat hangt af van de timing. Dit probleem bestaat **ook met een processor**, want een thread kan op elk moment onderbroken worden.

## Semaforen
Een semafoor is een teller met twee **atomic operations** (niet te onderbreken, gegarandeerd door het OS). In de slides ook `wait()` en `signal()`.

- `sem_wait()`: is de waarde 0, wacht. Is ze groter dan 0, verlaag met 1 en ga door. (sein neer)
- `sem_post()`: verhoog met 1. (sein op)
- `sem_init(&sema, 0, 1)`: startwaarde 1. De 0 betekent: gedeeld tussen threads van dit proces.

### semafoor.c
```c
void* doThread1(void *arg) {            // doThread2 is identiek
    sem_wait(&sema);     // begin critical section
    scanf("%s",naam);
    printf("%s\n",naam);
    sem_post(&sema);     // einde critical section
}
```
De eerste thread zet de semafoor op 0. De andere wacht aan `sem_wait` tot na `sem_post`. Lezen en printen gebeurt dus als een geheel. Typ `Jan` en `Piet`: uitvoer `Jan`, dan `Piet`. Welke thread eerst komt, ligt niet vast. Met startwaarde 0 zouden beide threads eeuwig wachten.

## Deadlock: deadlock.c
```c
void* doThread1(void *arg) {
    sem_wait(&sema1);
    printf("Ik heb 1 gelocked, nu nog 2...\n");
    sleep(1);
    sem_wait(&sema2);                   // blijft hier hangen
    printf("Nu heb ik 1 en 2 gelocked!\n");
    sem_post(&sema2);
    sem_post(&sema1);
}
void* doThread2(void *arg) {
    sem_wait(&sema2);
    printf("Ik heb 2 gelocked, nu nog 1...\n");
    sleep(1);
    sem_wait(&sema1);                   // blijft hier hangen
    printf("Nu heb ik 2 en 1 gelocked!\n");
    sem_post(&sema1);
    sem_post(&sema2);
}
```

```mermaid
flowchart LR
  T1["thread 1"] -->|houdt| S1["sema1"]
  T1 -->|wacht op| S2["sema2"]
  T2["thread 2"] -->|houdt| S2
  T2 -->|wacht op| S1
```

**Uitvoer**: de twee "Ik heb"-regels (volgorde niet vast), daarna niets meer. Ook `main` hangt, in `pthread_join`. Stoppen met Ctrl+C. De `sleep(1)` zorgt dat beide threads hun eerste semafoor hebben voor ze de tweede vragen.

**Oplossing**: laat beide threads de semaforen in **dezelfde volgorde** nemen: eerst sema1, dan sema2. Dan kan er geen kring ontstaan.

Het kruispunt uit de slides is hetzelfde: vier auto's staan elk op een kwadrant en wachten op het kwadrant van de volgende.

## Zo pak je het aan: uitvoer van een threadprogramma
1. Wat is globaal (gedeeld) en wat is lokaal?
2. Maak een tijdlijn met een kolom per thread. Zet de `sleep`s erin.
3. Houd na elke `sem_wait` en `sem_post` de waarde van de semafoor bij.
4. Hangt een thread? Kijk wie de post zou moeten doen. Wacht die ook, dan is het deadlock.
5. Vermeld welke volgorde niet vastligt.

## Valkuilen
- Denken dat threads ook hun stack delen.
- `sem_wait` lezen als "altijd wachten": bij een waarde groter dan 0 gaat hij door.
- De slaaptijden van threads optellen.
- Client starten voor de server.

## Onthoud
- Pipe = stdout naar stdin, queue = berichten, shared memory = zelfde frames.
- Threads: code en data gedeeld, stack apart.
- wait = -1 of wachten, post = +1.
- Deadlock = wachten in een kring. Vaste volgorde lost het op.
