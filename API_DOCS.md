## Live Deployment

- **Frontend (Vercel):** https://cravekart-lovat.vercel.app
- **Backend API (Render):** https://cravekart-dnyc.onrender.com
- **Health Check:** `GET https://cravekart-dnyc.onrender.com/api/health`
  - Returns: `{"status":"ok","service":"CraveKart API"}`
  - *Note:* The free Render tier may take ~50 seconds to wake up on the first request after inactivity.

## ML / Discovery Endpoints

### Get Similar Dishes
Returns recommended dishes similar to a given menu item (used for the **"Because you ordered X"** row on the student home page and the restaurant detail page).

- **Endpoint:** `GET /api/discover/similar/:itemId`
- **Example:** `GET https://cravekart-dnyc.onrender.com/api/discover/similar/item-101`
- **Response Fields:** `name`, `price`, `cafeName`, `image`, `reason`

> **Note:** On the frontend, the *"Because you ordered X"* row only appears once a student has at least one **delivered** order.

## Required Environment Variables

### Backend (Render)
| Variable | Description |
|---|---|
| `NODE_ENV` | Set to `production` |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Random 32+ character secret |
| `CLIENT_URL` | Frontend URL (`https://cravekart-lovat.vercel.app`, no trailing `/`) |
| `ALLOW_DEMO_PAYMENTS` | `true` for simulated payments |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password (12+ chars) |

### Frontend (Vercel)
| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend URL (`https://cravekart-dnyc.onrender.com`, no trailing `/`) |
```[cite: 1, 2, 3]

---

### **How to push this to GitHub**
1. Open your existing `API_DOCS.md` file in VS Code / Notepad and paste the section above at the bottom (or top).
2. Run these commands in `C:\Users\ASUS\CraveKart`:
   ```powershell
   git add .
   git commit -m "Update API_DOCS.md with live URLs, env vars, and ML endpoint"
   git pull --no-rebase origin integrated
   git push
