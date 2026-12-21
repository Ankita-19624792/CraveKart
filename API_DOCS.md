\## Live Deployment



\- \*\*Frontend (Vercel):\*\* https://cravekart-lovat.vercel.app

\- \*\*Backend API (Render):\*\* https://cravekart-dnyc.onrender.com

\- \*\*Health Check:\*\* `GET https://cravekart-dnyc.onrender.com/api/health`

&#x20; - Returns: `{"status":"ok","service":"CraveKart API"}`

&#x20; - \*Note:\* The free Render tier may take \~50 seconds to wake up on the first request after inactivity.



\## ML / Discovery Endpoints



\### Get Similar Dishes

Returns recommended dishes similar to a given menu item (used for the \*\*"Because you ordered X"\*\* row on the student home page and the restaurant detail page).



\- \*\*Endpoint:\*\* `GET /api/discover/similar/:itemId`

\- \*\*Example:\*\* `GET https://cravekart-dnyc.onrender.com/api/discover/similar/item-101`

\- \*\*Response Fields:\*\* `name`, `price`, `cafeName`, `image`, `reason`



> \*\*Note:\*\* On the frontend, the \*"Because you ordered X"\* row only appears once a student has at least one \*\*delivered\*\* order.



\## Required Environment Variables



\### Backend (Render)

| Variable | Description |

|---|---|

| `NODE\_ENV` | Set to `production` |

| `MONGO\_URI` | MongoDB Atlas connection string |

| `JWT\_SECRET` | Random 32+ character secret |

| `CLIENT\_URL` | Frontend URL (`https://cravekart-lovat.vercel.app`, no trailing `/`) |

| `ALLOW\_DEMO\_PAYMENTS` | `true` for simulated payments |

| `ADMIN\_EMAIL` | Admin login email |

| `ADMIN\_PASSWORD` | Admin login password (12+ chars) |



\### Frontend (Vercel)

| Variable | Description |

|---|---|

| `VITE\_API\_URL` | Backend URL (`https://cravekart-dnyc.onrender.com`, no trailing `/`) |

```\[cite: 1, 2, 3]



\---



\### \*\*How to push this to GitHub\*\*

1\. Open your existing `API\_DOCS.md` file in VS Code / Notepad and paste the section above at the bottom (or top).

2\. Run these commands in `C:\\Users\\ASUS\\CraveKart`:

&#x20;  ```powershell

&#x20;  git add .

&#x20;  git commit -m "Update API\_DOCS.md with live URLs, env vars, and ML endpoint"

&#x20;  git pull --no-rebase origin integrated

&#x20;  git push

