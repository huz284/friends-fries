export function seedData() {
  const cats = [];
  const products = [];
  const settings = {
    name: 'FRIEND FRIES',
    logo: 'FRIEND FRIES',
    phone: '+92 300 1234567',
    addr: 'Main Boulevard, Lahore',
    del: 150,
    free: 1500,
    min: 500,
    cur: 'Rs.',
    fb: '#',
    ig: '#',
    tt: '#',
  };
  const home = {
    ann: 'FREE DELIVERY ON ORDERS ABOVE Rs. 1500',
    ht: 'GOOD FOOD. GOOD MOOD.',
    hs: 'Your cravings deserve something special.',
    hi: '',
    hb: 'ORDER NOW',
    banners: [],
    desc: 'Bold flavour, fast service and food made fresh for every order.',
    hours: 'Mon–Sun: 11:00 AM – 1:00 AM',
    about: 'Friend Fries started with one idea: great food should feel like hanging out with your best friends. We cook fresh, serve fast and keep every bite full of flavour.',
  };
  return { cats, products, settings, home };
}
