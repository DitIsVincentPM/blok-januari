export default [{
  id:'linq-duurste', lesson:'02-csharp-linq', title:'LINQ: duurste per categorie', type:'csharp',
  q:'Geef per categorie de naam van het duurste product, alfabetisch op categorie, in de vorm `categorie: naam`.',
  hints:['`GroupBy`, daarna `OrderBy(g => g.Key)`.', '`g.MaxBy(p => p.Prijs)`'],
  support:{ 'Product.cs':'public record Product(string Naam, string Categorie, decimal Prijs);\n' },
  files:{ 'Vragen.cs':'public static class Vragen\n{\n    public static IEnumerable<string> DuurstePerCategorie(IEnumerable<Product> producten)\n    {\n        throw new NotImplementedException();\n    }\n}\n' },
  solution:{ 'Vragen.cs':'public static class Vragen\n{\n    public static IEnumerable<string> DuurstePerCategorie(IEnumerable<Product> producten)\n    {\n        return producten\n            .GroupBy(p => p.Categorie)\n            .OrderBy(g => g.Key)\n            .Select(g => $"{g.Key}: {g.MaxBy(p => p.Prijs).Naam}");\n    }\n}\n' },
  tests:'var p = new[] { new Product("Peer", "fruit", 2m), new Product("Mango", "fruit", 3m), new Product("Brood", "bakkerij", 4m) };\nT.Eq("twee categorieën", new[] { "bakkerij: Brood", "fruit: Mango" }, () => Vragen.DuurstePerCategorie(p));\nT.Eq("lege lijst", new string[0], () => Vragen.DuurstePerCategorie(new Product[0]));\n',
}]
