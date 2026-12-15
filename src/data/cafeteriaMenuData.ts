import chocBiscuitsImg from '../assets/images/choc_biscuits_1794862332086.jpg';
import plainBiscuitsImg from '../assets/images/plain_biscuits_1794862333033.jpg';
import chipsyPacksImg from '../assets/images/chipsy_packs_1794862332432.jpg';
import savoryCrepeImg from '../assets/images/savory_crepe_1794862333220.jpg';
import cheeseSandwichImg from '../assets/images/cheese_sandwich_1794862333634.jpg';
import frenchFriesImg from '../assets/images/french_fries_1794862334360.jpg';
import icedLatteImg from '../assets/images/iced_latte_1794862334543.jpg';
import icedMochaImg from '../assets/images/iced_mocha_1794862334171.jpg';
import icedMatchaImg from '../assets/images/iced_matcha_1794862335477.jpg';
import twistSodaImg from '../assets/images/twist_soda_1794862334562.jpg';
import redbullCanImg from '../assets/images/redbull_can_1794862335103.jpg';
import assortedJuiceImg from '../assets/images/assorted_juice_1794862335863.jpg';
import mineralWaterImg from '../assets/images/mineral_water_1794862335819.jpg';

export type CafeteriaCategory = 'All' | 'Hot Meals' | 'Sandwiches' | 'Snacks' | 'Beverages';

export interface CafeteriaMenuItem {
  id: string;
  name: string;
  price: number;
  calories: number;
  category: Exclude<CafeteriaCategory, 'All'>;
  image: string;
  variants?: string[];
}

export const CAFETERIA_CATEGORIES: CafeteriaCategory[] = [
  'All',
  'Hot Meals',
  'Sandwiches',
  'Snacks',
  'Beverages',
];

export const CAFETERIA_MENU: CafeteriaMenuItem[] = [
  {
    id: 'caf-1',
    name: 'Crispy Chicken Crepe',
    price: 95,
    calories: 490,
    category: 'Hot Meals',
    image: savoryCrepeImg,
  },
  {
    id: 'caf-2',
    name: 'French Fries Packet',
    price: 40,
    calories: 310,
    category: 'Hot Meals',
    image: frenchFriesImg,
  },
  {
    id: 'caf-3',
    name: 'Cheese Sandwich',
    price: 45,
    calories: 340,
    category: 'Sandwiches',
    image: cheeseSandwichImg,
    variants: ['Cheddar', 'Roumy', 'Kiri', 'White'],
  },
  {
    id: 'caf-4',
    name: 'Chocolate Biscuits',
    price: 25,
    calories: 210,
    category: 'Snacks',
    image: chocBiscuitsImg,
  },
  {
    id: 'caf-5',
    name: 'Classic Plain Biscuits',
    price: 15,
    calories: 160,
    category: 'Snacks',
    image: plainBiscuitsImg,
  },
  {
    id: 'caf-6',
    name: 'Chipsy',
    price: 15,
    calories: 240,
    category: 'Snacks',
    image: chipsyPacksImg,
    variants: ['Salted', 'Cheese', 'Kebab', 'Salt & Vinegar', 'Chili Lime'],
  },
  {
    id: 'caf-7',
    name: 'Iced Latte',
    price: 75,
    calories: 150,
    category: 'Beverages',
    image: icedLatteImg,
  },
  {
    id: 'caf-8',
    name: 'Iced Mocha',
    price: 85,
    calories: 230,
    category: 'Beverages',
    image: icedMochaImg,
  },
  {
    id: 'caf-9',
    name: 'Iced Matcha',
    price: 95,
    calories: 170,
    category: 'Beverages',
    image: icedMatchaImg,
    variants: ['Classic', 'Vanilla', 'Strawberry'],
  },
  {
    id: 'caf-10',
    name: 'Twist Sparkling Drink',
    price: 25,
    calories: 120,
    category: 'Beverages',
    image: twistSodaImg,
    variants: ['Lemon-Mint', 'Berry Mint'],
  },
  {
    id: 'caf-11',
    name: 'Red Bull Energy Drink',
    price: 55,
    calories: 110,
    category: 'Beverages',
    image: redbullCanImg,
  },
  {
    id: 'caf-12',
    name: 'Chilled Juice',
    price: 35,
    calories: 140,
    category: 'Beverages',
    image: assortedJuiceImg,
    variants: ['Mango', 'Guava', 'Orange', 'Apple'],
  },
  {
    id: 'caf-13',
    name: 'Mineral Water',
    price: 10,
    calories: 0,
    category: 'Beverages',
    image: mineralWaterImg,
  },
];
