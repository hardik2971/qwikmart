// Builds the CodeCanyon screenshot set: one HTML slide per screenshot, rendered to PNG with headless Chrome.
//   node store/screenshots/_source/build.mjs            (all slides)
//   node store/screenshots/_source/build.mjs 03 07      (only slides whose name starts with 03 / 07)
// Output: store/screenshots/NN-name.png (1920 x 1200). Source images: store/images, logos: _source/brand.
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, '..');
const IMG = resolve(here, '../../images');
const TMP = resolve(here, 'html');
mkdirSync(TMP, { recursive: true });
const W = 1920, H = 1200;

const img = (f) => pathToFileURL(resolve(IMG, f)).href;
const S = (n) => img(n === 0 ? 'Samsung.png' : `Samsung (${n}).png`);
const LOGO = pathToFileURL(resolve(here, 'brand/logo-wordmark.png')).href;

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);

// ---------- icons (lucide-style strokes) ----------
const ICON = {
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  map: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>',
  wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  gift: '<path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  bike: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM12 17.5V14l-3-3 4-3 2 3h2"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
  lang: '<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  spark: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  store: '<path d="M3 9 4.5 3h15L21 9M3 9v12h18V9M3 9h18M9 21v-6h6v6"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
const icon = (n, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;

// ---------- building blocks ----------
const PHONE_RATIO = 2998 / 1462; // Samsung frames in store/images
// Upright phone (no rotation). x/y = top-left.
const phone = (src, { w = 330, x = 0, y = 0, z = 1, dim = false } = {}) =>
  `<img class="phone${dim ? ' dim' : ''}" src="${src}" style="width:${w}px;left:${x}px;top:${y}px;z-index:${z}">`;
// Three upright phones: the middle one larger and in front, the side ones tucked behind it.
const trio = ([a, b, c], { cx = 1330, cy = 600, big = 360, small = 312, gap = 285 } = {}) => {
  const hb = big * PHONE_RATIO, hs = small * PHONE_RATIO;
  return phone(a, { w: small, x: cx - gap - small / 2, y: cy - hs / 2 + 34, z: 1 })
    + phone(c, { w: small, x: cx + gap - small / 2, y: cy - hs / 2 + 34, z: 1 })
    + phone(b, { w: big, x: cx - big / 2, y: cy - hb / 2, z: 3 });
};
// A raw (unframed) phone screenshot, framed in CSS
const rawPhone = (src, { w = 300, x = 0, y = 0, z = 1 } = {}) =>
  `<div class="rawphone" style="width:${w}px;left:${x}px;top:${y}px;z-index:${z}"><img src="${src}"></div>`;
const browser = (src, { w = 1000, h = 640, x = 0, y = 0, z = 1, url = 'admin.yourstore.com' } = {}) =>
  `<div class="browser" style="width:${w}px;height:${h}px;left:${x}px;top:${y}px;z-index:${z}"><div class="bar"><i></i><i></i><i></i><span>${url}</span></div><div class="view"><img src="${src}"></div></div>`;
const floatCard = (src, { w = 340, x = 0, y = 0, z = 5 } = {}) =>
  `<img class="float" src="${src}" style="width:${w}px;left:${x}px;top:${y}px;z-index:${z}">`;
const bullets = (items) =>
  `<ul class="feats">${items.map(([ic, b, t]) => `<li><span class="ic">${icon(ic)}</span><div><b>${b}</b><small>${t}</small></div></li>`).join('')}</ul>`;
const chips = (items) => `<div class="chips">${items.map((c) => `<span>${c}</span>`).join('')}</div>`;
const badge = (ic, t, s, x, y) => `<div class="badge" style="left:${x}px;top:${y}px"><span class="bi">${icon(ic)}</span><div>${t}<small>${s}</small></div></div>`;
const text = ({ eyebrow, title, sub, feats, chipList, top }) => `<div class="text"${top ? ` style="justify-content:flex-start;padding-top:${top}px"` : ''}>
  <div class="logo"><img src="${LOGO}" alt="QwikMart"></div>
  <div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}${feats ? bullets(feats) : ''}${chipList ? chips(chipList) : ''}</div>`;

// ---------- styles (brand: QwikMart blue + orange) ----------
const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
:root{--blue:#1450E0;--blue2:#1E90FF;--navy:#06143F;--orange:#FF7A00;--orange2:#FFB000}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;position:relative;-webkit-font-smoothing:antialiased}
.dark{background:radial-gradient(1100px 900px at 82% 35%,#1E90FF38,transparent 62%),radial-gradient(800px 600px at 0% 100%,#FF7A0026,transparent 60%),linear-gradient(140deg,#040d2e 0%,#0a1f66 55%,#1240b8 100%);color:#fff}
.light{background:radial-gradient(1000px 800px at 88% 25%,#d6e4ff,transparent 62%),radial-gradient(700px 520px at 6% 98%,#ffe9d4,transparent 60%),linear-gradient(160deg,#ffffff 0%,#f1f6ff 100%);color:#0a1a45}
.grid-bg{position:absolute;inset:0;background-image:linear-gradient(currentColor 1px,transparent 1px),linear-gradient(90deg,currentColor 1px,transparent 1px);background-size:64px 64px;opacity:.035;pointer-events:none;-webkit-mask-image:radial-gradient(1200px 900px at 70% 50%,#000,transparent 75%)}
.text{position:absolute;left:110px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center;z-index:10}
.logo{align-self:flex-start;margin-bottom:34px}
.logo img{height:46px;display:block}
.dark .logo{background:#fff;border-radius:16px;padding:12px 18px;box-shadow:0 12px 30px #00000033}
.eyebrow{display:inline-flex;align-self:flex-start;align-items:center;gap:8px;font-size:15px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;padding:8px 16px;border-radius:99px;margin-bottom:22px}
.dark .eyebrow{background:#ffffff12;color:#FFB15C;border:1px solid #FFB15C55}
.light .eyebrow{background:#1450E00f;color:var(--blue);border:1px solid #1450E02e}
h1{font-size:64px;line-height:1.06;font-weight:800;letter-spacing:-.03em}
h1 em{font-style:normal;background:linear-gradient(90deg,var(--orange2),var(--orange) 70%);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{font-size:21px;line-height:1.55;margin-top:22px;max-width:600px}
.dark .sub{color:#dbe6ffd0}.light .sub{color:#46557a}
.feats{list-style:none;margin-top:34px;display:grid;gap:16px}
.feats li{display:flex;gap:16px;align-items:flex-start}
.feats .ic{flex:none;width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center}
.dark .feats .ic{background:#ffffff10;color:#FFB15C;border:1px solid #ffffff22}
.light .feats .ic{background:#fff;color:var(--blue);box-shadow:0 6px 18px #1450E01f}
.feats b{display:block;font-size:20px;font-weight:700;margin-top:2px}
.feats small{display:block;font-size:16px;line-height:1.45;margin-top:3px}
.dark .feats small{color:#c3d3fbb8}.light .feats small{color:#5a6888}
.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}
.chips span{font-size:16px;font-weight:700;padding:9px 16px;border-radius:12px}
.dark .chips span{background:#ffffff10;border:1px solid #ffffff26;color:#eef3ff}
.light .chips span{background:#fff;border:1px solid #1450E022;color:#0a1a45;box-shadow:0 4px 12px #1450E012}
.stage{position:absolute;inset:0;z-index:2}
.center .chips{justify-content:center}
.glow{position:absolute;border-radius:50%;filter:blur(10px);z-index:0}
.phone{position:absolute;filter:drop-shadow(0 46px 50px #02081f59) drop-shadow(0 10px 16px #02081f33)}
.rawphone{position:absolute;background:#0b1220;border-radius:46px;padding:12px;box-shadow:0 46px 60px #02081f59,0 10px 16px #02081f33}
.rawphone img{width:100%;display:block;border-radius:36px}
.browser{position:absolute;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 40px 80px #02081f52,0 10px 20px #02081f26;border:1px solid #0a1a4522}
.browser .bar{height:42px;background:#f2f5fb;border-bottom:1px solid #dfe5f1;display:flex;align-items:center;gap:8px;padding:0 16px}
.browser .bar i{width:12px;height:12px;border-radius:50%}
.browser .bar i:nth-child(1){background:#ff5f57}.browser .bar i:nth-child(2){background:#febc2e}.browser .bar i:nth-child(3){background:#28c840}
.browser .bar span{margin-left:18px;flex:1;max-width:420px;background:#fff;border:1px solid #dfe5f1;border-radius:8px;font-size:14px;color:#5a6888;padding:5px 12px}
.browser .view{position:absolute;top:42px;left:0;right:0;bottom:0;overflow:hidden}
.browser .view img{width:100%;display:block}
.float{position:absolute;filter:drop-shadow(0 24px 34px #02081f38)}
.badge{position:absolute;z-index:20;display:flex;align-items:center;gap:12px;background:#fff;color:#0a1a45;border-radius:18px;padding:14px 20px;box-shadow:0 24px 50px #02081f40;font-size:17px;font-weight:700}
.badge .bi{width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#FFB000,#FF7A00);color:#fff;display:flex;align-items:center;justify-content:center}
.badge small{display:block;font-size:13px;font-weight:600;color:#5a6888}
.stats{position:absolute;left:110px;right:110px;bottom:56px;display:grid;grid-template-columns:repeat(6,1fr);gap:16px;z-index:10}
.stats div{background:#ffffff0e;border:1px solid #ffffff22;border-radius:18px;padding:18px 20px;backdrop-filter:blur(8px)}
.stats b{display:block;font-size:40px;font-weight:800;letter-spacing:-.02em;line-height:1.1;background:linear-gradient(90deg,#FFB000,#FF7A00);-webkit-background-clip:text;background-clip:text;color:transparent}
.stats span{font-size:15px;color:#dbe6ffd9;font-weight:600}
.grid3{position:absolute;right:110px;width:1000px;display:grid;grid-template-columns:repeat(2,1fr);gap:22px;z-index:10}
.mcard{background:#ffffff0c;border:1px solid #ffffff22;border-radius:22px;padding:26px 28px}
.mcard h3{display:flex;align-items:center;gap:12px;font-size:23px;font-weight:800;margin-bottom:10px}
.mcard h3 .ic{width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#FFB000,#FF7A00);color:#fff;display:flex;align-items:center;justify-content:center}
.mcard p{font-size:16px;line-height:1.5;color:#dbe6ffcc}
.mcard .chips{margin-top:14px;gap:8px}.mcard .chips span{font-size:14px;padding:6px 12px;border-radius:9px}
`;
const page = (theme, body, title) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head>
<body class="${theme}"><div class="grid-bg"></div>${body}</body></html>`;

const GATEWAYS = ['Razorpay', 'Stripe', 'PayPal', 'Cashfree', 'PhonePe', 'Paystack', 'PayTabs', 'Midtrans', 'Wallet', 'Cash on Delivery'];

// ---------- slides ----------
const slides = [
  ['01-overview', 'dark', () => `
    ${text({ eyebrow: 'Flutter · Next.js · Firebase', title: 'One platform for <em>quick commerce</em> &amp; eCommerce', sub: 'Customer app, delivery partner app, customer website and Admin, Store &amp; Delivery web panels — all running on one serverless Firebase backend.', top: 110 })}
    <div class="stage">
      ${browser(img('screencapture-qwikmart-admin-web-app-store-dashboard-2026-11-22-08_48_42.png'), { w: 980, h: 560, x: 840, y: 90, url: 'admin.yourstore.com/store/dashboard' })}
      ${trio([S(1), S(25), S(3)], { cx: 1330, cy: 700, big: 300, small: 262, gap: 300 })}
    </div>
    <div class="stats">
      <div><b>2</b><span>Flutter mobile apps</span></div>
      <div><b>3</b><span>Web panels</span></div>
      <div><b>1</b><span>Next.js storefront</span></div>
      <div><b>8</b><span>Online payment gateways</span></div>
      <div><b>36</b><span>Ready-to-add languages</span></div>
      <div><b>0</b><span>Servers to manage</span></div>
    </div>`],

  ['02-customer-app-shop', 'light', () => `
    ${text({ eyebrow: 'Customer app', title: 'Groceries in <em>minutes</em>. Or the whole store.', sub: 'One app, two ways to sell: Quick delivery from the nearest store, or your full eCommerce catalogue — switched with a single tap.', feats: [
      ['bolt', 'Quick &amp; eCommerce modes', 'Separate home screens, stores and delivery promises'],
      ['map', 'Zone-aware catalogue', 'Shoppers only see what their local store can deliver'],
      ['search', 'Search that sells', 'Trending searches, popular categories, instant results'],
      ['star', 'Conversion-ready product pages', 'Variants, offers, ratings and “bought together”'],
    ] })}
    <div class="stage">${trio([S(24), S(1), S(6)])}
      ${badge('bolt', 'Delivery in 8 minutes', 'From the nearest store in the zone', 1200, 1010)}</div>`],

  ['03-customer-app-checkout-payments', 'dark', () => `
    ${text({ eyebrow: 'Checkout &amp; payments', title: 'A checkout built to <em>convert</em>', sub: 'Coupons, wallet, delivery or self-pickup and every popular gateway — with prices and payments verified on the server.', feats: [
      ['card', 'Native Razorpay + 7 more gateways', 'Stripe, PayPal, Cashfree, PhonePe, Paystack, PayTabs, Midtrans'],
      ['gift', 'Coupons &amp; free-delivery nudges', 'Smart prompts that grow the basket size'],
      ['wallet', 'Wallet &amp; Cash on Delivery', 'Pay from wallet balance, with a COD order limit'],
      ['box', 'Tax invoices as PDF', 'Available in the app, on the website and in the admin'],
    ] })}
    <div class="stage">${trio([S(7), S(18), S(17)], { cy: 540 })}
      <div class="center" style="position:absolute;left:860px;right:90px;bottom:62px;z-index:5">${chips(GATEWAYS)}</div></div>`],

  ['04-customer-app-tracking-wallet', 'light', () => `
    ${text({ eyebrow: 'After the order', title: 'Live tracking, <em>rewards</em> &amp; reviews', sub: 'Customers watch their rider on the map, receive a secure hand-over code and keep coming back for rewards.', feats: [
      ['map', 'Live rider tracking', 'Real-time map, ETA and one-tap call to the rider'],
      ['key', 'Delivery OTP', 'Orders are released only with the customer’s code'],
      ['gift', 'Refer &amp; Earn', 'Referral codes with wallet rewards for both friends'],
      ['star', 'Ratings &amp; reviews', 'Stars, written reviews and photos for every product'],
    ] })}
    <div class="stage">${trio([S(5), S(25), S(19)])}
      ${badge('bike', 'Live rider location', 'Updated while the rider is on the way', 1190, 1010)}</div>`],

  ['05-delivery-app-orders', 'dark', () => `
    ${text({ eyebrow: 'Delivery partner app', title: 'Accept. Pick up. <em>Deliver.</em>', sub: 'A guided flow for riders — go online, accept nearby orders, navigate to the store and the customer, and close with an OTP.', feats: [
      ['bike', 'Online / offline in one tap', 'Live location runs as a foreground service while online'],
      ['map', 'One-tap directions', 'Pickup and drop details with a live route map'],
      ['key', 'OTP-secured hand-over', 'Cash to collect is confirmed before closing the order'],
      ['undo', 'Return pickups', 'Approved returns are assigned to riders for collection'],
    ] })}
    <div class="stage">${trio([S(3), S(10), S(9)])}</div>`],

  ['06-delivery-app-earnings', 'light', () => `
    ${text({ eyebrow: 'Delivery partner app', title: 'Earnings riders can <em>trust</em>', sub: 'Every delivered order credits the rider’s commission. Cash in hand, earnings and payouts are tracked end to end.', feats: [
      ['chart', 'Earnings dashboard', 'Today, this week, this month and all time'],
      ['cash', 'COD cash collection', 'Cash in hand per rider, settled with the admin'],
      ['wallet', 'Wallet &amp; withdrawals', 'Request payouts and follow their status'],
      ['users', 'Self-registration', 'Licence and ID upload with admin approval'],
    ] })}
    <div class="stage">${trio([S(16), S(13), S(12)])}
      ${badge('cash', 'Commission on every order', 'Credited automatically on delivery', 1170, 1010)}</div>`],

  ['07-admin-panel', 'light', () => `
    ${text({ eyebrow: 'Admin panel', title: 'Run every store from <em>one panel</em>', sub: 'Orders, catalogue, stores, riders, customers, marketing and reports — with roles and permissions for your whole team.', feats: [
      ['box', 'Unified order management', 'Status flow, rider assignment, invoices and returns'],
      ['store', 'Multi-store catalogue', 'Per-store stock and prices, bulk upload, AI descriptions'],
      ['shield', 'Roles &amp; permissions', 'Granular staff access and a dedicated Store panel'],
      ['chart', 'Reports with CSV export', 'Sales, products, tax, stores, riders, Quick vs eCommerce'],
    ] })}
    <div class="stage">
      ${browser(img('screencapture-qwikmart-admin-web-app-admin-products-2026-11-22-08_41_45.png'), { w: 940, h: 600, x: 880, y: 130, z: 1, url: 'admin.yourstore.com/admin/products' })}
      ${browser(img('screencapture-qwikmart-admin-web-app-admin-orders-view-DYhBPJtZj3eTCpcrRIDL-2026-11-22-07_49_57.png'), { w: 860, h: 520, x: 830, y: 560, z: 2, url: 'admin.yourstore.com/admin/orders/view' })}
      ${floatCard(img('Generate with AI.png'), { w: 330, x: 1530, y: 760, z: 4 })}
    </div>`],

  ['08-home-builder-zones', 'dark', () => `
    ${text({ eyebrow: 'Home Builder &amp; zones', title: 'Design the home screen, <em>per zone</em>', sub: 'Drag-and-drop sections, preview on mobile, tablet and desktop, then publish to the app and website at once.', feats: [
      ['layout', 'Visual Home Builder', 'Banner sliders, category rows, product sliders, brands, grids'],
      ['spark', 'Draft, then publish', 'Prepare a festival layout and go live in one click'],
      ['map', 'Zones drawn on a map', 'Delivery charges, free-delivery limit and per-km pricing'],
      ['bolt', 'Peak-hour surge', 'An extra delivery fee in busy time slots, per zone'],
    ] })}
    <div class="stage">
      ${browser(img('screencapture-qwikmart-admin-web-app-admin-zones-2026-11-22-08_02_18.png'), { w: 900, h: 620, x: 920, y: 120, z: 1, url: 'admin.yourstore.com/admin/zones' })}
      ${floatCard(img('Mumbai quick layout editor.png'), { w: 400, x: 830, y: 420, z: 3 })}
      ${floatCard(img('Live on web and app.png'), { w: 420, x: 1300, y: 640, z: 4 })}
      ${floatCard(img('Mumbai zone pricing.png'), { w: 420, x: 1400, y: 800, z: 3 })}
    </div>`],

  ['09-website-store-panel', 'light', () => `
    ${text({ eyebrow: 'On the web', title: 'Customer website &amp; <em>Store panel</em>', sub: 'A fast Next.js storefront with the same catalogue, cart and wallet as the app — plus a dedicated panel for every store owner.', feats: [
      ['globe', 'Next.js customer website', 'SEO-friendly pages, phone OTP login, every gateway'],
      ['store', 'Store panel', 'Owners manage their own orders, products, stock and staff'],
      ['bike', 'Delivery Boy web panel', 'Riders can also work from a laptop or tablet'],
      ['shield', 'Secure by design', 'Firestore rules enforce every permission on the server'],
    ] })}
    <div class="stage">
      ${browser(img('screencapture-qwikmart-admin-web-app-store-dashboard-2026-11-22-08_48_42.png'), { w: 960, h: 620, x: 860, y: 110, z: 1, url: 'admin.yourstore.com/store/dashboard' })}
      ${rawPhone(img('qwikmart-infidec.web.app_(iPhone 16 Pro Max).png'), { w: 270, x: 1190, y: 500, z: 3 })}
      ${rawPhone(img('qwikmart-infidec.web.app_(iPhone 16 Pro Max) (1).png'), { w: 270, x: 1500, y: 500, z: 2 })}
    </div>`],

  ['10-built-for-your-market', 'dark', () => `
    ${text({ eyebrow: 'Built for your market', title: 'Ready for <em>any country</em>', sub: 'Sell in several countries with their own currency, time zone, language and payment gateways — all configured from the admin panel.', feats: [
      ['store', 'Multi-store, multi-zone', 'Unlimited stores and delivery zones per country'],
      ['shield', 'Secrets stay on the server', 'Payment, SMTP, SMS and AI keys are Super Admin only'],
    ] })}
    <div class="grid3" style="top:230px">
      <div class="mcard"><h3><span class="ic">${icon('card')}</span>Payments</h3><p>8 online gateways plus wallet and Cash on Delivery, verified server-side.</p>${chips(GATEWAYS.slice(0, 8))}</div>
      <div class="mcard"><h3><span class="ic">${icon('lang')}</span>Languages</h3><p>English, Hindi and Arabic (RTL) built in. Add any of 36 languages and translate the website and both apps from the admin panel — no app update.</p></div>
      <div class="mcard"><h3><span class="ic">${icon('globe')}</span>Currency &amp; time zones</h3><p>Each country charges in its own currency and runs surge, promo windows and reports in its own time zone.</p></div>
      <div class="mcard"><h3><span class="ic">${icon('bell')}</span>Notifications</h3><p>Firebase push, SMTP e-mail with editable templates and SMS OTP.</p>${chips(['Firebase OTP', 'Twilio', 'MSG91', 'Fast2SMS', '2Factor'])}</div>
      <div class="mcard"><h3><span class="ic">${icon('spark')}</span>AI content</h3><p>Google Gemini writes product descriptions and translates names into every language.</p></div>
      <div class="mcard"><h3><span class="ic">${icon('shield')}</span>Serverless stack</h3><p>No PHP, no MySQL, no cron. Scales automatically on Google Firebase.</p>${chips(['Flutter', 'Next.js 15', 'Firebase', 'Node 22'])}</div>
    </div>`],
];

const only = process.argv.slice(2);
for (const [name, theme, body] of slides) {
  if (only.length && !only.some((o) => name.startsWith(o))) continue;
  const html = resolve(TMP, `${name}.html`);
  writeFileSync(html, page(theme, body(), name));
  const png = resolve(OUT, `${name}.png`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--user-data-dir=${resolve(TMP, '.chrome')}`, `--window-size=${W},${H}`, '--virtual-time-budget=8000',
    `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'pipe' });
  console.log('✓', `${name}.png`);
}
