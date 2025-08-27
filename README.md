# Pride Dining — Final Working (Live Fetch)

This build keeps your hours **up to date automatically** and shows correct **open/closed** status using **America/New_York** time.

## How it stays up to date
- `script.js` tries to **fetch live data first** (add an official JSON endpoint in `DATA_URLS` if/when Hofstra publishes one).
- If a live JSON feed isn't available or CORS blocks it, it **falls back** to `locations.json` bundled in this repo.
- It **re-checks statuses every minute**, and **refreshes data at 12:00 AM (EST/EDT)** daily.

## On‑campus directions only
All Google Maps links are constrained to **Hofstra University, Hempstead, NY**—no off‑campus detours.

## Files
- `index.html` — main page
- `style.css` — dark theme + Hofstra colors, open/closed badges
- `script.js` — timezone-aware logic, live fetch + fallback, sorting
- `locations.json` — bundled schedule (non-vending locations)
- `assets/` — (placeholder for icons/images if you add later)

Generated: 2025-08-27T07:39:07
