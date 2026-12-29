---
title: Git in het kort
group: M07 Git
basis: algemeen
---
## In het kort
- Git bewaart **commits**: momentopnames van je hele project, elk met een verwijzing naar de vorige.
- Een **branch** is niet meer dan een naam die naar een commit wijst. `HEAD` zegt waar jij nu staat.
- **Merge** brengt twee branches samen en behoudt de geschiedenis. **Rebase** speelt jouw commits opnieuw af op een andere basis en herschrijft ze.
- Een **conflict** ontstaat als beide kanten dezelfde regels wijzigden. Jij beslist wat blijft.

Slides en oefeningen van deze module waren niet beschikbaar. Deze les is algemene vakkennis.

## De plaatsen waar je werk zit
```mermaid
flowchart LR
W["Working directory"] -->|git add| S["Staging area"]
S -->|git commit| L["Lokale repository"]
L -->|git push| R["Remote repository"]
R -->|git fetch| L
R -->|git pull| W
```
In de **staging area** kies je wat in de volgende commit komt. Zo kan je één logische wijziging per commit maken, ook als je aan drie dingen werkte. `git pull` is `git fetch` gevolgd door een merge (of rebase).

| Commando | Doet |
|---|---|
| `git status` | toont wat gewijzigd en gestaged is |
| `git log --oneline --graph --all` | toont de geschiedenis met branches |
| `git switch -c feature` | maakt een branch en gaat erheen |
| `git merge feature` | brengt `feature` in de **huidige** branch |
| `git revert <hash>` | maakt een nieuwe commit die een oude ongedaan maakt |
| `git restore bestand` | gooit lokale wijzigingen in een bestand weg |

In `.gitignore` zet je wat niet in de repository hoort: `build/`, `.idea/`, wachtwoorden.

## Merge
**Fast-forward**: `main` kreeg geen nieuwe commits sinds je branch startte. Git schuift gewoon de naam `main` op. Er komt geen extra commit.

**Merge commit**: beide branches hebben nieuwe commits. Git maakt een commit met **twee ouders**.

```mermaid
gitGraph
  commit id: "A"
  commit id: "B"
  branch feature
  commit id: "C"
  commit id: "D"
  checkout main
  commit id: "E"
  merge feature id: "M"
```

## Rebase
`git rebase main` op branch `feature` haalt C en D los en speelt ze opnieuw af na E. Ze krijgen een **nieuwe hash**: C' en D'. De geschiedenis wordt een rechte lijn.

```mermaid
gitGraph
  commit id: "A"
  commit id: "B"
  commit id: "E"
  branch feature
  commit id: "C'"
  commit id: "D'"
```

| | Merge | Rebase |
|---|---|---|
| Geschiedenis | zoals het echt gebeurde | recht en leesbaar |
| Bestaande commits | blijven | worden vervangen door kopieën |
| Veilig op gedeelde branch | ja | nee |

**Gouden regel: rebase nooit commits die anderen al hebben.** Zij hebben nog de oude versies en krijgen dubbele commits en conflicten.

## Conflicten
```text
<<<<<<< HEAD
double btw = 0.21;
=======
double btw = 0.06;
>>>>>>> feature
```
Boven `=======` staat jouw huidige branch, eronder wat binnenkomt (bij een merge). Oplossen:
1. `git status`: welke bestanden?
2. Bewerk het bestand tot het klopt en verwijder de drie markeringen.
3. Compileer en test.
4. `git add bestand` en daarna `git commit`. Bij een rebase is dat `git rebase --continue`. Stoppen kan met `--abort`.

## Workflow met feature branches
1. `main` is altijd werkend.
2. Per user story een korte branch vanaf de laatste `main`.
3. Kleine commits met een duidelijke boodschap.
4. Push en maak een **merge request** (GitLab). Een teamgenoot kijkt na, de tests lopen automatisch.
5. Mergen naar `main`, branch verwijderen. Een oplevering markeer je met een **tag**.

## Valkuilen
- `git merge feature` uitvoeren terwijl je op `feature` staat. Ga eerst naar de branch die moet **ontvangen**.
- Denken dat een commit al op de server staat. Dat gebeurt pas bij `push`.
- `git reset --hard` gebruiken op gedeelde commits. Neem `git revert`.

## Onthoud
- Branch = verwijzing naar een commit. Merge commit = twee ouders.
- Fast-forward kan enkel als de doelbranch niet verder ging.
- Rebase = nieuwe hashes, enkel op eigen, niet-gedeelde commits.
- Conflict = zelfde regels aan beide kanten: bewerken, testen, `add`, `commit`.
