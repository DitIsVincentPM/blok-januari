---
title: Groeiproject 3
group: Module 3: Reflection en annotations
basis: oefeningen
---
## In het kort

- Je haalt een superklasse uit je basisklasse (generalisatie), hier `CelestialBody`.
- `ReflectionTools.classAnalysis` drukt de opbouw van willekeurige klassen af.
- `@CanRun` markeert setters met een `String`. `runAnnotated` maakt een object en roept die setters op.

## Checklist uit de opgave

- Module `m3_reflection` met het model.
- Superklasse met verplaatste attributen, getters en setters. `equals`, `hashCode` en `compareTo` verhuizen mee als ze van die attributen afhangen.
- De subklasse gebruikt `super(...)` in de constructor en `super.toString()`.
- `classAnalysis(Class<?>...)`: naam met package, superklasse, package, interfaces, constructors, private attributen met type, getters, setters en andere methoden. Geen casts en geen geërfde informatie.
- `Demo_3` roept `classAnalysis` op met de drie klassen.
- Annotation `@CanRun`: op methoden, `RUNTIME`, één `String value` met default `"dummy"`.
- `@CanRun` boven alle setters met een `String` in beide klassen.
- `runAnnotated(Class<?>)`: maak een object met de default-constructor, zoek de methoden met `@CanRun` en precies één `String`-parameter, voer ze uit met de waarde van de annotation en geef het object terug. Exceptions geef je door.

## Codewandeling

### Generalisatie

```mermaid
classDiagram
  class CelestialBody {
    -String name
    -PlanetType type
    -LocalDate discovered
    +compareTo(CelestialBody) int
  }
  class Planet {
    -String starSystem
    -int moons
    -double massEarths
    -double orbitalPeriod
  }
  CelestialBody <|-- Planet
```

```java
public Planet(String name, PlanetType type, LocalDate discovered, String starSystem,
              int moons, double massEarths, double orbitalPeriod) {
    super(name, type, discovered);      // eerst de superklasse
    setStarSystem(starSystem);
    // ...
}

@Override
public String toString() {
    return super.toString() + String.format(" %-17s %3d manen", starSystem, moons);  // ingekort
}
```

`Planet` heeft geen eigen `compareTo` meer. Een `TreeSet<Planet>` blijft werken, want `Planet` erft `Comparable<CelestialBody>`.

### classAnalysis

```java
public static void classAnalysis(Class<?>... classes) {
    for (Class<?> aClass : classes) {
        System.out.println("Fully qualified name   : " + aClass.getName());
        System.out.println("Naam van de superklasse: " + aClass.getSuperclass().getSimpleName());
        for (Field field : aClass.getDeclaredFields()) {
            if (Modifier.isPrivate(field.getModifiers())) { /* naam en type */ }
        }
        for (Method method : aClass.getDeclaredMethods()) {
            // startsWith("get"), startsWith("set"), of andere
        }
    }
}
```

- `Class<?>...` is varargs: je geeft nul of meer klassen mee, en binnen de methode is het een array.
- Overal `getDeclared...`, omdat de opgave geen geërfde informatie wil.
- `getModifiers()` geeft een `int` met bits. `Modifier.isPrivate` leest daar de juiste bit uit.
- Bij `CelestialBody` staat `compareTo` twee keer in de uitvoer. De compiler maakt naast `compareTo(CelestialBody)` ook een brugmethode `compareTo(Object)`. Die herken je met `method.isBridge()`.

### runAnnotated

```java
public static Object runAnnotated(Class<?> aClass) throws NoSuchMethodException,
        InvocationTargetException, InstantiationException, IllegalAccessException {
    Object object = aClass.getDeclaredConstructor().newInstance();
    for (Method method : aClass.getMethods()) {
        CanRun canRun = method.getAnnotation(CanRun.class);
        Type[] parameterTypes = method.getGenericParameterTypes();
        if (canRun != null && parameterTypes.length == 1 && parameterTypes[0] == String.class) {
            method.invoke(object, canRun.value());
        }
    }
    return object;
}
```

- Hier staat `getMethods()`, niet `getDeclaredMethods()`. `setName` is geërfd van `CelestialBody` en moet ook uitgevoerd worden.
- Het returntype is `Object`, want de klasse is pas tijdens het uitvoeren bekend.
- Resultaat: naam `dummy` (default) en stersysteem `Alpha Centauri` (uit `@CanRun("Alpha Centauri")`).

## Dit kan je gevraagd worden

De oplossingen zijn uitgevoerd op een kopie van het voorbeeld.

**1. Geef `@CanRun` een schakelaar zodat je een methode kan overslaan.**

```java
public @interface CanRun {
    String value() default "dummy";
    boolean enabled() default true;
}
```

Voeg in `runAnnotated` aan de voorwaarde `canRun.enabled()` toe. Bij gebruik van twee elementen moet je de namen schrijven: `@CanRun(value = "Alpha Centauri", enabled = false)`.

**2. Druk alle methoden met `@CanRun` en hun waarde af.**

```java
public static void printAnnotated(Class<?> aClass) {
    for (Method method : aClass.getDeclaredMethods()) {
        CanRun canRun = method.getAnnotation(CanRun.class);
        if (canRun != null) {
            System.out.println(method.getName() + " -> " + canRun.value());
        }
    }
}
```

**3. Lees een private attribuut van een object.**

```java
public static Object readField(Object object, String fieldName)
        throws NoSuchFieldException, IllegalAccessException {
    Field field = object.getClass().getDeclaredField(fieldName);
    field.setAccessible(true);
    return field.get(object);
}
```

`readField(new Planet(), "name")` gooit een `NoSuchFieldException`: `name` staat in de superklasse en `getDeclaredField` zoekt daar niet.

**4. Maak `CelestialBody` abstract.** `Planet` blijft werken. Alleen `new CelestialBody(...)` kan niet meer. Dat past ook inhoudelijk: je maakt altijd een concreet soort hemellichaam.

## Typische fouten

- Een default-constructor vergeten in de klasse die je aan `runAnnotated` geeft. `runAnnotated(CelestialBody.class)` gooit een `NoSuchMethodException`, want `CelestialBody` heeft er geen.
- `@Retention(RUNTIME)` vergeten: er wordt niets uitgevoerd en je ziet geen fout.
- `equals` in de superklasse met `getClass()` niet begrijpen: `getClass()` geeft de echte klasse van het object, dus twee `Planet`-objecten blijven vergelijkbaar.

## Afwijkingen in het voorbeeld

- `CelestialBody` heeft een `PlanetType`. Dat hoort eigenlijk bij `Planet`.
- `classAnalysis` geeft een `NullPointerException` voor een interface of voor `Object`, want `getSuperclass()` is dan `null`.
- De regel met de package drukt `package be.kdg...` af, omdat `getPackage()` een object is. `getPackageName()` geeft alleen de naam.

## Onthoud

- `classAnalysis` gebruikt `getDeclared...`, `runAnnotated` gebruikt `getMethods`. Ken het waarom.
- `newInstance` heeft een default-constructor nodig.
- `InvocationTargetException` verpakt de echte fout.
