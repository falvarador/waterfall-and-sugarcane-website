import type es from './es';

export default {
  title: 'El Flaco | Waterfall and sugarcane juice in Costa Rica',
  description: 'Walk the trails of our family farm, visit the waterfall and taste freshly pressed sugarcane juice in Costa Rica.',
  nav: ['Home', 'Experiences', 'Reviews', 'Directions'],
  menu: 'Menu', language: 'Change language', reserve: 'Book a visit', contact: 'Contact',
  headline: 'Taste the sweet', highlight: 'side of nature',
  intro: 'Discover a hidden waterfall, freshly pressed sugarcane juice and lush trails on our family farm.',
  book: 'Book on WhatsApp', explore: 'Explore experiences',
  message: 'Hi, I’d like to book a visit to Waterfall & Sugarcane El Flaco.',
  previous: 'Previous image', next: 'Next image', reviews: 'reviews',
  eyebrow: 'Discover El Flaco', experiences: 'Experiences on the farm',
  activities: [
    { name: 'The waterfall', alt: 'Waterfall surrounded by tropical greenery', text: 'Follow the sound of falling water to the pool and rest in the shade of the trees.' },
    { name: 'From cane to glass', alt: 'Glass of juice beside cut sugarcane stalks', text: 'Watch us crush the sugarcane and taste the juice straight from the press, with nothing added.' },
    { name: 'Guided hike', alt: 'Forest trail lined with ferns', text: 'Walk the farm trails with us and learn to identify the birds and plants of the forest.' },
  ],
  included: 'Included in your visit',
  family: 'Three generations of our family have farmed this land. Today we share our trails, hammocks and picnic tables with visiting families. You can also take home handmade products from the farm.',
  visitors: 'Over 500 families have visited us',
  quotes: [
    'The sugarcane juice was incredibly fresh and delicious, and the walk to the waterfall was magical.',
    'The sound of the waterfall is so relaxing and the sugarcane juice gives you a boost of energy.',
    'It’s the best sugarcane juice I’ve ever tasted. Watching them press it right there is a show in itself.',
  ],
  plan: 'Plan your visit', steps: [
    'Send us your preferred date and the number of people in your group.',
    'We’ll confirm availability and send you directions.',
    'When you arrive, we’ll show you around the farm and the sugarcane press.',
  ],
  call: 'Call', form: 'Send an inquiry', name: 'Full name', phone: 'Phone',
  email: 'Email (optional)', body: 'Message', send: 'Send message',
  directions: 'Open in Google Maps', top: 'Back to top',
} satisfies typeof es;
