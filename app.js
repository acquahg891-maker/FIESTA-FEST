// Paste your Apps Script web app address (ends in /exec) between the quotes.
const API_URL = '';
/* Fiesta Fest: edit TIERS, EVENTS, GALLERY and siteContent below, then re-upload. */
document.documentElement.classList.add("js");

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Bottom HUD Scroll % & Accra GMT Clock
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const pct = Math.min(100, Math.round((h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100));
  document.getElementById('hud-scroll-pct').textContent = String(pct).padStart(3, '0') + '%';
  document.getElementById('hud-scroll-bar').style.height = pct + '%';
});
function updateAccraClock() {
  const now = new Date();
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  const ss = String(now.getUTCSeconds()).padStart(2, '0');
  document.getElementById('hud-accra-time').textContent = `ACCRA ${hh}:${mm}:${ss} GMT`;
}
updateAccraClock();
setInterval(updateAccraClock, 1000);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['checkout-modal', 'admin-modal', 'lightbox-modal', 'ussd-modal'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) { el.classList.add('hidden'); el.classList.remove('flex'); }
    });
  }
});

const TIERS = [
  { id: 'early-bird', name: 'Early Bird Pass', price: 50, badge: 'LIMITED', description: 'General entry with instant QR gate pass and main stage DJ sets.', img: IMAGES.photo1 },
  { id: 'regular', name: 'Regular Pass', price: 80, badge: 'POPULAR', description: 'Full-night festival access across main stage, vendors, and photo zones.', img: IMAGES.photo2 },
  { id: 'vip-lounge', name: 'VIP Lounge Pass', price: 200, badge: 'VIP', description: 'Priority entry, VIP lounge seating, and welcome drink.', img: IMAGES.photo3 }
];
const TIER_MAP = Object.fromEntries(TIERS.map(t => [t.id, { name: t.name, price: t.price }]));
document.getElementById('quick-tier').innerHTML = TIERS.map(t => `<option value="${t.id}">${t.name} — GHS ${t.price}</option>`).join('');
let EVENT_NAMES = { 'fiesta-fest-2': 'Fiesta Fest — Accra, Ghana (2027)' };
let EVENTS = [
  { id: 'fiesta-fest-2', title: 'Fiesta Fest: Accra Edition', date: 'Q1 / Q2 2027', status: 'upcoming', venue: 'Accra, Ghana', tag: 'Flagship Edition', description: 'Live DJs, VIP cabanas, street food, and Paystack MoMo/Card QR ticketing.', img: IMAGES.photo4 },
  { id: 'g-plus-edition', title: 'Fiesta Fest: G Plus Edition', date: 'NOVEMBER 2026', status: 'past', venue: 'G Plus Night Club', tag: 'Sold-Out Club Night', description: 'Packed dancefloors, bottle service, and Accra nightlife crew energy.', img: IMAGES.photo3 },
  { id: 'velvet-edition', title: 'Fiesta Fest: Velvet Edition', date: '14 AUGUST 2026', status: 'past', venue: 'Velvet Luxury Lodge', tag: 'Feat. K.Dcee · 25+ Reps', description: 'Featuring guest act K.Dcee, digital passes, and 25+ Accra & campus reps.', img: IMAGES.photo5 }
];
const GALLERY = [
  { img: IMAGES.photo4, caption: 'Fiesta Fest Crowd Energy' },
  { img: IMAGES.photo5, caption: 'Crew & Guests Connecting' },
  { img: IMAGES.photo2, caption: "Gulps n' Bites Vendor Stand" },
  { img: IMAGES.photo1, caption: 'Team & Wristband Check-In' },
  { img: IMAGES.photo6, caption: 'Street & Campus Crew' },
  { img: IMAGES.photo7, caption: 'Backstage & Night Vibes' },
  { img: IMAGES.photo3, caption: 'VIP Wristband Style' },
  { img: IMAGES.photo8, caption: 'Festival Arrivals' },
  { img: IMAGES.photo9, caption: 'Digital Pass Check-In' },
  { img: IMAGES.photo10, caption: 'Fiesta Fest Ghana Crew' }
];

