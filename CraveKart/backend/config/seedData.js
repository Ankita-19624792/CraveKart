const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Cafe = require('../models/Cafe');
const Order = require('../models/Order');
const Review = require('../models/Review');
const HybeTransaction = require('../models/HybeTransaction');
const ResaleListing = require('../models/ResaleListing');
const CommunityMessage = require('../models/CommunityMessage');

function inferMoodAndFlavourTags(item, cafe) {
  // Only the dish's OWN text is used. The cafe's cuisine list must not be included: a cafe listed as
  // "Chai & Coffee" would otherwise tag every dish it sells (burgers, maggi...) as sweet.
  const txt = `${item.name || ''} ${item.category || ''} ${item.description || ''}`.toLowerCase();
  const flavours = [];
  if (/\b(spicy|peri|chilli|tikka|dum|podi|schezwan|masala|tandoori|nashville)\b/.test(txt)) {
    flavours.push('spicy');
  }
  if (/\b(gulab|jamun|chocolate|brownie|shake|sweet(?!\s*corn)|ice cream|dessert|coffee|chai)\b/.test(txt)) {
    flavours.push('sweet');
  }
  if (/\b(pizza|burger|sandwich|fries|cheese|continental)\b/.test(txt)) {
    flavours.push('continental');
  }
  if (flavours.length === 0 || /\b(biryani|dosa|idli|thali|paratha|roll|momo|noodle|maggi)\b/.test(txt)) {
    flavours.push('savoury');
  }
  const moods = [];
  if (flavours.includes('spicy')) moods.push('stressed', 'excited', 'bored');
  if (flavours.includes('sweet')) moods.push('happy', 'sad', 'tired');
  if (flavours.includes('continental')) moods.push('happy', 'excited', 'bored');
  if (flavours.includes('savoury')) moods.push('sad', 'tired', 'happy', 'stressed');
  if (/\b(coffee|chai|maggi)\b/.test(txt)) moods.push('tired', 'stressed');
  if (/\b(biryani|pizza|thali)\b/.test(txt)) moods.push('happy', 'excited');
  return {
    flavourTags: [...new Set(flavours)],
    moodTags: [...new Set([...moods, ...flavours])],
  };
}

