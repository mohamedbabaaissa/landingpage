// EDIT ME: your products and prices. Prices are in Algerian dinars (numbers only).
// price: what the customer pays. oldPrice: optional crossed-out price (only a real former price).
// While price is null the page says "Price confirmed by phone".
export const PRODUCTS = [
  {
    id: 'headset', name: 'SteelSeries Wireless Headset', short: 'Headset', image: 'img/headset.webp',
    price: null, oldPrice: null,
    description: 'An over-ear wireless gaming headset with a desktop base station and swappable batteries.',
    benefits: ['Play without a cable to your desk', 'Swap batteries instead of stopping to charge', 'Controls and status on the base station'],
    features: ['Over-ear cushions', 'Adjustable headband', 'Base station with screen and dial'],
    specs: { Type: 'Over-ear gaming headset', Connection: 'Wireless', Colour: 'Black', 'In the picture': 'Headset, base station, two batteries' }
  },
  {
    id: 'controller', name: 'Xbox Wireless Controller', short: 'Controller', image: 'img/controller.webp',
    price: null, oldPrice: null,
    description: 'The familiar Xbox layout in black, for couch or desk play.',
    benefits: ['A layout most games already support', 'No cable across the room', 'Comfortable textured grip'],
    features: ['Two thumbsticks', 'Directional pad', 'A, B, X, Y buttons, triggers and bumpers'],
    specs: { Type: 'Gamepad', Connection: 'Wireless', Colour: 'Black', Layout: 'Xbox' }
  },
  {
    id: 'keyboard', name: 'Redragon 60% Gaming Keyboard', short: 'Keyboard', image: 'img/keyboard.webp',
    price: null, oldPrice: null,
    description: 'A compact 60% keyboard with backlit keys that leaves more desk space for your mouse.',
    benefits: ['More room for wide mouse movements', 'Easy to carry to a friend’s place', 'Keys stay visible at night'],
    features: ['60% compact layout', 'RGB backlight', 'Carry strap'],
    specs: { Type: 'Gaming keyboard', Size: '60%', Lighting: 'RGB', Colour: 'Black' }
  },
  {
    id: 'mouse', name: 'Attack Shark Wireless Mouse', short: 'Mouse', image: 'img/mouse.webp',
    price: null, oldPrice: null,
    description: 'A white wireless gaming mouse that rests and charges on its own lit dock.',
    benefits: ['No cable dragging on the mat', 'Drop it on the dock between sessions', 'Matches a white setup'],
    features: ['Two side buttons', 'Charging dock', 'RGB light strip on the dock'],
    specs: { Type: 'Gaming mouse', Connection: 'Wireless', Colour: 'White', 'In the picture': 'Mouse and charging dock' }
  }
];