let cart = [];
let issuedTickets = [{ passId: 'FF-DEMO27', name: 'Kwame Boateng', phone: '0256878778', event: 'Fiesta Fest — Accra, Ghana (2027)', itemsSummary: '1x VIP Lounge Pass', total: 200, method: 'MTN MoMo', rep: 'FF-NUTI-482', commission: 20, issuedAt: '2026-12-04', checkedIn: false }];
const REPS = [];
let VENDORS = [{ vendorId: 'VND-GULP27', brand: "Gulps n' Bites", category: 'Drinks & Cocktails', contactName: 'Kofi Mensah', phone: '0256878778', items: 'Signature slushies, cocktails, and small chops', fee: 500, method: 'MTN MoMo', checkedIn: false, sales: [{ item: '3x Signature Slushies', amount: 120, time: '8:15 PM' }, { item: '2x Grill Combos', amount: 160, time: '9:05 PM' }] }];
let siteContent = { badge: 'FIESTA FEST / 2027 EDITION / ACCRA, GHANA', title: "ACCRA'S WILDEST\nFIESTA IS BACK.", subtitle: 'Tickets are on sale now. Live DJs, VIP lounges, street food vendors, and instant QR check-in.', ctaTitle: '2027 EDITION · ACCRA, GHANA', phone: '0256878778', ussdCode: '*928*24#' };

try {
  const st = localStorage.getItem('fiesta_issued_tickets'); if (st) issuedTickets = JSON.parse(st);
  const sv = localStorage.getItem('fiesta_vendors_list'); if (sv) VENDORS = JSON.parse(sv);
  if (sp) { const pMap = JSON.parse(sp); TIERS.forEach(t => { if (pMap[t.id]) t.price = Number(pMap[t.id]); }); Object.keys(TIER_MAP).forEach(k => { if (pMap[k]) TIER_MAP[k].price = Number(pMap[k]); }); }
} catch (e) {}

    function logActivity() {}
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  el.classList.remove('hidden'); el.classList.add('flex');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('flex'); }, 2800);
}

// Mobile Menu
const mobileNav = document.getElementById('mobile-nav');
document.getElementById('mobile-menu-btn').addEventListener('click', () => {
  const isOpen = !mobileNav.classList.toggle('hidden');
  document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', String(isOpen));
});
document.querySelectorAll('.mobile-link').forEach(l => l.addEventListener('click', () => mobileNav.classList.add('hidden')));

// Hero Carousel
let currentSlide = 0; const slides = document.querySelectorAll('.hero-slide'); let slideTimer = null;
function goToSlide(idx) {
  currentSlide = (idx + slides.length) % slides.length;
  slides.forEach((s, i) => { s.style.opacity = i === currentSlide ? '1' : '0'; });
  document.getElementById('hero-counter').textContent = `0${currentSlide + 1} / 0${slides.length}`;
}
function resetCarousel() { if (slideTimer) clearInterval(slideTimer); slideTimer = setInterval(() => goToSlide(currentSlide + 1), 6000); }
document.getElementById('hero-prev').addEventListener('click', () => { goToSlide(currentSlide - 1); resetCarousel(); });
document.getElementById('hero-next').addEventListener('click', () => { goToSlide(currentSlide + 1); resetCarousel(); });
resetCarousel();

// Quick Ticket Box
let quickQty = 1; const quickTierEl = document.getElementById('quick-tier');
function updateQuickBox() {
  const price = TIER_MAP[quickTierEl.value].price;
  document.getElementById('quick-qty-val').textContent = String(quickQty);
  document.getElementById('quick-total').textContent = `GHS ${price * quickQty}`;
}
quickTierEl.addEventListener('change', updateQuickBox);
document.getElementById('quick-qty-minus').addEventListener('click', () => { if (quickQty > 1) { quickQty -= 1; updateQuickBox(); } });
document.getElementById('quick-qty-plus').addEventListener('click', () => { if (quickQty < 10) { quickQty += 1; updateQuickBox(); } });
document.getElementById('quick-buy-btn').addEventListener('click', () => { addToCart(document.getElementById('quick-event').value, quickTierEl.value, quickQty); openCheckoutModal(); });
document.getElementById('tilted-ticket-card').addEventListener('click', () => { addToCart(document.getElementById('quick-event').value, quickTierEl.value, quickQty); openCheckoutModal(); });

// Tiers
function renderTiers() {
  document.getElementById('tiers-grid').innerHTML = TIERS.map(t => `
    <article class="rounded-3xl overflow-hidden bg-white/75 backdrop-blur-md border border-white shadow-sm flex flex-col">
      <div class="aspect-[4/3] overflow-hidden relative">
        <img src="${t.img}" alt="${t.name}" class="w-full h-full object-cover object-top" />
        <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#1E1233] text-white font-mono text-[10px] font-bold">${t.badge}</span>
      </div>
      <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div class="flex items-baseline justify-between gap-2 mb-1.5">
            <h4 class="text-lg font-black uppercase text-[#1E1233]">${t.name}</h4>
            <span class="text-xl font-black text-[#FF6B3D]">GHS ${t.price}</span>
          </div>
          <p class="text-xs text-[#6B5E82]">${t.description}</p>
        </div>
        <div class="flex gap-2">
          <button type="button" data-tier-id="${t.id}" class="buy-tier-btn flex-1 py-2.5 rounded-full bg-[#1E1233] text-white font-mono text-xs font-bold uppercase">GET TICKETS &#8599;</button>
          <button type="button" data-tier-id="${t.id}" class="add-tier-btn px-4 py-2.5 rounded-full border border-[#1E1233]/20 font-mono text-xs font-bold">+ CART</button>
        </div>
      </div>
    </article>
  `).join('');
  document.querySelectorAll('.buy-tier-btn').forEach(b => b.addEventListener('click', () => { addToCart(document.getElementById('tier-event-switch').value, b.dataset.tierId, 1); openCheckoutModal(); }));
  document.querySelectorAll('.add-tier-btn').forEach(b => b.addEventListener('click', () => { addToCart(document.getElementById('tier-event-switch').value, b.dataset.tierId, 1); showToast(`Added ${TIER_MAP[b.dataset.tierId].name}`); }));
}
renderTiers();

