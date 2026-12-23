// Content comes from supabase/seed/catalogue.json. On the real site the server renders all of this.
const NEW = [
  ['caramel', 'Caramel Macchiato', 'Espresso over cold milk, caramel resting at the bottom.', 40],
  ['coconut', 'Coconut Matcha', 'Matcha over a creamy base, finished with coconut flakes.', 48],
  ['taro', 'Strawberry Taro', 'Violet taro over a creamy layer and strawberry.', 48],
  ['ube', 'Ube Matcha', 'Matcha and milk beneath a soft pink-lilac top.', 48],
]
// Finished artwork from e+e. The caption repeats the small print; the last value is where the banner leads on a phone; on a laptop the whole menu fits, so all lead there.
const PROMOS = [
  ['christmas', 'Merry Christmas', '20% discount', 'December 23 – January 10', 'All food & drinks', 'menu'],
  ['matcha', 'Merry Christmas, Matcha Series', 'Matcha Series: Buy 2 Get 1', 'December 23 – 31, 2026', 'Matcha, Matcha Strawberry, Matcha Cloud, Coconut Matcha', 'm2'],
  ['new-year', 'Happy New Year, Taro Series', 'Taro Series: 2nd cup 50% off', 'January 1 – 10, 2027', 'Strawberry Taro, Coconut Taro', 'menu'],
]
const PLATES = [['fish', 'Fish & Chip', 65], ['calamari', 'Fried Calamari', 45], ['fries', 'French Fries', 38]]
const MENU = [
  ["Coffee",[["Espresso",20],["Americano",32],["Latte",42],["Cappuccino",39],["Mocha",45],["Coffee Aren Latte",42],["Oatmilk Coffee",42],["Vanilla Coffee Latte",48],["Hazelnut Caramel Coffee Latte",45],["Lychee Rose Latte",48],["Caramel Macchiato",40]]],
  ["Signature drinks",[["Donut Latte",45],["Coconut Sugar Coffee",48],["Coconut Pandan Latte",45],["Spanish Coffee",42],["Coconut Taro Sugar",48],["Viennese Coffee",48]]],
  ["Matcha",[["Matcha Latte",45],["Matcha Strawberry",58],["Matcha Viennese",58],["Coconut Matcha",48],["Ube Matcha",48]]],
  ["Tea",[["Earl Grey Tea",39],["Jasmine Tea",39],["Lychee Tea",42],["Thai Milk Tea",39]]],
  ["Sparkling",[["Rose Lychee Sparkling",38]]],
  ["Not coffee",[["Chocolate",39],["Aqua Reflection",30],["Strawberry Taro",48]]],
  ["Kitchen",[["French Fries",38],["Potato Wedges",42],["Chicken Chunk",55],["Chicken Nugget",55],["Chicken Finger",45],["Fried Calamari",45],["Fried Sweet Potato",45],["Fish & Chip",65],["Honey Toast Bread",49]]],
  ["Cakes and pastries", [["Tiramisu dome"], ["Ube cake slice"], ["Red velvet slice"], ["Chocolate roll cake"], ["Carrot cake slice"], ["Croissant"], ["Muffins"]]],
]
const PLACES = [["Gajah Mada Plaza","E+E GMP","Jakarta"],["Trisakti","E+E Trisakti","Jakarta"],["Semanggi","E+E Semanggi","Jakarta"],["MOI","E+E MOI","Jakarta"],["Tangerang","E+E Tangerang","Tangerang"],["FEB UI","E+E FEB UI","Depok"]]

const small = matchMedia('(max-width: 899px)').matches // phones start with one category open
const $ = (s) => document.querySelector(s)
$('#new').innerHTML = NEW.map(([i, n, d, p]) => `<article><img src="img/${i}.webp" alt="${n}" loading="lazy"><h3>${n}</h3><p>${d}</p><b>Rp ${p}.000</b></article>`).join('')
$('#plates').innerHTML = PLATES.map(([i, n, p]) => `<figure><img src="img/${i}.webp" alt="" loading="lazy"><figcaption>${n}<br><span>Rp ${p}.000</span></figcaption></figure>`).join('')
$('#board').innerHTML = MENU.map(([c, l], i) => `<details id="m${i}" ${i && small ? '' : 'open'}><summary>${c}</summary><ul>${l.map(([n, p]) => `<li><span>${n}</span>${p ? `<b>${p}</b>` : ''}</li>`).join('')}</ul></details>`).join('')
$('#promos').innerHTML = PROMOS.map(([i, a, t, d, s, to]) => `<a href="#${small ? to : 'menu'}"><img src="img/promo-${i}.webp" width="1170" height="658" alt="${a}" loading="lazy"><h3>${t}</h3><p>${d}<br>${s.replace('&', '&amp;')}</p></a>`).join('')
// On phones the menu groups are folded, so open the one the banner leads to.
$('#promos').addEventListener('click', (e) => { const d = $(e.target.closest('a')?.hash || null); if (d?.tagName === 'DETAILS') d.open = true })
$('#places').innerHTML = PLACES.map(([s, n, c]) => `<li><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('E+E Coffee Kitchen ' + s + ' ' + c)}" target="_blank" rel="noopener"><b>${s}</b><span>${n}${c === s ? '' : ', ' + c}</span><em>Open in Maps</em></a></li>`).join('')

// The cups get their stamps from left to right the first time the card is seen.
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { e[0].target.classList.add('full'); o.disconnect() } }, { threshold: .7 }).observe($('#kads .kad:last-child'))
