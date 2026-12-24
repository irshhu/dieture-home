/*
 * Desktop sidebar contents. To add a section (e.g. Onboarding), add an entry
 * here; remove `locked` once its screens exist.
 *
 *   { title, items: [ { title, href } | { title, screens: [ [label, href], ... ] } ] }
 *
 * A flow with several screens opens on its first screen and lists its
 * screens underneath while you're in it.
 */
window.SITEMAP = [
  {
    title: 'Homepage',
    items: [
      { title: 'Home', href: 'index.html' },
      { title: 'Home v2', href: 'HomeV2.html' },
      { title: 'Renew plan', screens: [['Plan duration', 'Renew.html']] },
      { title: 'Today’s meals', screens: [['Today’s meals', 'TodayMeals.html'], ['Dish details', 'TodayMeals-detail.html']] },
      { title: 'My menu', href: 'MyMenu.html' },
      { title: 'My menu v1', href: 'MyMenuV1.html' },
      { title: 'My menu v2', href: 'MyMenuV2.html' },
      { title: 'My menu v3', href: 'MyMenuV3.html' },
      { title: 'Shop', href: 'Shop.html' },
      { title: 'Cart', screens: [['Your cart', 'Cart.html'], ['Added to delivery', 'Cart-done.html']] },
      { title: 'Your progress', href: 'Progress.html' },
      { title: 'Rewards', screens: [['Play & Win', 'PlayWin.html'], ['Get Rewards', 'Rewards.html']] },
      { title: 'Support', screens: [['Care', 'Support.html'], ['Chat with Mariam', 'Help.html']] },
      { title: 'Account', screens: [['Delivery address', 'Address.html'], ['Payment & billing', 'Payment.html']] },
      { title: 'Search', screens: [['Search', 'Search.html'], ['Plan menu', 'PlanMenu.html']] }
    ]
  },
  { title: 'Onboarding', locked: true }
];
