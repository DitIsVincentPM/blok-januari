---
title: UI, virtualisatie en cloud
group: Theorie besturingssystemen
basis: cursus
---
## In het kort
- Een **windowing system** laat meerdere processen een scherm delen. In Windows zit het ingebouwd, bij X Window is het een apart proces.
- Bij X staat de **X-server** aan de kant van het **scherm**. De applicatie is de client.
- **Virtualisatie**: meerdere systemen op dezelfde hardware. Full (type 1 en 2), para- of OS-virtualisatie (containers).
- **IaaS, PaaS, SaaS** verschillen in wie wat beheert.

## Terminals en X Window
Een **text terminal** is scherm en toetsenbord met enkel karakters (bv. 80 x 25), via een seriële verbinding. Nog gebruikt voor routers en embedded systemen. In Unix heeft iedere gebruiker een "tty" en elk proces stdin, stdout en stderr.

```mermaid
flowchart LR
  A["X-applicatie op computer 1"] <-->|TCP/IP| X["X-server"]
  B["X-applicatie op computer 2"] <-->|TCP/IP| X
  X --> S["scherm"]
  T["toetsenbord en muis"] --> X
```

| Component | Rol |
|---|---|
| X-server | tekent punten, lijnen en vensters (zonder rand), vangt events op en stuurt ze door |
| applicatie (client) | het programma zelf, eventueel op een andere computer |
| display manager | inloggen (greeter), opstartscripts, bv. gdm |
| window manager | gewoon proces: randen, verplaatsen, minimaliseren, bv. Mutter |
| desktop environment | menu, toolbar, widgets, file browser, bv. GNOME, KDE Plasma |

**Wayland** is de vervanger van X. **MobaXterm** biedt o.a. een X-server op Windows.

| Desktop | Window manager | Display manager |
|---|---|---|
| GNOME (in C) | Mutter | gdm |
| KDE Plasma (in C++) | kwin | kdm/sddm |
| Xfce | Xfwm | xdm |
| Unity | Compiz | lightdm |

**Terminal services** is het antwoord van Microsoft, met het protocol **RDP**. De drivers voor scherm, toetsenbord en muis worden vervangen door drivers die met de terminal praten. Een **thin client** is een toestel dat enkel scherm, toetsenbord en muis aanbiedt; het werk gebeurt op de server.

### Labs
- **Zonder window manager**: na `sudo service gdm stop` en `sudo xinit` start je `xeyes` en `xcalc`. Je kan de vensters **niet** verplaatsen. Start je `blackbox &`, een window manager, dan wel.
- **X forwarding**: op host B `openssh-server` installeren, op host A `ssh -X hostB` en daar een X-programma starten. Het draait op B en verschijnt op A.

## Waarom virtualisatie?
- Hardware beter benutten: een server is gemiddeld maar 5 tot 15 % belast.
- Snellere installatie van nieuwe servers.
- High-availability en load-balancing over fysieke servers.
- Beheer: klonen, snapshots, antivirus in de hypervisor.
- VM's op NAS of SAN met **deduplicatie**: identieke datablokken maar een keer bewaren en ernaar verwijzen.

## Soorten virtualisatie

```mermaid
flowchart TB
  subgraph T2["Type 2, hosted"]
    V2["VM's"] --- Y2["Hypervisor"] --- O2["Host OS"] --- H2["HW"]
  end
  subgraph T1["Type 1, bare metal"]
    V1["VM's"] --- Y1["Hypervisor"] --- H1["HW"]
  end
  subgraph C["OS-virtualisatie"]
    V3["Containers"] --- K["Gedeelde kernel"] --- H3["HW"]
  end
```

| | Type 2 | Type 1 | Para | OS |
|---|---|---|---|---|
| Draait op | host OS | hardware | hypervisor | gedeelde kernel |
| Guest OS aanpassen | nee | nee | ja, de kernel (niet de applicaties) | niet van toepassing: guest OS = host OS |
| Verschillende OS'en | ja | ja | ja | nee |
| Voorbeeld | VirtualBox | VMware ESX | Xen | Docker, LXD, Solaris containers |

Bij full virtualisatie emuleert de hypervisor alle hardware en weet het guest OS niet dat het in een VM zit. Paravirtualisatie heeft minder overhead omdat de guest meewerkt. Containers zijn snel: er is geen vertaling of hardware-abstractie.

## Cloud computing
- **Private**: enkel voor je eigen organisatie, volledige controle.
- **Public**: gedeeld met anderen, geen eigen beheer, pay as you go.
- **Hybrid**: beide, met een brug ertussen.

| Laag | IaaS | PaaS | SaaS |
|---|---|---|---|
| Applicatie, data | jij | jij | leverancier |
| Runtime, middleware, OS | jij | leverancier | leverancier |
| Virtualisatie, servers, opslag, netwerk | leverancier | leverancier | leverancier |
| Voorbeeld | Amazon EC2 | Azure Web Sites | Salesforce.com |

**Scale up** (verticaal): meer CPU of RAM in een server. **Scale out** (horizontaal): meer servers achter een load balancer. Bewaar sessie-informatie dan niet op de applicatieserver, maar in een gemeenschappelijke databank of in-memory store zoals Redis. Anders kent de volgende server de gebruiker niet. Lukt dat niet, zet dan **session affinity** aan: dezelfde client gaat steeds naar dezelfde backend.

**Blade servers** zijn platte servermodules die samen in een behuizing schuiven. Ze delen de behuizing met voeding, koeling, netwerkaansluitingen en beheer. (De slide stelt enkel de vraag; dit antwoord is algemene vakkennis.)

## Valkuilen
- X-server en client omdraaien: de server staat bij de gebruiker.
- Type 1 en type 2 verwisselen: type 1 zit rechtstreeks op de hardware.
- Denken dat een container een eigen kernel heeft.
- Bij IaaS vergeten dat jij het OS beheert.

## Onthoud
- X-server = scherm. Window manager = randen en verplaatsen.
- Type 1 = bare metal, type 2 = hosted.
- Para = aangepaste kernel. Container = gedeelde kernel.
- IaaS: VM. PaaS: jouw app. SaaS: afgewerkte app.
