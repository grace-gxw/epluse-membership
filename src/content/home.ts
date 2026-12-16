// Static lists for the home page, copied from the prototype as it runs (hero v82/v86, Sweet Moments v38, "A day at E+E" v85, ring v92).
// Anything that comes from the catalogue (names, prices, outlets) is read from the database instead.

export type Slide = { src: string; w: number; h: number; cap: string; pos: string; alt: string }

/** The seven hero photographs, in the order the slideshow shows them. */
export const HERO_SLIDES: Slide[] = [
  { src: '/assets/img/71e816d23343.webp', w: 913, h: 1600, cap: 'Over ice, at the bar', pos: '50% 45%', alt: 'Espresso being poured over milk and ice' },
  { src: '/assets/img/fb3678a2b9c2.webp', w: 1080, h: 1170, cap: 'Trisakti', pos: '50% 55%', alt: 'E+E Coffee Kitchen at Usakti Foodhall, Trisakti, at dusk' },
  { src: '/assets/img/42af753a0b72.webp', w: 960, h: 1280, cap: 'Inside E+E', pos: '50% 60%', alt: 'Long timber tables under glass pendant lamps at E+E' },
  { src: '/assets/img/b682e40e3f13.webp', w: 915, h: 1600, cap: 'Freshly pulled', pos: '50% 62%', alt: 'A double espresso pulled into two shot glasses' },
  { src: '/assets/img/d4ed764c91c6.webp', w: 1156, h: 772, cap: 'Gajah Mada Plaza', pos: '46% 46%', alt: 'The E+E Coffee Kitchen storefront at Gajah Mada Plaza' },
  { src: '/assets/img/5bb8d6f2634a.webp', w: 852, h: 1280, cap: 'E+E Coffee Kitchen', pos: '50% 30%', alt: 'The E+E Coffee Kitchen sign above a quiet street' },
  { src: '/assets/img/937d079fecf9.webp', w: 1280, h: 960, cap: 'E+E Coffee Kitchen', pos: '40% 50%', alt: 'The E+E Coffee Kitchen front with its white sign' },
]

/** The client's own photographs, as used by "A day at E+E", the experience pair and the perks collage. */
export const DAY_PHOTOS: { src: string; alt: string }[] = [
  { src: '/assets/img/71e816d23343.webp', alt: 'Espresso being poured over milk and ice' },
  { src: '/assets/img/5bb8d6f2634a.webp', alt: 'The E+E Coffee Kitchen sign above a quiet street' },
  { src: '/assets/img/42af753a0b72.webp', alt: 'Long timber tables under glass pendant lamps at E+E' },
  { src: '/assets/img/b682e40e3f13.webp', alt: 'A double espresso pulled into two shot glasses' },
  { src: '/assets/img/fb3678a2b9c2.webp', alt: 'E+E Coffee Kitchen at Usakti Foodhall, Trisakti, at dusk' },
  { src: '/assets/img/937d079fecf9.webp', alt: 'The E+E Coffee Kitchen front with its white sign' },
]

export const ORBIT_TEXT = 'Good days start here + E+E Coffee & Kitchen + '
export const RING_TEXT = 'FRESHLY PULLED ✦ EVERY SINGLE CUP ✦ SEE YOU AT THE COUNTER ✦ '

export const BAND_WORDS = [
  'Good days start here',
  'Freshly pulled, every single cup',
  'Ten cups, the eleventh is on us',
  'Coffee first, everything after',
  'See you at the counter',
  'Made fresh at E+E',
]

export const LOGO = '/assets/img/14e41f502d2f.png'

// Sweet Moments -------------------------------------------------------------

/** The three cake photographs stacked beside the headline. */
export const CAKE_STACK = [
  { cls: 'sw-ca', src: '/assets/img/c7268918ee60.webp', alt: 'E+E red velvet slice topped with a strawberry' },
  { cls: 'sw-cc', src: '/assets/img/37c547778120.webp', alt: 'E+E cheesecake slice' },
  { cls: 'sw-cd', src: '/assets/img/d1defe7161f2.webp', alt: 'E+E strawberry sponge cake slice' },
]

