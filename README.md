# Mzansi Threads 🧵

> **Good clothes. Tiny prices.** A South African online clothing shop where nothing costs more than **R5**.

A full e-commerce web app built as a portfolio project with **Angular** and **Firebase**.

🌐 **Live site:** https://mzansi-thread.web.app

---

## ✨ Features

**For shoppers**
- A home page with an animated hero, category tiles, favourites, new arrivals and an editorial section
- Women, Men and Shoes departments (unisex pieces appear in both), plus Activewear and Sale
- Smart search: "men shoes", "women dresses", "sneakers" or "black tee" all find the right pieces
- A shop with category, size, price and sale filters and sorting
- 44 pieces with real photos (Pexels, credited) from several angles: front, back and side, with a swipeable, zoomable gallery
- A slide-in bag with a free-delivery progress bar. The bag and wishlist survive a refresh
- Accounts: sign up, sign in and password reset
- Checkout with a South African address form (demo payment, no money taken)
- Order history and a live order tracker that updates by itself when the shop moves the order along
- Customers can cancel an order until it is packed
- Installs as an app on phones and computers (PWA), with an offline page

**For the shop owner (admin)**
- Dashboard with revenue, order count and orders waiting to be packed
- Live orders table: change an order's status, filter by status
- Product manager: add, edit or delete products, with live preview of the drawing and colours
- One click loads the 24-piece sample collection

## 🛠️ Tech stack

| Part | What |
| --- | --- |
| Frontend | Angular 22 (standalone components, signals, zoneless, lazy-loaded routes, view transitions) |
| Styling | Hand-written SCSS design system, Fraunces and DM Sans fonts |
| Login | Firebase Authentication (email + password) |
| Database | Cloud Firestore with live listeners |
| Security | Firestore security rules (`firestore.rules`) |
| Hosting | Firebase Hosting (free Spark plan) |

## 🔒 Security rules in short

- Anyone can browse products. Only admins can add or change them, and a product's price must be between R0.01 and **R5.00**.
- Every new account is a customer. Nobody can make themselves an admin.
- Customers can only read and create **their own** orders, and an order's total must equal its subtotal plus delivery.
- Only admins can move an order along. Customers can only cancel their own order while it is still "placed".

## 🎨 No photos needed

Every garment is an SVG drawing (`src/app/shared/garment.ts`): tees, hoodies, jackets, dresses, trousers, shorts,
skirts, caps, beanies, sneakers, socks and totes. Each is coloured from the product data, so new colours need no new images.
This also keeps the shop on Firebase's free plan, which has no file storage.

## 🚀 Run it yourself

Needs Node.js, the Firebase CLI (`npm install -g firebase-tools`) and Java (for the local database).

```bash
npm install
npm run build
firebase emulators:start      # local copies of login + database, site on http://localhost:5000
```

On `localhost` the app automatically uses the local emulators, so testing never touches real data.

**Deploy:**

```bash
npm run build
firebase deploy --only hosting,firestore,auth
```

**Make someone an admin:** in the Firebase console, open Firestore → `users` → their document, and set `role` to `admin`.

---

Built by **Sifiso Siyabonga** · Computer Systems Engineering student, Pretoria 🇿🇦
