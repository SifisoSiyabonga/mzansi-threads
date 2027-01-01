<div align="center">

# Mzansi Threads 🧵

**Good clothes. Tiny prices.** A South African online clothing shop where nothing costs more than **R5**.

A full e-commerce web app built as a portfolio project with **Angular** and **Firebase**.

[![Live demo](https://img.shields.io/badge/▶_Live_demo-mzansi--thread.web.app-B4532E?style=for-the-badge)](https://mzansi-thread.web.app)

![Angular](https://img.shields.io/badge/Angular_22-DD0031?style=flat&logo=angular&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![SCSS](https://img.shields.io/badge/SCSS-CC6699?style=flat&logo=sass&logoColor=white)
![PWA](https://img.shields.io/badge/Installable_app-5A0FC8?style=flat&logo=pwa&logoColor=white)

</div>

## 👀 Try the demo

1. Open **[mzansi-thread.web.app](https://mzansi-thread.web.app)** on your phone or computer.
2. Browse **Women**, **Men** or **Shoes**, or search for something like *"men shoes"* or *"dresses"*.
3. Open a product to see it from the **front, back and side**, pick a size and add it to your bag.
4. Create an account (any email works) and check out. No payment is taken.
5. Watch your order on the **live order tracker**.

---

## ✨ Features

**For shoppers**
- A home page with an animated hero, category tiles, favourites, new arrivals and an editorial section
- Women, Men and Shoes departments (unisex pieces appear in both), plus Activewear and Sale
- Smart search: "men shoes", "women dresses", "sneakers" or "black tee" all find the right pieces
- A shop with category, size, price and sale filters and sorting
- 145 pieces in 222 colour options. Picking a colour switches the photos to that colour, and the bag and order remember it
- Real photos (Pexels, credited), many from the front, back and side, in a swipeable, zoomable gallery
- Colour filter: choose "Blue" and every card opens on its blue version
- A slide-in bag with a free-delivery progress bar. The bag and wishlist survive a refresh
- Accounts: sign up, sign in and password reset, with a "Hi, name" menu at the top when you're signed in
- An email with the order details after checkout (set up in [`email/`](email/README.md))
- Checkout with a South African address form (no payment is taken yet)
- Order history and a live order tracker that updates by itself when the shop moves the order along
- Customers can cancel an order until it is packed
- Installs as an app on phones and computers (PWA), with an offline page

**For the shop owner (admin)**
- Dashboard with revenue, order count and orders waiting to be packed
- Live orders table: change an order's status, filter by status
- Product manager: add, edit or delete products, with photos from several angles and a live preview
- One click fills an empty shop with the starting collection
- The shop owner signs up as admin with a secret admin code (checked by Firestore rules, never visible on the site)

## 🛠️ Tech stack

| Part | What |
| --- | --- |
| Frontend | Angular 22 (standalone components, signals, zoneless, lazy-loaded routes, view transitions) |
| Styling | Hand-written SCSS design system, Fraunces and DM Sans fonts |
| Login | Firebase Authentication (email + password) |
| Database | Cloud Firestore with live listeners |
| Security | Firestore security rules (`firestore.rules`) |
| Order emails | Google Apps Script |
| Hosting | Firebase Hosting (free Spark plan) |

## 🔒 Security rules in short

- Anyone can browse products. Only admins can add or change them, and a product's price must be between R0.01 and **R5.00**.
- New accounts are customers. Becoming an admin needs the secret admin code, which the website can never read.
- Customers can only read and create **their own** orders, and an order's total must equal its subtotal plus delivery.
- Only admins can move an order along. Customers can only cancel their own order while it is still "placed".

## 📸 Real photos, several angles

Every piece uses real photographs from [Pexels](https://www.pexels.com), credited on the site's Help page.
Each colour option has its own photos, stored in `colours[].photos` on the product. Photos are resized for the web
(a full and a small copy) and served from Firebase Hosting, which keeps the shop on Firebase's free plan.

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

**Admin code:** stored in Firestore at `config/staff` (`adminCode`). Change it in the Firebase console.

---

Built by **Sifiso Siyabonga** · Computer Systems Engineering student, Pretoria 🇿🇦