const SEED_CAFES = [
  {
    slugId: 'cafe-1',
    name: 'Biryani Blues Canteen',
    cuisines: ['Biryani', 'North Indian', 'Kebabs'],
    rating: 4.5,
    ratingCount: '1.2K+',
    deliveryTime: 18,
    distance: '0.3 km',
    pureVeg: false,
    offerText: '40% OFF UPTO ₹80',
    fssai: '11524009001421',
    college: 'MNNIT Allahabad',
    location: 'Dewsis Cafe, MNNIT',
    address: 'Dewsis Cafe, MNNIT Campus',
    phone: '9820011223',
    isOnline: true,
    tags: ['top-pick', 'popular', 'trending'],
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-101',
        name: 'Hyderabadi Chicken Dum Biryani',
        category: 'Biryanis',
        price: 169,
        rating: 4.6,
        ratingCount: 342,
        isVeg: false,
        isBestseller: true,
        inStock: true,
        availableQty: 25,
        description: 'Slow-cooked aromatic basmati rice layered with spiced chicken and saffron, served with raita.',
        image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=400&q=80',
        variants: [
          { id: 'v-reg', name: 'Regular (350g)', price: 169 },
          { id: 'v-jumbo', name: 'Jumbo Hostel Pack (600g)', price: 249 },
        ],
        addons: [
          { id: 'a-egg', name: 'Extra Boiled Egg', price: 20 },
          { id: 'a-salan', name: 'Double Mirchi Ka Salan', price: 25 },
          { id: 'a-raita', name: 'Extra Boondi Raita', price: 20 },
        ],
      },
      {
        id: 'item-102',
        name: 'Subz Paneer Dum Biryani',
        category: 'Biryanis',
        price: 145,
        rating: 4.4,
        ratingCount: 188,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 18,
        description: 'Char-grilled malai paneer cubes cooked with fragrant basmati rice and whole spices.',
        image: 'https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=400&q=80',
        variants: [
          { id: 'v-reg', name: 'Regular (350g)', price: 145 },
          { id: 'v-jumbo', name: 'Jumbo Pack (600g)', price: 215 },
        ],
        addons: [
          { id: 'a-paneer', name: 'Extra Paneer Cubes', price: 40 },
          { id: 'a-raita', name: 'Extra Boondi Raita', price: 20 },
        ],
      },
      {
        id: 'item-103',
        name: 'Crispy Chicken Tikka Roll',
        category: 'Rolls & Sides',
        price: 119,
        rating: 4.3,
        ratingCount: 120,
        isVeg: false,
        isBestseller: false,
        inStock: true,
        availableQty: 15,
        description: 'Flaky paratha wrapped with smoky chicken tikka, mint chutney and pickled onions.',
        image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [
          { id: 'a-cheese', name: 'Add Melted Cheese', price: 25 },
          { id: 'a-egg-wrap', name: 'Single Egg Coating', price: 20 },
        ],
      },
      {
        id: 'item-104',
        name: 'Shahi Gulab Jamun (2 Pcs)',
        category: 'Desserts',
        price: 55,
        rating: 4.7,
        ratingCount: 95,
        isVeg: true,
        isBestseller: false,
        inStock: true,
        availableQty: 30,
        description: 'Warm khoya dumplings soaked in cardamom rose syrup.',
        image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [],
      },
    ],
  },
  {
    slugId: 'cafe-2',
    name: 'Nescafe Campus Hub',
    cuisines: ['Chai & Coffee', 'Burgers', 'Maggi & Snacks'],
    rating: 4.4,
    ratingCount: 950,
    deliveryTime: 12,
    distance: '0.2 km',
    pureVeg: true,
    offerText: '20% OFF UPTO ₹50',
    fssai: '11524009002819',
    college: 'MNNIT Allahabad',
    location: 'Cafe-96',
    isOnline: true,
    tags: ['top-pick', 'popular', 'budget'],
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-201',
        name: 'Classic Iced Cold Coffee',
        category: 'Beverages',
        price: 79,
        rating: 4.7,
        ratingCount: 410,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 40,
        description: 'Rich whipped espresso blended with chilled milk and cocoa dust.',
        image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80',
        variants: [
          { id: 'v-med', name: 'Regular (300ml)', price: 79 },
          { id: 'v-lrg', name: 'Tall Flask (450ml)', price: 109 },
        ],
        addons: [
          { id: 'a-icecream', name: 'Vanilla Ice Cream Scoop', price: 25 },
          { id: 'a-shot', name: 'Extra Espresso Shot', price: 20 },
        ],
      },
      {
        id: 'item-202',
        name: 'Peri-Peri Cheese Masala Maggi',
        category: 'Quick Bites',
        price: 75,
        rating: 4.5,
        ratingCount: 280,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 35,
        description: 'Campus favourite masala noodles tossed with peri-peri spice, sweet corn and melted cheddar.',
        image: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [
          { id: 'a-cheese', name: 'Double Cheese Slice', price: 20 },
          { id: 'a-butter', name: 'Amul Butter Tadka', price: 15 },
        ],
      },
      {
        id: 'item-203',
        name: 'Crispy Aloo Tikki Cheese Burger',
        category: 'Burgers',
        price: 89,
        rating: 4.3,
        ratingCount: 150,
        isVeg: true,
        isBestseller: false,
        inStock: true,
        availableQty: 20,
        description: 'Toasted brioche bun with spiced potato patty, lettuce, chipotle mayo and cheese.',
        image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [
          { id: 'a-fries', name: 'Add Salted Fries', price: 45 },
          { id: 'a-patty', name: 'Double Patty', price: 35 },
        ],
      },
    ],
  },
  {
    slugId: 'cafe-3',
    name: 'Wok & Momo Corner',
    cuisines: ['Momos', 'Indo-Chinese', 'Noodles'],
    rating: 4.3,
    ratingCount: 640,
    deliveryTime: 16,
    distance: '0.4 km',
    pureVeg: false,
    offerText: 'FLAT ₹30 OFF ABOVE ₹149',
    fssai: '11524009003912',
    college: 'MNNIT Allahabad',
    location: "Auntie's Kitchen",
    isOnline: true,
    tags: ['trending', 'budget'],
    image: 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-301',
        name: 'Tandoori Kurkure Veg Momos (8 Pcs)',
        category: 'Momos',
        price: 119,
        rating: 4.6,
        ratingCount: 230,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 22,
        description: 'Crunchy golden fried momos tossed in creamy tandoori sauce, served with fiery red chutney.',
        image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=400&q=80',
        variants: [
          { id: 'v-6', name: 'Half (6 Pcs)', price: 89 },
          { id: 'v-8', name: 'Full (8 Pcs)', price: 119 },
        ],
        addons: [{ id: 'a-dip', name: 'Extra Schezwan & Mayo Dip', price: 15 }],
      },
      {
        id: 'item-302',
        name: 'Steamed Chicken Juicy Momos (8 Pcs)',
        category: 'Momos',
        price: 129,
        rating: 4.5,
        ratingCount: 195,
        isVeg: false,
        isBestseller: true,
        inStock: true,
        availableQty: 18,
        description: 'Soft handmade dumplings stuffed with juicy minced chicken, ginger and spring onions.',
        image: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-soup', name: 'Hot Clear Broth Cup', price: 25 }],
      },
      {
        id: 'item-303',
        name: 'Street Style Hakka Noodles',
        category: 'Noodles & Bowls',
        price: 115,
        rating: 4.2,
        ratingCount: 110,
        isVeg: true,
        isBestseller: false,
        inStock: true,
        availableQty: 15,
        description: 'Wok-tossed noodles with crisp bell peppers, cabbage, soy and chilli garlic.',
        image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-manchurian', name: 'Add 4 Manchurian Balls', price: 45 }],
      },
    ],
  },
  {
    slugId: 'cafe-4',
    name: 'South Spice Express',
    cuisines: ['South Indian', 'Dosa & Idli', 'Filter Coffee'],
    rating: 4.6,
    ratingCount: 810,
    deliveryTime: 14,
    distance: '0.25 km',
    pureVeg: true,
    offerText: 'FREE DELIVERY ABOVE ₹99',
    fssai: '11524009004501',
    college: 'MNNIT Allahabad',
    location: 'Yamuna Canteen',
    isOnline: true,
    tags: ['top-pick', 'budget', 'popular'],
    image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-401',
        name: 'Ghee Podi Masala Dosa',
        category: 'Dosa',
        price: 95,
        rating: 4.7,
        ratingCount: 312,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 30,
        description: 'Crisp golden crepe roasted in pure ghee with spicy gunpowder podi, potato masala and 2 chutneys.',
        image: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [
          { id: 'a-cheese', name: 'Add Cheese', price: 25 },
          { id: 'a-vada', name: 'Add 1 Medu Vada', price: 25 },
        ],
      },
      {
        id: 'item-402',
        name: 'Steaming Idli Vada Combo',
        category: 'Idli & Vada',
        price: 70,
        rating: 4.5,
        ratingCount: 215,
        isVeg: true,
        isBestseller: false,
        inStock: true,
        availableQty: 35,
        description: 'Two fluffy rice cakes and one crispy medu vada served with hot drumstick sambar.',
        image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-ghee', name: 'Ghee & Podi Topping', price: 15 }],
      },
    ],
  },
  {
    slugId: 'cafe-5',
    name: 'The Night Owl Pizza & Burgers',
    cuisines: ['Pizza', 'Burgers', 'Shakes'],
    rating: 4.2,
    ratingCount: 520,
    deliveryTime: 24,
    distance: '0.5 km',
    pureVeg: false,
    offerText: '30% OFF UPTO ₹75',
    fssai: '11524009005118',
    college: 'MNNIT Allahabad',
    location: 'Sports Complex Lane',
    isOnline: true,
    tags: ['trending'],
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-501',
        name: 'Double Loaded Farmhouse Pizza',
        category: 'Pizzas',
        price: 199,
        rating: 4.4,
        ratingCount: 165,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 14,
        description: 'Hand-tossed 9-inch crust topped with mozzarella, jalapenos, bell peppers and olives.',
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80',
        variants: [
          { id: 'v-reg', name: 'Medium 9-inch', price: 199 },
          { id: 'v-lrg', name: 'Large 12-inch', price: 299 },
        ],
        addons: [
          { id: 'a-burst', name: 'Cheese Burst Crust', price: 55 },
          { id: 'a-dip', name: 'Garlic Herb Dip', price: 20 },
        ],
      },
      {
        id: 'item-502',
        name: 'Nashville Crispy Chicken Burger',
        category: 'Burgers',
        price: 149,
        rating: 4.3,
        ratingCount: 132,
        isVeg: false,
        isBestseller: true,
        inStock: true,
        availableQty: 16,
        description: 'Buttermilk fried chicken thigh glazed with spicy honey-chilli butter and crunchy slaw.',
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [
          { id: 'a-fries', name: 'Peri-Peri Fries Combo', price: 55 },
          { id: 'a-cheese', name: 'Double Cheddar', price: 25 },
        ],
      },
    ],
  },
  {
    slugId: 'cafe-6',
    name: 'Chai Sutta & Rolls',
    cuisines: ['Rolls', 'Chai & Coffee', 'Parathas'],
    rating: 4.1,
    ratingCount: 410,
    deliveryTime: 15,
    distance: '0.35 km',
    pureVeg: false,
    offerText: 'ITEMS AT ₹59',
    fssai: '11524009006332',
    college: 'MNNIT Allahabad',
    location: 'KNGH',
    isOnline: true,
    tags: ['budget', 'popular'],
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-601',
        name: 'Double Egg Bhurji Kathi Roll',
        category: 'Rolls',
        price: 85,
        rating: 4.4,
        ratingCount: 180,
        isVeg: false,
        isBestseller: true,
        inStock: true,
        availableQty: 25,
        description: 'Hot tawa paratha rolled with spiced scrambled eggs, crunchy onions and green chilli sauce.',
        image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-paneer', name: 'Add Paneer Bhurji', price: 30 }],
      },
      {
        id: 'item-602',
        name: 'Adrak Elaichi Kulhad Chai (250ml)',
        category: 'Chai',
        price: 35,
        rating: 4.8,
        ratingCount: 390,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 50,
        description: 'Slow-brewed Assam tea infused with crushed ginger and green cardamom in a clay flask.',
        image: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-bun', name: 'Add Bun Maska', price: 25 }],
      },
    ],
  },
  {
    slugId: 'cafe-7',
    name: 'Campus Bakehouse & Shakes',
    cuisines: ['Desserts', 'Shakes', 'Sandwiches'],
    rating: 4.5,
    ratingCount: 340,
    deliveryTime: 19,
    distance: '0.45 km',
    pureVeg: true,
    offerText: '25% OFF UPTO ₹60',
    fssai: '11524009007745',
    college: 'MNNIT Allahabad',
    location: 'Library Courtyard',
    isOnline: true,
    tags: ['top-pick'],
    image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-701',
        name: 'Belgian Chocolate Brownie Shake',
        category: 'Shakes',
        price: 129,
        rating: 4.6,
        ratingCount: 140,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 20,
        description: 'Thick chocolate milkshake blended with fudgy walnut brownie chunks.',
        image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-whip', name: 'Extra Choco Chips & Cream', price: 20 }],
      },
      {
        id: 'item-702',
        name: 'Bombay Grilled Cheese Sandwich',
        category: 'Sandwiches',
        price: 95,
        rating: 4.4,
        ratingCount: 112,
        isVeg: true,
        isBestseller: false,
        inStock: true,
        availableQty: 18,
        description: 'Three-layer toasted sandwich with mint chutney, spiced potato, veggies and amul cheese.',
        image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [{ id: 'a-corn', name: 'Sweet Corn & Jalapenos', price: 20 }],
      },
    ],
  },
  {
    slugId: 'cafe-8',
    name: 'Punjabi Dhaba Point',
    cuisines: ['North Indian', 'Thalis', 'Parathas'],
    rating: 4.0,
    ratingCount: 470,
    deliveryTime: 22,
    distance: '0.6 km',
    pureVeg: true,
    offerText: '₹40 OFF ABOVE ₹179',
    fssai: '11524009008901',
    college: 'MNNIT Allahabad',
    location: 'Campus Gate 1',
    isOnline: true,
    tags: ['popular', 'budget'],
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    menu: [
      {
        id: 'item-801',
        name: 'Student Special Paneer Thali',
        category: 'Thalis',
        price: 149,
        rating: 4.3,
        ratingCount: 210,
        isVeg: true,
        isBestseller: true,
        inStock: true,
        availableQty: 25,
        description: 'Paneer Butter Masala, Dal Tadka, Jeera Rice, 3 Butter Rotis, Salad and Pickle.',
        image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [
          { id: 'a-lassi', name: 'Add Sweet Lassi', price: 35 },
          { id: 'a-roti', name: 'Extra 2 Butter Rotis', price: 24 },
        ],
      },
      {
        id: 'item-802',
        name: 'Aloo Pyaz Tandoori Paratha Meal',
        category: 'Parathas',
        price: 99,
        rating: 4.2,
        ratingCount: 145,
        isVeg: true,
        isBestseller: false,
        inStock: true,
        availableQty: 30,
        description: '2 stuffed tandoori parathas served with white butter, curd and mixed pickle.',
        image: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=400&q=80',
        variants: [],
        addons: [],
      },
    ],
  },
];

