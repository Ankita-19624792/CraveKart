# 🍔 CraveKart — The Feast of Olympus

**Your Mood. Your Cravings. Your Kart.**

CraveKart is a campus-focused food delivery platform designed to make food ordering more affordable, personalised, transparent, and convenient for college students.

Unlike traditional food delivery applications that focus on restaurants, CraveKart focuses on students' moods, preferences, dietary choices, and budgets.

Our goal is to build a smarter campus food ecosystem connecting students, campus cafes, and student delivery volunteers.

---

## 📌 Problem Statement

College students frequently face challenges when ordering food:

- **Decision Fatigue:** Difficulty deciding what to eat within a limited budget.
- **Trust Issues:** Lack of transparency about restaurant kitchens and food quality.
- **Food Waste:** Cancelled orders often go to waste.
- **Limited Cafe Reach:** Campus cafes lack delivery facilities.
- **Fragmented Ordering:** Ordering from multiple restaurants requires separate checkouts.

CraveKart addresses these problems through a unified, student-centric food delivery experience.

## 💡 Our Solution

CraveKart introduces a mood-first food ordering experience where students can discover food based on what they feel like eating rather than browsing endless restaurant lists.

With AI-powered recommendations, a multi-restaurant cart, discounted cancelled orders, and student-powered deliveries, CraveKart aims to transform campus food delivery.

---

## ✨ Key Features

### 1. Mood-Based Food Discovery
- Browse food based on moods and cravings.
- Explore categories such as Spicy, Sweet, Savory, and Continental.
- Find food according to budget and dietary preferences.

### 2. Surprise Me 🎲
- Let CraveKart decide what you should eat.
- Get personalised food suggestions based on mood, flavour preferences, dietary choices, and budget.

### 3. Multi-Restaurant Cart 🛒
- Add food items from multiple restaurants.
- Manage everything through a unified cart.
- Enjoy a simplified checkout experience.

### 4. Hybe Points 🎁
- Earn reward points on every order.
- Unlock coupons after every 10 orders.

### 5. Cancelled Order Resale ♻️
- Cancelled but prepared orders can be listed at discounted prices.
- Nearby students receive notifications about available deals.
- Reduce food waste while making meals more affordable.

### 6. Trust & Transparency 📸
- Kitchen photo transparency.
- Photo-mandatory food reviews.
- Unboxing verification to help identify order discrepancies.

### 7. Student Volunteer Delivery 🚴
- Students can volunteer to deliver campus orders.
- Volunteers earn rewards or payment.
- Delivery batching improves efficiency.

### 8. AI-Powered Assistance 🤖
- Conversational food recommendations.
- Order and refund assistance.
- Quick recipes based on available ingredients.

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Authentication | JWT |
| Real-time Communication | Socket.IO |
| AI / ML | Python, FastAPI, Scikit-learn |
| AI Assistant | Google Gemini API |
| Image Storage | Cloudinary |
| Notifications | Firebase Cloud Messaging |

*The stack represents the project architecture and intended integrations; individual integrations may depend on the current implementation.*

---

## 🏗️ System Architecture

CraveKart follows a client-server architecture with three primary user roles:

- **Student:** Browse food, place orders, earn rewards, and track deliveries.
- **Cafe:** Manage menus, kitchen photos, and incoming orders.
- **Volunteer:** Accept delivery requests and deliver orders.

The frontend communicates with backend services through REST APIs and WebSocket connections.

The AI/ML layer supports food recommendations, Surprise Me, and personalised assistance.

---

## 🚀 Getting Started

Follow these steps to run the frontend locally.

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
```

### 2. Navigate to the Project

```bash
cd CraveKart
```

### 3. Navigate to the Frontend

```bash
cd frontend
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Start the Development Server

```bash
npm run dev
```

### 6. Open in Browser

Visit:

```text
http://localhost:5173
```

---

## 📂 Project Structure

```text
CraveKart/
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── routes/
│   ├── assets/
│   └── ...
│
├── backend/
│   └── ...
│
└── README.md
```

*The structure above illustrates the intended organisation. Actual folders may vary depending on the current repository.*

---

## 🌟 What Makes CraveKart Different?

| Traditional Food Apps | CraveKart |
|---|---|
| Restaurant-first browsing | Mood-first discovery |
| Separate restaurant carts | Multi-restaurant cart |
| Limited personalisation | AI-powered recommendations |
| Cancelled food goes to waste | Discounted cancelled-order resale |
| Conventional delivery network | Student volunteer delivery |
| Standard reward systems | Hybe Points and milestone coupons |

---

## 🔮 Future Scope

- AI-based food recommendation improvements.
- Weekly budget tracking and meal planning.
- Voice-based food ordering.
- Multilingual AI chatbot.
- Cross-campus leaderboards.
- Group-order splitting.
- Advanced cafe demand forecasting.

---



## ❤️ Our Vision

We believe food delivery on campus should be more than just ordering meals.

It should understand students, support local cafes, reward student volunteers, reduce food waste, and make good food accessible to everyone.

**CraveKart — The Feast of Olympus.**

*Because every craving deserves a solution.* 🍕
