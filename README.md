# Kios

A storefront and three-step checkout demo for eight sample editions. No payment, no backend, no shipping.

Live demo: https://irfandroid.github.io/demos/kios/

## Stack

React 19, TypeScript, Vite, Phosphor icons.

## Run

```bash
npm install
npm run dev
npm run build
```

## What works

- Search and category filters across eight sample works.
- Cart drawer with quantities, remove, subtotal, flat shipping, and total; persists under `kios-cart-v1`.
- Checkout steps: contact, shipping, review. Each step validates, shows inline errors, and moves focus to the first invalid field.
- Placing an order shows a demo order ID and clears the cart.
- Focus trap, Escape to close, focus return, and body scroll lock on the drawer.

## Limits

Demo only. Prices are samples, no payment is collected, no order leaves the browser, and nothing ships. Order IDs are generated locally.