// Cart & Checkout
function addToCart(eventId, tierId, qty) {
  const ex = cart.find(c => c.eventId === eventId && c.tierId === tierId);
  if (ex) ex.qty = Math.min(10, ex.qty + qty);
  else cart.push({ id: `${eventId}__${tierId}`, eventId, tierId, eventName: EVENT_NAMES[eventId] || 'Fiesta Fest — Accra, Ghana (2027)', tierName: TIER_MAP[tierId].name, price: TIER_MAP[tierId].price, qty });
      updateCartUI();
}
function updateCartUI() {
  document.getElementById('cart-count-badge').textContent = String(cart.reduce((s, i) => s + i.qty, 0));
  const listEl = document.getElementById('cart-items-list');
  const submitBtn = document.getElementById('checkout-submit-btn');
  if (!cart.length) { listEl.innerHTML = `<div class="p-4 rounded-2xl bg-[#F4F6FF] text-xs text-[#6B5E82] text-center">Cart is empty.</div>`; document.getElementById('checkout-total').textContent = 'GHS 0'; submitBtn.disabled = true; submitBtn.classList.add('opacity-50'); return; }
  submitBtn.disabled = false; submitBtn.classList.remove('opacity-50');
  document.getElementById('checkout-total').textContent = `GHS ${cart.reduce((s, i) => s + i.price * i.qty, 0)}`;
  listEl.innerHTML = cart.map(it => `
    <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F4F6FF] border border-[#1E1233]/10">
      <div><div class="text-sm font-bold">${it.tierName}</div><div class="text-xs text-[#6B5E82]">${it.eventName} · GHS ${it.price}</div></div>
      <div class="flex items-center gap-2">
        <button type="button" data-cart-dec="${it.id}" class="cart-dec w-7 h-7 rounded-full bg-white border border-[#1E1233]/15 text-xs font-bold">-</button>
        <span class="text-sm font-mono font-bold">${it.qty}</span>
        <button type="button" data-cart-inc="${it.id}" class="cart-inc w-7 h-7 rounded-full bg-white border border-[#1E1233]/15 text-xs font-bold">+</button>
      </div>
    </div>
  `).join('');
  document.querySelectorAll('.cart-dec').forEach(b => b.addEventListener('click', () => { const it = cart.find(c => c.id === b.dataset.cartDec); if (!it) return; it.qty -= 1; if (it.qty <= 0) cart = cart.filter(c => c.id !== it.id); updateCartUI(); }));
  document.querySelectorAll('.cart-inc').forEach(b => b.addEventListener('click', () => { const it = cart.find(c => c.id === b.dataset.cartInc); if (it) { it.qty = Math.min(10, it.qty + 1); updateCartUI(); } }));
}

function buildQrSvg(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) { hash ^= seed.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  const size = 13; let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isCorner = (r < 4 && c < 4) || (r < 4 && c >= size - 4) || (r >= size - 4 && c < 4);
      let fill = false;
      if (isCorner) { const lr = r < 4 ? r : r - (size - 4), lc = c < 4 ? c : c - (size - 4); fill = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2); }
      else { hash ^= (r * 31 + c * 17); hash = Math.imul(hash, 16777619); fill = (hash >>> 0) % 2 === 0; }
      if (fill) rects += `<rect x="${c * 8 + 8}" y="${r * 8 + 8}" width="7" height="7" rx="1" fill="#1E1233" />`;
    }
  }
  return `<svg viewBox="0 0 120 120" class="w-24 h-24 bg-white p-1.5 rounded-xl border border-[#1E1233]/15 shrink-0">${rects}</svg>`;
}

