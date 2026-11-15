import { NounEntry, AdjectiveEntry, VerbEntry, VerbPerson } from '../types/game';

export const SUBJECT_PRONOUNS: Array<{
  pronoun: string;
  english: string;
  personKey: VerbPerson;
  gender: 'm' | 'f';
  number: 'sg' | 'pl';
}> = [
  { pronoun: 'yo', english: 'I', personKey: 'yo', gender: 'm', number: 'sg' },
  { pronoun: 'tú', english: 'you (informal)', personKey: 'tú', gender: 'm', number: 'sg' },
  { pronoun: 'él', english: 'he', personKey: 'él/ella/ud.', gender: 'm', number: 'sg' },
  { pronoun: 'ella', english: 'she', personKey: 'él/ella/ud.', gender: 'f', number: 'sg' },
  { pronoun: 'usted', english: 'you (formal)', personKey: 'él/ella/ud.', gender: 'm', number: 'sg' },
  { pronoun: 'nosotros', english: 'we (masc./mixed)', personKey: 'nosotros', gender: 'm', number: 'pl' },
  { pronoun: 'nosotras', english: 'we (feminine)', personKey: 'nosotros', gender: 'f', number: 'pl' },
  { pronoun: 'vosotros', english: 'you all (Spain, masc.)', personKey: 'vosotros', gender: 'm', number: 'pl' },
  { pronoun: 'vosotras', english: 'you all (Spain, fem.)', personKey: 'vosotros', gender: 'f', number: 'pl' },
  { pronoun: 'ellos', english: 'they (masc./mixed)', personKey: 'ellos/ellas/uds.', gender: 'm', number: 'pl' },
  { pronoun: 'ellas', english: 'they (feminine)', personKey: 'ellos/ellas/uds.', gender: 'f', number: 'pl' },
  { pronoun: 'ustedes', english: 'you all (formal/LatAm)', personKey: 'ellos/ellas/uds.', gender: 'm', number: 'pl' },
];

