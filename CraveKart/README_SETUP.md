# CraveKart – Full-Stack Setup Guide

CraveKart is a full-stack campus food delivery platform with 4 role portals (`student`, `cafe_owner`, `volunteer`, `admin`), Express + MongoDB REST APIs, real-time Socket.IO updates, single-cafe ordering, a Mock Payment Gateway, Hybe Rewards loyalty, Campus Resale, and ML-powered dish recommendations.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB running locally (`mongodb://127.0.0.1:27017/CraveKart`) or MongoDB Atlas URI
- Optional (for regenerating ML similarity index): Python 3 + `pandas` + `scikit-learn`

## 1. Configure Backend (`CraveKart/backend/.env`)

```powershell
cd CraveKart/backend
Copy-Item .env.example .env
```

Set at minimum:

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/CraveKart
JWT_SECRET=<at-least-32-chars-random-hex>
CLIENT_URL=http://localhost:5173
VOLUNTEER_INVITE_CODE=CK-VOL-2026
```

- Demo seeding, demo login (`/api/auth/demo-login`), and simulated payments (`/api/payments/*`) are **fail-closed** unless `NODE_ENV=development` (or their explicit opt-in flags `SEED_DEMO_DATA=true`, `ALLOW_DEMO_LOGIN=true`, `ALLOW_DEMO_PAYMENTS=true` are set).
- Volunteer sign-up on the public `/auth/register` form requires `volunteerCode` matching `VOLUNTEER_INVITE_CODE`.

## 2. Configure Frontend (`CraveKart/CraveKart/frontend/.env`)

```powershell
cd CraveKart/CraveKart/frontend
Copy-Item .env.example .env
```

```dotenv
VITE_API_URL=http://localhost:5000
```

## 3. Install & Run

Terminal 1 (Backend):
```powershell
cd CraveKart/backend
npm install
npm run dev
```

Terminal 2 (Frontend):
```powershell
cd CraveKart/CraveKart/frontend
npm install
npm run dev
```

## 4. Payments & Checkout Architecture

- **Single-cafe cart:** Students order from one campus cafe at a time; switching cafes prompts to replace the cart.
- **Server-validated totals:** Item prices, variants, addons, delivery fees, taxes, coupons, and Hybe Points are calculated strictly on the backend from MongoDB `Cafe.menu`.
- **Mock Payment Gateway (Demo Mode):** Online orders enter `status: 'payment_pending'` (`paymentStatus: 'PENDING'`) and use `/student/payment?orderId=...` with manual **Simulate Successful Payment** / **Simulate Failed Payment** choices and a 2.5s processing animation. Failed payments retain the same order for retry without duplicates; Cash on Delivery confirms immediately.

## 5. Seeded Cafe Owner Accounts (Dev / Demo)

When `NODE_ENV=development` or `SEED_DEMO_DATA=true`, each of the 8 seeded campus cafes gets a linked `cafe_owner` account whose password comes from `DEMO_USER_PASSWORD`:

| Cafe Slug | Cafe Name | Owner Email |
|---|---|---|
| `cafe-1` | Biryani Blues Canteen | `biryaniblues@iitcampus.ac.in` |
| `cafe-2` | Nescafe Campus Hub | `nescafe@iitcampus.ac.in` |
| `cafe-3` | Wok & Momo Corner | `wokmomo@iitcampus.ac.in` |
| `cafe-4` | South Spice Express | `southspice@iitcampus.ac.in` |
| `cafe-5` | The Night Owl Pizza & Burgers | `nightowl@iitcampus.ac.in` |
| `cafe-6` | Chai Sutta & Rolls | `chaisutta@iitcampus.ac.in` |
| `cafe-7` | Campus Bakehouse & Shakes | `bakehouse@iitcampus.ac.in` |
| `cafe-8` | Punjabi Dhaba Point | `punjabidhaba@iitcampus.ac.in` |

