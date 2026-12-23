# Desain Ulang Aplikasi Pelanggan E+E: Rencana Implementasi

> **Tidak dipakai lagi (23 Desember 2026).** Diganti oleh [2026-12-23-empat-tampilan.md](2026-12-23-empat-tampilan.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti tampilan pelanggan e+e dengan layout dan alur bergaya Chagee yang sudah disetujui di `mockup/`.

**Architecture:** Root layout baru `src/app/(app)` dengan satu stylesheet `src/styles/app.css`. Rute dipindah dari `(site)` satu per satu, lalu `(site)` dan CSS prototipe dihapus. Logika di `src/lib` (bag, harga, opsi, slot, checkout) dipakai ulang; yang baru hanya fungsi murni kecil dan komponen tampilan.

**Tech Stack:** Next.js 16.5, React 19.3, TypeScript, CSS biasa, Vitest 5, Supabase (Tahap 2). Tidak ada dependency baru.

**Spec:** `docs/superpowers/specs/2026-12-22-app-redesign-design.md`. Aturan bisnis: `docs/superpowers/specs/2026-12-16-nextjs-supabase-rewrite-design.md`.

**Tahap 1 = Task 1–6**, bisa dikerjakan sekarang. **Tahap 2 = Task 7–9**, baru setelah Task 3–5 rencana 16 Desember selesai. Task 8 dan 9 **menggantikan** Task 14 dan 15 di rencana itu.

## Global Constraints

- Sebelum menulis kode Next.js, baca panduan terkait di `node_modules/next/dist/docs/app/` (`file-conventions/route-groups.md`, `layout.md`).
- Acuan tampilan: `mockup/` pada lebar 390px. Ambil ukuran dan warna dari `mockup/style.css`; jangan menyalin `mockup/app.js` (tanpa React, datanya contoh).
- Token: `--ink #2a2724`, `--ivory #f4efe7`, `--sand #e9e0d3`, `--mut #6f6962`, `--line #e6dfd5`, `--brown #845e3a`, `--tint #efe3d3`, `--ok #3f6b4a`.
- Font lokal: Cormorant Garamond **500** (`/assets/fonts/ad41a0909489.woff2`; 600 tidak tersedia, jangan dipakai) dan Inter 300–700 (`/assets/fonts/5b2bf63d6dab.woff2`). Angka Cormorant memakai `font-variant-numeric: lining-nums`.
- Teks terkecil 13px, input 16px, area ketuk ≥44px, fokus terlihat, animasi mati saat `prefers-reduced-motion: reduce`.
- Lebar ≥900px memakai tata letak desktop spec §4. Tidak ada gulir samping pada 360, 390, 768, dan 1280px.
- Teks UI bahasa Inggris. Tidak ada nama, logo, foto, atau istilah Chagee di `src/`.
- Jangan tampilkan angka contoh dari mockup (jarak, antrean, harga poin, "Nadia").
- File mode (tanpa `NEXT_PUBLIC_SUPABASE_URL`) harus tetap jalan dan lolos build.
- Setiap task selesai bila `npm test`, `npm run typecheck`, `npm run lint`, dan `npm run build` lolos.
- Commit diakhiri `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Jangan push.

## Review Focus

1. **Store tersimpan yang sudah tidak ada, atau isi penyimpanan rusak.** Tab Menu membuka `/stores`, bukan 404. Tes: Task 1.
2. **Outlet sudah lewat 999 pesanan sehari.** Nomor ambil `1004`, tidak terpotong jadi `004`. Tes: Task 8.
3. **"Order again" berisi item yang habis atau pilihannya sudah berubah.** Item lain tetap masuk, yang gagal disebut namanya. Tes: Task 8.
4. **Checkout dari tab lama tanpa `service`.** Ditolak sebagai `bad_request`, tidak diam-diam menjadi take away. Tes: Task 4.
5. **Pesanan dibatalkan setelah dibayar.** Tampil teks refund, bukan tahap yang seolah berjalan. Tes: Task 8.

## Struktur file

```
src/styles/app.css
src/app/(app)/layout.tsx  page.tsx  stores/  menu/[outlet]/  checkout/  join/  orders/  me/  card/
src/app/(app)/bag/actions.ts                 # bagContext, tanpa halaman
src/components/app/      Icon  TabBar  TopNav  TopBar  Sheet  ItemPhoto  GuestPanel  OutletSwitchModal
src/components/home/     HomeView  PromoSlides                       (yang lama dihapus)
src/components/stores/   StoreList
src/components/menu/     MenuView  ItemSheet  WaitBar  useAddToBag   (yang lama dihapus)
src/components/checkout/ BagSheet  BagPanel  CheckoutView  Notices  useBagData
src/components/orders/   OrderList  OrderDetail  LiveRefresh         (Tahap 2)
src/components/member/   MeView  RewardsView  TierView  StampCard  MemberQr   (Tahap 2)
src/lib/                 nav.ts  outlet-pref.ts  stores.ts  wait.ts  order-view.ts  rewards.ts
```

---

## Tahap 1: tanpa database

### Task 1: Kerangka baru dan pilih store

**Files:**
- Create: `src/styles/app.css`, `src/app/(app)/layout.tsx`, `src/app/(app)/{stores,orders,me,card}/page.tsx`, komponen `src/components/app/*` di atas, `src/components/stores/StoreList.tsx`, `src/lib/{nav,outlet-pref,stores}.ts`
- Test: `tests/unit/{nav,outlet-pref,stores}.test.ts`

**Interfaces:**
- Consumes: `loadOutlets()`, `isOpen(now, hours)`, `useBag()`, `getMember()`, `OutletRow`.
- Produces:
  - `menuHref(pathname: string, bagOutlet: string | null, last: string | null, ids: string[]): string`
  - `activeTab(pathname: string): 'home' | 'menu' | 'orders' | 'me' | null`; tab bar tampil hanya bila bukan null
  - `type OutletPref = { last: string | null; favs: string[] }`, `parsePref(raw: string | null): OutletPref`, `useOutletPref(): [OutletPref, { setLast(id: string): void; toggleFav(id: string): void }]`, kunci `ee_outlet_v1`
  - `sortStores<T extends { id: string; sort: number }>(rows: T[], favs: string[]): T[]`
  - `hoursLabel(o: { open_time: string | null; close_time: string | null }): string`
  - `<Sheet label onClose footer?>{children}</Sheet>`: portal, `role="dialog"`, fokus terkunci dan kembali, Escape dan latar menutup; dialog tengah pada ≥900px
  - `<TopBar title back />`, `<ItemPhoto src alt />` (tiga titik bila `src` null), `<Icon name />` (path dari objek `I` di `mockup/app.js`), `<GuestPanel title text next />`

- [ ] **Step 1: Tes yang gagal**

```ts
const ids = ['gmp', 'tri']
expect(menuHref('/menu/tri', 'gmp', null, ids)).toBe('/menu/tri')   // yang sedang dibuka
expect(menuHref('/', 'gmp', 'tri', ids)).toBe('/menu/gmp')          // lalu bag
expect(menuHref('/', null, 'tri', ids)).toBe('/menu/tri')           // lalu store terakhir
expect(menuHref('/', null, 'gone', ids)).toBe('/stores')
expect(menuHref('/', null, null, ids)).toBe('/stores')
expect(['/', '/menu/gmp', '/orders', '/me'].map(activeTab)).toEqual(['home', 'menu', 'orders', 'me'])
expect(['/orders/EE-GMP-1222-014', '/me/rewards', '/checkout', '/stores', '/card'].map(activeTab)).toEqual([null, null, null, null, null])

const none = { last: null, favs: [] }
expect(parsePref(null)).toEqual(none)
expect(parsePref('{rusak')).toEqual(none)
expect(parsePref('{"last":5,"favs":"gmp"}')).toEqual(none)
expect(parsePref('{"last":"tri","favs":["moi",3]}')).toEqual({ last: 'tri', favs: ['moi'] })

expect(sortStores([{ id: 'gmp', sort: 1 }, { id: 'tri', sort: 2 }, { id: 'moi', sort: 3 }], ['moi']).map((o) => o.id)).toEqual(['moi', 'gmp', 'tri'])
expect(hoursLabel({ open_time: '08:00:00', close_time: '22:00:00' })).toBe('08:00 to 22:00')
expect(hoursLabel({ open_time: null, close_time: null })).toBe('Open all day')
```

- [ ] **Step 2:** `npm test`. Expected: FAIL, modul belum ada.
- [ ] **Step 3:** Tulis ketiga file `lib`. `useOutletPref` mengikuti pola `useSyncExternalStore` di `src/lib/bag.ts`, termasuk `try/catch` penyimpanan.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Tulis `app.css`, layout, dan komponen `app/`. Layout memuat `<div id="ts" role="status">` karena `toast()` menulis ke sana. `OutletSwitchModal` memakai logika dan teks yang lama di atas `Sheet`.
- [ ] **Step 6:** Halaman:
  - `/stores`: nama, `short_name`, kota, `hoursLabel`, "Open now" / "Closed" (dihitung di browser), favorit. Tanpa jarak. Memilih store → `setLast` lalu `/menu/<id>`.
  - `/orders` dan `/me` untuk tamu: `GuestPanel` ke `/join?next=…`. Untuk member (hanya mungkin dengan database): "Your orders will appear here soon." dan nama member, sampai Task 8–9.
  - `/card`: sepuluh cangkir kosong (`STAMP_CUPS`), "Buy ten cups at the counter and the next one is free.", aturan, ajakan masuk.
- [ ] **Step 7:** Buka keempat rute di browser pada 390 dan 1280px. Expected: sama dengan mockup, tab benar, tanpa error konsol.
- [ ] **Step 8:** Commit "App shell and store picker".

### Task 2: Beranda

**Files:**
- Create: `src/app/(app)/page.tsx`, `src/components/home/{HomeView,PromoSlides}.tsx`
- Modify: `src/content/home.ts` (tambah `PROMO_SLIDES`, `FEATURED_PAIR_IDS`)
- Delete: `src/app/(site)/page.tsx`, semua di `src/components/home/` yang lama **kecuali** `Orbit` dan `RunningBand` (masih dipakai `MenuView` lama sampai Task 3)
- Trim: `src/lib/home-data.ts` dan tesnya tinggal `itemHref`, `placeholderImage`, dan tipe `Kind`
- Test: `tests/unit/home-content.test.ts`

**Interfaces:**
- Consumes: Task 1; `loadProducts`, `loadOutletPrices`, `loadBalance`, `loadSiteSettings`, `NEW_IDS`, `STAMP_CUPS`.
- Produces:
  - `PROMO_SLIDES: { src: string; title: string; text: string; productId?: number; dark?: boolean }[]`, isi sama dengan `SLIDES` di `mockup/app.js`, foto dari `/assets/img/`
  - `FEATURED_PAIR_IDS = [2006, 2056]`
  - `HomeView({ member, items, stampGoal, welcomePoints })` dengan `member: { firstName: string; points: number; stamps: number; rewards: number | null } | null`. `rewards: null` menyembunyikan angka Rewards sampai Task 9.

- [ ] **Step 1: Tes yang gagal:** setiap `productId` di `PROMO_SLIDES`, `NEW_IDS`, dan `FEATURED_PAIR_IDS` ada di `fileProducts()`, bukan `display`; setiap `src` slide ada sebagai file di `public/`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Isi konten, lalu tulis halaman. Produk dan slide berproduk membuka `menuHref(…) + '?item=<id>'`; bila hasilnya `/stores`, tanpa parameter. Harga "New this season" memakai outlet dari bag atau store terakhir, selain itu outlet pertama. Tombol Delivery `disabled`.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Periksa di browser pada 390 dan 1280px, juga dengan reduced motion (slide diam, tetap bisa digeser).
- [ ] **Step 6:** Commit "Home screen".

### Task 3: Menu, panel item, dan bag

**Files:**
- Create: `src/app/(app)/menu/[outlet]/page.tsx`, `src/app/(app)/menu/[outlet]/[product]/page.tsx` (hanya redirect), `src/components/menu/{ItemSheet,WaitBar}.tsx`, `src/components/checkout/{BagSheet,BagPanel}.tsx`, `src/lib/wait.ts`
- Rewrite: `src/components/menu/MenuView.tsx`
- Modify: `src/lib/menu-data.ts` (`MenuPage.wait`), `src/lib/home-data.ts` (`itemHref`), `src/components/menu/useAddToBag.ts`, `src/components/checkout/useBagData.ts`
- Move: `src/app/(site)/bag/actions.ts` → `src/app/(app)/bag/actions.ts`
- Delete: `src/app/(site)/menu/`, `src/components/home/{Orbit,RunningBand}.tsx`. Halaman `(site)/bag/page.tsx` dan `BagView` **tetap ada** sampai Task 4, karena `CheckoutForm` lama masih mengarah ke `/bag`
- Test: `tests/unit/wait.test.ts`; ubah `tests/unit/home-data.test.ts`

**Interfaces:**
- Consumes: `buildLine`, `selectionOf`, `searchMenu`, `flatItems`, `priceOf`, `memberOff`, `useAddToBag`, `useBagData`, `Sheet`, `FEATURED_PAIR_IDS`.
- Produces:
  - `type Wait = { cups: number | null; minutes: number }`
  - `waitFor(leadMinutes: number, cups: number | null): Wait`, menit = `lead + (cups ?? 0)`
  - `waitText(w: Wait): string`
  - `itemHref(outlet: string, id: number): string` → `/menu/<outlet>?item=<id>` untuk semua jenis
  - `ItemSheet({ m, ctx, edit?, onClosed })`, `BagSheet({ onClose })`, `BagPanel()` (isi bag, dipakai sheet HP dan kolom kanan desktop)

- [ ] **Step 1: Tes yang gagal**

```ts
expect(waitFor(20, null)).toEqual({ cups: null, minutes: 20 })
expect(waitFor(20, 5)).toEqual({ cups: 5, minutes: 25 })
expect(waitText({ cups: null, minutes: 20 })).toBe('Ready in about 20 minutes')
expect(waitText({ cups: 0, minutes: 20 })).toBe('No queue, about 20 minutes')
expect(waitText({ cups: 1, minutes: 21 })).toBe('Preparing 1 cup, about 21 minutes')
expect(waitText({ cups: 5, minutes: 25 })).toBe('Preparing 5 cups, about 25 minutes')
expect(itemHref('gmp', 2011)).toBe('/menu/gmp?item=2011')
expect(itemHref('tri', 2055)).toBe('/menu/tri?item=2055')
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Tulis `wait.ts` dan ubah `itemHref`. `loadMenuPage` mengisi `wait: waitFor(outlet.lead_minutes, null)`. `npm test` → PASS.
- [ ] **Step 4: `MenuView`.**
  - Kategori dan daftar bergulir terpisah. Kategori aktif mengikuti gulir, dan kategori terakhir aktif saat daftar mentok bawah.
  - Bagian "For you" (`NEW_IDS`, `FEATURED_PAIR_IDS`) dilewati bila itemnya tidak dijual di outlet itu.
  - Saat mencari: satu daftar hasil dan tidak ada kategori aktif. Kosong: "Nothing by that name."
  - Item habis: "Sold out today", tanpa tombol tambah.
  - `?item=` dan `?drink=` membuka panel saat datang **dan** saat parameternya berubah di halaman yang sama. Menutup panel membersihkan parameter.
  - Membuka menu memanggil `setLast(outlet)`.
- [ ] **Step 5: `ItemSheet`.** Perilaku lama `DrinkPanel` dipertahankan: Ice mati saat Hot, catatan `MAX_NOTE`, jumlah 1–`MAX_QTY`, harga member, tukar poin (`redeemOne`), mode edit, pesan error. Item tanpa pilihan memakai panel yang sama. `quick` dan `openPanel` di `useAddToBag` mengarah ke `?item=`.
- [ ] **Step 6: `BagPanel`.** Pindahkan isi `BagView`: jumlah, edit lewat `ItemSheet`, hapus, saran pasangan, `Notices`, item habis memblokir checkout, baris gratis tidak bisa diedit, poin tidak cukup. Tombol "Check out" → `/checkout`. Outlet berbeda memicu `OutletSwitchModal`.
- [ ] **Step 7:** `/menu/[outlet]/[product]` → `redirect(itemHref(outlet, id))`; outlet atau id tidak dikenal → `notFound()`.
- [ ] **Step 8:** Uji di browser, 390 dan 1280px: Latte + Oat Milk ×2 = Rp102.000; French Fries lewat panel; edit dari bag; pindah outlet memunculkan konfirmasi; panel bisa dipakai hanya dengan keyboard.
- [ ] **Step 9:** Commit "Menu, item sheet and bag".

### Task 4: Checkout

**Files:**
- Create: `src/app/(app)/checkout/page.tsx`, `src/components/checkout/CheckoutView.tsx`
- Move: `src/app/(site)/checkout/actions.ts` → `src/app/(app)/checkout/actions.ts`
- Modify: `src/lib/schemas.ts`, `src/lib/order.ts`, `next.config.ts`, `src/components/checkout/useBagData.ts`
- Delete: `src/app/(site)/{checkout,bag}/`, `src/components/checkout/{CheckoutForm,SlotPicker,BagView}.tsx`, bersamaan dengan memasang redirect `/bag` (lebih awal akan membuat `/bag` dan `/checkout` saling mengalihkan tanpa henti)
- Test: `tests/unit/{order,place-order,file-data}.test.ts` (impor pindah, `service` ditambahkan ke input)

**Interfaces:**
- Consumes: semua fungsi `src/lib/checkout.ts`, `pickupSlots`, `Sheet`, `TopBar`, `ItemSheet`.
- Produces:
  - `Service = z.enum(['dine_in', 'take_away'])`, wajib di `PlaceOrderSchema.service`
  - `CreateOrderPayload.service: 'dine_in' | 'take_away'` (dipakai Task 7)
  - redirect `/bag` → `/checkout`, `permanent: false`

- [ ] **Step 1: Tes yang gagal**

```ts
// order.test.ts
expect(prepareOrder({ ...input, service: 'dine_in' }, cat, member, 0, tenAM)).toMatchObject({ ok: true, payload: { service: 'dine_in' } })
// place-order.test.ts
const { service: _drop, ...old } = input
expect(await placeOrder(old)).toEqual({ ok: false, error: 'bad_request' })
expect(await placeOrder({ ...input, service: 'delivery' })).toEqual({ ok: false, error: 'bad_request' })
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Tambahkan `service` di skema dan payload, pindahkan actions. `npm test` → PASS.
- [ ] **Step 4: `CheckoutView`.** Urutan spec §5.
  - Logika kirim dari `CheckoutForm` dipindahkan **tanpa diubah**: kunci idempotensi, `pageshow`, `outcomeOf`, `refuse`, redirect pembayaran.
  - Waktu ambil dalam `Sheet`. Pengambil: satu baris bila profil terisi, dibuka lewat `Sheet`; untuk tamu langsung dua input.
  - "Use points for a free item" hanya untuk member yang punya item terjangkau; memilih item membuka `ItemSheet`.
  - Bag kosong: "Your bag is empty" dan tombol ke `menuHref`, bukan pindah halaman otomatis.
  - Tombol: `Pay Rp …` untuk `gateway` dengan total > 0, selain itu "Place order". File mode: nonaktif dengan "Ordering opens soon."
- [ ] **Step 5:** Uji di browser: bag Task 3 → total Rp102.000, tombol nonaktif, tombol waktu dan dine in berfungsi, `/bag` berpindah ke `/checkout`, bag kosong tampil benar.
- [ ] **Step 6:** Commit "One-page checkout with dine in or take away".

### Task 5: Masuk dan profil

**Files:**
- Move: `src/app/(site)/join/` → `src/app/(app)/join/`
- Modify: `join-form.tsx`, `page.tsx`, `profile/{page,profile-form}.tsx`, impor di `tests/unit/{auth-actions,file-data}.test.ts`

**Interfaces:** Consumes `TopBar`, `app.css`. `joinAction`, `profileAction`, dan `safeNext` tidak berubah.

- [ ] **Step 1:** Pindahkan folder dan perbaiki impor. `npm test`. Expected: PASS, tanpa perubahan perilaku.
- [ ] **Step 2:** Tata ulang sesuai layar "Masuk" di mockup: judul "Good days start here", langkah nomor lalu kode 6 angka, error dengan `role="alert"` yang terhubung ke input. Hapus teks "Mockup: …". File mode: "Sign-in opens soon."
- [ ] **Step 3:** Periksa di 390 dan 1280px, lalu commit "Join and profile screens".

### Task 6: Hapus tampilan lama

**Files:**
- Delete: `src/app/(site)/`, `src/components/site/`, `src/styles/prototype/`, `src/components/menu/{DrinkPanel,LuwakMark,PairList,Price,ProductForm,ProductTile}.tsx`, `placeholderImage`, konstanta tak terpakai di `src/content/home.ts`, dan tesnya
- Modify: bagian awal rencana 16 Desember: catatan bahwa Task 14–15 dan aturan "CSS prototipe apa adanya" digantikan rencana ini

- [ ] **Step 1:** Hapus. `rg "\(site\)|components/site|styles/prototype" src tests` → tidak ada hasil. Aset di `public/` yang tidak lagi dirujuk `src/` dan `supabase/seed/` ikut dihapus; `prototype/assets` tetap.
- [ ] **Step 2:** `npm test && npm run typecheck && npm run lint && npm run build`. Expected: lolos semua.
- [ ] **Step 3:** Sapuan browser semua rute Tahap 1 pada 360, 390, 768, dan 1280px: `document.documentElement.scrollWidth <= innerWidth`, konsol bersih, alur beranda → store → menu → bag → checkout bisa diselesaikan hanya dengan keyboard.
- [ ] **Step 4:** Commit "Remove the prototype UI".

---

## Tahap 2: setelah database (Task 3–5 rencana 16 Desember)

### Task 7: Dine in dan antrean di database

**Files:**
- Create: `supabase/migrations/20261222000100_service_queue.sql`, `tests/db/service-queue.test.ts`
- Modify: `src/lib/menu-data.ts`, `src/lib/site-data.ts`

**Interfaces:**
- Consumes: `create_order(p jsonb)`, `CreateOrderPayload.service`.
- Produces:
  - `orders.service text not null check (service in ('dine_in','take_away'))`, diisi `create_order` dari `p->>'service'`
  - `outlet_queue(p_outlet text) returns int`, `security definer`, `set search_path = ''`, grant ke `anon` dan `authenticated`; hanya angka
  - `loadQueue(outlet: string): Promise<number | null>`; null pada file mode atau error, lalu dipakai `waitFor`

- [ ] **Step 1: Tes yang gagal**

```ts
test('create_order stores service and rejects a missing one', ...)   // 'dine_in' tersimpan; tanpa service → error
test('outlet_queue counts drinks still to be made', ...)
// received 2 Latte + 1 French Fries, preparing 1 Americano → 3
// tidak dihitung: ready, completed, cancelled, awaiting_payment, outlet lain, kemarin (Jakarta), pickup_at terisi
test('anon may call outlet_queue but not read orders', ...)
```

- [ ] **Step 2:** `npm run test:db`. Expected: FAIL.
- [ ] **Step 3:** Tulis migrasi dan `loadQueue`. `npm run test:db` → PASS.
- [ ] **Step 4:** Commit "Order service type and outlet queue". Untuk Task 16 rencana lama: kartu pesanan staff menampilkan "Dine in" / "Take away".

### Task 8: Orders dan lacak pesanan (menggantikan Task 14 lama)

**Files:**
- Create: `src/lib/order-view.ts`, `src/app/(app)/orders/[ref]/page.tsx`, `src/app/(app)/orders/actions.ts`, `src/components/orders/{OrderList,OrderDetail,LiveRefresh}.tsx`
- Modify: `src/app/(app)/orders/page.tsx`, `src/components/checkout/CheckoutView.tsx`
- Test: `tests/unit/order-view.test.ts`

**Interfaces:**
- Consumes: `set_order_status`, `supabaseBrowser`, `selectionOf`, `buildLine`, `loadQueue`, `waitFor`.
- Produces:
  - `pickupNo(ref: string): string`
  - `type OrderStatus = 'awaiting_payment' | 'received' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'refunded'`
  - `stepOf(s: OrderStatus): 0 | 1 | 2 | 3 | null`, `isActive(s: OrderStatus): boolean`
  - `statusNote(s: OrderStatus, paid: boolean): string`
  - `canCancel(o: { status: OrderStatus; payment_method: 'gateway' | 'counter'; payment_status: string }): boolean`
  - `reorderLines(lines: { product_id: number; name: string; qty: number; options: Choice[]; is_free: boolean }[], items: Map<number, MenuItem>, isMember: boolean): { lines: Omit<BagLine, 'key'>[]; skipped: string[] }`
  - `cancelOrder(ref: string): Promise<{ ok: boolean; error?: string }>`

- [ ] **Step 1: Tes yang gagal**

```ts
expect(pickupNo('EE-GMP-1222-014')).toBe('014')
expect(pickupNo('EE-GMP-1222-1004')).toBe('1004')
expect((['received', 'confirmed', 'preparing', 'ready', 'completed'] as const).map(stepOf)).toEqual([0, 0, 1, 2, 3])
expect((['awaiting_payment', 'cancelled', 'refunded'] as const).map(stepOf)).toEqual([null, null, null])
expect(isActive('awaiting_payment')).toBe(true)
expect(isActive('cancelled')).toBe(false)
expect(statusNote('cancelled', true)).toBe('Refund in progress. The outlet will contact you.')
expect(statusNote('cancelled', false)).toBe('This order was cancelled.')
expect(canCancel({ status: 'received', payment_method: 'counter', payment_status: 'pending' })).toBe(true)
expect(canCancel({ status: 'received', payment_method: 'gateway', payment_status: 'paid' })).toBe(false)
// reorderLines: Latte tersedia + Mocha habis → 1 baris, skipped ['Mocha']
// Oat Milk dulu +8000, sekarang +9000 → harga baru dipakai
// pilihan yang sudah dihapus dari grup wajib → kembali ke default grup itu
// baris gratis lama (is_free) → masuk sebagai baris berbayar
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Tulis `order-view.ts`. `npm test` → PASS.
- [ ] **Step 4:** Tulis halaman sesuai spec §5.
  - `/orders/[ref]` memakai `requireMember`; pesanan orang lain → `notFound()` lewat RLS.
  - `LiveRefresh` berlangganan `orders` dan `order_events`, lalu `router.refresh()`.
  - "Order again" memakai konfirmasi pindah outlet bila bag berisi outlet lain; item yang dilewati disebut lewat `toast`.
- [ ] **Step 5: Celah pesanan ganda dari ledger lama.** Pembayaran Midtrans membuka situs lain, jadi kunci di memori hilang saat pelanggan kembali.
  - Pada hasil `redirect`, `CheckoutView` menyimpan `{ key, sig, ref }` di `sessionStorage` `ee_checkout_v1`. `sig` = JSON dari outlet, baris bag, `service`, waktu ambil, dan cara bayar.
  - `savedKey(raw: string | null, sig: string): string | null` di `src/lib/checkout.ts` mengembalikan kunci hanya bila `sig` sama. Dipakai saat bayar lagi, sehingga `placeOrder` mengembalikan pesanan yang sama.
  - Halaman `/orders/[ref]` dengan `ref` yang sama menghapus simpanan itu bila statusnya bukan `awaiting_payment`, supaya pesanan yang batal bisa diulang. Bila sudah dibayar, bag ikut dikosongkan.
  - Tes: `savedKey` untuk `sig` sama → kunci; `sig` beda, `null`, dan JSON rusak → `null`.
- [ ] **Step 6:** Verifikasi dengan Supabase lokal: perubahan status tampil ≤2 detik; bayar lalu Back lalu bayar lagi tetap satu pesanan.
- [ ] **Step 7:** Commit "Orders and live tracking".

### Task 9: Me, Rewards, Tier, dan stamp (menggantikan Task 15 lama)

**Files:**
- Create: `src/lib/rewards.ts`, `src/app/(app)/me/{actions.ts,rewards/page.tsx,tier/page.tsx,profile/page.tsx}`, `src/components/member/*`
- Modify: `src/app/(app)/{page,me/page,card/page}.tsx`
- Test: `tests/unit/rewards.test.ts`

**Interfaces:**
- Consumes: `member_balance`, `claim_birthday`, `request_counter_redemption`, `tierFor`, `memberQr`, `redemptionQr`, `useAddToBag().redeemOne`.
- Produces:
  - `rewardItems(items: MenuItem[]): MenuItem[]` (`pts` tidak null dan tersedia, termurah dulu)
  - `birthdayClaimable(birthday: string | null, lastClaimYear: number | null, now: Date): boolean` (waktu Jakarta)
  - `rewardCount(o: { birthday: boolean; stamps: number; goal: number }): number`
  - `tierProgress(lifetime: number, tiers: [string, number][]): { name: string; next: string | null; left: number; pct: number }`
  - actions: `claimBirthday()`, `updateProfile({ name, email, birthday })`, `signOut()`, `requestRedemption(outlet: string, productId: number): Promise<{ requestId: string; points: number } | { error: string }>`

- [ ] **Step 1: Tes yang gagal**

```ts
const T: [string, number][] = [['Bronze', 0], ['Silver', 300], ['Gold', 800], ['Platinum', 1800]]
expect(tierProgress(412, T)).toEqual({ name: 'Silver', next: 'Gold', left: 388, pct: 22 })   // dibulatkan ke bawah
expect(tierProgress(2000, T)).toEqual({ name: 'Platinum', next: null, left: 0, pct: 100 })
expect(birthdayClaimable('1999-12-05', null, new Date('2026-11-30T17:30:00Z'))).toBe(true)   // 1 Des 00:30 Jakarta
expect(birthdayClaimable('1999-12-05', 2026, new Date('2026-12-22T03:00:00Z'))).toBe(false)
expect(birthdayClaimable(null, null, new Date('2026-12-22T03:00:00Z'))).toBe(false)
expect(rewardCount({ birthday: true, stamps: 10, goal: 10 })).toBe(2)
expect(rewardCount({ birthday: false, stamps: 9, goal: 10 })).toBe(0)
// rewardItems: pts null dan item habis tidak ikut, urut dari pts terkecil
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Tulis `rewards.ts`. `npm test` → PASS.
- [ ] **Step 4:** Tulis layar sesuai spec §5: Me (riwayat poin dalam `Sheet`, tanpa lonceng dan FAQ), Rewards (dua tab, dua cara menukar), Tier (keuntungan sama untuk semua), profil, kartu stamp dengan jumlah asli. Beranda mendapat `rewards` dari `rewardCount`. Rewards kosong: "No items have a points price yet."
- [ ] **Step 5:** Verifikasi dengan Supabase lokal: angka sama dengan `member_balance`; klaim ulang tahun kedua ditolak; QR penukaran terbaca `parseQr`; tamu yang membuka `/me/rewards` diarahkan ke `/join`.
- [ ] **Step 6:** Commit "Member, rewards, tier and stamp screens".
