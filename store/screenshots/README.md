# QwikMart — CodeCanyon screenshots

Ten 1920 × 1200 PNG screenshots for the CodeCanyon item gallery, in upload order.

| File | Shows | Source images (`store/images/`) |
|---|---|---|
| `01-overview.png` | Platform overview + key numbers | `screencapture-…-store-dashboard…png`, `Samsung (1).png`, `Samsung (25).png`, `Samsung (3).png` |
| `02-customer-app-shop.png` | Customer app: Quick/eCommerce home, search, listing, product | `Samsung (24).png`, `Samsung (1).png`, `Samsung (4).png`, `Samsung (6).png` |
| `03-customer-app-checkout-payments.png` | Checkout, order placed, invoice, payment gateways | `Samsung (7).png`, `Samsung (18).png`, `Samsung (17).png` |
| `04-customer-app-tracking-wallet.png` | Order detail, live tracking, refer & earn, review | `Samsung (5).png`, `Samsung (25).png`, `Samsung (19).png`, `Samsung (15).png` |
| `05-delivery-app-orders.png` | Rider dashboard, pickup, OTP delivery, order timeline | `Samsung (3).png`, `Samsung (9).png`, `Samsung (10).png`, `Samsung (23).png` |
| `06-delivery-app-earnings.png` | Rider orders, cash collection, earnings, wallet | `Samsung (14).png`, `Samsung (16).png`, `Samsung (13).png`, `Samsung (12).png` |
| `07-admin-panel.png` | Admin products + order detail, AI content | `screencapture-…-admin-products…png`, `screencapture-…-admin-orders-view…png`, `Generate with AI.png` |
| `08-home-builder-zones.png` | Home Builder layout, zones, zone pricing | `screencapture-…-admin-zones…png`, `Mumbai quick layout editor.png`, `Mumbai zone pricing.png`, `Live on web and app.png` |
| `09-website-store-panel.png` | Customer website (mobile) + Store panel | `screencapture-…-store-dashboard…png`, `qwikmart-infidec.web.app_(iPhone 16 Pro Max)*.png` |
| `10-built-for-your-market.png` | Payments, languages, currency, notifications, AI, stack | — (text only) |

## Rebuild

The slides are HTML templates rendered with headless Chrome:

```bash
node store/screenshots/_source/build.mjs          # all
node store/screenshots/_source/build.mjs 03 07    # only slides starting with 03 / 07
```

Brand: the QwikMart logo is `_source/brand/logo-wordmark.png` (icon: `logo-icon.png`); colours are the logo's blue (`#1450E0`) and orange (`#FF7A00`). Phones are always shown upright (no rotation).

Edit the copy, images or layout in `_source/build.mjs`. The generated HTML is written to `_source/html/` (safe to delete).
Upload only the `NN-*.png` files to CodeCanyon.
