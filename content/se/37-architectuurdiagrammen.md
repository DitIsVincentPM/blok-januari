---
title: Architectuurdiagrammen (C4, package, component, deployment)
group: M09 Architectuur
basis: oefeningen
---
## In het kort
- Eén diagram kan nooit alles tonen. Elk diagram beantwoordt **één vraag** voor **één publiek**.
- **C4** zoomt in: **Context** (wie gebruikt het systeem?), **Container** (welke draaiende onderdelen?), **Component** (wat zit er in één onderdeel?), Code (klassediagram).
- Een **deploymentdiagram** toont op welke **machines** alles draait.
- Een **packagediagram** toont hoe de code verdeeld is en wie van wie afhangt.
- Schrijf op elke pijl **wat** er gebeurt en **hoe** (protocol).

De opgave van oefening 01 komt uit de cursus. De slides waren niet beschikbaar; de uitleg is vakkennis en de oplossingen zijn zelf uitgewerkt.

## Welk diagram voor welke vraag?
| Diagram | Vraag | Bevat | Publiek |
|---|---|---|---|
| Context | Wat is het systeem en met wie praat het? | personen, jouw systeem als één blok, externe systemen | iedereen, ook de klant |
| Container | Uit welke draaiende delen bestaat het? | webapp, mobiele app, API, databank, met technologie | ontwikkelaars, beheer |
| Component | Hoe is één container opgebouwd? | controllers, services, repositories | ontwikkelaars |
| Deployment | Waar draait alles? | machines, servers, aantallen | beheer, klant |
| Package | Hoe is de code ingedeeld? | packages en afhankelijkheden | ontwikkelaars |

**Container betekent hier niet Docker.** In C4 is een container iets dat apart draait: een webtoepassing, een databank, een mobiele app. Een jar-bibliotheek of een Java-package is géén container.

## Voorbeeldcasus: Drill
Drill is het oefenexamensysteem uit de cursus. Uit de opgave en het contextdiagram van de klas:
- Docenten beheren examens, studenten leggen oefenexamens af, alumni mogen helpen.
- Studentgegevens en authenticatie komen van de KdG-administratie.
- Er is een webtoepassing voor **examenbeheer (en uitvoering)** en een voor **gebruikersbeheer**. Ze praten met elkaar via **REST** en kunnen op verschillende machines staan.
- Beide draaien op een interne **Windows 11**-webserver in **Apache Tomcat 9**.
- De gegevens van beide staan in **Postgres**, op dezelfde machine als het gebruikersbeheer.

## Niveau 1: contextdiagram
```mermaid
flowchart TB
D(["Docent [persoon]"]) -->|beheert examens| S["Drill [systeem] - oefenexamens beheren en afleggen"]
ST(["Student [persoon]"]) -->|legt oefenexamens af| S
A(["Alumnus [persoon]"]) -->|helpt vragen beheren| S
S -->|haalt studentgegevens op, authenticeert| K["KdG Administratie [extern systeem]"]
```
Regels: jouw systeem is **één** blok, geen technologie, geen databank. De databank is van jou en zit dus binnen het blok.

## Niveau 2: containerdiagram
```mermaid
flowchart TB
D(["Docent"])
ST(["Student"])
A(["Alumnus"])
subgraph DR["Drill [systeemgrens]"]
E["Examenbeheer [webapp, Java op Tomcat 9]"]
G["Gebruikersbeheer [webapp, Java op Tomcat 9]"]
DB[("Drill-databank [Postgres]")]
end
K["KdG Administratie [extern systeem]"]
D -->|beheert examens, HTTPS| E
ST -->|legt examens af, HTTPS| E
A -->|beheert vragen, HTTPS| E
E -->|vraagt gebruikers op, REST| G
E -->|leest en schrijft, JDBC| DB
G -->|leest en schrijft, JDBC| DB
G -->|haalt studentgegevens op| K
```
Per blok: **naam, soort, technologie**. Op elke pijl: wat en hoe. Teken de **systeemgrens**, zodat duidelijk is wat van jou is. "Java", "HTTPS" en "JDBC" staan niet in de opgave: dat zijn aannames die passen bij Tomcat, en die vermeld je erbij.

## Niveau 3: componentdiagram
Zoom in op één container, hier Examenbeheer. Dit zijn de lagen uit de vorige les:

```mermaid
flowchart TB
ST(["Student"])
subgraph E["Examenbeheer [container]"]
C["ExamenController [component]"]
S["ExamenService [component]"]
R["ExamenRepository [component]"]
GC["GebruikersClient [component]"]
end
G["Gebruikersbeheer [container]"]
DB[("Drill-databank [Postgres]")]
ST -->|HTTPS| C
C --> S
S --> R
S --> GC
R -->|JDBC| DB
GC -->|REST| G
```
Een **component** is een groep code met een duidelijke interface binnen één container. De andere containers blijven zichtbaar, maar je zoomt er niet op in.

In een UML-componentdiagram teken je de aangeboden interface als een bolletje ("lollipop") en de vereiste interface als een halve cirkel ("socket").

## Deploymentdiagram
UML-begrippen:
- **Node**: een machine of omgeving, getekend als kubus. `<<device>>` is hardware of een server, `<<executionEnvironment>>` is software waarin iets draait, zoals Tomcat.
- **Artifact**: het bestand dat je installeert, zoals `examen.war`.
- **Communicatiepad**: lijn tussen nodes met het protocol.