function renderPassCard(t) {
  return `
    <div class="rounded-2xl bg-white border border-[#1E1233]/15 p-4 flex flex-col sm:flex-row items-center gap-4 text-[#1E1233]">
      ${buildQrSvg(t.passId)}
      <div class="flex-1 text-center sm:text-left space-y-1">
        <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span class="px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-[10px] font-bold">${t.checkedIn ? 'USED' : 'PAYMENT NOT CONFIRMED'}</span>
          <span class="font-mono text-xs font-bold text-[#FF6B3D]">${t.passId}</span>
        </div>
        <h4 class="font-black">${escapeHtml(t.event)}</h4>
        <p class="text-xs font-semibold">${escapeHtml(t.itemsSummary)} &middot; GHS ${t.total}</p>
        <p class="text-xs text-[#6B5E82]">${escapeHtml(t.name)} (${escapeHtml(t.phone)}) &middot; ${escapeHtml(t.method)}${t.rep ? ` &middot; Rep: ${escapeHtml(t.rep)}` : ''}</p>
      </div>
    </div>
  `;
}

const checkoutModal = document.getElementById('checkout-modal');
let lastPassId = '';
function openCheckoutModal() {
  if (!cart.length) addToCart('fiesta-fest-2', 'early-bird', 1);
  updateCartUI();
  document.getElementById('checkout-form').classList.remove('hidden');
  document.getElementById('checkout-success').classList.add('hidden');
  checkoutModal.classList.remove('hidden'); checkoutModal.classList.add('flex');
}
['open-cart-btn', 'open-ticket-btn', 'hero-buy-btn', 'cta-ticket-btn'].forEach(id => document.getElementById(id).addEventListener('click', openCheckoutModal));
document.getElementById('close-checkout-modal').addEventListener('click', () => { checkoutModal.classList.add('hidden'); checkoutModal.classList.remove('flex'); });
document.getElementById('clear-cart-btn').addEventListener('click', () => { cart = []; updateCartUI(); });

document.getElementById('copy-pass-id-btn').addEventListener('click', () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lastPassId).catch(() => {}); showToast(`Copied ${lastPassId}`); });
document.getElementById('checkout-done-btn').addEventListener('click', () => { checkoutModal.classList.add('hidden'); checkoutModal.classList.remove('flex'); });

