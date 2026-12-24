import {BannerSlide, Order, Product, StoreState} from '../types';

export const BANNERS: BannerSlide[] = [
  {
    id: 'banner_1',
    eyebrow: 'Drop 01 · Apparel',
    title: 'Heavyweight Fleece & Overshirts',
    subtitle: 'Brushed 440 gsm cotton built for sharp everyday layering.',
    ctaLabel: 'Shop Apparel',
    category: 'Apparel',
    image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg',
    theme: 'light',
  },
  {
    id: 'banner_2',
    eyebrow: 'Drop 02 · Footwear',
    title: 'Court Low Leather Sneakers',
    subtitle: 'Full-grain slate and chalk uppers on stitched cupsoles.',
    ctaLabel: 'Shop Footwear',
    category: 'Footwear',
    image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg',
    theme: 'dark',
  },
  {
    id: 'banner_3',
    eyebrow: 'Drop 03 · Carry',
    title: 'Ballistic Commuter Pack',
    subtitle: 'Weather-sealed 22L daily pack paired with slim leather carry.',
    ctaLabel: 'Shop Carry',
    category: 'Carry',
    image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg',
    theme: 'light',
  },
  {
    id: 'banner_4',
    eyebrow: 'Drop 04 · Watches',
    title: 'Field Steel 38mm',
    subtitle: 'Brushed stainless case, sapphire crystal, and woven strap.',
    ctaLabel: 'Shop Watches',
    category: 'Watches',
    image: '/src/assets/images/nnn_banner_time_1798105550909.jpg',
    theme: 'dark',
  },
  {
    id: 'banner_5',
    eyebrow: 'Drop 05 · Audio',
    title: 'Studio Wireless ANC',
    subtitle: 'Anodized aluminum hinges with 42-hour balanced playback.',
    ctaLabel: 'Shop Audio',
    category: 'Audio',
    image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg',
    theme: 'light',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'prod_hoodie',
    name: 'NNN Heavyweight Hoodie',
    category: 'Apparel',
    price: 88,
    originalPrice: 110,
    offerLabel: '20% off',
    offerEndHours: 6.5,
    stockCount: 14,
    variant: 'Charcoal · 440 gsm',
    description:
      'Relaxed drop-shoulder silhouette cut from pre-shrunk organic cotton fleece with a double-lined hood, concealed seam pockets, and reinforced rib cuffs built to hold shape season after season.',
    specs: ['100% organic combed cotton (440 gsm)', 'Double-layered hood with zero drawcord clutter', 'Pre-shrunk enzyme wash'],
    image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg',
    stockNote: '14 in stock',
    objectPosition: '70% 42%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Front studio', objectPosition: '70% 42%', scale: 1},
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Hood detail', objectPosition: '66% 24%', scale: 1.55},
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Fleece texture', objectPosition: '66% 52%', scale: 1.7},
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Rack pair', objectPosition: '76% 42%', scale: 1.15},
    ],
  },
  {
    id: 'prod_overshirt',
    name: 'Tailored Twill Overshirt',
    category: 'Apparel',
    price: 112,
    originalPrice: 140,
    offerLabel: '20% off',
    offerEndHours: 11.2,
    stockCount: 9,
    variant: 'Obsidian · Matte Cotton',
    description:
      'Clean matte twill outer layer featuring concealed horn buttons, interior welt pocket, and crisp straight hem designed to wear solo or layered over heavyweight fleece.',
    specs: ['290 gsm brushed cotton twill', 'Matte horn button closure', 'Internal chest welt pocket'],
    image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg',
    stockNote: '9 in stock',
    objectPosition: '88% 45%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Full view', objectPosition: '86% 45%', scale: 1.1},
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Collar cut', objectPosition: '84% 25%', scale: 1.65},
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Twill finish', objectPosition: '82% 48%', scale: 1.75},
      {image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg', label: 'Styled look', objectPosition: '72% 42%', scale: 1},
    ],
  },
  {
    id: 'prod_sneaker',
    name: 'Court Low Leather Sneaker',
    category: 'Footwear',
    price: 145,
    originalPrice: 175,
    offerLabel: '17% off',
    offerEndHours: 4.8,
    stockCount: 6,
    variant: 'Chalk / Slate',
    description:
      'Minimal low-profile trainer crafted with supple tumbled calf leather, breathable leather lining, waxed cotton laces, and a sidewall-stitched rubber cupsole for all-day grip.',
    specs: ['Full-grain tumbled leather upper', 'Sidewall-stitched cupsole', 'Removable cushioned cork footbed'],
    image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg',
    stockNote: '6 left',
    objectPosition: '70% 60%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg', label: 'Side profile', objectPosition: '70% 60%', scale: 1},
      {image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg', label: 'Toe box', objectPosition: '58% 64%', scale: 1.6},
      {image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg', label: 'Lace stay', objectPosition: '66% 48%', scale: 1.65},
      {image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg', label: 'Heel angle', objectPosition: '86% 58%', scale: 1.55},
    ],
  },
  {
    id: 'prod_backpack',
    name: 'Commuter 22L Backpack',
    category: 'Carry',
    price: 138,
    originalPrice: 168,
    offerLabel: '18% off',
    offerEndHours: 9.4,
    stockCount: 18,
    variant: 'Matte Black Nylon',
    description:
      'Water-resistant ballistic nylon daily pack built with a suspended 16-inch laptop sleeve, weather-sealed YKK zippers, quick-access front stash pocket, and contoured breathable back panel.',
    specs: ['1680D ballistic nylon shell', 'Fits laptops up to 16 inches', '22L volume · 0.95 kg empty'],
    image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg',
    stockNote: '18 in stock',
    objectPosition: '66% 45%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Hero angle', objectPosition: '66% 45%', scale: 1},
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Top zip', objectPosition: '64% 28%', scale: 1.55},
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Weave close-up', objectPosition: '64% 55%', scale: 1.65},
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Daily kit', objectPosition: '78% 60%', scale: 1.15},
    ],
  },
  {
    id: 'prod_cardholder',
    name: 'Slim Leather Cardholder',
    category: 'Carry',
    price: 46,
    originalPrice: 58,
    offerLabel: '21% off',
    offerEndHours: 14.0,
    stockCount: 24,
    variant: 'Onyx Grain Leather',
    description:
      'Ultra-thin everyday wallet holding up to 6 cards plus folded notes in a center slot, finished with hand-painted matte edges and discreet blind stitching.',
    specs: ['Full-grain vegetable-tanned leather', '4 quick-draw slots + center bill pocket', '98 × 72 × 5 mm slim profile'],
    image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg',
    stockNote: '24 in stock',
    objectPosition: '86% 76%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Cardholder', objectPosition: '86% 76%', scale: 1.8},
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Slot detail', objectPosition: '86% 72%', scale: 2.3},
      {image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg', label: 'Pair view', objectPosition: '74% 55%', scale: 1},
    ],
  },
  {
    id: 'prod_watch',
    name: 'Field Steel 38mm Watch',
    category: 'Watches',
    price: 225,
    originalPrice: 280,
    offerLabel: '20% off',
    offerEndHours: 3.6,
    stockCount: 4,
    variant: 'Brushed Steel / Black Dial',
    description:
      'Precision field timepiece housed in a brushed 316L stainless steel case with anti-reflective sapphire glass, luminous baton markers, and a woven ballistic charcoal strap.',
    specs: ['38mm brushed 316L steel case', 'Flat sapphire crystal · 100m water resistance', 'Japanese high-accuracy quartz movement'],
    image: '/src/assets/images/nnn_banner_time_1798105550909.jpg',
    stockNote: '4 left',
    objectPosition: '68% 50%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_time_1798105550909.jpg', label: 'Dial view', objectPosition: '68% 50%', scale: 1},
      {image: '/src/assets/images/nnn_banner_time_1798105550909.jpg', label: 'Macro dial', objectPosition: '67% 52%', scale: 1.6},
      {image: '/src/assets/images/nnn_banner_time_1798105550909.jpg', label: 'Woven strap', objectPosition: '76% 32%', scale: 1.65},
      {image: '/src/assets/images/nnn_banner_time_1798105550909.jpg', label: 'Crown profile', objectPosition: '76% 58%', scale: 1.55},
    ],
  },
  {
    id: 'prod_headphones',
    name: 'Studio Wireless Headphones',
    category: 'Audio',
    price: 198,
    originalPrice: 245,
    offerLabel: '19% off',
    offerEndHours: 7.9,
    stockCount: 11,
    variant: 'Silver / Obsidian',
    description:
      'Hybrid active noise cancellation paired with custom 40mm dynamic drivers, slow-rebound memory-foam ear cushions, anodized aluminum yokes, and 42-hour USB-C battery life.',
    specs: ['42h playback (ANC on) · USB-C fast charge', 'Custom 40mm low-distortion drivers', 'Multipoint Bluetooth 5.4 + wired 3.5mm'],
    image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg',
    stockNote: '11 in stock',
    objectPosition: '68% 55%',
    gallery: [
      {image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg', label: 'Full view', objectPosition: '68% 55%', scale: 1},
      {image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg', label: 'Ear cup', objectPosition: '63% 62%', scale: 1.55},
      {image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg', label: 'Cushion & port', objectPosition: '80% 54%', scale: 1.6},
      {image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg', label: 'Aluminum band', objectPosition: '60% 42%', scale: 1.5},
    ],
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'NNN-1048',
    trackingNumber: 'TRK-884210935',
    carrier: 'NNN Express Courier',
    placedAt: 'Dec 22, 2026',
    estimatedDelivery: 'Dec 26, 2026',
    status: 'In Transit',
    shippingAddress: 'House 14, Road 7, Banani, Dhaka 1213',
    items: [
      {
        productId: 'prod_watch',
        name: 'Field Steel 38mm Watch',
        variant: 'Brushed Steel / Black Dial',
        image: '/src/assets/images/nnn_banner_time_1798105550909.jpg',
        price: 225,
        quantity: 1,
      },
    ],
    subtotal: 225,
    discount: 0,
    shipping: 0,
    total: 225,
    paymentMethod: 'Cash on Delivery',
    timeline: [
      {
        label: 'Order placed',
        location: 'Online store',
        timestamp: 'Dec 22 · 10:15 AM',
        completed: true,
        current: false,
      },
      {
        label: 'Packed at warehouse',
        location: 'Central Hub, Dhaka',
        timestamp: 'Dec 22 · 4:40 PM',
        completed: true,
        current: false,
      },
      {
        label: 'In transit',
        location: 'Regional Sorting Center',
        timestamp: 'Dec 24 · 8:20 AM',
        completed: true,
        current: true,
      },
      {
        label: 'Out for delivery',
        location: 'Local Dispatch Hub',
        timestamp: 'Expected Dec 26',
        completed: false,
        current: false,
      },
      {
        label: 'Delivered',
        location: 'Banani, Dhaka',
        timestamp: 'Pending',
        completed: false,
        current: false,
      },
    ],
  },
  {
    id: 'NNN-1044',
    trackingNumber: 'TRK-884198204',
    carrier: 'NNN Express Courier',
    placedAt: 'Dec 23, 2026',
    estimatedDelivery: 'Dec 27, 2026',
    status: 'Processing',
    shippingAddress: 'House 14, Road 7, Banani, Dhaka 1213',
    items: [
      {
        productId: 'prod_hoodie',
        name: 'NNN Heavyweight Hoodie',
        variant: 'Charcoal · Size L',
        image: '/src/assets/images/nnn_banner_essentials_1798105549996.jpg',
        price: 88,
        quantity: 1,
      },
      {
        productId: 'prod_cardholder',
        name: 'Slim Leather Cardholder',
        variant: 'Onyx Grain Leather',
        image: '/src/assets/images/nnn_banner_carry_1798105547245.jpg',
        price: 46,
        quantity: 1,
      },
    ],
    subtotal: 134,
    discount: 0,
    shipping: 0,
    total: 134,
    paymentMethod: 'Card ending 4218',
    timeline: [
      {
        label: 'Order placed',
        location: 'Online store',
        timestamp: 'Dec 23 · 6:05 PM',
        completed: true,
        current: true,
      },
      {
        label: 'Packed at warehouse',
        location: 'Central Hub, Dhaka',
        timestamp: 'Scheduled',
        completed: false,
        current: false,
      },
      {
        label: 'In transit',
        location: 'Regional Sorting Center',
        timestamp: 'Pending',
        completed: false,
        current: false,
      },
      {
        label: 'Out for delivery',
        location: 'Local Dispatch Hub',
        timestamp: 'Pending',
        completed: false,
        current: false,
      },
      {
        label: 'Delivered',
        location: 'Banani, Dhaka',
        timestamp: 'Pending',
        completed: false,
        current: false,
      },
    ],
  },
  {
    id: 'NNN-1039',
    trackingNumber: 'TRK-884072411',
    carrier: 'NNN Express Courier',
    placedAt: 'Dec 11, 2026',
    estimatedDelivery: 'Dec 14, 2026',
    status: 'Delivered',
    shippingAddress: 'House 14, Road 7, Banani, Dhaka 1213',
    items: [
      {
        productId: 'prod_sneaker',
        name: 'Court Low Leather Sneaker',
        variant: 'Chalk / Slate · EU 42',
        image: '/src/assets/images/nnn_banner_footwear_1798105551237.jpg',
        price: 145,
        quantity: 1,
      },
    ],
    subtotal: 145,
    discount: 14.5,
    shipping: 0,
    total: 130.5,
    paymentMethod: 'Cash on Delivery',
    timeline: [
      {
        label: 'Order placed',
        location: 'Online store',
        timestamp: 'Dec 11 · 11:20 AM',
        completed: true,
        current: false,
      },
      {
        label: 'Packed at warehouse',
        location: 'Central Hub, Dhaka',
        timestamp: 'Dec 11 · 5:10 PM',
        completed: true,
        current: false,
      },
      {
        label: 'In transit',
        location: 'Regional Sorting Center',
        timestamp: 'Dec 12 · 9:45 AM',
        completed: true,
        current: false,
      },
      {
        label: 'Out for delivery',
        location: 'Local Dispatch Hub',
        timestamp: 'Dec 14 · 8:50 AM',
        completed: true,
        current: false,
      },
      {
        label: 'Delivered',
        location: 'Signed at front desk',
        timestamp: 'Dec 14 · 2:18 PM',
        completed: true,
        current: true,
      },
    ],
  },
  {
    id: 'NNN-1031',
    trackingNumber: 'TRK-883901522',
    carrier: 'NNN Express Courier',
    placedAt: 'Dec 03, 2026',
    estimatedDelivery: 'Canceled',
    status: 'Canceled',
    shippingAddress: 'House 14, Road 7, Banani, Dhaka 1213',
    items: [
      {
        productId: 'prod_headphones',
        name: 'Studio Wireless Headphones',
        variant: 'Silver / Obsidian',
        image: '/src/assets/images/nnn_banner_audio_1798105552172.jpg',
        price: 198,
        quantity: 1,
      },
    ],
    subtotal: 198,
    discount: 0,
    shipping: 0,
    total: 198,
    paymentMethod: 'Refunded to card',
    timeline: [
      {
        label: 'Order placed',
        location: 'Online store',
        timestamp: 'Dec 03 · 1:10 PM',
        completed: true,
        current: false,
      },
      {
        label: 'Canceled by customer',
        location: 'Before dispatch',
        timestamp: 'Dec 03 · 3:45 PM',
        completed: true,
        current: true,
      },
    ],
  },
];

const STORE_KEY = 'nnn_storefront_v1';

export function buildInitialStoreState(): StoreState {
  return {
    cart: [
      {
        productId: 'prod_backpack',
        quantity: 1,
        selectedOption: 'Matte Black Nylon',
      },
    ],
    orders: INITIAL_ORDERS,
    profile: {
      fullName: 'Nayeem Rahman',
      email: 'nnnofficialbd@gmail.com',
      phone: '+880 1700-000000',
      addressLine: 'House 14, Road 7, Banani',
      city: 'Dhaka',
      postalCode: '1213',
    },
  };
}

export function loadStoreState(): StoreState {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return buildInitialStoreState();
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    if (!parsed || !Array.isArray(parsed.cart) || !Array.isArray(parsed.orders) || !parsed.profile) {
      return buildInitialStoreState();
    }
    return {
      cart: parsed.cart,
      orders: parsed.orders,
      profile: parsed.profile,
    };
  } catch {
    return buildInitialStoreState();
  }
}

export function saveStoreState(state: StoreState): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors silently
  }
}

export function formatMoney(amount: number): string {
  return `$${amount.toFixed(2).replace(/\.00$/, '')}`;
}

export function getStatusColorClasses(status: Order['status']): string {
  switch (status) {
    case 'Delivered':
      return 'text-emerald-700';
    case 'In Transit':
    case 'Out for Delivery':
      return 'text-blue-700';
    case 'Packed':
    case 'Processing':
      return 'text-amber-700';
    case 'Canceled':
      return 'text-red-700';
  }
}
