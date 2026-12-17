# 🍔 CraveKart
### Smart Campus Food Ordering & Food Intelligence Platform

CraveKart is a campus-focused food ordering platform designed to simplify food discovery, ordering, and delivery within college communities. It connects students, campus food outlets, administrators, and student volunteers through a unified digital ecosystem.

Beyond conventional food ordering, CraveKart aims to introduce intelligent food recommendations, personalized food discovery, community-driven experiences, and data-driven food management.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [User Roles](#-user-roles)
- [Technology Stack](#-technology-stack)
- [Project Architecture](#-project-architecture)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Configuration](#-environment-configuration)
- [Running the Application](#-running-the-application)
- [Database](#-database)
- [Machine Learning Development](#-machine-learning-development)
- [Future Enhancements](#-future-enhancements)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🚀 Overview

Ordering food on campus often involves limited food discovery, fragmented ordering experiences, and inefficient coordination between students and food outlets.

CraveKart addresses these challenges by providing a centralized platform where:

- Students can discover food options and place orders.
- Cafe owners can manage their outlets, menus, and incoming orders.
- Volunteers can participate in campus order delivery.
- Administrators can oversee platform activities.
- Intelligent systems can enhance food discovery and personalization.

**Our Vision:** To build a smarter, more connected, and student-centric campus food ecosystem.

---

## ✨ Key Features

### 1. Student Module
- User registration and secure authentication.
- Personalized student profiles.
- Food and cafe discovery.
- Food ordering and order tracking.
- Personalized food preferences.
- Access to campus food experiences.

### 2. Cafe Owner Module
- Dedicated cafe owner dashboard.
- Cafe profile management.
- Menu and food item management.
- Order management.
- Order status updates.
- Outlet-level management.

### 3. Volunteer Module
- Dedicated volunteer dashboard.
- View available delivery orders.
- Manage assigned deliveries.
- Track delivery-related activities.
- Manage volunteer profiles.

### 4. Admin Module
- Centralized administrative dashboard.
- Platform-level management.
- User and role management.
- Oversight of cafe and platform activities.

### 5. Food Intelligence & Personalization
CraveKart is also exploring intelligent features to improve the food discovery experience.

Planned capabilities include:
- Personalized food recommendations.
- Mood-based food discovery.
- Food preference analysis.
- Data-driven food suggestions.
- Dynamic discount and food deal generation.

---

## 👥 User Roles

CraveKart follows a role-based architecture with four primary user categories.

| Role | Responsibilities |
|---|---|
| Student | Discover food, manage profiles, and place orders |
| Cafe Owner | Manage cafes, menus, and incoming orders |
| Volunteer | Handle assigned campus deliveries |
| Admin | Manage and monitor the platform |

Each role has access to its respective dashboard and authorized functionalities.

---

## 🛠 Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| API Communication | REST APIs |
| Machine Learning | Python, Pandas, NumPy, Jupyter Notebook |
| Development Tools | VS Code, Git, GitHub, MongoDB Compass |

---

## 🏗 Project Architecture

CraveKart follows a modular client-server architecture.

```text
                 ┌──────────────────────┐
                 │      FRONTEND        │
                 │       React.js       │
                 │                      │
                 │ Student Dashboard    │
                 │ Cafe Dashboard       │
                 │ Volunteer Dashboard │
                 │ Admin Dashboard      │
                 └──────────┬───────────┘
                            │
                       REST APIs
                            │
                 ┌──────────▼───────────┐
                 │       BACKEND        │
                 │    Node.js + Express │
                 │                      │
                 │ Authentication       │
                 │ Authorization        │
                 │ Business Logic       │
                 │ API Routes           │
                 └──────────┬───────────┘
                            │
                         Mongoose
                            │
                 ┌──────────▼───────────┐
                 │       DATABASE       │
                 │       MongoDB        │
                 │                      │
                 │ Users                │
                 │ Cafes                │
                 │ Food Items           │
                 │ Orders               │
                 └──────────────────────┘

                 ┌──────────────────────┐
                 │   ML DEVELOPMENT     │
                 │       Python         │
                 │                      │
                 │ Recommendation       │
                 │ Food Intelligence    │
                 │ Dynamic Discounts    │
                 └──────────────────────┘
```

The frontend communicates with the backend through REST APIs. The backend handles authentication, authorization, business logic, and database operations.

Machine learning components are being developed separately to support future intelligent features.

---

## 📂 Project Structure

```text
CraveKart/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── CraveKart/
│   │
│   ├── frontend/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── cafe/
│   │   │   ├── student/
│   │   │   └── volunteer/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── package.json
│   │   └── ...
│   │
│   ├── 02_Food_Recommendation_Engine.ipynb
│   └── CraveKart_ML_Development.ipynb
│
├── .gitignore
└── README.md
```

*Note: The structure above represents the main project organization. Individual files and folders may evolve during development.*

---

## ⚙️ Getting Started

Follow these steps to set up CraveKart locally.

### Prerequisites

Ensure that the following tools are installed:

- [Node.js](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- [MongoDB Compass](https://www.mongodb.com/products/tools/compass)
- [Git](https://git-scm.com/)
- [Visual Studio Code](https://code.visualstudio.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/Ankita-19624792/CraveKart.git
```

Navigate to the project directory:

```bash
cd CraveKart
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables.

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd CraveKart/frontend
```

Install frontend dependencies:

```bash
npm install
```

---

## 🔐 Environment Configuration

Create a `.env` file inside the backend directory.

Example configuration:

```env
PORT=5000

MONGO_URI=mongodb://127.0.0.1:27017/cravekart

JWT_SECRET=your_secure_secret_key
```

**Important:**
- Never commit your actual `.env` file.
- Keep database credentials and authentication secrets private.
- Use `.env.example` to document required environment variables without exposing sensitive information.

---

## ▶️ Running the Application

### Start MongoDB

Ensure that your local MongoDB server is running.

You can use MongoDB Compass to connect to:

```text
mongodb://127.0.0.1:27017
```

### Start Backend

From the backend directory:

```bash
node server.js
```

The backend runs on:

```text
http://localhost:5000
```

### Start Frontend

From the frontend directory:

```bash
npm run dev
```

Open the local URL displayed in your terminal (commonly `http://localhost:5173` for Vite).

*If your package.json defines different scripts, use the corresponding commands.*

---

## 🗄 Database

CraveKart uses MongoDB as its primary database, with Mongoose for schema definition and database interactions.

The database is designed to support application entities such as:

- Users
- Cafe profiles
- Food items
- Orders
- User preferences
- Delivery and volunteer-related information

MongoDB Compass can be used to inspect collections, documents, and database operations during development.

---

## 🤖 Machine Learning Development

CraveKart includes a separate machine learning development component focused on making food discovery more intelligent.

Current development resources include:

- `02_Food_Recommendation_Engine.ipynb`
- `CraveKart_ML_Development.ipynb`

The ML development direction includes:

| Component | Objective |
|---|---|
| Food Recommendation Engine | Suggest food based on user preferences |
| Food Intelligence Engine | Support intelligent food discovery |
| Dynamic Discount Engine | Explore rule-based food deals and discount generation |

These components are being developed and evaluated independently, with future integration planned through backend APIs.

---

## 🔮 Future Enhancements

CraveKart aims to expand its capabilities through:

- Advanced personalized recommendation algorithms.
- Mood-based food discovery.
- Smart food suggestions based on budget and preferences.
- Community-based food experiences.
- Dynamic discount and deal management.
- Improved order and delivery coordination.
- Analytics-driven cafe management.
- Integration of machine learning services with the backend.

---

## 🤝 Contributing

Contributions and suggestions are welcome.

To contribute:

1. Fork the repository.
2. Create a new feature branch.

```bash
git checkout -b feature/your-feature-name
```

3. Commit your changes.

```bash
git commit -m "Add: your feature description"
```

4. Push your branch.

```bash
git push origin feature/your-feature-name
```

5. Open a Pull Request describing your changes.

Please maintain clean code, meaningful commit messages, and proper documentation.

---

## 📄 License

This project is currently developed for academic and collaborative development purposes.

A formal open-source license can be added when the project licensing terms are finalized.

---

<p align="center">
  <b>CraveKart — More Than Just Food Ordering.</b>
  <br/>
  Building a Smarter Campus Food Experience. 🍔
</p>