Nodes nest je: machine, daarin Tomcat, daarin het artifact.

In de diagrammen hieronder is elk buitenste kader een `<<device>>`. `env` is kort voor `<<executionEnvironment>>`. Op papier schrijf je het stereotype voluit en teken je een kubus.

**Oefening 01, opdracht 1:**
```mermaid
flowchart TB
subgraph PC["pc van de gebruiker"]
BR["Webbrowser"]
end
subgraph W1["Server 1, Windows 11"]
subgraph T1["env: Apache Tomcat 9"]
A1["artifact: examenbeheer.war"]
end
end
subgraph W2["Server 2, Windows 11"]
subgraph T2["env: Apache Tomcat 9"]
A2["artifact: gebruikersbeheer.war"]
end
subgraph P["env: Postgres"]
DB[("Drill-databank")]
end
end
BR ---|HTTPS| A1
BR ---|HTTPS| A2
A1 ---|REST| A2
A1 ---|JDBC via het netwerk| DB
A2 ---|JDBC lokaal| DB
```
Ik koos twee machines omdat de opgave zegt dat dit kan. Op één machine is ook juist. Belangrijk is dat Postgres bij het **gebruikersbeheer** staat.

**Oefening 01, opdracht 2: naar de cloud.** Elke module en de databank krijgen een eigen Amazon EC2-instance (mc8g.large, Ubuntu). Examenmodule en databank kunnen tot 3 instances draaien.

```mermaid
flowchart TB
BR["Webbrowser"]
subgraph AWS["Amazon AWS"]
LB["Load balancer"]
subgraph E["EC2, Ubuntu [1..3]"]
subgraph TE["env: Tomcat 9"]
A1["examenbeheer.war"]
end
end
subgraph G["EC2, Ubuntu [1]"]
subgraph TG["env: Tomcat 9"]
A2["gebruikersbeheer.war"]
end
end
subgraph D["EC2, Ubuntu [1..3]"]
DB[("Postgres")]
end
end
BR ---|HTTPS| LB
LB ---|HTTP| A1
BR ---|HTTPS| A2
A1 ---|REST| A2
A1 ---|JDBC| DB
A2 ---|JDBC| DB
```
Elke EC2-node is van het type mc8g.large. Schrijf dat er op papier bij.

**Wat verandert er, en wat niet?**
- Context- en containerdiagram blijven gelijk. Dezelfde onderdelen, enkel op een andere plaats. Net daarom hou je deployment apart.
- Het aantal schrijf je als multipliciteit `[1..3]`.
- De **load balancer** staat niet in de opgave, maar er moet iets zijn dat de vragen over de instances verdeelt. Zet hem als aanname.
- Meerdere instances werken enkel als de toepassing **stateless** is.
- Een databank op 3 instances vraagt replicatie: meestal één die schrijft en kopieën om te lezen.

## Packagediagram
In UML is een package een map met een tabje. Een streepjespijl betekent "hangt af van". Lees hem als een `import`.

```mermaid
flowchart TB
P["presentation"] -.-> B["business"]
B -.-> R["persistence"]
P -.-> D["domain"]
B -.-> D
R -.-> D
```
Kijk op twee zaken na: geen **cirkels** (A gebruikt B en B gebruikt A) en geen pijlen **naar boven**. Een cirkel betekent dat je de packages niet apart kan begrijpen, testen of hergebruiken.

## Valkuilen
- Je eigen databank als extern systeem tekenen in het contextdiagram.
- "Controller" of "service" in een containerdiagram zetten. Dat zijn componenten.
- Pijlen zonder tekst.
- Een deploymentdiagram zonder machines, of met klassen erin.
- Technologie in het contextdiagram.
- Aannames niet vermelden.

## Zo pak je het aan
1. Markeer in de tekst: **personen**, **externe systemen**, **draaiende onderdelen**, **machines**.
2. Context: personen + één blok + externe systemen.
3. Container: open het blok. Alles wat apart start of gegevens bewaart, is een container. Zet technologie en protocol erbij.
4. Component: kies één container en teken controller, service, repository en clients naar buiten.
5. Deployment: teken eerst machines, dan de omgeving erin, dan het artifact. Zet aantallen erbij.
6. Controle: komt elke container uit stap 3 precies ergens voor in stap 5? Is elke pijl consistent tussen de diagrammen?

**Uitgewerkt mini-voorbeeld.** "Leden van een sportclub reserveren via een website. Een Spring Boot-backend bewaart in MySQL. Betalen gaat via Mollie."
- Personen: lid. Extern: Mollie. Containers: website, backend, MySQL.

```mermaid
flowchart LR
L(["Lid"]) -->|reserveert, HTTPS| W
subgraph SC["Reservatiesysteem"]
W["Website [webapp]"] -->|REST| B["Backend [Spring Boot]"]
B -->|JDBC| DB[("Databank [MySQL]")]
end
B -->|betaling, HTTPS| M["Mollie [extern systeem]"]
```

## Onthoud
- Context: systeem = één blok. Container: wat apart draait. Component: binnen één container. Deployment: op welke machine.
- C4-container is geen Docker-container.
- Pijl = werkwoord + protocol.
- Cloud of niet verandert enkel het deploymentdiagram.
- Packages: geen cirkels, geen pijlen naar boven.
