export default [{
  id:'generic-paar', lesson:'03-generics', title:'Een generieke klasse Paar', type:'java',
  q:'Maak `Paar<A, B>` af: twee waarden, getters en `omgekeerd()`, dat een nieuw paar met verwisselde types teruggeeft.',
  hints:['Het resultaattype van `omgekeerd` is `Paar<B, A>`.'],
  files:{ 'Paar.java':'public class Paar<A, B> {\n    // vul aan\n}\n' },
  solution:{ 'Paar.java':'public class Paar<A, B> {\n    private final A links;\n    private final B rechts;\n\n    public Paar(A links, B rechts) {\n        this.links = links;\n        this.rechts = rechts;\n    }\n\n    public A getLinks() { return links; }\n    public B getRechts() { return rechts; }\n\n    public Paar<B, A> omgekeerd() {\n        return new Paar<>(rechts, links);\n    }\n}\n' },
  tests:'public class Tests {\n    public static void main(String[] args) {\n        T.eq("getters", "a", () -> new Paar<>("a", 1).getLinks());\n        T.eq("omgekeerd", 1, () -> { Integer i = new Paar<>("a", 1).omgekeerd().getLinks(); return i; });\n    }\n}\n',
}]