export const SWEET_TABS: { key: 'coffee' | 'desserts' | 'pastries'; label: string; ids: number[] }[] = [
  { key: 'coffee', label: 'Coffee', ids: [2003, 2001, 2002, 2005, 2006, 2009, 2011, 2014, 2012] },
  { key: 'desserts', label: 'Desserts', ids: [56, 60, 55, 58, 54] },
  { key: 'pastries', label: 'Pastries', ids: [57, 59] },
]

/** The three picks under "Three to know us by". */
export const SIGNATURE_IDS = [2011, 2055, 57]

/** Higher-resolution photographs for the cakes, which have no orderable listing. */
export const SWEET_HI: Record<number, string> = {
  54: '/assets/img/773c5397a3f5.webp',
  55: '/assets/img/38ab712df396.webp',
  56: '/assets/img/a1d3db7babe0.webp',
  58: '/assets/img/2d209278dc29.webp',
  60: '/assets/img/013c8b4e6dee.webp',
}

/** Crop focus [x%, y%, zoom] per product. */
export const SWEET_FOCUS: Record<number, [number, number, number]> = {
  2003: [50, 45, 1], 54: [45, 33, 1.1], 2014: [50, 56, 1.15], 55: [50, 48, 1.15], 2002: [50, 56, 1.15], 58: [50, 40, 1],
  2011: [50, 56, 1.2], 2033: [50, 50, 1], 57: [50, 38, 1.1], 56: [50, 45, 1.15], 60: [50, 42, 1.15], 59: [50, 40, 1.2],
  2001: [50, 42, 1.15], 2005: [50, 45, 1], 2006: [50, 50, 1.1], 2009: [50, 50, 1.1], 2012: [50, 50, 1.1],
}

export const ROOM = { src: '/assets/img/c677e98e5fd6.webp', w: 1400, h: 1016, alt: 'E+E Coffee Kitchen at Gajah Mada Plaza', cap: 'Gajah Mada Plaza' }

// Stamp card ------------------------------------------------------------------

/** The ten cup drawings: empty, filled, and each one's width as a share of the row. */
export const STAMP_CUPS: { src: string; on: string; w: number }[] = [
  { src: '/assets/img/e3ec00ff7016.png', on: '/assets/img/d7814814cc6e.png', w: 57 },
  { src: '/assets/img/02a2dcad2e06.png', on: '/assets/img/39541e95bddf.png', w: 80 },
  { src: '/assets/img/ba0dd2900d22.png', on: '/assets/img/a04749289d0e.png', w: 77 },
  { src: '/assets/img/a93c0f29fb96.png', on: '/assets/img/8cf5bdc862b1.png', w: 56 },
  { src: '/assets/img/fe2529b07942.png', on: '/assets/img/e48e483cc963.png', w: 58 },
  { src: '/assets/img/18fe06757790.png', on: '/assets/img/da2799aa8307.png', w: 55 },
  { src: '/assets/img/f85ce8c6d44a.png', on: '/assets/img/e74966d14f56.png', w: 54 },
  { src: '/assets/img/0a6f5c6fdf56.png', on: '/assets/img/c623a7083388.png', w: 68 },
  { src: '/assets/img/d2cce7dcbf3b.png', on: '/assets/img/6245e3d09518.png', w: 72 },
  { src: '/assets/img/249f58bca608.png', on: '/assets/img/d0f6d692ebcc.png', w: 48 },
]
export const STAMP_CUPS_WIDTH = 688

// Perks -----------------------------------------------------------------------

export const PERK_CARDS: [string, string][] = [
  ['Free drinks', 'A whole drink, paid for in points.'],
  ['Food too', 'Plates from the kitchen have a points price as well.'],
  ['Members only', 'Exclusive rewards, announced by E+E.'],
  ['Birthday treats', 'Something special in your month.'],
]

/** Product ids whose photographs make the collage beside "Good days add up." */
export const PERK_PHOTO_IDS = [2003, 2012]
export const INVITE_PHOTO_ID = 2003

/** Products tagged "New" on the menu (prototype NEWS, v-menu). */
export const NEW_IDS = [2101, 2102, 2103, 2104]