// Events & Gallery
let activeFilter = 'all';
function renderEvents() {
  const list = activeFilter === 'all' ? EVENTS : EVENTS.filter(e => e.status === activeFilter);
  document.getElementById('events-grid').innerHTML = list.map(ev => `
    <article class="rounded-3xl overflow-hidden bg-white/75 backdrop-blur-md border border-white shadow-sm flex flex-col">
      <div class="aspect-[16/10] overflow-hidden"><img src="${ev.img}" alt="${escapeHtml(ev.title)}" class="w-full h-full object-cover object-top" /></div>
      <div class="p-5 flex-1 flex flex-col justify-between space-y-2">
        <div>
          <div class="flex justify-between font-mono text-[10px] font-bold mb-1"><span class="text-[#FF6B3D]">${escapeHtml(ev.date)}</span><span class="text-[#6B5E82]">${ev.status === 'upcoming' ? 'ON SALE' : 'PAST'}</span></div>
          <h4 class="text-lg font-black uppercase text-[#1E1233]">${escapeHtml(ev.title)}</h4>
          <p class="text-xs text-[#6B5E82]">${escapeHtml(ev.venue)} &middot; ${escapeHtml(ev.tag)}</p>
        </div>
        ${ev.status === 'upcoming' ? `<button type="button" data-ev-buy="${ev.id}" class="ev-buy-btn text-left font-mono text-xs font-bold text-[#1E1233] underline">GET TICKETS &#8599;</button>` : ''}
      </div>
    </article>
  `).join('');
  document.querySelectorAll('.ev-buy-btn').forEach(b => b.addEventListener('click', () => { addToCart(b.dataset.evBuy, 'early-bird', 1); openCheckoutModal(); }));
}
document.querySelectorAll('.event-filter-btn').forEach(b => b.addEventListener('click', () => {
  activeFilter = b.dataset.filter;
  document.querySelectorAll('.event-filter-btn').forEach(x => { x.className = 'event-filter-btn px-4 py-1.5 rounded-full font-mono text-xs font-bold bg-white/70 text-[#1E1233]'; });
  b.className = 'event-filter-btn px-4 py-1.5 rounded-full font-mono text-xs font-bold bg-[#1E1233] text-white';
  renderEvents();
}));
renderEvents();

document.getElementById('gallery-grid').innerHTML = GALLERY.map((g, i) => `
  <button type="button" data-gallery-idx="${i}" class="gallery-item group relative aspect-[4/3] rounded-2xl overflow-hidden border-2 border-white/80 shadow-sm">
    <img src="${g.img}" alt="${g.caption}" class="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" />
  </button>
`).join('');
document.querySelectorAll('.gallery-item').forEach(b => b.addEventListener('click', () => {
  const g = GALLERY[Number(b.dataset.galleryIdx)];
  document.getElementById('lightbox-img').src = g.img;
  document.getElementById('lightbox-caption').textContent = g.caption;
  document.getElementById('lightbox-modal').classList.remove('hidden'); document.getElementById('lightbox-modal').classList.add('flex');
}));
document.getElementById('close-lightbox').addEventListener('click', () => { document.getElementById('lightbox-modal').classList.add('hidden'); document.getElementById('lightbox-modal').classList.remove('flex'); });

// QR Lookup
function renderLookup(q) {
  const norm = (q || '').trim().toUpperCase();
  const m = norm ? issuedTickets.find(t => t.passId.toUpperCase() === norm || t.phone.replace(/\s+/g, '') === norm) : issuedTickets[0];
  document.getElementById('lookup-result').innerHTML = m ? renderPassCard(m) : `<p class="text-xs text-[#6B5E82] text-center py-4">No pass found for <strong>${escapeHtml(q)}</strong>. Try <strong>FF-DEMO27</strong>.</p>`;
}
document.getElementById('lookup-form').addEventListener('submit', (e) => { e.preventDefault(); renderLookup(document.getElementById('lookup-query').value); });
document.getElementById('fill-demo-pass').addEventListener('click', () => { document.getElementById('lookup-query').value = 'FF-DEMO27'; renderLookup('FF-DEMO27'); });
renderLookup('FF-DEMO27');

// Section 05 Tabs (Rep Portal | Vendor Portal | Volunteer & Partner)
function switchInvolvedTab(tab) {
  document.querySelectorAll('.inv-tab-btn').forEach(b => {
    const active = b.dataset.invTab === tab;
    b.className = active
      ? 'inv-tab-btn px-4 py-2 rounded-full font-mono text-xs font-bold uppercase bg-[#FFF3EB] text-[#1E1233]'
      : 'inv-tab-btn px-4 py-2 rounded-full font-mono text-xs font-bold uppercase bg-white/10 text-white hover:bg-white/20';
  });
  ['vendor', 'crew'].forEach(t => document.getElementById(`inv-panel-${t}`).classList.toggle('hidden', t !== tab));
}
document.querySelectorAll('.inv-tab-btn').forEach(b => b.addEventListener('click', () => switchInvolvedTab(b.dataset.invTab)));
['menu-vp-btn', 'open-vendor-portal-btn', 'footer-vp-btn'].forEach(id => document.getElementById(id).addEventListener('click', () => { switchInvolvedTab('vendor'); document.getElementById('involved').scrollIntoView({ behavior: 'smooth' }); }));

// Vendors (GHS 500)
let lastVendorId = '';
function renderVendorPassCard(v) {
  return `
    <div class="rounded-2xl bg-white border border-[#1E1233]/15 p-4 flex flex-col sm:flex-row items-center gap-4 text-[#1E1233]">
      ${buildQrSvg(v.vendorId)}
      <div class="flex-1 text-center sm:text-left space-y-1">
        <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span class="px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-[10px] font-bold">AWAITING PAYMENT · GHS ${v.fee}</span>
          <span class="font-mono text-xs font-bold text-[#FF6B3D]">${v.vendorId}</span>
        </div>
        <h4 class="font-black">${escapeHtml(v.brand)}</h4>
        <p class="text-xs text-[#6B5E82]">${escapeHtml(v.category)} &middot; ${escapeHtml(v.items)}</p>
      </div>
    </div>
  `;
}
document.getElementById('vendor-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const vendorId = 'VND-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const v = { vendorId, brand: document.getElementById('vendor-brand').value.trim(), category: document.getElementById('vendor-category').value, contactName: document.getElementById('vendor-contact-name').value.trim(), phone: document.getElementById('vendor-phone').value.trim(), items: document.getElementById('vendor-items').value.trim(), fee: 500, method: document.querySelector('input[name="vendor-pay"]:checked').value, checkedIn: false, sales: [] };
  VENDORS.unshift(v);
  try { localStorage.setItem('fiesta_vendors_list', JSON.stringify(VENDORS)); } catch (err) {}
  lastVendorId = vendorId;
  document.getElementById('vendor-pass-card').innerHTML = renderVendorPassCard(v);
  document.getElementById('vendor-form').classList.add('hidden');
  document.getElementById('vendor-confirmation').classList.remove('hidden');
  logActivity('VENDOR', `${v.brand} (${vendorId}) booked stand for GHS 500`);
  showToast(`Vendor Stand ${vendorId} confirmed!`);
});
document.getElementById('copy-vendor-id-btn').addEventListener('click', () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lastVendorId).catch(() => {}); showToast(`Copied ${lastVendorId}`); });
document.getElementById('go-vendor-portal-btn').addEventListener('click', () => { switchInvolvedTab('vendor'); renderVendorDashboard(lastVendorId); document.getElementById('involved').scrollIntoView({ behavior: 'smooth' }); });
document.getElementById('vendor-another-btn').addEventListener('click', () => { document.getElementById('vendor-form').reset(); document.getElementById('vendor-confirmation').classList.add('hidden'); document.getElementById('vendor-form').classList.remove('hidden'); });

let activeVendorId = '';
function renderVendorDashboard(vid) {
  const v = VENDORS.find(x => x.vendorId.toUpperCase() === vid.toUpperCase());
  if (!v) { document.getElementById('vendor-login-error').classList.remove('hidden'); return; }
  activeVendorId = v.vendorId; if (!v.sales) v.sales = [];
  document.getElementById('vendor-login-error').classList.add('hidden');
  document.getElementById('vendor-login-view').classList.add('hidden');
  document.getElementById('vendor-dash-view').classList.remove('hidden');
  const gross = v.sales.reduce((s, i) => s + Number(i.amount || 0), 0);
  const net = gross - Number(v.fee || 500);
  document.getElementById('vp-brand-name').textContent = v.brand;
  document.getElementById('vp-vendor-id').textContent = v.vendorId;
  document.getElementById('vp-category').textContent = v.category;
  document.getElementById('vp-kpis').innerHTML = `
    <div class="p-3 rounded-2xl bg-black/30 border border-white/10"><span class="font-mono text-[10px] uppercase text-white/60">Orders</span><div class="text-xl font-black">${v.sales.length}</div></div>
    <div class="p-3 rounded-2xl bg-black/30 border border-[#FF6B3D]/40"><span class="font-mono text-[10px] uppercase text-[#FFAD8D]">Booth Sales</span><div class="text-xl font-black text-[#FFAD8D]">GHS ${gross}</div></div>
    <div class="p-3 rounded-2xl bg-black/30 border border-white/10"><span class="font-mono text-[10px] uppercase text-white/60">Net (After 500)</span><div class="text-xl font-black ${net >= 0 ? 'text-green-400' : ''}">GHS ${net}</div></div>
  `;
  document.getElementById('vp-sales-body').innerHTML = v.sales.length
    ? v.sales.map(si => `<tr><td class="px-3 py-2 font-semibold">${escapeHtml(si.item)}</td><td class="px-3 py-2 font-bold text-[#FFAD8D]">GHS ${si.amount}</td><td class="px-3 py-2 text-white/60">${si.time}</td></tr>`).join('')
    : `<tr><td colspan="3" class="px-3 py-4 text-center text-white/60">No sales logged yet.</td></tr>`;
}
document.getElementById('vendor-login-form').addEventListener('submit', (e) => { e.preventDefault(); renderVendorDashboard(document.getElementById('vendor-login-id').value.trim()); });
document.getElementById('try-gulp-vendor-btn').addEventListener('click', () => { document.getElementById('vendor-login-id').value = 'VND-GULP27'; renderVendorDashboard('VND-GULP27'); });
document.getElementById('vp-switch-btn').addEventListener('click', () => { activeVendorId = ''; document.getElementById('vendor-dash-view').classList.add('hidden'); document.getElementById('vendor-login-view').classList.remove('hidden'); });
document.getElementById('vp-log-sale-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = VENDORS.find(x => x.vendorId === activeVendorId); if (!v) return;
  const item = document.getElementById('vp-sale-item').value.trim();
  const amount = Number(document.getElementById('vp-sale-amount').value) || 0;
  v.sales.unshift({ item, amount, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  try { localStorage.setItem('fiesta_vendors_list', JSON.stringify(VENDORS)); } catch (err) {}
  e.target.reset(); renderVendorDashboard(activeVendorId); logActivity('VENDOR', `${v.brand} logged booth sale: ${item} (GHS ${amount})`);
  showToast(`Recorded GHS ${amount} sale`);
});

document.getElementById('partner-form').addEventListener('submit', (e) => { e.preventDefault(); document.getElementById('partner-form').classList.add('hidden'); document.getElementById('partner-success').classList.remove('hidden'); });

function applySiteContent() {
  document.getElementById('site-hero-badge').textContent = siteContent.badge;
  document.getElementById('site-hero-title').innerHTML = escapeHtml(siteContent.title).replace(/\n/g, '<br />');
  document.getElementById('site-hero-subtitle').textContent = siteContent.subtitle;
  document.getElementById('site-cta-title').textContent = siteContent.ctaTitle;
  document.getElementById('site-cta-phone-text').textContent = siteContent.phone;
  document.getElementById('site-cta-phone').href = 'tel:' + siteContent.phone;
  document.getElementById('site-ussd-code').textContent = siteContent.ussdCode || '*928*24#';
  document.getElementById('ussd-modal-code').textContent = siteContent.ussdCode || '*928*24#';
}
applySiteContent();

function syncEventDropdowns() {
  const up = EVENTS.filter(e => e.status === 'upcoming'); const list = up.length ? up : EVENTS;
  EVENT_NAMES = {}; list.forEach(e => { EVENT_NAMES[e.id] = `${e.title} (${e.date})`; });
  const opts = list.map(e => `<option value="${e.id}">${escapeHtml(e.title)} · ${escapeHtml(e.date)}</option>`).join('');
  document.getElementById('quick-event').innerHTML = opts; document.getElementById('tier-event-switch').innerHTML = opts;
}
syncEventDropdowns();

// Interactive USSD Dial Simulator
const ussdModal = document.getElementById('ussd-modal');
const ussdScreen = document.getElementById('ussd-screen');
const ussdForm = document.getElementById('ussd-form');
const ussdInput = document.getElementById('ussd-input');
let ussdState = { step: 1 };

function openUssdModal() {
  ussdState = { step: 1 };
  ussdForm.classList.remove('hidden');
  ussdScreen.textContent = `Welcome to Fiesta Fest Accra!\n1. Early Bird (GHS ${TIER_MAP['early-bird'].price})\n2. Regular (GHS ${TIER_MAP['regular'].price})\n3. VIP Lounge (GHS ${TIER_MAP['vip-lounge'].price})`;
  ussdModal.classList.remove('hidden'); ussdModal.classList.add('flex');
  ussdInput.value = ''; ussdInput.focus();
}
document.getElementById('open-ussd-sim-btn').addEventListener('click', openUssdModal);
document.getElementById('close-ussd-modal').addEventListener('click', () => { ussdModal.classList.add('hidden'); ussdModal.classList.remove('flex'); });

ussdForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = ussdInput.value.trim();
  ussdInput.value = '';
  if (ussdState.step === 1) {
    const map = { '1': 'early-bird', '2': 'regular', '3': 'vip-lounge' };
    const tid = map[val];
    if (!tid) { ussdScreen.textContent = 'Invalid choice. Reply 1, 2, or 3.'; return; }
    ussdState.tierId = tid; ussdState.tier = TIER_MAP[tid]; ussdState.step = 2;
    ussdScreen.textContent = `${ussdState.tier.name} (GHS ${ussdState.tier.price})\nEnter quantity (1 - 10):`;
  } else if (ussdState.step === 2) {
    const qty = parseInt(val, 10);
    if (isNaN(qty) || qty < 1 || qty > 10) { ussdScreen.textContent = 'Enter a valid quantity (1 - 10):'; return; }
    ussdState.qty = qty; ussdState.total = qty * ussdState.tier.price; ussdState.rep = ''; ussdState.step = 4;
    ussdScreen.textContent = `${qty} x ${ussdState.tier.name}\nTotal: GHS ${ussdState.total}\n1. Pay with MoMo\n2. Cancel`;
  } else if (ussdState.step === 4) {
    ussdForm.classList.add('hidden');
    if (val !== '1') { ussdScreen.textContent = 'Booking cancelled.'; return; }
    const passId = 'FF-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const ticket = { passId, name: 'USSD Buyer', phone: '0240000000', event: EVENT_NAMES['fiesta-fest-2'] || 'Fiesta Fest — Accra, Ghana (2027)', itemsSummary: `${ussdState.qty}x ${ussdState.tier.name}`, total: ussdState.total, method: 'MoMo USSD', rep: ussdState.rep, commission: ussdState.rep ? Number((ussdState.total * 0.10).toFixed(2)) : 0, issuedAt: new Date().toISOString().slice(0, 10), checkedIn: false };
    issuedTickets.unshift(ticket);
    try { localStorage.setItem('fiesta_issued_tickets', JSON.stringify(issuedTickets)); } catch (err) {}
    renderLookup(passId);
    ussdScreen.textContent = `MoMo Prompt Approved!\nPass ID: ${passId}\nView your QR pass under Find My QR Pass on the site.`;
    logActivity('TICKET', `USSD purchase ${passId} (${ussdState.qty}x ${ussdState.tier.name}) for GHS ${ussdState.total}`);
    showToast(`USSD Pass ${passId} issued!`);
  }
});

const observer = new IntersectionObserver((entries) => entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('visible'); }), { threshold: 0.08 });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

updateCartUI();
if (window.lucide) window.lucide.createIcons();
  
/* ---------- Paystack checkout and Rep Portal ---------- */
async function api(body) {
  if (!API_URL.startsWith('https://')) throw new Error('Payments are not set up yet.');
  const res = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(body) })).json();
  if (res.error) throw new Error(res.error);
  return res;
}
const params = new URLSearchParams(location.search);
if (params.get('rep')) { try { localStorage.setItem('ff_rep', params.get('rep').toUpperCase()); } catch (e) {} }
function savedRep() {
  try { return localStorage.getItem('ff_rep') || ''; } catch (e) { return (params.get('rep') || '').toUpperCase(); }
}

document.getElementById('checkout-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!cart.length) return;
  const button = document.getElementById('checkout-submit-btn');
  button.disabled = true;
  try {
    const value = (id) => document.getElementById(id).value.trim();
    const res = await api({ action: 'pay', name: value('buyer-name'), phone: value('buyer-phone'), email: value('buyer-email'),
      rep: savedRep(), items: cart.map(i => ({ tierId: i.tierId, qty: i.qty })) });
    location.href = res.url;
  } catch (err) { showToast(err.message); button.disabled = false; }
});
document.getElementById('buyer-email').required = true;
const payChoice = document.querySelector('[name="pay-method"]');
if (payChoice) payChoice.closest('label').parentElement.classList.add('hidden'); // chosen on Paystack's page

function popup(html) {
  let box = document.getElementById('rep-popup');
  if (!box) {
    box = document.createElement('div');
    box.id = 'rep-popup';
    document.body.appendChild(box);
  }
  box.className = 'fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4';
  box.innerHTML = `<div class="bg-white text-[#1E1233] rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3">
    <button type="button" class="text-xs font-bold underline" onclick="document.getElementById('rep-popup').className='hidden'">Close</button>${html}</div>`;
}
const FIELD = 'w-full rounded-xl border px-3 py-2.5 text-sm';
const BTN = 'px-5 py-2.5 rounded-full bg-[#1E1233] text-white text-xs font-bold';

function repLogin() {
  popup(`<h3 class="text-xl font-black">Rep Portal</h3><form id="rp-form" class="space-y-3">
    <input id="rp-code" required placeholder="Your rep code" class="${FIELD}">
    <input id="rp-pin" type="password" required placeholder="PIN" class="${FIELD}">
    <button class="${BTN}">Log in</button></form>`);
  document.getElementById('rp-form').addEventListener('submit', (e) => {
    e.preventDefault();
    repView({ action: 'rep', code: document.getElementById('rp-code').value.trim(), pin: document.getElementById('rp-pin').value });
  });
}
async function repView(login) {
  try {
    const r = await api(login);
    const link = `${location.origin}${location.pathname}?rep=${encodeURIComponent(r.code)}`;
    popup(`<h3 class="text-xl font-black">${escapeHtml(r.name)}</h3>
      <p>Paid orders: <b>${r.sales}</b><br>Total earned: <b>GHS ${r.earned}</b><br>Available: <b>GHS ${r.balance}</b></p>
      <input readonly value="${escapeHtml(link)}" class="${FIELD}" onclick="this.select()">
      <a class="underline font-bold text-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Get your Fiesta Fest tickets: ' + link)}">Share on WhatsApp</a>
      <button id="rp-withdraw" class="${BTN} block disabled:opacity-40" ${r.balance >= 100 ? '' : 'disabled'}>Withdraw (GHS 100 minimum)</button>`);
    document.getElementById('rp-withdraw').addEventListener('click', (e) => {
      e.target.disabled = true;
      repView({ ...login, withdraw: true }).then(() => showToast('Withdrawal requested'));
    });
  } catch (err) { showToast(err.message); }
}
document.querySelectorAll('.rep-open').forEach(b => b.addEventListener('click', repLogin));
if (location.hash === '#rep-portal') repLogin();
const ussdButton = document.getElementById('open-ussd-sim-btn');
if (ussdButton) ussdButton.classList.add('hidden'); // demo only: it issues passes without payment

const reference = params.get('reference');
if (reference) {
  popup('<p>Checking your payment…</p>');
  api({ action: 'verify', reference }).then(t => {
    popup(`<h3 class="text-xl font-black">Payment received</h3><p>${escapeHtml(t.name)}<br>${escapeHtml(t.items)} · GHS ${t.total}<br>Pass ID: <b>${escapeHtml(t.passId)}</b></p>
      <div id="rp-qr"></div><p class="text-sm">Screenshot this and show it at the gate.</p>`);
    if (window.QRCode) new QRCode(document.getElementById('rp-qr'), { text: t.passId, width: 180, height: 180 });
  }).catch(err => popup(`<p>${escapeHtml(err.message)}. If money left your account, keep this reference: <b>${escapeHtml(reference)}</b></p>`));
}
