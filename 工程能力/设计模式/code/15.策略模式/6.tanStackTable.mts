interface Product {
  name: string;
  price: number;
}

type SortStrategy = (a: Product, b: Product) => number;

const strategies: Record<string, SortStrategy> = {
  name: (a, b) => a.name.localeCompare(b.name),
  priceAsc: (a, b) => a.price - b.price,
  priceDesc: (a, b) => b.price - a.price,
};

function sortProducts(products: Product[], strategy: SortStrategy) {
  return [...products].sort(strategy);
}

const products = [
  { name: "Keyboard", price: 299 },
  { name: "Mouse", price: 99 },
];

console.log(sortProducts(products, strategies.priceAsc));

/*
[ { name: 'Mouse', price: 99 }, { name: 'Keyboard', price: 299 } ]
*/
