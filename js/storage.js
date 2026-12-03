/**
 * MovieMitra LocalStorage State Manager
 * Persists movies, price-wise seat tiers, city selection, bookings, booked seats, and admin auth.
 */
(function () {
  const KEYS = {
    MOVIES: 'mm_movies_v2',
    THEATERS: 'mm_theaters_v2',
    TIERS: 'mm_seat_tiers_v2',
    CITY: 'mm_selected_city_v2',
    DRAFT: 'mm_booking_draft_v2',
    BOOKINGS: 'mm_bookings_v2',
    OCCUPIED: 'mm_occupied_seats_v2',
    ADMIN_SESSION: 'mm_admin_session_v2',
    WATCHLIST: 'mm_watchlist_v2'
  };

  const clone = (v) => JSON.parse(JSON.stringify(v));

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : clone(fallback);
    } catch (e) {
      return clone(fallback);
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function seedIfNeeded() {
    const seed = window.MOVIEMITRA_SEED;
    if (!localStorage.getItem(KEYS.MOVIES)) {
      writeJSON(KEYS.MOVIES, seed.movies);
    }
    if (!localStorage.getItem(KEYS.THEATERS)) {
      writeJSON(KEYS.THEATERS, seed.theaters);
    }
    if (!localStorage.getItem(KEYS.TIERS)) {
      writeJSON(KEYS.TIERS, seed.seatTiers);
    }
    if (!localStorage.getItem(KEYS.CITY)) {
      writeJSON(KEYS.CITY, 'ahmedabad');
    }
    if (!localStorage.getItem(KEYS.BOOKINGS)) {
      // Seed one sample verified booking so Tickets page showcases the Golden E-Ticket immediately
      const sampleBooking = {
        bookingId: 'MM-884219',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        status: 'Confirmed',
        movieId: 'm1',
        movieTitle: 'Pushpa 2: The Rule',
        poster: 'assets/images/real-pushpa2.jpg',
        language: 'Hindi',
        format: 'IMAX 2D',
        cityId: 'mumbai',
        cityName: 'Mumbai',
        theaterId: 'th-mum-1',
        theaterName: 'MovieMitra Imperia IMAX',
        screen: 'Audi 1 • IMAX',
        date: getTodayISO(1),
        showtime: '07:55 PM',
        seats: [
          { id: 'H5', tierId: 'platinum', tierName: 'Platinum Royal', price: 420 },
          { id: 'H6', tierId: 'platinum', tierName: 'Platinum Royal', price: 420 }
        ],
        subtotal: 840,
        convenienceFee: 70,
        gst: 13,
        discount: 0,
        total: 923,
        paymentMethod: 'Gold UPI',
        customerName: 'Aarav Sharma',
        customerEmail: 'aarav@example.com',
        customerPhone: '+91 98200 44110'
      };
      writeJSON(KEYS.BOOKINGS, [sampleBooking]);

      const occKey = showKey(sampleBooking.movieId, sampleBooking.theaterId, sampleBooking.date, sampleBooking.showtime);
      const initialOccupied = {};
      initialOccupied[occKey] = ['H5', 'H6', 'D4', 'D5', 'E6', 'E7', 'K3', 'K4', 'B6'];
      writeJSON(KEYS.OCCUPIED, initialOccupied);
    }
  }

  function getTodayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  function showKey(movieId, theaterId, date, showtime) {
    return `${movieId}__${theaterId}__${date}__${showtime}`;
  }

  // Deterministic realistic baseline occupied seats for any unvisited showtime
  function getBaselineOccupied(key) {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) % 997;
    }
    const pool = ['B4', 'B5', 'D6', 'D7', 'E5', 'E6', 'F4', 'F5', 'F8', 'G7', 'H4', 'H5', 'I6', 'J3', 'K4', 'K5', 'L2'];
    const count = 4 + (hash % 6);
    const chosen = [];
    for (let i = 0; i < count; i++) {
      chosen.push(pool[(hash + i * 3) % pool.length]);
    }
    return Array.from(new Set(chosen));
  }

  window.MMStore = {
    init() {
      seedIfNeeded();
    },

    getMovies() {
      return readJSON(KEYS.MOVIES, window.MOVIEMITRA_SEED.movies);
    },

    saveMovies(movies) {
      writeJSON(KEYS.MOVIES, movies);
    },

    getMovieById(id) {
      return this.getMovies().find((m) => m.id === id) || this.getMovies()[0];
    },

    getCities() {
      return clone(window.MOVIEMITRA_SEED.cities);
    },

    getSelectedCityId() {
      return localStorage.getItem(KEYS.CITY) || 'mumbai';
    },

    setSelectedCityId(cityId) {
      localStorage.setItem(KEYS.CITY, cityId);
    },

    getSelectedCity() {
      const id = this.getSelectedCityId();
      return this.getCities().find((c) => c.id === id) || this.getCities()[0];
    },

    getTheaters(cityId = null) {
      const all = readJSON(KEYS.THEATERS, window.MOVIEMITRA_SEED.theaters);
      return cityId ? all.filter((t) => t.cityId === cityId) : all;
    },

    saveTheaters(theaters) {
      writeJSON(KEYS.THEATERS, theaters);
    },

    getSeatTiers() {
      return readJSON(KEYS.TIERS, window.MOVIEMITRA_SEED.seatTiers);
    },

    saveSeatTiers(tiers) {
      writeJSON(KEYS.TIERS, tiers);
    },

    getDraft() {
      return readJSON(KEYS.DRAFT, null);
    },

    saveDraft(draft) {
      writeJSON(KEYS.DRAFT, draft);
    },

    clearDraft() {
      localStorage.removeItem(KEYS.DRAFT);
    },

    getOccupiedSeats(movieId, theaterId, date, showtime) {
      const map = readJSON(KEYS.OCCUPIED, {});
      const key = showKey(movieId, theaterId, date, showtime);
      if (!map[key]) {
        map[key] = getBaselineOccupied(key);
        writeJSON(KEYS.OCCUPIED, map);
      }
      return map[key];
    },

    lockSeats(movieId, theaterId, date, showtime, seatIds) {
      const map = readJSON(KEYS.OCCUPIED, {});
      const key = showKey(movieId, theaterId, date, showtime);
      const current = new Set(map[key] || getBaselineOccupied(key));
      seatIds.forEach((s) => current.add(s));
      map[key] = Array.from(current);
      writeJSON(KEYS.OCCUPIED, map);
    },

    releaseSeats(movieId, theaterId, date, showtime, seatIds) {
      const map = readJSON(KEYS.OCCUPIED, {});
      const key = showKey(movieId, theaterId, date, showtime);
      const removeSet = new Set(seatIds);
      map[key] = (map[key] || []).filter((s) => !removeSet.has(s));
      writeJSON(KEYS.OCCUPIED, map);
    },

    getBookings() {
      return readJSON(KEYS.BOOKINGS, []);
    },

    addBooking(booking) {
      const bookings = this.getBookings();
      bookings.unshift(booking);
      writeJSON(KEYS.BOOKINGS, bookings);
      this.lockSeats(
        booking.movieId,
        booking.theaterId,
        booking.date,
        booking.showtime,
        booking.seats.map((s) => s.id)
      );
    },

    cancelBooking(bookingId) {
      const bookings = this.getBookings();
      const target = bookings.find((b) => b.bookingId === bookingId);
      if (target && target.status !== 'Cancelled') {
        target.status = 'Cancelled';
        writeJSON(KEYS.BOOKINGS, bookings);
        this.releaseSeats(
          target.movieId,
          target.theaterId,
          target.date,
          target.showtime,
          target.seats.map((s) => s.id)
        );
      }
      return bookings;
    },

    getWatchlist() {
      return readJSON(KEYS.WATCHLIST, []);
    },

    toggleWatchlist(movieId) {
      const list = new Set(this.getWatchlist());
      if (list.has(movieId)) list.delete(movieId);
      else list.add(movieId);
      const arr = Array.from(list);
      writeJSON(KEYS.WATCHLIST, arr);
      return arr;
    },

    isAdminLoggedIn() {
      return sessionStorage.getItem(KEYS.ADMIN_SESSION) === 'authenticated' ||
        localStorage.getItem(KEYS.ADMIN_SESSION) === 'authenticated';
    },

    loginAdmin(username, pin) {
      const creds = window.MOVIEMITRA_SEED.adminCredentials;
      const valid =
        (username.trim().toLowerCase() === creds.username || username.trim().toLowerCase() === 'admin') &&
        pin === creds.pin;
      if (valid) {
        sessionStorage.setItem(KEYS.ADMIN_SESSION, 'authenticated');
        localStorage.setItem(KEYS.ADMIN_SESSION, 'authenticated');
      }
      return valid;
    },

    logoutAdmin() {
      sessionStorage.removeItem(KEYS.ADMIN_SESSION);
      localStorage.removeItem(KEYS.ADMIN_SESSION);
    },

    resetDemoData() {
      Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem(KEYS.ADMIN_SESSION);
      seedIfNeeded();
    },

    getTodayISO
  };

  window.MMStore.init();
})();
