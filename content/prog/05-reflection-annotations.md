---
title: Reflection en annotations
group: Module 3: Reflection en annotations
basis: cursus
---
## In het kort

- Met reflection onderzoek je tijdens het uitvoeren een klasse: haar attributen, methoden en constructors. Je kan er ook objecten mee maken en methoden mee oproepen.
- Het startpunt is altijd een `Class`-object.
- Een annotation is metadata bij code, zoals `@Override`. Je kan er zelf maken en met reflection uitlezen.
- Frameworks werken zo: JUnit zoekt met reflection alle methoden met `@Test`.

## Een Class-object krijgen

```java
Class<?> c1 = Planet.class;                                  // klasse bekend bij het compileren
Class<?> c2 = planet.getClass();                             // van een object
Class<?> c3 = Class.forName("be.kdg.planets.model.Planet");  // van een naam, checked exception
```

## Opvragen

| Methode | Geeft |
|---|---|
| `getMethods()` | alle **public** methoden, ook de geërfde |
| `getDeclaredMethods()` | alle methoden van deze klasse zelf, ook private, geen geërfde |
| `getDeclaredFields()`, `getDeclaredConstructors()` | idem voor attributen en constructors |
| `getSuperclass()`, `getInterfaces()` | directe superklasse, geïmplementeerde interfaces |
| `getName()`, `getSimpleName()` | met package, zonder package |

Dat verschil tussen `getX` en `getDeclaredX` is de belangrijkste keuze in deze module.

## Object maken en methode oproepen

```java
Object object = aClass.getDeclaredConstructor().newInstance();
Method method = aClass.getMethod("setStarSystem", String.class);
method.invoke(object, "Zon");              // zoals object.setStarSystem("Zon")

Field field = Planet.class.getDeclaredField("moons");
field.setAccessible(true);                 // toegang tot een private attribuut
System.out.println(field.get(object));
```

Checked exceptions die hierbij horen:

- `NoSuchMethodException`: er is geen methode of constructor met die parameters.
- `InstantiationException`: de klasse is abstract.
- `IllegalAccessException`: je hebt geen toegang, bijvoorbeeld `private` zonder `setAccessible`.
- `InvocationTargetException`: de opgeroepen methode gooide zelf een exception. De echte fout zit in `getCause()`.

## Een eigen annotation

```java
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface CanRun {
    String value() default "dummy";
}
```

- `@Target` bepaalt waarop de annotation mag staan.
- `@Retention` bepaalt hoelang ze bestaat. `SOURCE`: alleen in de broncode. `CLASS`: ook in het .class-bestand (de standaard). `RUNTIME`: ook zichtbaar voor reflection.
- Een element ziet eruit als een methode en kan een `default` hebben. Heet het `value` en vul je alleen dat in, dan mag de naam weg: `@CanRun("Zon")`.

Uitlezen:

```java
CanRun canRun = method.getAnnotation(CanRun.class);   // null als ze er niet staat
if (canRun != null) {
    System.out.println(canRun.value());
}
```

## Valkuilen

- `@Retention(RUNTIME)` vergeten: `getAnnotation` geeft altijd `null`, zonder foutmelding.
- `getDeclaredMethods` gebruiken en verwachten dat geërfde methoden meekomen.
- Reflection is trager, omzeilt inkapseling en geeft fouten pas tijdens het uitvoeren. Gebruik het alleen als het type echt niet vooraf bekend is.

## Onthoud

- `getMethods`: public en geërfd. `getDeclaredMethods`: alles van de klasse zelf.
- Een annotation doet zelf niets. Er moet code zijn die ze leest.
- Voor reflection is `RetentionPolicy.RUNTIME` nodig.
