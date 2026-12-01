CraveKart Backend API

Base URL (local): http://localhost:5000

All responses are JSON in this shape:

json
{ "success": true, "data": { }, "count": 3, "message": "optional" }

Errors look like:

json
{ "success": false, "message": "What went wrong" }

CORS is enabled for all origins.

Authentication

Login and register return a token. For protected routes, send it in a header:

Authorization: Bearer <token>

Tokens expire after 30 days. A missing, invalid or expired token returns 401.

Auth
POST /api/auth/register

Body:

json
{ "name": "Test User", "email": "test@example.com", "password": "123456", "phone": "9876543210" }

phone is optional. Password must be at least 6 characters.

Response 201:

json
{ "success": true, "token": "<jwt>", "data": { "_id": "...", "name": "...", "email": "...", "phone": "...", "role": "user" } }
POST /api/auth/login

Body: { "email": "...", "password": "..." }

Response 200: same shape as register. Wrong credentials return 401.

GET /api/auth/me (protected)

Returns the logged-in user's profile in data.

Restaurants
GET /api/restaurants

Optional query params: city, cuisine, isOpen (true or false), search (matches name). Sorted by rating, highest first.

Response: { success, count, data: [restaurant, ...] }

Restaurant fields: _id, name, description, cuisine (array), address, city, rating, deliveryTime (minutes), costForTwo, image, isOpen.

GET /api/restaurants/:id

Response data: { "restaurant": { ... }, "menu": [food, ...] }

POST /api/restaurants, PUT /api/restaurants/:id, DELETE /api/restaurants/:id, PATCH /api/restaurants/:id/toggle-status

Admin only: create, update, delete, and flip open/closed. Send an admin's token. No token returns 401; a non-admin token returns 403.

Foods (menu items)
GET /api/foods

Response: { success, count, data: [food, ...] }, each food with its restaurant populated (_id, name, city, rating, deliveryTime, isOpen).

Food fields: _id, restaurant, name, description, price, category, isVeg, moodTags (array of strings), image, isAvailable.

POST /api/foods (admin only)

Body: { "restaurant": "<restaurantId>", "name": "...", "price": 150, "category": "Drinks" }

restaurant, name, price and category are required. Optional: description, isVeg (default true), moodTags (array of strings), image, isAvailable (default true). The created food is returned in data.

PUT /api/foods/:id (admin only)

Body: any food fields to change.

PATCH /api/foods/:id/availability (admin only)

Flips isAvailable on or off. Unavailable items are rejected when placing an order.

DELETE /api/foods/:id (admin only)

Removes the menu item.

Admin-only routes return 401 with no token and 403 for a non-admin token.

Orders (all protected)

There is no server-side cart. The frontend keeps the cart and sends it when placing the order. Prices are always read from the database, never from the request.

POST /api/orders

Body:

json
{
  "items": [{ "food": "<foodId>", "quantity": 2 }],
  "deliveryAddress": { "street": "12 MG Road", "city": "Delhi", "pincode": "110001", "phone": "9876543210" },
  "paymentMethod": "COD"
}

paymentMethod is "COD" (default) or "Online". street, city and phone are required.

Rules (each returns 400 with a message if broken):

At least one item; quantity is a whole number from 1 to 20
All items must be from the same restaurant
The restaurant must be open and every item available

Response 201: the order, with items (name, price, quantity), itemsTotal, deliveryFee (flat 40), totalAmount, and status ("Placed").

GET /api/orders/my

The logged-in user's orders, newest first. count and data.

GET /api/orders/:id

One order. Only its owner (or an admin) can view it; others get 403.

PATCH /api/orders/:id/cancel

Owner only, and only while status is Placed. Otherwise 400.

PATCH /api/orders/:id/status (admin only)

Body: { "status": "Confirmed" }

Valid statuses: Placed, Confirmed, Preparing, Out for Delivery, Delivered, Cancelled. Non-admins get 403.