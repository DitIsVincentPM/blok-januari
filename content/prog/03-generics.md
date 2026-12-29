---
title: Generics en var
group: Module 2: Generics en Javadoc
basis: cursus
---
## In het kort

- Met generics geef je een type mee als parameter: `List<Planet>`. De compiler controleert dan wat erin gaat en je hebt geen casts nodig.
- Je kan zelf generische klassen, interfaces en methoden schrijven.
- Met `extends` en `super` beperk je welke types toegelaten zijn.
- `var` laat de compiler het type van een lokale variabele afleiden.
- De slides over Javadoc dragen de stempel "Extra": geen examenleerstof, wel verplicht in je groeiproject.

## Generische klasse en interface

```java
public interface FIFOQueue<T> {
    boolean enqueue(T element, int priority);
    T dequeue();
}

public class PriorityQueue<T> implements FIFOQueue<T> { /* ... */ }

PriorityQueue<Planet> queue = new PriorityQueue<>();
```

`T` is een typeparameter: een plaatsvervanger die je invult bij het gebruik. Gewoontes zijn `T` (type), `E` (element), `K` en `V` (key en value). Primitieve types mogen niet: gebruik `Integer`, niet `int`.

Een **raw type** is een generische klasse zonder type, zoals `List list`. Dat compileert met een waarschuwing, maar een fout type merk je pas tijdens het uitvoeren.

## Generische methode en bounded type

De typeparameter van een methode staat voor het returntype. Met `extends` eis je dat `T` bepaalde methoden heeft:

```java
static <T extends Comparable<T>> T grootste(List<T> list) {
    T max = list.get(0);
    for (T element : list) {
        if (element.compareTo(max) > 0) {   // mag, want T is Comparable
            max = element;
        }
    }
    return max;
}
```

`grootste(List.of(3, 9, 2))` geeft 9. Zonder de bound kent de compiler `compareTo` niet.

## Wildcards

`List<Integer>` is **geen** subtype van `List<Number>`. Anders kon je via de `List<Number>` een `Double` in een lijst van `Integer` steken. Met een wildcard maak je een methode toch flexibel:

```java
static double som(Collection<? extends Number> getallen) {   // lezen
    double som = 0;
    for (Number n : getallen) som += n.doubleValue();
    return som;
}

static void vul(Collection<? super Integer> doel) {          // schrijven
    for (int i = 1; i <= 3; i++) doel.add(i);
}
```

| Vorm | Aanvaardt | Je kan |
|---|---|---|
| `List<? extends Number>` | `List<Integer>`, `List<Double>`, ... | lezen als `Number`, niets toevoegen (behalve `null`) |
| `List<? super Integer>` | `List<Integer>`, `List<Number>`, `List<Object>` | `Integer` toevoegen, lezen alleen als `Object` |
| `List<?>` | elke lijst | lezen als `Object` |

Geheugensteun: `extends` als de collection levert, `super` als ze ontvangt.

## var

```java
var queue = new PriorityQueue<String>();   // type: PriorityQueue<String>
for (var planet : Data.getData()) { }      // type: Planet
```

`var` is geen dynamisch type: het type ligt vast bij het compileren. Het mag alleen voor lokale variabelen met een beginwaarde. Het mag niet voor attributen, parameters of returntypes, en niet met `null` of `{1, 2}` als beginwaarde.

## Valkuilen

- `var list = new ArrayList<>();` zonder type wordt een `ArrayList<Object>`.
- `var list = new ArrayList<String>();` is een `ArrayList`, geen `List`. Er later een `LinkedList` aan toekennen lukt niet.
- `new T()` kan niet: het type `T` bestaat niet meer tijdens het uitvoeren. Dat heet type erasure (niet in de slides).

## Onthoud

- `<T>` na de klassenaam: generische klasse. `<T>` voor het returntype: generische methode.
- `extends` om te lezen, `super` om te schrijven.
- `var`: type afgeleid, maar vast.