export const NOUN_LEXICON: NounEntry[] = [
  // World 1 · Shift 1: Drinks & Café Basics
  { id: 'n25', singular: 'café', plural: 'cafés', gender: 'm', englishSg: 'coffee', englishPl: 'coffees', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n_agua', singular: 'agua', plural: 'aguas', gender: 'f', singularArticle: 'el', englishSg: 'water', englishPl: 'waters', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n_te', singular: 'té', plural: 'tés', gender: 'm', englishSg: 'tea', englishPl: 'teas', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n_leche', singular: 'leche', plural: 'leches', gender: 'f', englishSg: 'milk', englishPl: 'milks', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n28', singular: 'zumo', plural: 'zumos', gender: 'm', englishSg: 'juice', englishPl: 'juices', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n26', singular: 'cerveza', plural: 'cervezas', gender: 'f', englishSg: 'beer', englishPl: 'beers', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n27', singular: 'vino', plural: 'vinos', gender: 'm', englishSg: 'wine', englishPl: 'wines', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n5', singular: 'pan', plural: 'panes', gender: 'm', englishSg: 'bread', englishPl: 'breads', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n_azucar', singular: 'azúcar', plural: 'azúcares', gender: 'm', englishSg: 'sugar', englishPl: 'sugars', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 1 },
  { id: 'n_menu', singular: 'menú', plural: 'menús', gender: 'm', englishSg: 'menu', englishPl: 'menus', category: 'object', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 1 },

  // World 1 · Shift 3: Morning Bakery, Snacks & Tableware
  { id: 'n2', singular: 'sopa', plural: 'sopas', gender: 'f', englishSg: 'soup', englishPl: 'soups', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n3', singular: 'ensalada', plural: 'ensaladas', gender: 'f', englishSg: 'salad', englishPl: 'salads', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n4', singular: 'queso', plural: 'quesos', gender: 'm', englishSg: 'cheese', englishPl: 'cheeses', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n13', singular: 'huevo', plural: 'huevos', gender: 'm', englishSg: 'egg', englishPl: 'eggs', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n12', singular: 'pollo', plural: 'pollos', gender: 'm', englishSg: 'chicken', englishPl: 'chickens', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n11', singular: 'pescado', plural: 'pescados', gender: 'm', englishSg: 'fish dish', englishPl: 'fish dishes', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n6', singular: 'manzana', plural: 'manzanas', gender: 'f', englishSg: 'apple', englishPl: 'apples', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n8', singular: 'pastel', plural: 'pasteles', gender: 'm', englishSg: 'cake', englishPl: 'cakes', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n33', singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', category: 'kitchen', semanticTags: ['physical', 'furniture'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n34', singular: 'silla', plural: 'sillas', gender: 'f', englishSg: 'chair', englishPl: 'chairs', category: 'kitchen', semanticTags: ['physical', 'furniture'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n35', singular: 'plato', plural: 'platos', gender: 'm', englishSg: 'plate', englishPl: 'plates', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n36', singular: 'vaso', plural: 'vasos', gender: 'm', englishSg: 'glass', englishPl: 'glasses', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n37', singular: 'taza', plural: 'tazas', gender: 'f', englishSg: 'cup', englishPl: 'cups', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n45', singular: 'cuenta', plural: 'cuentas', gender: 'f', englishSg: 'bill', englishPl: 'bills', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n38', singular: 'cuchara', plural: 'cucharas', gender: 'f', englishSg: 'spoon', englishPl: 'spoons', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n39', singular: 'tenedor', plural: 'tenedores', gender: 'm', englishSg: 'fork', englishPl: 'forks', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n40', singular: 'cuchillo', plural: 'cuchillos', gender: 'm', englishSg: 'knife', englishPl: 'knives', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n41', singular: 'servilleta', plural: 'servilletas', gender: 'f', englishSg: 'napkin', englishPl: 'napkins', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },
  { id: 'n42', singular: 'botella', plural: 'botellas', gender: 'f', englishSg: 'bottle', englishPl: 'bottles', category: 'kitchen', semanticTags: ['physical'], domain: 'food_drink', world: 1, unlockShift: 3 },

  // Later food & drink additions (World 3–4)
  { id: 'n1', singular: 'taco', plural: 'tacos', gender: 'm', englishSg: 'taco', englishPl: 'tacos', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 3, unlockShift: 25 },
  { id: 'n7', singular: 'limón', plural: 'limones', gender: 'm', englishSg: 'lemon', englishPl: 'lemons', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 3, unlockShift: 25 },
  { id: 'n9', singular: 'empanada', plural: 'empanadas', gender: 'f', englishSg: 'empanada', englishPl: 'empanadas', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 3, unlockShift: 25 },
  { id: 'n10', singular: 'tortilla', plural: 'tortillas', gender: 'f', englishSg: 'omelet', englishPl: 'omelets', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 3, unlockShift: 25 },
  { id: 'n14', singular: 'fresa', plural: 'fresas', gender: 'f', englishSg: 'strawberry', englishPl: 'strawberries', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'n15', singular: 'naranja', plural: 'naranjas', gender: 'f', englishSg: 'orange', englishPl: 'oranges', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'n16', singular: 'postre', plural: 'postres', gender: 'm', englishSg: 'dessert', englishPl: 'desserts', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'n17', singular: 'salsa', plural: 'salsas', gender: 'f', englishSg: 'sauce', englishPl: 'sauces', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 32 },
  { id: 'n18', singular: 'bocadillo', plural: 'bocadillos', gender: 'm', englishSg: 'sandwich', englishPl: 'sandwiches', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 3, unlockShift: 25 },
  { id: 'n19', singular: 'galleta', plural: 'galletas', gender: 'f', englishSg: 'cookie', englishPl: 'cookies', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'n20', singular: 'helado', plural: 'helados', gender: 'm', englishSg: 'ice cream', englishPl: 'ice creams', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'n22', singular: 'aceituna', plural: 'aceitunas', gender: 'f', englishSg: 'olive', englishPl: 'olives', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'n23', singular: 'patata', plural: 'patatas', gender: 'f', englishSg: 'potato', englishPl: 'potatoes', category: 'food', semanticTags: ['physical', 'edible'], domain: 'food_drink', world: 3, unlockShift: 23 },
  { id: 'n32', singular: 'limonada', plural: 'limonadas', gender: 'f', englishSg: 'lemonade', englishPl: 'lemonades', category: 'drink', semanticTags: ['physical', 'drinkable'], domain: 'food_drink', world: 3, unlockShift: 23 },

  // World 2 · Shift 11 & 13: People & Jobs
  { id: 'n52', singular: 'amigo', plural: 'amigos', gender: 'm', englishSg: 'male friend', englishPl: 'friends', category: 'person', domain: 'family', world: 2, unlockShift: 11 },
  { id: 'n53', singular: 'amiga', plural: 'amigas', gender: 'f', englishSg: 'female friend', englishPl: 'female friends', category: 'person', domain: 'family', world: 2, unlockShift: 11 },
  { id: 'n51', singular: 'cliente', plural: 'clientes', gender: 'm', englishSg: 'customer', englishPl: 'customers', category: 'person', domain: 'food_drink', world: 2, unlockShift: 11 },
  { id: 'n47', singular: 'camarero', plural: 'camareros', gender: 'm', englishSg: 'waiter', englishPl: 'waiters', category: 'person', domain: 'food_drink', world: 2, unlockShift: 11 },
  { id: 'n48', singular: 'camarera', plural: 'camareras', gender: 'f', englishSg: 'waitress', englishPl: 'waitresses', category: 'person', domain: 'food_drink', world: 2, unlockShift: 11 },
  { id: 'n54', singular: 'jefe', plural: 'jefes', gender: 'm', englishSg: 'manager', englishPl: 'managers', category: 'person', domain: 'work_school', world: 2, unlockShift: 11 },
  { id: 'n55', singular: 'invitado', plural: 'invitados', gender: 'm', englishSg: 'guest', englishPl: 'guests', category: 'person', domain: 'family', world: 2, unlockShift: 11 },
  { id: 'n49', singular: 'cocinero', plural: 'cocineros', gender: 'm', englishSg: 'male chef', englishPl: 'chefs', category: 'person', domain: 'work_school', world: 2, unlockShift: 13 },
  { id: 'n50', singular: 'cocinera', plural: 'cocineras', gender: 'f', englishSg: 'female chef', englishPl: 'female chefs', category: 'person', domain: 'work_school', world: 2, unlockShift: 13 },
  { id: 'n56', singular: 'panadero', plural: 'panaderos', gender: 'm', englishSg: 'baker', englishPl: 'bakers', category: 'person', domain: 'work_school', world: 2, unlockShift: 13 },

  // World 2 · Shift 15: Home & Neighborhood
  { id: 'n57', singular: 'cocina', plural: 'cocinas', gender: 'f', englishSg: 'kitchen', englishPl: 'kitchens', category: 'place', semanticTags: ['place'], domain: 'home', world: 2, unlockShift: 15 },
  { id: 'n61', singular: 'puerta', plural: 'puertas', gender: 'f', englishSg: 'door', englishPl: 'doors', category: 'object', semanticTags: ['physical'], domain: 'home', world: 2, unlockShift: 15 },
  { id: 'n62', singular: 'ventana', plural: 'ventanas', gender: 'f', englishSg: 'window', englishPl: 'windows', category: 'object', semanticTags: ['physical'], domain: 'home', world: 2, unlockShift: 15 },
  { id: 'n64', singular: 'llave', plural: 'llaves', gender: 'f', englishSg: 'key', englishPl: 'keys', category: 'object', semanticTags: ['physical'], domain: 'home', world: 2, unlockShift: 15 },
  { id: 'n44', singular: 'horno', plural: 'hornos', gender: 'm', englishSg: 'oven', englishPl: 'ovens', category: 'kitchen', semanticTags: ['physical'], domain: 'home', world: 2, unlockShift: 15 },
  { id: 'n58', singular: 'restaurante', plural: 'restaurantes', gender: 'm', englishSg: 'restaurant', englishPl: 'restaurants', category: 'place', semanticTags: ['place'], domain: 'food_drink', world: 2, unlockShift: 15 },
  { id: 'n59', singular: 'mercado', plural: 'mercados', gender: 'm', englishSg: 'market', englishPl: 'markets', category: 'place', semanticTags: ['place'], domain: 'shopping', world: 2, unlockShift: 15 },
  { id: 'n60', singular: 'ciudad', plural: 'ciudades', gender: 'f', englishSg: 'city', englishPl: 'cities', category: 'place', semanticTags: ['place'], domain: 'home', world: 2, unlockShift: 15 },
  { id: 'n46', singular: 'receta', plural: 'recetas', gender: 'f', englishSg: 'recipe', englishPl: 'recipes', category: 'kitchen', semanticTags: ['physical'], domain: 'hobbies', world: 3, unlockShift: 25 },
  { id: 'n63', singular: 'libro', plural: 'libros', gender: 'm', englishSg: 'book', englishPl: 'books', category: 'object', semanticTags: ['physical', 'study_work'], domain: 'hobbies', world: 3, unlockShift: 23 },
];

export const ADJECTIVE_LEXICON: AdjectiveEntry[] = [
  // World 1 · Shift 6: Core Descriptive Adjectives
  { id: 'a_bueno', m_sg: 'bueno', f_sg: 'buena', m_pl: 'buenos', f_pl: 'buenas', english: 'good', copula: 'ser', applicableCategories: ['food', 'drink', 'kitchen', 'person', 'place', 'object'], domain: 'food_drink', world: 1, unlockShift: 6 },
  { id: 'a_malo', m_sg: 'malo', f_sg: 'mala', m_pl: 'malos', f_pl: 'malas', english: 'bad', copula: 'ser', applicableCategories: ['food', 'drink', 'place', 'object'], domain: 'food_drink', world: 1, unlockShift: 6 },
  { id: 'a20', m_sg: 'grande', f_sg: 'grande', m_pl: 'grandes', f_pl: 'grandes', english: 'large', copula: 'ser', applicableCategories: ['food', 'kitchen', 'place', 'object'], domain: 'food_drink', world: 1, unlockShift: 6, invariableGender: true },
  { id: 'a21', m_sg: 'pequeño', f_sg: 'pequeña', m_pl: 'pequeños', f_pl: 'pequeñas', english: 'small', copula: 'ser', applicableCategories: ['food', 'kitchen', 'place', 'object'], domain: 'food_drink', world: 1, unlockShift: 6 },
  { id: 'a1', m_sg: 'caliente', f_sg: 'caliente', m_pl: 'calientes', f_pl: 'calientes', english: 'hot', copula: 'estar', applicableCategories: ['food', 'drink', 'kitchen'], domain: 'food_drink', world: 1, unlockShift: 6, invariableGender: true },
  { id: 'a2', m_sg: 'frío', f_sg: 'fría', m_pl: 'fríos', f_pl: 'frías', english: 'cold', copula: 'estar', applicableCategories: ['food', 'drink', 'kitchen'], domain: 'food_drink', world: 1, unlockShift: 6 },
  { id: 'a6', m_sg: 'dulce', f_sg: 'dulce', m_pl: 'dulces', f_pl: 'dulces', english: 'sweet', copula: 'ser', applicableCategories: ['food', 'drink'], domain: 'food_drink', world: 1, unlockShift: 6, invariableGender: true },
  { id: 'a9', m_sg: 'rico', f_sg: 'rica', m_pl: 'ricos', f_pl: 'ricas', english: 'tasty', copula: 'estar', applicableCategories: ['food', 'drink'], domain: 'food_drink', world: 1, unlockShift: 6 },
  { id: 'a22', m_sg: 'nuevo', f_sg: 'nueva', m_pl: 'nuevos', f_pl: 'nuevas', english: 'new', copula: 'ser', applicableCategories: ['kitchen', 'place', 'object'], domain: 'home', world: 1, unlockShift: 6 },
  { id: 'a23', m_sg: 'antiguo', f_sg: 'antigua', m_pl: 'antiguos', f_pl: 'antiguas', english: 'old / historic', copula: 'ser', applicableCategories: ['place', 'object'], domain: 'home', world: 1, unlockShift: 6 },
  { id: 'a3', m_sg: 'delicioso', f_sg: 'deliciosa', m_pl: 'deliciosos', f_pl: 'deliciosas', english: 'delicious', copula: 'both', applicableCategories: ['food', 'drink'], domain: 'food_drink', world: 1, unlockShift: 6 },
  { id: 'a4', m_sg: 'fresco', f_sg: 'fresca', m_pl: 'frescos', f_pl: 'frescas', english: 'fresh', copula: 'ser', applicableCategories: ['food', 'drink'], domain: 'food_drink', world: 1, unlockShift: 6 },

  // World 2 · Shift 13: Identity & Personality (Ser)
  { id: 'a31', m_sg: 'amable', f_sg: 'amable', m_pl: 'amables', f_pl: 'amables', english: 'kind', copula: 'ser', applicableCategories: ['person'], domain: 'family', world: 2, unlockShift: 13, invariableGender: true },
  { id: 'a_joven', m_sg: 'joven', f_sg: 'joven', m_pl: 'jóvenes', f_pl: 'jóvenes', english: 'young', copula: 'ser', applicableCategories: ['person'], domain: 'family', world: 2, unlockShift: 13, invariableGender: true },
  { id: 'a29', m_sg: 'español', f_sg: 'española', m_pl: 'españoles', f_pl: 'españolas', english: 'Spanish', copula: 'ser', applicableCategories: ['food', 'drink', 'person', 'place'], domain: 'family', world: 2, unlockShift: 13 },
  { id: 'a30', m_sg: 'mexicano', f_sg: 'mexicana', m_pl: 'mexicanos', f_pl: 'mexicanas', english: 'Mexican', copula: 'ser', applicableCategories: ['food', 'drink', 'person', 'place'], domain: 'family', world: 2, unlockShift: 13 },

  // World 2 · Shift 16: States & Locations (Estar)
  { id: 'a33', m_sg: 'cansado', f_sg: 'cansada', m_pl: 'cansados', f_pl: 'cansadas', english: 'tired', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 2, unlockShift: 16 },
  { id: 'a34', m_sg: 'contento', f_sg: 'contenta', m_pl: 'contentos', f_pl: 'contentas', english: 'happy / pleased', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 2, unlockShift: 16 },
  { id: 'a19', m_sg: 'listo', f_sg: 'lista', m_pl: 'listos', f_pl: 'listas', english: 'ready', copula: 'estar', applicableCategories: ['food', 'drink', 'person', 'kitchen'], domain: 'food_drink', world: 2, unlockShift: 16 },
  { id: 'a11', m_sg: 'limpio', f_sg: 'limpia', m_pl: 'limpios', f_pl: 'limpias', english: 'clean', copula: 'estar', applicableCategories: ['kitchen', 'place', 'object'], domain: 'home', world: 2, unlockShift: 16 },
  { id: 'a12', m_sg: 'sucio', f_sg: 'sucia', m_pl: 'sucios', f_pl: 'sucias', english: 'dirty', copula: 'estar', applicableCategories: ['kitchen', 'place', 'object'], domain: 'home', world: 2, unlockShift: 16 },
  { id: 'a13', m_sg: 'ocupado', f_sg: 'ocupada', m_pl: 'ocupados', f_pl: 'ocupadas', english: 'busy / occupied', copula: 'estar', applicableCategories: ['kitchen', 'person', 'place'], domain: 'work_school', world: 2, unlockShift: 16 },
  { id: 'a14', m_sg: 'vacío', f_sg: 'vacía', m_pl: 'vacíos', f_pl: 'vacías', english: 'empty', copula: 'estar', applicableCategories: ['kitchen', 'place'], domain: 'home', world: 2, unlockShift: 16 },
  { id: 'a15', m_sg: 'lleno', f_sg: 'llena', m_pl: 'llenos', f_pl: 'llenas', english: 'full', copula: 'estar', applicableCategories: ['kitchen', 'place'], domain: 'home', world: 2, unlockShift: 16 },
  { id: 'a16', m_sg: 'abierto', f_sg: 'abierta', m_pl: 'abiertos', f_pl: 'abiertas', english: 'open', copula: 'estar', applicableCategories: ['place', 'object'], domain: 'home', world: 2, unlockShift: 16 },
  { id: 'a17', m_sg: 'cerrado', f_sg: 'cerrada', m_pl: 'cerrados', f_pl: 'cerradas', english: 'closed', copula: 'estar', applicableCategories: ['place', 'object'], domain: 'home', world: 2, unlockShift: 16 },
  { id: 'a18', m_sg: 'roto', f_sg: 'rota', m_pl: 'rotos', f_pl: 'rotas', english: 'broken', copula: 'estar', applicableCategories: ['kitchen', 'object'], domain: 'home', world: 2, unlockShift: 16 },

  // World 5 · Shift 41 & 43: Shopping & Colors
  { id: 'a24', m_sg: 'caro', f_sg: 'cara', m_pl: 'caros', f_pl: 'caras', english: 'expensive', copula: 'ser', applicableCategories: ['food', 'drink', 'place', 'object'], domain: 'shopping', world: 5, unlockShift: 41 },
  { id: 'a25', m_sg: 'barato', f_sg: 'barata', m_pl: 'baratos', f_pl: 'baratas', english: 'cheap', copula: 'ser', applicableCategories: ['food', 'drink', 'place', 'object'], domain: 'shopping', world: 5, unlockShift: 41 },
  { id: 'a27', m_sg: 'rojo', f_sg: 'roja', m_pl: 'rojos', f_pl: 'rojas', english: 'red', copula: 'ser', applicableCategories: ['food', 'drink', 'object'], domain: 'shopping', world: 5, unlockShift: 43 },
  { id: 'a_azul', m_sg: 'azul', f_sg: 'azul', m_pl: 'azules', f_pl: 'azules', english: 'blue', copula: 'ser', applicableCategories: ['object'], domain: 'shopping', world: 5, unlockShift: 43, invariableGender: true, supportsComparative: false },
  { id: 'a28', m_sg: 'verde', f_sg: 'verde', m_pl: 'verdes', f_pl: 'verdes', english: 'green', copula: 'ser', applicableCategories: ['food', 'object'], domain: 'shopping', world: 5, unlockShift: 43, invariableGender: true, supportsComparative: false },
  { id: 'a26', m_sg: 'blanco', f_sg: 'blanca', m_pl: 'blancos', f_pl: 'blancas', english: 'white', copula: 'ser', applicableCategories: ['food', 'drink', 'kitchen', 'object'], domain: 'shopping', world: 5, unlockShift: 43, supportsComparative: false },
  { id: 'a_negro', m_sg: 'negro', f_sg: 'negra', m_pl: 'negros', f_pl: 'negras', english: 'black', copula: 'ser', applicableCategories: ['object'], domain: 'shopping', world: 5, unlockShift: 43, supportsComparative: false },
  { id: 'a_amarillo', m_sg: 'amarillo', f_sg: 'amarilla', m_pl: 'amarillos', f_pl: 'amarillas', english: 'yellow', copula: 'ser', applicableCategories: ['object', 'food'], domain: 'shopping', world: 5, unlockShift: 43, supportsComparative: false },

  // World 4–6 Extras
  { id: 'a5', m_sg: 'picante', f_sg: 'picante', m_pl: 'picantes', f_pl: 'picantes', english: 'spicy', copula: 'ser', applicableCategories: ['food'], domain: 'food_drink', world: 4, unlockShift: 36, invariableGender: true },
  { id: 'a7', m_sg: 'salado', f_sg: 'salada', m_pl: 'salados', f_pl: 'saladas', english: 'salty', copula: 'both', applicableCategories: ['food'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'a10', m_sg: 'casero', f_sg: 'casera', m_pl: 'caseros', f_pl: 'caseras', english: 'homemade', copula: 'ser', applicableCategories: ['food', 'drink'], domain: 'food_drink', world: 4, unlockShift: 36 },
  { id: 'a32', m_sg: 'rápido', f_sg: 'rápida', m_pl: 'rápidos', f_pl: 'rápidas', english: 'fast', copula: 'ser', applicableCategories: ['person'], domain: 'travel', world: 4, unlockShift: 32 },
  { id: 'a35', m_sg: 'nervioso', f_sg: 'nerviosa', m_pl: 'nerviosos', f_pl: 'nerviosas', english: 'nervous', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 6, unlockShift: 53 },
  { id: 'a36', m_sg: 'tranquilo', f_sg: 'tranquila', m_pl: 'tranquilos', f_pl: 'tranquilas', english: 'calm', copula: 'both', applicableCategories: ['person', 'place'], domain: 'health', world: 6, unlockShift: 53 },
];

export const VERB_LEXICON: VerbEntry[] = [
  // World 2–3 Core Actions (-ar)
  {
    id: 'v_trabajar', infinitive: 'trabajar', englishInf: 'work', englishGerund: 'working', englishPast: 'worked',
    type: 'ar', gerund: 'trabajando', participle: 'trabajado', domain: 'work_school', world: 2, unlockShift: 11,
    present: { 'yo': 'trabajo', 'tú': 'trabajas', 'él/ella/ud.': 'trabaja', 'nosotros': 'trabajamos', 'vosotros': 'trabajáis', 'ellos/ellas/uds.': 'trabajan' },
    preterite: { 'yo': 'trabajé', 'tú': 'trabajaste', 'él/ella/ud.': 'trabajó', 'nosotros': 'trabajamos', 'vosotros': 'trabajasteis', 'ellos/ellas/uds.': 'trabajaron' },
    imperfect: { 'yo': 'trabajaba', 'tú': 'trabajabas', 'él/ella/ud.': 'trabajaba', 'nosotros': 'trabajábamos', 'vosotros': 'trabajabais', 'ellos/ellas/uds.': 'trabajaban' },
    sampleObjects: [
      { es: 'en la oficina', en: 'in the office', dop: 'la' },
      { es: 'los lunes', en: 'on Mondays', dop: 'los' },
    ],
  },
  {
    id: 'v_estudiar', infinitive: 'estudiar', englishInf: 'study', englishGerund: 'studying', englishPast: 'studied',
    type: 'ar', gerund: 'estudiando', participle: 'estudiado', domain: 'work_school', world: 3, unlockShift: 23,
    present: { 'yo': 'estudio', 'tú': 'estudias', 'él/ella/ud.': 'estudia', 'nosotros': 'estudiamos', 'vosotros': 'estudiáis', 'ellos/ellas/uds.': 'estudian' },
    preterite: { 'yo': 'estudié', 'tú': 'estudiaste', 'él/ella/ud.': 'estudió', 'nosotros': 'estudiamos', 'vosotros': 'estudiasteis', 'ellos/ellas/uds.': 'estudiaron' },
    imperfect: { 'yo': 'estudiaba', 'tú': 'estudiabas', 'él/ella/ud.': 'estudiaba', 'nosotros': 'estudiábamos', 'vosotros': 'estudiabais', 'ellos/ellas/uds.': 'estudiaban' },
    sampleObjects: [
      { es: 'español', en: 'Spanish', dop: 'lo' },
      { es: 'en casa', en: 'at home', dop: 'la' },
    ],
  },
  {
    id: 'v2', infinitive: 'cocinar', englishInf: 'cook', englishGerund: 'cooking', englishPast: 'cooked',
    type: 'ar', gerund: 'cocinando', participle: 'cocinado', domain: 'food_drink', world: 2, unlockShift: 11,
    present: { 'yo': 'cocino', 'tú': 'cocinas', 'él/ella/ud.': 'cocina', 'nosotros': 'cocinamos', 'vosotros': 'cocináis', 'ellos/ellas/uds.': 'cocinan' },
    preterite: { 'yo': 'cociné', 'tú': 'cocinaste', 'él/ella/ud.': 'cocinó', 'nosotros': 'cocinamos', 'vosotros': 'cocinasteis', 'ellos/ellas/uds.': 'cocinaron' },
    imperfect: { 'yo': 'cocinaba', 'tú': 'cocinabas', 'él/ella/ud.': 'cocinaba', 'nosotros': 'cocinábamos', 'vosotros': 'cocinabais', 'ellos/ellas/uds.': 'cocinaban' },
    sampleObjects: [
      { es: 'el pollo', en: 'the chicken', dop: 'lo' },
      { es: 'la sopa', en: 'the soup', dop: 'la' },
      { es: 'las patatas', en: 'the potatoes', dop: 'las' },
    ],
  },
  {
    id: 'v3', infinitive: 'limpiar', englishInf: 'clean', englishGerund: 'cleaning', englishPast: 'cleaned',
    type: 'ar', gerund: 'limpiando', participle: 'limpiado', domain: 'home', world: 2, unlockShift: 15,
    present: { 'yo': 'limpio', 'tú': 'limpias', 'él/ella/ud.': 'limpia', 'nosotros': 'limpiamos', 'vosotros': 'limpiáis', 'ellos/ellas/uds.': 'limpian' },
    preterite: { 'yo': 'limpié', 'tú': 'limpiaste', 'él/ella/ud.': 'limpió', 'nosotros': 'limpiamos', 'vosotros': 'limpiasteis', 'ellos/ellas/uds.': 'limpiaron' },
    imperfect: { 'yo': 'limpiaba', 'tú': 'limpiabas', 'él/ella/ud.': 'limpiaba', 'nosotros': 'limpiábamos', 'vosotros': 'limpiabais', 'ellos/ellas/uds.': 'limpiaban' },
    sampleObjects: [
      { es: 'la casa', en: 'the house', dop: 'la' },
      { es: 'la mesa', en: 'the table', dop: 'la' },
      { es: 'los platos', en: 'the plates', dop: 'los' },
    ],
  },
  {
    id: 'v4', infinitive: 'comprar', englishInf: 'buy', englishGerund: 'buying', englishPast: 'bought',
    type: 'ar', gerund: 'comprando', participle: 'comprado', domain: 'shopping', world: 2, unlockShift: 15,
    present: { 'yo': 'compro', 'tú': 'compras', 'él/ella/ud.': 'compra', 'nosotros': 'compramos', 'vosotros': 'compráis', 'ellos/ellas/uds.': 'compran' },
    preterite: { 'yo': 'compré', 'tú': 'compraste', 'él/ella/ud.': 'compró', 'nosotros': 'compramos', 'vosotros': 'comprasteis', 'ellos/ellas/uds.': 'compraron' },
    imperfect: { 'yo': 'compraba', 'tú': 'comprabas', 'él/ella/ud.': 'compraba', 'nosotros': 'comprábamos', 'vosotros': 'comprabais', 'ellos/ellas/uds.': 'compraban' },
    sampleObjects: [
      { es: 'el pan', en: 'the bread', dop: 'lo' },
      { es: 'las manzanas', en: 'the apples', dop: 'las' },
      { es: 'los pasteles', en: 'the cakes', dop: 'los' },
    ],
  },
  {
    id: 'v5', infinitive: 'hablar', englishInf: 'speak', englishGerund: 'speaking', englishPast: 'spoke',
    type: 'ar', gerund: 'hablando', participle: 'hablado', domain: 'greetings', world: 2, unlockShift: 11,
    present: { 'yo': 'hablo', 'tú': 'hablas', 'él/ella/ud.': 'habla', 'nosotros': 'hablamos', 'vosotros': 'habláis', 'ellos/ellas/uds.': 'hablan' },
    preterite: { 'yo': 'hablé', 'tú': 'hablaste', 'él/ella/ud.': 'habló', 'nosotros': 'hablamos', 'vosotros': 'hablasteis', 'ellos/ellas/uds.': 'hablaron' },
    imperfect: { 'yo': 'hablaba', 'tú': 'hablabas', 'él/ella/ud.': 'hablaba', 'nosotros': 'hablábamos', 'vosotros': 'hablabais', 'ellos/ellas/uds.': 'hablaban' },
    sampleObjects: [
      { es: 'español', en: 'Spanish', dop: 'lo' },
      { es: 'con mi amigo', en: 'with my friend', dop: 'lo' },
    ],
  },
  {
    id: 'v_caminar', infinitive: 'caminar', englishInf: 'walk', englishGerund: 'walking', englishPast: 'walked',
    type: 'ar', gerund: 'caminando', participle: 'caminado', domain: 'hobbies', world: 3, unlockShift: 23,
    present: { 'yo': 'camino', 'tú': 'caminas', 'él/ella/ud.': 'camina', 'nosotros': 'caminamos', 'vosotros': 'camináis', 'ellos/ellas/uds.': 'caminan' },
    preterite: { 'yo': 'caminé', 'tú': 'caminaste', 'él/ella/ud.': 'caminó', 'nosotros': 'caminamos', 'vosotros': 'caminasteis', 'ellos/ellas/uds.': 'caminaron' },
    imperfect: { 'yo': 'caminaba', 'tú': 'caminabas', 'él/ella/ud.': 'caminaba', 'nosotros': 'caminábamos', 'vosotros': 'caminabais', 'ellos/ellas/uds.': 'caminaban' },
    sampleObjects: [
      { es: 'por el parque', en: 'through the park', dop: 'lo' },
    ],
  },
  {
    id: 'v_escuchar', infinitive: 'escuchar', englishInf: 'listen', englishGerund: 'listening', englishPast: 'listened',
    type: 'ar', gerund: 'escuchando', participle: 'escuchado', domain: 'hobbies', world: 3, unlockShift: 23,
    present: { 'yo': 'escucho', 'tú': 'escuchas', 'él/ella/ud.': 'escucha', 'nosotros': 'escuchamos', 'vosotros': 'escucháis', 'ellos/ellas/uds.': 'escuchan' },
    preterite: { 'yo': 'escuché', 'tú': 'escuchaste', 'él/ella/ud.': 'escuchó', 'nosotros': 'escuchamos', 'vosotros': 'escuchasteis', 'ellos/ellas/uds.': 'escucharon' },
    imperfect: { 'yo': 'escuchaba', 'tú': 'escuchabas', 'él/ella/ud.': 'escuchaba', 'nosotros': 'escuchábamos', 'vosotros': 'escuchabais', 'ellos/ellas/uds.': 'escuchaban' },
    sampleObjects: [
      { es: 'a mi hermana', en: 'to my sister', dop: 'la' },
    ],
  },
  {
    id: 'v1', infinitive: 'preparar', englishInf: 'prepare', englishGerund: 'preparing', englishPast: 'prepared',
    type: 'ar', gerund: 'preparando', participle: 'preparado', domain: 'food_drink', world: 3, unlockShift: 23,
    present: { 'yo': 'preparo', 'tú': 'preparas', 'él/ella/ud.': 'prepara', 'nosotros': 'preparamos', 'vosotros': 'preparáis', 'ellos/ellas/uds.': 'preparan' },
    preterite: { 'yo': 'preparé', 'tú': 'preparaste', 'él/ella/ud.': 'preparó', 'nosotros': 'preparamos', 'vosotros': 'preparasteis', 'ellos/ellas/uds.': 'prepararon' },
    imperfect: { 'yo': 'preparaba', 'tú': 'preparabas', 'él/ella/ud.': 'preparaba', 'nosotros': 'preparábamos', 'vosotros': 'preparabais', 'ellos/ellas/uds.': 'preparaban' },
    sampleObjects: [
      { es: 'la cena', en: 'dinner', dop: 'la' },
      { es: 'el café', en: 'the coffee', dop: 'lo' },
      { es: 'las ensaladas', en: 'the salads', dop: 'las' },
    ],
  },
  {
    id: 'v6', infinitive: 'tomar', englishInf: 'take / drink', englishGerund: 'drinking', englishPast: 'drank',
    type: 'ar', gerund: 'tomando', participle: 'tomado', domain: 'food_drink', world: 2, unlockShift: 15,
    present: { 'yo': 'tomo', 'tú': 'tomas', 'él/ella/ud.': 'toma', 'nosotros': 'tomamos', 'vosotros': 'tomáis', 'ellos/ellas/uds.': 'toman' },
    preterite: { 'yo': 'tomé', 'tú': 'tomaste', 'él/ella/ud.': 'tomó', 'nosotros': 'tomamos', 'vosotros': 'tomasteis', 'ellos/ellas/uds.': 'tomaron' },
    imperfect: { 'yo': 'tomaba', 'tú': 'tomabas', 'él/ella/ud.': 'tomaba', 'nosotros': 'tomábamos', 'vosotros': 'tomabais', 'ellos/ellas/uds.': 'tomaban' },
    sampleObjects: [
      { es: 'un café', en: 'a coffee', dop: 'lo' },
      { es: 'una limonada', en: 'a lemonade', dop: 'la' },
    ],
  },
  {
    id: 'v7', infinitive: 'llevar', englishInf: 'carry / bring', englishGerund: 'carrying', englishPast: 'carried',
    type: 'ar', gerund: 'llevando', participle: 'llevado', domain: 'food_drink', world: 3, unlockShift: 23,
    present: { 'yo': 'llevo', 'tú': 'llevas', 'él/ella/ud.': 'lleva', 'nosotros': 'llevamos', 'vosotros': 'lleváis', 'ellos/ellas/uds.': 'llevan' },
    preterite: { 'yo': 'llevé', 'tú': 'llevaste', 'él/ella/ud.': 'llevó', 'nosotros': 'llevamos', 'vosotros': 'llevasteis', 'ellos/ellas/uds.': 'llevaron' },
    imperfect: { 'yo': 'llevaba', 'tú': 'llevabas', 'él/ella/ud.': 'llevaba', 'nosotros': 'llevábamos', 'vosotros': 'llevabais', 'ellos/ellas/uds.': 'llevaban' },
    sampleObjects: [
      { es: 'la cuenta', en: 'the bill', dop: 'la' },
      { es: 'los vasos', en: 'the glasses', dop: 'los' },
    ],
  },

  // World 3 · Shift 25: Regular -ER and -IR Verbs
  {
    id: 'v8', infinitive: 'comer', englishInf: 'eat', englishGerund: 'eating', englishPast: 'ate',
    type: 'er', gerund: 'comiendo', participle: 'comido', domain: 'food_drink', world: 3, unlockShift: 25,
    present: { 'yo': 'como', 'tú': 'comes', 'él/ella/ud.': 'come', 'nosotros': 'comemos', 'vosotros': 'coméis', 'ellos/ellas/uds.': 'comen' },
    preterite: { 'yo': 'comí', 'tú': 'comiste', 'él/ella/ud.': 'comió', 'nosotros': 'comimos', 'vosotros': 'comisteis', 'ellos/ellas/uds.': 'comieron' },
    imperfect: { 'yo': 'comía', 'tú': 'comías', 'él/ella/ud.': 'comía', 'nosotros': 'comíamos', 'vosotros': 'comíais', 'ellos/ellas/uds.': 'comían' },
    sampleObjects: [
      { es: 'el bocadillo', en: 'the sandwich', dop: 'lo' },
      { es: 'la empanada', en: 'the empanada', dop: 'la' },
      { es: 'la sopa', en: 'the soup', dop: 'la' },
    ],
  },
  {
    id: 'v9', infinitive: 'beber', englishInf: 'drink', englishGerund: 'drinking', englishPast: 'drank',
    type: 'er', gerund: 'bebiendo', participle: 'bebido', domain: 'food_drink', world: 3, unlockShift: 25,
    present: { 'yo': 'bebo', 'tú': 'bebes', 'él/ella/ud.': 'bebe', 'nosotros': 'bebemos', 'vosotros': 'bebéis', 'ellos/ellas/uds.': 'beben' },
    preterite: { 'yo': 'bebí', 'tú': 'bebiste', 'él/ella/ud.': 'bebió', 'nosotros': 'bebimos', 'vosotros': 'bebisteis', 'ellos/ellas/uds.': 'bebieron' },
    imperfect: { 'yo': 'bebía', 'tú': 'bebías', 'él/ella/ud.': 'bebía', 'nosotros': 'bebíamos', 'vosotros': 'bebíais', 'ellos/ellas/uds.': 'bebían' },
    sampleObjects: [
      { es: 'el zumo', en: 'the juice', dop: 'lo' },
      { es: 'agua fría', en: 'cold water', dop: 'la' },
    ],
  },
  {
    id: 'v_leer', infinitive: 'leer', englishInf: 'read', englishGerund: 'reading', englishPast: 'read',
    type: 'er', gerund: 'leyendo', participle: 'leído', preteriteRule: 'i_to_y', domain: 'hobbies', world: 3, unlockShift: 25,
    present: { 'yo': 'leo', 'tú': 'lees', 'él/ella/ud.': 'lee', 'nosotros': 'leemos', 'vosotros': 'leéis', 'ellos/ellas/uds.': 'leen' },
    preterite: { 'yo': 'leí', 'tú': 'leíste', 'él/ella/ud.': 'leyó', 'nosotros': 'leímos', 'vosotros': 'leísteis', 'ellos/ellas/uds.': 'leyeron' },
    imperfect: { 'yo': 'leía', 'tú': 'leías', 'él/ella/ud.': 'leía', 'nosotros': 'leíamos', 'vosotros': 'leíais', 'ellos/ellas/uds.': 'leían' },
    sampleObjects: [
      { es: 'el libro', en: 'the book', dop: 'lo' },
      { es: 'el menú', en: 'the menu', dop: 'lo' },
    ],
  },
  {
    id: 'v10', infinitive: 'aprender', englishInf: 'learn', englishGerund: 'learning', englishPast: 'learned',
    type: 'er', gerund: 'aprendiendo', participle: 'aprendido', domain: 'work_school', world: 3, unlockShift: 25,
    present: { 'yo': 'aprendo', 'tú': 'aprendes', 'él/ella/ud.': 'aprende', 'nosotros': 'aprendemos', 'vosotros': 'aprendéis', 'ellos/ellas/uds.': 'aprenden' },
    preterite: { 'yo': 'aprendí', 'tú': 'aprendiste', 'él/ella/ud.': 'aprendió', 'nosotros': 'aprendimos', 'vosotros': 'aprendisteis', 'ellos/ellas/uds.': 'aprendieron' },
    imperfect: { 'yo': 'aprendía', 'tú': 'aprendías', 'él/ella/ud.': 'aprendía', 'nosotros': 'aprendíamos', 'vosotros': 'aprendíais', 'ellos/ellas/uds.': 'aprendían' },
    sampleObjects: [
      { es: 'español', en: 'Spanish', dop: 'lo' },
      { es: 'la receta', en: 'the recipe', dop: 'la' },
    ],
  },
  {
    id: 'v11', infinitive: 'vender', englishInf: 'sell', englishGerund: 'selling', englishPast: 'sold',
    type: 'er', gerund: 'vendiendo', participle: 'vendido', domain: 'shopping', world: 3, unlockShift: 25,
    present: { 'yo': 'vendo', 'tú': 'vendes', 'él/ella/ud.': 'vende', 'nosotros': 'vendemos', 'vosotros': 'vendéis', 'ellos/ellas/uds.': 'venden' },
    preterite: { 'yo': 'vendí', 'tú': 'vendiste', 'él/ella/ud.': 'vendió', 'nosotros': 'vendimos', 'vosotros': 'vendisteis', 'ellos/ellas/uds.': 'vendieron' },
    imperfect: { 'yo': 'vendía', 'tú': 'vendías', 'él/ella/ud.': 'vendía', 'nosotros': 'vendíamos', 'vosotros': 'vendíais', 'ellos/ellas/uds.': 'vendían' },
    sampleObjects: [
      { es: 'pan fresco', en: 'fresh bread', dop: 'lo' },
      { es: 'los pasteles', en: 'the cakes', dop: 'los' },
    ],
  },
  {
    id: 'v_vivir', infinitive: 'vivir', englishInf: 'live', englishGerund: 'living', englishPast: 'lived',
    type: 'ir', gerund: 'viviendo', participle: 'vivido', domain: 'home', world: 3, unlockShift: 25,
    present: { 'yo': 'vivo', 'tú': 'vives', 'él/ella/ud.': 'vive', 'nosotros': 'vivimos', 'vosotros': 'vivís', 'ellos/ellas/uds.': 'viven' },
    preterite: { 'yo': 'viví', 'tú': 'viviste', 'él/ella/ud.': 'vivió', 'nosotros': 'vivimos', 'vosotros': 'vivisteis', 'ellos/ellas/uds.': 'vivieron' },
    imperfect: { 'yo': 'vivía', 'tú': 'vivías', 'él/ella/ud.': 'vivía', 'nosotros': 'vivíamos', 'vosotros': 'vivíais', 'ellos/ellas/uds.': 'vivían' },
    sampleObjects: [
      { es: 'en la ciudad', en: 'in the city', dop: 'la' },
      { es: 'cerca del parque', en: 'near the park', dop: 'lo' },
    ],
  },
  {
    id: 'v12', infinitive: 'escribir', englishInf: 'write', englishGerund: 'writing', englishPast: 'wrote',
    type: 'ir', gerund: 'escribiendo', participle: 'escrito', isIrregularParticiple: true, domain: 'work_school', world: 3, unlockShift: 25,
    present: { 'yo': 'escribo', 'tú': 'escribes', 'él/ella/ud.': 'escribe', 'nosotros': 'escribimos', 'vosotros': 'escribís', 'ellos/ellas/uds.': 'escriben' },
    preterite: { 'yo': 'escribí', 'tú': 'escribiste', 'él/ella/ud.': 'escribió', 'nosotros': 'escribimos', 'vosotros': 'escribisteis', 'ellos/ellas/uds.': 'escribieron' },
    imperfect: { 'yo': 'escribía', 'tú': 'escribías', 'él/ella/ud.': 'escribía', 'nosotros': 'escribíamos', 'vosotros': 'escribíais', 'ellos/ellas/uds.': 'escribían' },
    sampleObjects: [
      { es: 'un libro', en: 'a book', dop: 'lo' },
      { es: 'el menú', en: 'the menu', dop: 'lo' },
    ],
  },
  {
    id: 'v13', infinitive: 'abrir', englishInf: 'open', englishGerund: 'opening', englishPast: 'opened',
    type: 'ir', gerund: 'abriendo', participle: 'abierto', isIrregularParticiple: true, domain: 'home', world: 3, unlockShift: 25,
    present: { 'yo': 'abro', 'tú': 'abres', 'él/ella/ud.': 'abre', 'nosotros': 'abrimos', 'vosotros': 'abrís', 'ellos/ellas/uds.': 'abren' },
    preterite: { 'yo': 'abrí', 'tú': 'abriste', 'él/ella/ud.': 'abrió', 'nosotros': 'abrimos', 'vosotros': 'abristeis', 'ellos/ellas/uds.': 'abrieron' },
    imperfect: { 'yo': 'abría', 'tú': 'abrías', 'él/ella/ud.': 'abría', 'nosotros': 'abríamos', 'vosotros': 'abríais', 'ellos/ellas/uds.': 'abrían' },
    sampleObjects: [
      { es: 'la puerta', en: 'the door', dop: 'la' },
      { es: 'la ventana', en: 'the window', dop: 'la' },
      { es: 'el restaurante', en: 'the restaurant', dop: 'lo' },
    ],
  },
  {
    id: 'v14', infinitive: 'recibir', englishInf: 'receive', englishGerund: 'receiving', englishPast: 'received',
    type: 'ir', gerund: 'recibiendo', participle: 'recibido', domain: 'work_school', world: 3, unlockShift: 25,
    present: { 'yo': 'recibo', 'tú': 'recibes', 'él/ella/ud.': 'recibe', 'nosotros': 'recibimos', 'vosotros': 'recibís', 'ellos/ellas/uds.': 'reciben' },
    preterite: { 'yo': 'recibí', 'tú': 'recibiste', 'él/ella/ud.': 'recibió', 'nosotros': 'recibimos', 'vosotros': 'recibisteis', 'ellos/ellas/uds.': 'recibieron' },
    imperfect: { 'yo': 'recibía', 'tú': 'recibías', 'él/ella/ud.': 'recibía', 'nosotros': 'recibíamos', 'vosotros': 'recibíais', 'ellos/ellas/uds.': 'recibían' },
    sampleObjects: [
      { es: 'a los invitados', en: 'the guests', dop: 'los' },
    ],
  },
  {
    id: 'v15', infinitive: 'compartir', englishInf: 'share', englishGerund: 'sharing', englishPast: 'shared',
    type: 'ir', gerund: 'compartiendo', participle: 'compartido', domain: 'food_drink', world: 3, unlockShift: 25,
    present: { 'yo': 'comparto', 'tú': 'compartes', 'él/ella/ud.': 'comparte', 'nosotros': 'compartimos', 'vosotros': 'compartís', 'ellos/ellas/uds.': 'comparten' },
    preterite: { 'yo': 'compartí', 'tú': 'compartiste', 'él/ella/ud.': 'compartió', 'nosotros': 'compartimos', 'vosotros': 'compartisteis', 'ellos/ellas/uds.': 'compartieron' },
    imperfect: { 'yo': 'compartía', 'tú': 'compartías', 'él/ella/ud.': 'compartía', 'nosotros': 'compartíamos', 'vosotros': 'compartíais', 'ellos/ellas/uds.': 'compartían' },
    sampleObjects: [
      { es: 'la pizza', en: 'the pizza', dop: 'la' },
      { es: 'el pastel', en: 'the cake', dop: 'lo' },
    ],
  },

  // World 1 & World 5 · Stem-Changing e -> ie
  {
    id: 'v16', infinitive: 'querer', englishInf: 'want', englishGerund: 'wanting', englishPast: 'wanted',
    type: 'stem_e_ie', gerund: 'queriendo', participle: 'querido', domain: 'grammar_words', world: 1, unlockShift: 1,
    present: { 'yo': 'quiero', 'tú': 'quieres', 'él/ella/ud.': 'quiere', 'nosotros': 'queremos', 'vosotros': 'queréis', 'ellos/ellas/uds.': 'quieren' },
    preterite: { 'yo': 'quise', 'tú': 'quisiste', 'él/ella/ud.': 'quiso', 'nosotros': 'quisimos', 'vosotros': 'quisisteis', 'ellos/ellas/uds.': 'quisieron' },
    imperfect: { 'yo': 'quería', 'tú': 'querías', 'él/ella/ud.': 'quería', 'nosotros': 'queríamos', 'vosotros': 'queríais', 'ellos/ellas/uds.': 'querían' },
    sampleObjects: [
      { es: 'un café', en: 'a coffee', dop: 'lo' },
      { es: 'la camisa roja', en: 'the red shirt', dop: 'la' },
    ],
  },
  {
    id: 'v17', infinitive: 'pensar', englishInf: 'think / plan', englishGerund: 'thinking', englishPast: 'thought',
    type: 'stem_e_ie', gerund: 'pensando', participle: 'pensado', domain: 'grammar_words', world: 5, unlockShift: 44,
    present: { 'yo': 'pienso', 'tú': 'piensas', 'él/ella/ud.': 'piensa', 'nosotros': 'pensamos', 'vosotros': 'pensáis', 'ellos/ellas/uds.': 'piensan' },
    preterite: { 'yo': 'pensé', 'tú': 'pensaste', 'él/ella/ud.': 'pensó', 'nosotros': 'pensamos', 'vosotros': 'pensasteis', 'ellos/ellas/uds.': 'pensaron' },
    imperfect: { 'yo': 'pensaba', 'tú': 'pensabas', 'él/ella/ud.': 'pensaba', 'nosotros': 'pensábamos', 'vosotros': 'pensabais', 'ellos/ellas/uds.': 'pensaban' },
    sampleObjects: [
      { es: 'en mi familia', en: 'about my family', dop: 'la' },
    ],
  },
  {
    id: 'v18', infinitive: 'entender', englishInf: 'understand', englishGerund: 'understanding', englishPast: 'understood',
    type: 'stem_e_ie', gerund: 'entendiendo', participle: 'entendido', domain: 'work_school', world: 5, unlockShift: 44,
    present: { 'yo': 'entiendo', 'tú': 'entiendes', 'él/ella/ud.': 'entiende', 'nosotros': 'entendemos', 'vosotros': 'entendéis', 'ellos/ellas/uds.': 'entienden' },
    preterite: { 'yo': 'entendí', 'tú': 'entendiste', 'él/ella/ud.': 'entendió', 'nosotros': 'entendimos', 'vosotros': 'entendisteis', 'ellos/ellas/uds.': 'entendieron' },
    imperfect: { 'yo': 'entendía', 'tú': 'entendías', 'él/ella/ud.': 'entendía', 'nosotros': 'entendíamos', 'vosotros': 'entendíais', 'ellos/ellas/uds.': 'entendían' },
    sampleObjects: [
      { es: 'la pregunta', en: 'the question', dop: 'la' },
      { es: 'el libro', en: 'the book', dop: 'lo' },
    ],
  },
  {
    id: 'v19', infinitive: 'preferir', englishInf: 'prefer', englishGerund: 'preferring', englishPast: 'preferred',
    type: 'stem_e_ie', gerund: 'prefiriendo', participle: 'preferido', preteriteRule: 'sandal_e_i', domain: 'shopping', world: 5, unlockShift: 44,
    present: { 'yo': 'prefiero', 'tú': 'prefieres', 'él/ella/ud.': 'prefiere', 'nosotros': 'preferimos', 'vosotros': 'preferís', 'ellos/ellas/uds.': 'prefieren' },
    preterite: { 'yo': 'preferí', 'tú': 'preferiste', 'él/ella/ud.': 'prefirió', 'nosotros': 'preferimos', 'vosotros': 'preferisteis', 'ellos/ellas/uds.': 'prefirieron' },
    imperfect: { 'yo': 'prefería', 'tú': 'preferías', 'él/ella/ud.': 'prefería', 'nosotros': 'preferíamos', 'vosotros': 'preferíais', 'ellos/ellas/uds.': 'preferían' },
    sampleObjects: [
      { es: 'la chaqueta azul', en: 'the blue jacket', dop: 'la' },
      { es: 'el té verde', en: 'the green tea', dop: 'lo' },
    ],
  },
  {
    id: 'v20', infinitive: 'cerrar', englishInf: 'close', englishGerund: 'closing', englishPast: 'closed',
    type: 'stem_e_ie', gerund: 'cerrando', participle: 'cerrado', domain: 'home', world: 5, unlockShift: 44,
    present: { 'yo': 'cierro', 'tú': 'cierras', 'él/ella/ud.': 'cierra', 'nosotros': 'cerramos', 'vosotros': 'cerráis', 'ellos/ellas/uds.': 'cierran' },
    preterite: { 'yo': 'cerré', 'tú': 'cerraste', 'él/ella/ud.': 'cerró', 'nosotros': 'cerramos', 'vosotros': 'cerrasteis', 'ellos/ellas/uds.': 'cerraron' },
    imperfect: { 'yo': 'cerraba', 'tú': 'cerrabas', 'él/ella/ud.': 'cerraba', 'nosotros': 'cerrábamos', 'vosotros': 'cerrabais', 'ellos/ellas/uds.': 'cerraban' },
    sampleObjects: [
      { es: 'la puerta', en: 'the door', dop: 'la' },
      { es: 'la tienda', en: 'the shop', dop: 'la' },
    ],
  },

  // World 5 · Shift 45: Stem-Changing o -> ue
  {
    id: 'v21', infinitive: 'poder', englishInf: 'be able to / can', englishGerund: 'being able to', englishPast: 'managed to',
    type: 'stem_o_ue', gerund: 'pudiendo', participle: 'podido', futureStem: 'podr', domain: 'grammar_words', world: 5, unlockShift: 45,
    present: { 'yo': 'puedo', 'tú': 'puedes', 'él/ella/ud.': 'puede', 'nosotros': 'podemos', 'vosotros': 'podéis', 'ellos/ellas/uds.': 'pueden' },
    preterite: { 'yo': 'pude', 'tú': 'pudiste', 'él/ella/ud.': 'pudo', 'nosotros': 'pudimos', 'vosotros': 'pudisteis', 'ellos/ellas/uds.': 'pudieron' },
    imperfect: { 'yo': 'podía', 'tú': 'podías', 'él/ella/ud.': 'podía', 'nosotros': 'podíamos', 'vosotros': 'podíais', 'ellos/ellas/uds.': 'podían' },
    sampleObjects: [
      { es: 'pagar con tarjeta', en: 'pay by card', dop: 'lo' },
    ],
  },
  {
    id: 'v22', infinitive: 'volver', englishInf: 'return', englishGerund: 'returning', englishPast: 'returned',
    type: 'stem_o_ue', gerund: 'volviendo', participle: 'vuelto', isIrregularParticiple: true, domain: 'travel', world: 5, unlockShift: 45,
    present: { 'yo': 'vuelvo', 'tú': 'vuelves', 'él/ella/ud.': 'vuelve', 'nosotros': 'volvemos', 'vosotros': 'volvéis', 'ellos/ellas/uds.': 'vuelven' },
    preterite: { 'yo': 'volví', 'tú': 'volviste', 'él/ella/ud.': 'volvió', 'nosotros': 'volvimos', 'vosotros': 'volvisteis', 'ellos/ellas/uds.': 'volvieron' },
    imperfect: { 'yo': 'volvía', 'tú': 'volvías', 'él/ella/ud.': 'volvía', 'nosotros': 'volvíamos', 'vosotros': 'volvíais', 'ellos/ellas/uds.': 'volvían' },
    sampleObjects: [
      { es: 'a casa', en: 'home', dop: 'la' },
    ],
  },
  {
    id: 'v23', infinitive: 'dormir', englishInf: 'sleep', englishGerund: 'sleeping', englishPast: 'slept',
    type: 'stem_o_ue', gerund: 'durmiendo', participle: 'dormido', preteriteRule: 'sandal_o_u', domain: 'health', world: 5, unlockShift: 45,
    present: { 'yo': 'duermo', 'tú': 'duermes', 'él/ella/ud.': 'duerme', 'nosotros': 'dormimos', 'vosotros': 'dormís', 'ellos/ellas/uds.': 'duermen' },
    preterite: { 'yo': 'dormí', 'tú': 'dormiste', 'él/ella/ud.': 'durmió', 'nosotros': 'dormimos', 'vosotros': 'dormisteis', 'ellos/ellas/uds.': 'durmieron' },
    imperfect: { 'yo': 'dormía', 'tú': 'dormías', 'él/ella/ud.': 'dormía', 'nosotros': 'dormíamos', 'vosotros': 'dormíais', 'ellos/ellas/uds.': 'dormían' },
    sampleObjects: [
      { es: 'ocho horas', en: 'eight hours', dop: 'las' },
    ],
  },
  {
    id: 'v24', infinitive: 'probar', englishInf: 'try / taste', englishGerund: 'trying', englishPast: 'tried',
    type: 'stem_o_ue', gerund: 'probando', participle: 'probado', domain: 'shopping', world: 5, unlockShift: 45,
    present: { 'yo': 'pruebo', 'tú': 'pruebas', 'él/ella/ud.': 'prueba', 'nosotros': 'probamos', 'vosotros': 'probáis', 'ellos/ellas/uds.': 'prueban' },
    preterite: { 'yo': 'probé', 'tú': 'probaste', 'él/ella/ud.': 'probó', 'nosotros': 'probamos', 'vosotros': 'probasteis', 'ellos/ellas/uds.': 'probaron' },
    imperfect: { 'yo': 'probaba', 'tú': 'probabas', 'él/ella/ud.': 'probaba', 'nosotros': 'probábamos', 'vosotros': 'probabais', 'ellos/ellas/uds.': 'probaban' },
    sampleObjects: [
      { es: 'la chaqueta', en: 'the jacket', dop: 'la' },
      { es: 'la salsa', en: 'the sauce', dop: 'la' },
    ],
  },

  // World 1 & World 4 · Shift 32: Essential Irregulars
  {
    id: 'v25', infinitive: 'tener', englishInf: 'have', englishGerund: 'having', englishPast: 'had',
    type: 'irregular', gerund: 'teniendo', participle: 'tenido', futureStem: 'tendr', domain: 'grammar_words', world: 1, unlockShift: 1,
    present: { 'yo': 'tengo', 'tú': 'tienes', 'él/ella/ud.': 'tiene', 'nosotros': 'tenemos', 'vosotros': 'tenéis', 'ellos/ellas/uds.': 'tienen' },
    preterite: { 'yo': 'tuve', 'tú': 'tuviste', 'él/ella/ud.': 'tuvo', 'nosotros': 'tuvimos', 'vosotros': 'tuvisteis', 'ellos/ellas/uds.': 'tuvieron' },
    imperfect: { 'yo': 'tenía', 'tú': 'tenías', 'él/ella/ud.': 'tenía', 'nosotros': 'teníamos', 'vosotros': 'teníais', 'ellos/ellas/uds.': 'tenían' },
    sampleObjects: [
      { es: 'una maleta grande', en: 'a large suitcase', dop: 'la' },
      { es: 'el billete', en: 'the ticket', dop: 'lo' },
    ],
  },
  {
    id: 'v26', infinitive: 'hacer', englishInf: 'make / do', englishGerund: 'making', englishPast: 'made',
    type: 'irregular', gerund: 'haciendo', participle: 'hecho', isIrregularParticiple: true, futureStem: 'har', domain: 'grammar_words', world: 4, unlockShift: 32,
    present: { 'yo': 'hago', 'tú': 'haces', 'él/ella/ud.': 'hace', 'nosotros': 'hacemos', 'vosotros': 'hacéis', 'ellos/ellas/uds.': 'hacen' },
    preterite: { 'yo': 'hice', 'tú': 'hiciste', 'él/ella/ud.': 'hizo', 'nosotros': 'hicimos', 'vosotros': 'hicisteis', 'ellos/ellas/uds.': 'hicieron' },
    imperfect: { 'yo': 'hacía', 'tú': 'hacías', 'él/ella/ud.': 'hacía', 'nosotros': 'hacíamos', 'vosotros': 'hacíais', 'ellos/ellas/uds.': 'hacían' },
    sampleObjects: [
      { es: 'la maleta', en: 'the suitcase', dop: 'la' },
      { es: 'un viaje', en: 'a trip', dop: 'lo' },
    ],
  },
  {
    id: 'v27', infinitive: 'poner', englishInf: 'put / set', englishGerund: 'putting', englishPast: 'put',
    type: 'irregular', gerund: 'poniendo', participle: 'puesto', isIrregularParticiple: true, futureStem: 'pondr', domain: 'home', world: 4, unlockShift: 32,
    present: { 'yo': 'pongo', 'tú': 'pones', 'él/ella/ud.': 'pone', 'nosotros': 'ponemos', 'vosotros': 'ponéis', 'ellos/ellas/uds.': 'ponen' },
    preterite: { 'yo': 'puse', 'tú': 'pusiste', 'él/ella/ud.': 'puso', 'nosotros': 'pusimos', 'vosotros': 'pusisteis', 'ellos/ellas/uds.': 'pusieron' },
    imperfect: { 'yo': 'ponía', 'tú': 'ponías', 'él/ella/ud.': 'ponía', 'nosotros': 'poníamos', 'vosotros': 'poníais', 'ellos/ellas/uds.': 'ponían' },
    sampleObjects: [
      { es: 'la mesa', en: 'the table', dop: 'la' },
      { es: 'los platos', en: 'the plates', dop: 'los' },
    ],
  },
  {
    id: 'v28', infinitive: 'salir', englishInf: 'leave / go out', englishGerund: 'leaving', englishPast: 'left',
    type: 'irregular', gerund: 'saliendo', participle: 'salido', futureStem: 'saldr', domain: 'travel', world: 4, unlockShift: 32,
    present: { 'yo': 'salgo', 'tú': 'sales', 'él/ella/ud.': 'sale', 'nosotros': 'salimos', 'vosotros': 'salís', 'ellos/ellas/uds.': 'salen' },
    preterite: { 'yo': 'salí', 'tú': 'saliste', 'él/ella/ud.': 'salió', 'nosotros': 'salimos', 'vosotros': 'salisteis', 'ellos/ellas/uds.': 'salieron' },
    imperfect: { 'yo': 'salía', 'tú': 'salías', 'él/ella/ud.': 'salía', 'nosotros': 'salíamos', 'vosotros': 'salíais', 'ellos/ellas/uds.': 'salían' },
    sampleObjects: [
      { es: 'de casa', en: 'home', dop: 'la' },
      { es: 'con amigos', en: 'with friends', dop: 'los' },
    ],
  },
  {
    id: 'v29', infinitive: 'venir', englishInf: 'come', englishGerund: 'coming', englishPast: 'came',
    type: 'irregular', gerund: 'viniendo', participle: 'venido', futureStem: 'vendr', domain: 'travel', world: 4, unlockShift: 32,
    present: { 'yo': 'vengo', 'tú': 'vienes', 'él/ella/ud.': 'viene', 'nosotros': 'venimos', 'vosotros': 'venís', 'ellos/ellas/uds.': 'vienen' },
    preterite: { 'yo': 'vine', 'tú': 'viniste', 'él/ella/ud.': 'vino', 'nosotros': 'vinimos', 'vosotros': 'vinisteis', 'ellos/ellas/uds.': 'vinieron' },
    imperfect: { 'yo': 'venía', 'tú': 'venías', 'él/ella/ud.': 'venía', 'nosotros': 'veníamos', 'vosotros': 'veníais', 'ellos/ellas/uds.': 'venían' },
    sampleObjects: [
      { es: 'en tren', en: 'by train', dop: 'lo' },
    ],
  },
  {
    id: 'v30', infinitive: 'ir', englishInf: 'go', englishGerund: 'going', englishPast: 'went',
    type: 'irregular', gerund: 'yendo', participle: 'ido', domain: 'travel', world: 4, unlockShift: 32,
    present: { 'yo': 'voy', 'tú': 'vas', 'él/ella/ud.': 'va', 'nosotros': 'vamos', 'vosotros': 'vais', 'ellos/ellas/uds.': 'van' },
    preterite: { 'yo': 'fui', 'tú': 'fuiste', 'él/ella/ud.': 'fue', 'nosotros': 'fuimos', 'vosotros': 'fuisteis', 'ellos/ellas/uds.': 'fueron' },
    imperfect: { 'yo': 'iba', 'tú': 'ibas', 'él/ella/ud.': 'iba', 'nosotros': 'íbamos', 'vosotros': 'ibais', 'ellos/ellas/uds.': 'iban' },
    sampleObjects: [
      { es: 'al mercado', en: 'to the market', dop: 'lo' },
      { es: 'a la estación', en: 'to the station', dop: 'la' },
    ],
  },
  {
    id: 'v31', infinitive: 'decir', englishInf: 'say / tell', englishGerund: 'saying', englishPast: 'said',
    type: 'irregular', gerund: 'diciendo', participle: 'dicho', isIrregularParticiple: true, futureStem: 'dir', domain: 'greetings', world: 4, unlockShift: 32,
    present: { 'yo': 'digo', 'tú': 'dices', 'él/ella/ud.': 'dice', 'nosotros': 'decimos', 'vosotros': 'decís', 'ellos/ellas/uds.': 'dicen' },
    preterite: { 'yo': 'dije', 'tú': 'dijiste', 'él/ella/ud.': 'dijo', 'nosotros': 'dijimos', 'vosotros': 'dijisteis', 'ellos/ellas/uds.': 'dijeron' },
    imperfect: { 'yo': 'decía', 'tú': 'decías', 'él/ella/ud.': 'decía', 'nosotros': 'decíamos', 'vosotros': 'decíais', 'ellos/ellas/uds.': 'decían' },
    sampleObjects: [
      { es: 'la verdad', en: 'the truth', dop: 'la' },
    ],
  },
  {
    id: 'v32', infinitive: 'ver', englishInf: 'see', englishGerund: 'seeing', englishPast: 'saw',
    type: 'irregular', gerund: 'viendo', participle: 'visto', isIrregularParticiple: true, domain: 'hobbies', world: 4, unlockShift: 32,
    present: { 'yo': 'veo', 'tú': 'ves', 'él/ella/ud.': 've', 'nosotros': 'vemos', 'vosotros': 'veis', 'ellos/ellas/uds.': 'ven' },
    preterite: { 'yo': 'vi', 'tú': 'viste', 'él/ella/ud.': 'vio', 'nosotros': 'vimos', 'vosotros': 'visteis', 'ellos/ellas/uds.': 'vieron' },
    imperfect: { 'yo': 'veía', 'tú': 'veías', 'él/ella/ud.': 'veía', 'nosotros': 'veíamos', 'vosotros': 'veíais', 'ellos/ellas/uds.': 'veían' },
    sampleObjects: [
      { es: 'el museo', en: 'the museum', dop: 'lo' },
      { es: 'una película', en: 'a movie', dop: 'la' },
    ],
  },
];

export const SER_CONJUGATION: Record<VerbPerson, string> = {
  'yo': 'soy',
  'tú': 'eres',
  'él/ella/ud.': 'es',
  'nosotros': 'somos',
  'vosotros': 'sois',
  'ellos/ellas/uds.': 'son',
};

export const ESTAR_CONJUGATION: Record<VerbPerson, string> = {
  'yo': 'estoy',
  'tú': 'estás',
  'él/ella/ud.': 'está',
  'nosotros': 'estamos',
  'vosotros': 'estáis',
  'ellos/ellas/uds.': 'están',
};

export const HABER_PRESENT: Record<VerbPerson, string> = {
  'yo': 'he',
  'tú': 'has',
  'él/ella/ud.': 'ha',
  'nosotros': 'hemos',
  'vosotros': 'habéis',
  'ellos/ellas/uds.': 'han',
};

export const REFLEXIVE_PRONOUNS: Record<VerbPerson, string> = {
  'yo': 'me',
  'tú': 'te',
  'él/ella/ud.': 'se',
  'nosotros': 'nos',
  'vosotros': 'os',
  'ellos/ellas/uds.': 'se',
};

export const DINER_DISH_LABELS = [
  'Morning Table',
  'Window Seat',
  'Patio Corner',
  'Counter Order',
  'Café Cortado',
  'Tortilla Española',
  'Churros & Chocolate',
  'Bocadillo',
  'Tea & Pastry',
  'Lunch Special',
  'Evening Tapas',
  'Garden Bench',
];
