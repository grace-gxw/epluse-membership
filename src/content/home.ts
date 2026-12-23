// What Home and the menu show by hand. Names, prices and pictures of products come from the catalogue.

/** Products tagged "New" on the menu, and the row "New this season". */
export const NEW_IDS = [2102, 2101, 2103, 2104]

/** The photos on top of Home, in order. `product`: a new product with its own photo in between; left out while it is not for sale. */
export const SLIDES: ({ img: string; title: string; text: string } | { product: number; text: string })[] = [
  { img: '/assets/img/71e816d23343.webp', title: 'Over ice, at the bar', text: 'Freshly pulled, every single cup' },
  { product: 2102, text: 'New on the menu' },
  { img: '/assets/img/42af753a0b72.webp', title: 'Stay a while', text: 'Coffee first, everything after' },
]

/** "One cup, one plate": something from the bar and something from the kitchen. */
export const PAIR_IDS = [2006, 2056]
