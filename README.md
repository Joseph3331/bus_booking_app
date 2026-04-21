# Bus Booking App

Gear Head Transit is a small full-stack bus booking project with:

- A Flask + SQLite backend for login, search, booking, admin data, and frontend hosting
- A React + Vite frontend with a richer traveler flow and admin dashboard

## Current Features

- Search buses by route with live availability
- Select seats visually during booking with locked occupied seats
- Collect passenger name, phone number, and email before confirming a booking
- Review all bookings, seat usage, and route demand from the admin dashboard

## Project Structure

- `backend/` contains the Flask API and SQLite database
- `frontend/` contains the React UI and production build output

## Run The Project

### 1. Backend

From `backend/`:

```bash
pip install -r requirements.txt
python app.py
```

The API will run on `http://127.0.0.1:5000`.

### 2. Frontend Dev Server

From `frontend/`:

```bash
npm install
npm run dev
```

The Vite dev server proxies `/api` requests to the Flask backend.

## Production-Like Local Run

If you want Flask to serve the UI directly:

1. Build the frontend:

```bash
cd frontend
npm run build
```

2. Start the backend:

```bash
cd ../backend
python app.py
```

Then open `http://127.0.0.1:5000`.

## Demo Credentials

- Traveler: choose `Traveler` on the login screen
- Admin username: `admin`
- Admin password: `admin123`

You can override admin credentials with environment variables:

- `BUS_BOOKING_ADMIN_USERNAME`
- `BUS_BOOKING_ADMIN_PASSWORD`

You can also override the database location with:

- `BUS_BOOKING_DB_PATH`

## API Endpoints

- `GET /api/health`
- `GET /api/meta`
- `POST /api/login`
- `POST /api/search`
- `POST /api/book`
- `GET /api/admin-data`

Legacy non-`/api` routes are still supported for compatibility.