async function seedDatabaseIfEmpty() {
  // Demo accounts, orders, reviews and resale listings are created only in development
  // (or when SEED_DEMO_DATA=true). Fail-closed when NODE_ENV is unset/production.
  const seedDemo = process.env.NODE_ENV === 'development' || process.env.SEED_DEMO_DATA === 'true';
  const passwordHash = await bcrypt.hash(process.env.DEMO_USER_PASSWORD || 'Pass@1234', 10);

  // 1. Ensure demo users exist for all 4 roles
  const demoUsersSpec = [
    {
      email: 'aarav.sharma@iitcampus.ac.in',
      name: 'Aarav Sharma',
      role: 'student',
      phone: '9876543210',
      college: 'IIT Campus North',
      hostel: 'Aryabhatta Hostel',
    },
    {
      email: 'admin@cravekart.campus.in',
      name: 'Dr. R. K. Verma',
      role: 'admin',
      phone: '9900112233',
      college: 'IIT Campus North',
      designation: 'Campus Operations Head',
    },
    {
      email: 'biryaniblues@iitcampus.ac.in',
      name: 'Vikram Malhotra',
      role: 'cafe_owner',
      phone: '9820011223',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-1',
    },
    {
      email: 'nescafe@iitcampus.ac.in',
      name: 'Nescafe Campus Hub Manager',
      role: 'cafe_owner',
      phone: '9820011224',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-2',
    },
    {
      email: 'wokmomo@iitcampus.ac.in',
      name: 'Wok & Momo Owner',
      role: 'cafe_owner',
      phone: '9820011225',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-3',
    },
    {
      email: 'southspice@iitcampus.ac.in',
      name: 'South Spice Owner',
      role: 'cafe_owner',
      phone: '9820011226',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-4',
    },
    {
      email: 'nightowl@iitcampus.ac.in',
      name: 'The Night Owl Owner',
      role: 'cafe_owner',
      phone: '9820011227',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-5',
    },
    {
      email: 'chaisutta@iitcampus.ac.in',
      name: 'Chai Sutta & Rolls Owner',
      role: 'cafe_owner',
      phone: '9820011228',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-6',
    },
    {
      email: 'bakehouse@iitcampus.ac.in',
      name: 'Campus Bakehouse Owner',
      role: 'cafe_owner',
      phone: '9820011229',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-7',
    },
    {
      email: 'punjabidhaba@iitcampus.ac.in',
      name: 'Punjabi Dhaba Owner',
      role: 'cafe_owner',
      phone: '9820011230',
      college: 'IIT Campus North',
      cafeSlugId: 'cafe-8',
    },
    {
      email: 'kabir.vol@iitcampus.ac.in',
      name: 'Kabir Patel',
      role: 'volunteer',
      phone: '9811223344',
      college: 'IIT Campus North',
      hostel: 'Ramanujan Block',
      vehicle: 'Campus Cycle',
      isOnline: true,
      rating: 4.9,
      deliveriesToday: 4,
      totalDeliveries: 68,
    },
    {
      email: 'ankita.vol@iitcampus.ac.in',
      name: 'Ankita Sahu',
      role: 'volunteer',
      phone: '9811223355',
      college: 'IIT Campus North',
      hostel: 'DJGH',
      vehicle: 'Electric Scooter',
      isOnline: true,
      rating: 4.9,
      deliveriesToday: 6,
      totalDeliveries: 92,
    },
    {
      email: 'rishabh.vol@iitcampus.ac.in',
      name: 'Rishabh Tiwari',
      role: 'volunteer',
      phone: '9811223366',
      college: 'IIT Campus North',
      hostel: 'Aryabhatta Hostel',
      vehicle: 'Campus Cycle',
      isOnline: true,
      rating: 4.8,
      deliveriesToday: 3,
      totalDeliveries: 54,
    },
    {
      email: 'sneha.vol@iitcampus.ac.in',
      name: 'Sneha Kulkarni',
      role: 'volunteer',
      phone: '9811223377',
      college: 'IIT Campus North',
      hostel: 'Gargi Hostel',
      vehicle: 'Walking Express',
      isOnline: true,
      rating: 4.7,
      deliveriesToday: 2,
      totalDeliveries: 39,
    },
    {
      email: 'arjun.vol@iitcampus.ac.in',
      name: 'Arjun Nair',
      role: 'volunteer',
      phone: '9811223388',
      college: 'IIT Campus North',
      hostel: 'IH-B',
      vehicle: 'Electric Scooter',
      isOnline: false,
      rating: 4.8,
      deliveriesToday: 1,
      totalDeliveries: 45,
    },
  ];

  const userByEmail = {};
  for (const spec of seedDemo ? demoUsersSpec : []) {
    let existing = await User.findOne({ email: spec.email });
    if (!existing) {
      existing = await User.create({ ...spec, password: passwordHash });
    }
    userByEmail[spec.email] = existing;
  }

  // 2. Ensure cafes exist (backfill owner accounts and moodTags/flavourTags for Discover)
  const ownerBySlug = {};
  for (const user of Object.values(userByEmail)) {
    if (user.role === 'cafe_owner' && user.cafeSlugId) {
      ownerBySlug[user.cafeSlugId] = user;
    }
  }

  for (const c of SEED_CAFES) {
    const taggedMenu = (c.menu || []).map((m) => ({
      ...m,
      ...inferMoodAndFlavourTags(m, c),
    }));
    const ownerUser = ownerBySlug[c.slugId];
    const exists = await Cafe.findOne({ slugId: c.slugId });
    if (!exists) {
      const payload = { ...c, menu: taggedMenu };
      if (ownerUser) {
        const ownerHasCafe = await Cafe.findOne({ owner: ownerUser._id });
        if (!ownerHasCafe) payload.owner = ownerUser._id;
      }
      await Cafe.create(payload);
    } else {
      // Re-tag seeded dishes on every start so corrected tagging rules reach existing databases.
      // Dishes that are not part of this seed and already have tags (e.g. from the MNNIT CSV) are left alone.
      const seedIds = new Set((c.menu || []).map((x) => x.id));
      let menuChanged = false;
      let ownerChanged = false;
      exists.menu = (exists.menu || []).map((m) => {
        const obj = m.toObject ? m.toObject() : m;
        const hasTags = obj.moodTags && obj.moodTags.length > 0;
        if (hasTags && !seedIds.has(obj.id)) return obj;
        const tags = inferMoodAndFlavourTags(obj, exists);
        if (
          JSON.stringify(tags.flavourTags) !== JSON.stringify(obj.flavourTags || []) ||
          JSON.stringify(tags.moodTags) !== JSON.stringify(obj.moodTags || [])
        ) {
          menuChanged = true;
        }
        return { ...obj, ...tags };
      });
      if (!exists.owner && ownerUser) {
        const ownerHasCafe = await Cafe.findOne({ owner: ownerUser._id });
        if (!ownerHasCafe) {
          exists.owner = ownerUser._id;
          ownerChanged = true;
        }
      }
      if (menuChanged) exists.markModified('menu');
      if (menuChanged || ownerChanged) {
        await exists.save();
      }
    }
  }

  // Production: create one real admin from environment variables, then stop (no fake data).
  if (!seedDemo) {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (ADMIN_EMAIL && ADMIN_PASSWORD && ADMIN_PASSWORD.length >= 12) {
      const adminExists = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
      if (!adminExists) {
        await User.create({
          name: 'CraveKart Admin',
          email: ADMIN_EMAIL.toLowerCase(),
          password: await bcrypt.hash(ADMIN_PASSWORD, 10),
          role: 'admin',
        });
        console.log('Admin account created from ADMIN_EMAIL / ADMIN_PASSWORD.');
      }
    }
    return;
  }

  // 3. Seed orders if collection is empty
  const orderCount = await Order.countDocuments();
  if (orderCount === 0) {
    const stu = userByEmail['aarav.sharma@iitcampus.ac.in'];
    const vol1 = userByEmail['kabir.vol@iitcampus.ac.in'];
    const vol2 = userByEmail['ankita.vol@iitcampus.ac.in'];
    const vol3 = userByEmail['rishabh.vol@iitcampus.ac.in'];
    const vol4 = userByEmail['sneha.vol@iitcampus.ac.in'];

    const now = Date.now();
    await Order.insertMany([
      {
        id: 'CK-948210',
        cafeId: 'cafe-1',
        cafeName: 'Biryani Blues Canteen',
        cafeLocation: 'Dewsis Cafe, MNNIT',
        studentId: stu._id.toString(),
        studentName: 'Aarav Sharma',
        studentPhone: '9876543210',
        address: { id: 'addr-ary', label: 'Hostel', hostel: 'Aryabhatta Hostel', block: 'Wing A', room: 'Room 314', landmark: 'Near Main Hostel Porch' },
        items: [{ lineId: 'item-101__v-jumbo__', itemId: 'item-101', name: 'Hyderabadi Chicken Dum Biryani', isVeg: false, variantName: 'Jumbo Hostel Pack (600g)', addonNames: ['Extra Boondi Raita'], unitPrice: 269, quantity: 1 }],
        bill: { itemTotal: 269, deliveryFee: 0, platformFee: 5, taxes: 13, discount: 40, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 15, grandTotal: 262 },
        couponCode: 'CRAVE40',
        paymentMethod: 'UPI • PhonePe',
        cookingInstructions: 'Extra spicy salan on the side',
        deliveryInstructions: 'Call on arrival at Aryabhatta gate',
        status: 'on_the_way',
        prepMinutes: 18,
        deliveryOtp: '3749',
        volunteer: { id: vol1._id.toString(), name: vol1.name, phone: vol1.phone, rating: vol1.rating, vehicle: vol1.vehicle },
        hybePointsEarned: 26,
        createdAt: new Date(now - 60000 * 14),
        updatedAt: new Date(now - 60000 * 4),
      },
      {
        id: 'CK-948204',
        cafeId: 'cafe-1',
        cafeName: 'Biryani Blues Canteen',
        cafeLocation: 'Dewsis Cafe, MNNIT',
        studentId: stu._id.toString(),
        studentName: 'Rohan Verma',
        studentPhone: '9898112200',
        address: { id: 'addr-ram', label: 'Hostel', hostel: 'Ramanujan Block', block: 'Block C', room: 'Room 208', landmark: 'Near Badminton Court' },
        items: [{ lineId: 'item-102__v-reg__', itemId: 'item-102', name: 'Subz Paneer Dum Biryani', isVeg: true, variantName: 'Regular (350g)', addonNames: [], unitPrice: 145, quantity: 2 }],
        bill: { itemTotal: 290, deliveryFee: 0, platformFee: 5, taxes: 15, discount: 0, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 10, grandTotal: 320 },
        paymentMethod: 'UPI • GPay',
        deliveryInstructions: 'Leave at reception desk if busy',
        status: 'ready',
        prepMinutes: 15,
        deliveryOtp: '6192',
        volunteer: null,
        hybePointsEarned: 32,
        createdAt: new Date(now - 60000 * 11),
        updatedAt: new Date(now - 60000 * 2),
      },
      {
        id: 'CK-948195',
        cafeId: 'cafe-2',
        cafeName: 'Nescafe Campus Hub',
        cafeLocation: 'Cafe-96',
        studentId: stu._id.toString(),
        studentName: 'Meera Nair',
        studentPhone: '9871002299',
        address: { id: 'addr-gar', label: 'Hostel', hostel: 'Gargi Hostel', block: 'Block A', room: 'Room 112', landmark: 'Opposite Security Cabin' },
        items: [
          { lineId: 'item-201__v-lrg__', itemId: 'item-201', name: 'Classic Iced Cold Coffee', isVeg: true, variantName: 'Tall Flask (450ml)', addonNames: ['Vanilla Ice Cream Scoop'], unitPrice: 134, quantity: 1 },
          { lineId: 'item-202__reg__', itemId: 'item-202', name: 'Peri-Peri Cheese Masala Maggi', isVeg: true, variantName: '', addonNames: ['Double Cheese Slice'], unitPrice: 95, quantity: 1 },
        ],
        bill: { itemTotal: 229, deliveryFee: 20, platformFee: 5, taxes: 11, discount: 45, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 15, grandTotal: 235 },
        couponCode: 'CRAVE40',
        paymentMethod: 'CraveKart Wallet',
        cookingInstructions: 'Less ice in cold coffee',
        deliveryInstructions: 'Ring bell at Block A porch',
        status: 'accepted',
        prepMinutes: 12,
        deliveryOtp: '8420',
        volunteer: null,
        hybePointsEarned: 23,
        createdAt: new Date(now - 60000 * 8),
        updatedAt: new Date(now - 60000 * 3),
      },
      {
        id: 'CK-948188',
        cafeId: 'cafe-1',
        cafeName: 'Biryani Blues Canteen',
        cafeLocation: 'Dewsis Cafe, MNNIT',
        studentId: stu._id.toString(),
        studentName: 'Karan Mehta',
        studentPhone: '9822334455',
        address: { id: 'addr-lib', label: 'Other', hostel: 'Central Library', block: 'Reading Hall Wing', room: 'Ground Floor Porch', landmark: 'Opposite Fountain' },
        items: [{ lineId: 'item-103__reg__', itemId: 'item-103', name: 'Crispy Chicken Tikka Roll', isVeg: false, variantName: '', addonNames: ['Add Melted Cheese'], unitPrice: 144, quantity: 2 }],
        bill: { itemTotal: 288, deliveryFee: 0, platformFee: 5, taxes: 14, discount: 0, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 0, grandTotal: 307 },
        paymentMethod: 'UPI • PhonePe',
        cookingInstructions: 'Cut rolls in half',
        deliveryInstructions: 'Wait near Central Library fountain',
        status: 'placed',
        prepMinutes: 16,
        deliveryOtp: '5512',
        volunteer: null,
        hybePointsEarned: 30,
        createdAt: new Date(now - 60000 * 3),
        updatedAt: new Date(now - 60000 * 3),
      },
      {
        id: 'CK-948175',
        cafeId: 'cafe-3',
        cafeName: 'Wok & Momo Corner',
        cafeLocation: "Auntie's Kitchen",
        studentId: stu._id.toString(),
        studentName: 'Ananya Verma',
        studentPhone: '9810998877',
        address: { id: 'addr-ihb', label: 'Hostel', hostel: 'IH-B', block: 'Block B', room: 'Room 117', landmark: 'Near Main Night Canteen Gate' },
        items: [{ lineId: 'item-301__v-8__', itemId: 'item-301', name: 'Tandoori Kurkure Veg Momos (8 Pcs)', isVeg: true, variantName: 'Full (8 Pcs)', addonNames: ['Extra Schezwan & Mayo Dip'], unitPrice: 134, quantity: 1 }],
        bill: { itemTotal: 134, deliveryFee: 20, platformFee: 5, taxes: 7, discount: 0, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 10, grandTotal: 176 },
        paymentMethod: 'UPI • Paytm',
        deliveryInstructions: 'Call at IH-B Block B gate',
        status: 'picked_up',
        prepMinutes: 14,
        deliveryOtp: '7190',
        volunteer: { id: vol2._id.toString(), name: vol2.name, phone: vol2.phone, rating: vol2.rating, vehicle: vol2.vehicle },
        hybePointsEarned: 17,
        createdAt: new Date(now - 60000 * 19),
        updatedAt: new Date(now - 60000 * 5),
      },
      {
        id: 'CK-948160',
        cafeId: 'cafe-5',
        cafeName: 'The Night Owl Pizza & Burgers',
        cafeLocation: 'Sports Complex Lane',
        studentId: stu._id.toString(),
        studentName: 'Devansh Gupta',
        studentPhone: '9844556677',
        address: { id: 'addr-dj', label: 'Hostel', hostel: 'DJGH', block: 'East Wing', room: 'Room 402', landmark: 'Near Main Gate' },
        items: [{ lineId: 'item-501__v-reg__', itemId: 'item-501', name: 'Double Loaded Farmhouse Pizza', isVeg: true, variantName: 'Medium 9-inch', addonNames: ['Cheese Burst Crust'], unitPrice: 254, quantity: 1 }],
        bill: { itemTotal: 254, deliveryFee: 0, platformFee: 5, taxes: 13, discount: 50, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 20, grandTotal: 242 },
        couponCode: 'FIRSTBITE',
        paymentMethod: 'Card • HDFC',
        cookingInstructions: 'Extra oregano packets',
        deliveryInstructions: 'Drop at DJGH entrance',
        status: 'preparing',
        prepMinutes: 22,
        deliveryOtp: '9034',
        volunteer: { id: vol3._id.toString(), name: vol3.name, phone: vol3.phone, rating: vol3.rating, vehicle: vol3.vehicle },
        hybePointsEarned: 24,
        createdAt: new Date(now - 60000 * 12),
        updatedAt: new Date(now - 60000 * 6),
      },
      {
        id: 'CK-942180',
        cafeId: 'cafe-1',
        cafeName: 'Biryani Blues Canteen',
        cafeLocation: 'Dewsis Cafe, MNNIT',
        studentId: stu._id.toString(),
        studentName: 'Mishthi Jaiswal',
        studentPhone: '7780837657',
        address: { id: 'addr-ihb', label: 'Hostel', hostel: 'IH-B', block: 'Block B', room: 'Room 117', landmark: 'Near Main Night Canteen Gate' },
        items: [{ lineId: 'item-101__v-reg__', itemId: 'item-101', name: 'Hyderabadi Chicken Dum Biryani', isVeg: false, variantName: 'Regular (350g)', addonNames: ['Extra Boondi Raita'], unitPrice: 189, quantity: 1 }],
        bill: { itemTotal: 189, deliveryFee: 20, platformFee: 5, taxes: 8, discount: 40, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 10, grandTotal: 192 },
        couponCode: 'CRAVE40',
        paymentMethod: 'UPI • PhonePe',
        status: 'delivered',
        prepMinutes: 15,
        deliveryOtp: '4821',
        volunteer: { id: vol2._id.toString(), name: vol2.name, phone: vol2.phone, rating: vol2.rating, vehicle: vol2.vehicle },
        hybePointsEarned: 19,
        reviewed: true,
        createdAt: new Date(now - 86400000 * 2),
        updatedAt: new Date(now - 86400000 * 2 + 1200000),
      },
      {
        id: 'CK-941022',
        cafeId: 'cafe-1',
        cafeName: 'Biryani Blues Canteen',
        cafeLocation: 'Dewsis Cafe, MNNIT',
        studentId: stu._id.toString(),
        studentName: 'Rohan Verma',
        studentPhone: '9898112200',
        address: { id: 'addr-ihb', label: 'Hostel', hostel: 'IH-B', block: 'Block B', room: 'Room 117', landmark: '' },
        items: [{ lineId: 'item-103__reg__', itemId: 'item-103', name: 'Crispy Chicken Tikka Roll', isVeg: false, variantName: '', addonNames: [], unitPrice: 119, quantity: 2 }],
        bill: { itemTotal: 238, deliveryFee: 20, platformFee: 5, taxes: 12, discount: 0, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 15, grandTotal: 290 },
        paymentMethod: 'UPI • GPay',
        status: 'delivered',
        prepMinutes: 14,
        deliveryOtp: '2918',
        volunteer: { id: vol1._id.toString(), name: vol1.name, phone: vol1.phone, rating: vol1.rating, vehicle: vol1.vehicle },
        hybePointsEarned: 29,
        reviewed: true,
        createdAt: new Date(now - 86400000 * 3),
        updatedAt: new Date(now - 86400000 * 3 + 1000000),
      },
      {
        id: 'CK-940512',
        cafeId: 'cafe-1',
        cafeName: 'Biryani Blues Canteen',
        cafeLocation: 'Dewsis Cafe, MNNIT',
        studentId: stu._id.toString(),
        studentName: 'Meera Nair',
        studentPhone: '9871002299',
        address: { id: 'addr-lib', label: 'Other', hostel: 'Central Library', block: 'Reading Hall Wing', room: 'Ground Floor Porch', landmark: '' },
        items: [
          { lineId: 'item-102__v-jumbo__', itemId: 'item-102', name: 'Subz Paneer Dum Biryani', isVeg: true, variantName: 'Jumbo Pack (600g)', addonNames: [], unitPrice: 215, quantity: 1 },
          { lineId: 'item-104__reg__', itemId: 'item-104', name: 'Shahi Gulab Jamun (2 Pcs)', isVeg: true, variantName: '', addonNames: [], unitPrice: 55, quantity: 1 },
        ],
        bill: { itemTotal: 270, deliveryFee: 0, platformFee: 5, taxes: 13, discount: 35, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 10, grandTotal: 263 },
        couponCode: 'HYBE50',
        paymentMethod: 'CraveKart Wallet',
        status: 'delivered',
        prepMinutes: 16,
        deliveryOtp: '8172',
        volunteer: { id: vol1._id.toString(), name: vol1.name, phone: vol1.phone, rating: vol1.rating, vehicle: vol1.vehicle },
        hybePointsEarned: 26,
        reviewed: true,
        createdAt: new Date(now - 86400000 * 5),
        updatedAt: new Date(now - 86400000 * 5 + 1100000),
      },
      {
        id: 'CK-939880',
        cafeId: 'cafe-2',
        cafeName: 'Nescafe Campus Hub',
        cafeLocation: 'Cafe-96',
        studentId: stu._id.toString(),
        studentName: 'Aanshi Srivastava',
        studentPhone: '9812345678',
        address: { id: 'addr-ihb', label: 'Hostel', hostel: 'IH-B', block: 'Block B', room: 'Room 117', landmark: '' },
        items: [{ lineId: 'item-201__v-med__', itemId: 'item-201', name: 'Classic Iced Cold Coffee', isVeg: true, variantName: 'Regular (300ml)', addonNames: [], unitPrice: 79, quantity: 2 }],
        bill: { itemTotal: 158, deliveryFee: 20, platformFee: 5, taxes: 8, discount: 20, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 5, grandTotal: 176 },
        couponCode: 'HOSTELFREE',
        paymentMethod: 'UPI • PhonePe',
        status: 'delivered',
        prepMinutes: 10,
        deliveryOtp: '1294',
        volunteer: { id: vol4._id.toString(), name: vol4.name, phone: vol4.phone, rating: vol4.rating, vehicle: vol4.vehicle },
        hybePointsEarned: 17,
        reviewed: true,
        createdAt: new Date(now - 86400000 * 4),
        updatedAt: new Date(now - 86400000 * 4 + 900000),
      },
      {
        id: 'CK-939100',
        cafeId: 'cafe-4',
        cafeName: 'South Spice Express',
        cafeLocation: 'Yamuna Canteen',
        studentId: stu._id.toString(),
        studentName: 'Karan Mehta',
        studentPhone: '9822334455',
        address: { id: 'addr-fac', label: 'Home', hostel: 'Faculty Quarters', block: 'Tower C', room: 'Flat 102', landmark: '' },
        items: [{ lineId: 'item-401__reg__', itemId: 'item-401', name: 'Ghee Podi Masala Dosa', isVeg: true, variantName: '', addonNames: ['Add 1 Medu Vada'], unitPrice: 120, quantity: 2 }],
        bill: { itemTotal: 240, deliveryFee: 0, platformFee: 5, taxes: 12, discount: 0, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 10, grandTotal: 267 },
        paymentMethod: 'UPI • GPay',
        status: 'delivered',
        prepMinutes: 14,
        deliveryOtp: '6621',
        volunteer: { id: vol3._id.toString(), name: vol3.name, phone: vol3.phone, rating: vol3.rating, vehicle: vol3.vehicle },
        hybePointsEarned: 26,
        createdAt: new Date(now - 86400000 * 6),
        updatedAt: new Date(now - 86400000 * 6 + 900000),
      },
      {
        id: 'CK-938600',
        cafeId: 'cafe-6',
        cafeName: 'Chai Sutta & Rolls',
        cafeLocation: 'KNGH',
        studentId: stu._id.toString(),
        studentName: 'Ananya Verma',
        studentPhone: '9810998877',
        address: { id: 'addr-ihb', label: 'Hostel', hostel: 'IH-B', block: 'Block B', room: 'Room 117', landmark: '' },
        items: [{ lineId: 'item-601__reg__', itemId: 'item-601', name: 'Double Egg Bhurji Kathi Roll', isVeg: false, variantName: '', addonNames: [], unitPrice: 85, quantity: 2 }],
        bill: { itemTotal: 170, deliveryFee: 20, platformFee: 5, taxes: 9, discount: 0, hybePointsUsed: 0, hybeDiscount: 0, volunteerTip: 0, grandTotal: 204 },
        paymentMethod: 'Cash on Delivery',
        status: 'delivered',
        prepMinutes: 15,
        deliveryOtp: '3310',
        volunteer: { id: vol2._id.toString(), name: vol2.name, phone: vol2.phone, rating: vol2.rating, vehicle: vol2.vehicle },
        hybePointsEarned: 20,
        createdAt: new Date(now - 86400000 * 7),
        updatedAt: new Date(now - 86400000 * 7 + 850000),
      },
    ]);
  }

  // 4. Seed reviews if collection is empty
  const reviewCount = await Review.countDocuments();
  if (reviewCount === 0) {
    const now = Date.now();
    await Review.insertMany([
      {
        id: 'rev-1',
        cafeId: 'cafe-1',
        orderId: 'CK-942180',
        author: 'Mishthi Jaiswal',
        hostel: 'IH-B',
        foodRating: 5,
        deliveryRating: 5,
        text: 'Piping hot dum biryani arrived in 16 mins! Portion size is super generous for a hostel dinner.',
        photoUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
        verificationStatus: 'verified',
        helpfulCount: 14,
        createdAt: new Date(now - 86400000 * 2),
      },
      {
        id: 'rev-2',
        cafeId: 'cafe-1',
        orderId: 'CK-883901',
        author: 'Anshika Rani',
        hostel: 'DJGH',
        foodRating: 4,
        deliveryRating: 5,
        text: 'Paneer biryani had great flavour and raita was fresh. Slightly spicy though!',
        verificationStatus: 'unverified',
        helpfulCount: 5,
        createdAt: new Date(now - 86400000 * 5),
      },
      {
        id: 'rev-3',
        cafeId: 'cafe-2',
        orderId: 'CK-939880',
        author: 'Aanshi Srivastava',
        hostel: 'DJGH',
        foodRating: 5,
        deliveryRating: 4,
        text: 'Peri-peri cheese maggi + cold coffee is the ultimate exam-night combo.',
        photoUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80',
        verificationStatus: 'verified',
        helpfulCount: 19,
        createdAt: new Date(now - 86400000 * 3),
      },
      {
        id: 'rev-4',
        cafeId: 'cafe-1',
        orderId: 'CK-941022',
        author: 'Rohan Verma',
        hostel: 'Ramanujan Block',
        foodRating: 5,
        deliveryRating: 5,
        text: 'Chicken tikka roll + raita combo came super warm. Best late-night fuel on campus!',
        verificationStatus: 'unverified',
        helpfulCount: 8,
        createdAt: new Date(now - 86400000 * 1),
      },
      {
        id: 'rev-5',
        cafeId: 'cafe-1',
        orderId: 'CK-940512',
        author: 'Meera Nair',
        hostel: 'Gargi Hostel',
        foodRating: 4,
        deliveryRating: 4,
        text: 'Gulab jamun was fresh and soft. Delivery took 18 mins right to the gate.',
        verificationStatus: 'unverified',
        helpfulCount: 6,
        createdAt: new Date(now - 86400000 * 4),
      },
      {
        id: 'rev-6',
        cafeId: 'cafe-3',
        orderId: 'CK-939880',
        author: 'Siddharth K',
        hostel: 'Aryabhatta Hostel',
        foodRating: 5,
        deliveryRating: 5,
        text: 'Tandoori kurkure momos stayed crispy all the way to hostel!',
        photoUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=400&q=80',
        verificationStatus: 'verified',
        helpfulCount: 11,
        createdAt: new Date(now - 86400000 * 6),
      },
    ]);
  }

  // 5. Ensure demo student has initial Hybe Points & transactions
  const stu = userByEmail['aarav.sharma@iitcampus.ac.in'];
  if (stu) {
    const txCount = await HybeTransaction.countDocuments({ userId: stu._id });
    if (txCount === 0) {
      if (!stu.hybePoints) {
        stu.hybePoints = 85;
        stu.completedOrdersCount = stu.completedOrdersCount || 3;
        await stu.save();
      }
      const now = Date.now();
      await HybeTransaction.insertMany([
        {
          userId: stu._id,
          title: 'Welcome Campus Bonus',
          points: 60,
          type: 'earned',
          createdAt: new Date(now - 86400000 * 7),
        },
        {
          userId: stu._id,
          title: 'Verified Photo Review Bonus',
          points: 25,
          type: 'earned',
          createdAt: new Date(now - 86400000 * 3),
        },
        {
          userId: stu._id,
          title: 'Order #CK-942180 Reward',
          points: 20,
          type: 'earned',
          orderId: 'CK-942180',
          createdAt: new Date(now - 86400000 * 2),
        },
        {
          userId: stu._id,
          title: 'Redeemed on Order #CK-910034',
          points: -20,
          type: 'spent',
          orderId: 'CK-910034',
          createdAt: new Date(now - 86400000 * 1),
        },
      ]);
    }
  }

  // 6. Seed active Resale Listings if none exist
  const availableResaleCount = await ResaleListing.countDocuments({
    status: 'available',
    expiresAt: { $gt: new Date() },
  });
  if (availableResaleCount === 0 && stu) {
    const now = Date.now();
    await ResaleListing.deleteMany({ sourceOrderId: { $in: ['CK-938110', 'CK-938055'] } });
    await ResaleListing.insertMany([
      {
        sourceOrderId: 'CK-938110',
        cafeId: 'cafe-3',
        cafeName: 'Wok & Momo Corner',
        cafeLocation: "Auntie's Kitchen",
        originalStudentId: stu._id.toString(),
        basePrice: 234,
        perishabilityScore: 0.75,
        status: 'available',
        listedAt: new Date(now - 60000 * 6),
        expiresAt: new Date(now + 60000 * 35),
        items: [
          {
            itemId: 'item-301',
            name: 'Tandoori Kurkure Veg Momos (8 Pcs)',
            isVeg: true,
            quantity: 1,
            price: 119,
            unitPrice: 119,
            image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=400&q=80',
          },
          {
            itemId: 'item-303',
            name: 'Street Style Hakka Noodles',
            isVeg: true,
            quantity: 1,
            price: 115,
            unitPrice: 115,
            image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80',
          },
        ],
      },
      {
        sourceOrderId: 'CK-938055',
        cafeId: 'cafe-5',
        cafeName: 'The Night Owl Pizza & Burgers',
        cafeLocation: 'Sports Complex Lane',
        originalStudentId: stu._id.toString(),
        basePrice: 199,
        perishabilityScore: 0.6,
        status: 'available',
        listedAt: new Date(now - 60000 * 4),
        expiresAt: new Date(now + 60000 * 28),
        items: [
          {
            itemId: 'item-501',
            name: 'Double Loaded Farmhouse Pizza',
            isVeg: true,
            quantity: 1,
            price: 199,
            unitPrice: 199,
            image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80',
          },
        ],
      },
    ]);
  }

  // 7. Seed sample Community chat messages when demo seeding is active and collection is empty
  if (seedDemo && (await CommunityMessage.countDocuments()) === 0 && stu) {
    const now = Date.now();
    await CommunityMessage.insertMany([
      {
        roomId: 'iit-north-general',
        userId: stu._id,
        author: stu.name,
        hostel: stu.hostel || 'Aryabhatta Hostel',
        text: 'Heads up! Biryani Blues just dropped a fresh batch of Dum Biryani — super aromatic today.',
        createdAt: new Date(now - 60000 * 35),
      },
      {
        roomId: 'iit-north-general',
        userId: stu._id,
        author: 'Meera Nair',
        hostel: 'Gargi Hostel',
        text: 'Anyone ordering from Wok & Momo or Nescafe right now? Late-night cravings hitting hard.',
        createdAt: new Date(now - 60000 * 14),
      },
      {
        roomId: 'aryabhatta-hostel',
        userId: stu._id,
        author: 'Siddharth K',
        hostel: 'Aryabhatta Hostel',
        text: 'Check Cancelled Order Resale! Snagged a farmhouse pizza for ₹119 ten mins ago.',
        createdAt: new Date(now - 60000 * 8),
      },
      {
        roomId: 'exam-week-fuel',
        userId: stu._id,
        author: 'Rohan Verma',
        hostel: 'Ramanujan Block',
        text: 'Classic Iced Cold Coffee from Nescafe Campus Hub is keeping the all-nighter alive!',
        createdAt: new Date(now - 60000 * 5),
      },
    ]);
  }
}

module.exports = { seedDatabaseIfEmpty, inferMoodAndFlavourTags };