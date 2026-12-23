// Style switch for comparing the options. It goes away once one is chosen. (web/gaya.js is a copy)
{
const G = [['hp', 'Hitam putih', '#121212'], ['kr', 'Karamel', '#ad4c13'], ['ub', 'Ube', '#7546a8'], ['now', 'Sebelumnya', '#efe3d3']]
const ok = (k) => G.some(([g]) => g === k)
let g = new URLSearchParams(location.search).get('gaya')
try { if (!ok(g)) g = localStorage.getItem('ee-gaya') } catch {}
if (!ok(g)) g = 'hp'
const box = document.getElementById('gaya')
const set = () => {
  document.documentElement.dataset.gaya = g
  box.innerHTML = G.map(([k, n, c]) => `<button type="button" data-g="${k}" aria-pressed="${k === g}"><i style="background:${c}"></i>${n}</button>`).join('')
  for (const s of document.querySelectorAll('[data-shot]')) s.src = `img/app-${s.dataset.shot}-${g}.webp`
}
box.addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]')
  if (!b) return
  g = b.dataset.g
  try { localStorage.setItem('ee-gaya', g) } catch {}
  set()
  box.querySelector(`[data-g=${g}]`).focus({ preventScroll: true })
})
set()
}
