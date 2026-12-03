# MovieMitra — Black & Gold Luxury Cinema Booking

A complete frontend movie ticket booking web application built with **HTML, CSS, and Vanilla JavaScript**, powered by **LocalStorage** for interactive demo persistence.

## Project Folder Structure

```
MovieMitra/
├── index.html                  # Home page (Hero, Quick Book Bar, Now Showing, Seat Tiers, Coming Soon)
├── README.md
├── pages/
│   ├── movies.html             # Movies catalog with filters, search, watchlist & detail modal
│   ├── location.html           # City & neighborhood explorer synced across the app
│   ├── theater.html            # Showtime picker & Interactive Price-Wise Seat Map
│   ├── payment.html            # Checkout, promo codes, payment modes & e-ticket generation
│   ├── tickets.html            # Golden QR E-Tickets, print pass & booking cancellation
│   └── admin.html              # Protected Admin Vault (hidden from public navigation)
└── assets/
    ├── images/                 # All movie posters, hero cinema & auditorium photos in one folder
    ├── css/
    │   └── style.css           # Black & Gold luxury theme across all 7 pages
    └── js/
        ├── data.js             # Seed catalog (12 movies, 6 cities, 10 theaters, 4 seat tiers, promos)
        ├── storage.js          # LocalStorage persistence engine
        ├── app.js              # Connected navigation, modals, QR generator & discreet admin trigger
        └── pages/
            ├── home.js
            ├── movies.js
            ├── location.js
            ├── theater.js
            ├── payment.js
            ├── tickets.js
            └── admin.js
```

## Key Features
- **Price-Wise Seat Booking (`pages/theater.html`)**: Interactive auditorium map divided into **Silver Classic (₹180)**, **Gold Executive (₹280)**, **Platinum Royal (₹420)**, and **VIP Maharaja Recliner (₹650)** rows, with tier filtering, live seat locking per showtime, and itemized price breakdown.
- **Hidden Admin-Only Portal (`pages/admin.html`)**:
  - Not shown in the public navigation bar or footer for regular users.
  - Access via direct URL `pages/admin.html`, keyboard shortcut `Ctrl+Shift+A` (`Cmd+Shift+A` on Mac), or clicking the footer `MM` emblem 5 times.
  - **Admin Login**: `admin@moviemitra.com` (or `admin`) / PIN: `Mitra@2026`.
  - Allows editing price-wise seat tier prices live, adding/deleting/toggling movies, editing theater showtimes, managing bookings, and resetting demo data.
- **Promo Codes (Demo)**: `MITRA20`, `GOLD150`, `FIRSTSHOW`.

## Running Locally
Open `index.html` directly in any modern browser, or start a local static server:

```bash
python3 -m http.server 8080
```
# MovieMitra
