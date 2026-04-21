# Gear Head Transit Frontend

This Vite app powers the traveler and admin interfaces for the bus booking project.

## Included UI Flows

- Route search with backend-driven city and featured route suggestions
- Seat-map based booking flow with passenger details capture
- Admin dashboard with booking ledger, route summaries, and seat visibility

## Development

1. Start the Flask backend from `../backend`.
2. Run `npm install`.
3. Run `npm run dev`.

The frontend talks to the backend through the Vite `/api` proxy in `vite.config.js`.

## Production Build

- Run `npm run build`.
- Flask will serve the generated `dist/` bundle when you start `backend/app.py`.
