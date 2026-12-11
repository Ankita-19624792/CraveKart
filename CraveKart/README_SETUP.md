# CraveKart – Person A backend setup

This package contains the Person A backend modules: authentication/security, user management, and cafe/restaurant management. The frontend is wired to the email/password auth endpoints and stores the JWT returned by both registration and login.

## Requirements

- Node.js 20.19+ or 22.12+ (recommended for the included Vite version)
- npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- VS Code (REST Client extension is useful for `backend/test.http`)

## 1. Configure MongoDB

### Local MongoDB

Start the MongoDB service on Windows, then use:

`mongodb://127.0.0.1:27017/cravekart`

MongoDB Compass can connect using the same URI. The database and collections are created automatically when the first documents are saved.

### MongoDB Atlas

Create a database user and cluster in Atlas, allow your development IP in Network Access, and copy the Node.js connection string. Put it in `MONGO_URI` in the backend `.env`. Do not share the connection string or commit it.

## 2. Configure backend `.env`

Open a terminal in the `backend` folder:

```powershell
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the long random string printed by Node. Open `backend/.env` and set:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/cravekart
JWT_SECRET=PASTE_THE_RANDOM_STRING_HERE
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Use your Atlas URI instead of the local URI if you use Atlas. Keep `.env` private. `.env` is ignored by Git and is intentionally not included in this ZIP. Never paste your real secret into source code or send it in screenshots.

**What JWT_SECRET does:** the backend uses this secret to sign and verify tokens. The token is returned to the client after registration/login. Protected requests send it as `Authorization: Bearer <token>`. Changing the secret invalidates previously issued tokens, so users must log in again.

## 3. Install and start backend

```powershell
cd backend
npm install
npm run dev
```

Expected terminal messages include MongoDB connected and the API listening on port 5000. Open `http://localhost:5000/api/health`; it should return a JSON status response.

If port 5000 is already occupied, change `PORT` in `.env` and update `VITE_API_URL` in the frontend `.env` to match.

## 4. Configure and start frontend

Open a second terminal:

```powershell
cd CraveKart/frontend
Copy-Item .env.example .env
npm install
npm run dev
```

`frontend/.env` should contain:

```dotenv
VITE_API_URL=http://localhost:5000
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The frontend now uses the real backend for email/password registration and login. Registration returns a JWT and the user is immediately signed in; a second login is not required.

Phone OTP and password reset remain UI placeholders; they are not real backend flows yet. Volunteer authentication is also not included in Person A's current backend scope.

## 5. Test APIs in VS Code

Install the **REST Client** extension. Open `backend/test.http` and run requests from top to bottom as needed.

1. Run the student registration request. Copy `token` from its response into `@token` at the top of the file.
2. Run GET profile, update profile, and update preferences.
3. Register a cafe-owner account using the cafe-owner request. Copy that response token into `@token`.
4. Use the cafe-owner token for cafe profile and restaurant requests.
5. Try a cafe endpoint with a student token: it should return `403 Forbidden`.
6. Try a protected endpoint without a token: it should return `401 Unauthorized`.

Use a new email for each registration test, because email is unique.

## 6. What has been implemented

### Authentication and security

- `POST /api/auth/register`: validates fields, checks duplicate email, hashes password with bcryptjs, creates the user, optionally creates the cafe profile, signs a JWT, and returns `{ token, user }` immediately.
- `POST /api/auth/login`: finds the user, compares the submitted password with the stored bcrypt hash, then returns a JWT and safe user details.
- `middleware/authMiddleware.js`: verifies Bearer JWT and reloads the user from MongoDB so deleted accounts and changed roles are not trusted from stale token claims.
- `middleware/roleMiddleware.js`: reusable role gate. Cafe routes require `cafe_owner`; the public API never allows registration as `admin`.

### User management

- `GET /api/users/profile`
- `PUT` or `PATCH /api/users/profile`
- `PUT` or `PATCH /api/users/preferences`
- Password hashes are excluded from normal user queries and never returned in API responses.

### Cafe onboarding and management

- Cafe-owner signup creates both a `User` with role `cafe_owner` and a linked `Cafe` document.
- `GET /api/cafes/profile`
- `PUT /api/cafes/profile`
- `GET /api/cafes/restaurants`
- `POST /api/cafes/restaurants`
- `PATCH /api/cafes/restaurants/:restaurantId`
- `DELETE /api/cafes/restaurants/:restaurantId` deactivates the restaurant (soft delete) to preserve order/history references.
- Every restaurant query is scoped to the cafe owned by the authenticated user. One cafe owner cannot update/deactivate another owner's restaurant by guessing its ID.

## 7. Important model relationships

- `User` stores account credentials, role, basic profile and preferences.
- `Cafe.owner` references the owning `User` document.
- `Restaurant.cafe` references its `Cafe` document.

This is how the backend links a cafe account to its restaurants. Do not store a password or JWT in MongoDB as plain text.

## 8. Next steps after this backend milestone

1. Connect the existing student Profile page to GET/PATCH `/api/users/profile` and `/api/users/preferences`.
2. Connect Cafe Profile page to `/api/cafes/profile`.
3. Connect Cafe Menu/restaurant management UI to `/api/cafes/restaurants`.
4. Add menu-item models and APIs (not part of the restaurant CRUD implemented here).
5. Add email verification, real password-reset flow, and real phone OTP only when an SMS/email provider is selected.
6. Add automated tests and production deployment settings before public launch.

The current UI's demo restaurant/order data remains mock data; this backend work does not make the entire ordering/payment/delivery system database-backed yet.

## 9. Role assignment and permissions

- Students receive the `student` role during public registration.
- Cafe owners receive the `cafe_owner` role only through the cafe-owner registration path, which also creates their Cafe profile.
- Admin is intentionally not selectable in public registration. For local development, promote a trusted test account manually in MongoDB Compass by changing that document's `role` to `admin`. Never expose an admin signup option in the public UI.
- Cafe APIs require both a valid JWT and the `cafe_owner` role. Restaurant operations additionally filter by the authenticated owner's Cafe `_id`, enforcing ownership at the database query level.

The backend does not yet include admin-management endpoints, menu-item CRUD APIs, payment APIs, or volunteer authentication. These should be added as separate modules rather than bypassing the role middleware.
