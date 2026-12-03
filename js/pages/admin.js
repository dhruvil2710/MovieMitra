(function () {
  let activeAdminTab = 'tiers';

  const POSTER_CHOICES = [
    'assets/images/poster-1.jpg',
    'assets/images/poster-2.jpg',
    'assets/images/poster-3.jpg',
    'assets/images/poster-4.jpg',
    'assets/images/poster-5.svg',
    'assets/images/poster-6.svg',
    'assets/images/poster-7.svg',
    'assets/images/poster-8.svg',
    'assets/images/poster-9.svg',
    'assets/images/poster-10.svg',
    'assets/images/poster-11.svg',
    'assets/images/poster-12.svg'
  ];

  function initAdmin() {
    if (!MMStore.isAdminLoggedIn()) {
      renderLoginGate();
    } else {
      renderDashboard();
    }
  }

  function renderLoginGate() {
    const root = document.getElementById('admin-root');
    if (!root) return;
    root.innerHTML = `
      <div class="luxury-card admin-gate">
        <span class="eyebrow">Restricted Access</span>
        <h1 class="section-title" style="font-size:1.75rem; margin:10px 0 8px;">Admin Vault</h1>
        <p style="color:var(--text-secondary); font-size:0.88rem; margin-bottom:22px;">
          Authorized MovieMitra administrators only. Public guests cannot view or access this portal.
        </p>
        <form id="admin-login-form" style="display:grid; gap:14px;">
          <div class="form-field">
            <label class="form-label" for="admin-user">Admin ID / Email</label>
            <input id="admin-user" class="form-input" type="text" placeholder="admin@moviemitra.com" autocomplete="username" required>
          </div>
          <div class="form-field">
            <label class="form-label" for="admin-pin">Security PIN / Password</label>
            <input id="admin-pin" class="form-input" type="password" placeholder="Enter Admin PIN" autocomplete="current-password" required>
          </div>
          <button type="submit" class="btn btn-gold btn-lg" style="margin-top:6px;">Unlock Admin Command Center</button>
          <a href="${MMApp.resolvePath('index.html')}" class="btn btn-ghost btn-sm">← Return to Public Site</a>
        </form>
      </div>
    `;

    document.getElementById('admin-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const user = document.getElementById('admin-user').value;
      const pin = document.getElementById('admin-pin').value;
      if (MMStore.loginAdmin(user, pin)) {
        MMApp.renderHeader();
        MMApp.toast('Admin Vault unlocked.', 'success');
        renderDashboard();
      } else {
        MMApp.toast('Invalid administrator credentials.', 'error');
      }
    });
  }

  function renderDashboard() {
    const root = document.getElementById('admin-root');
    if (!root) return;

    const movies = MMStore.getMovies();
    const bookings = MMStore.getBookings();
    const confirmed = bookings.filter((b) => b.status === 'Confirmed');
    const revenue = confirmed.reduce((s, b) => s + Number(b.total), 0);
    const totalSeatsSold = confirmed.reduce((s, b) => s + b.seats.length, 0);

    root.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:16px; margin-bottom:26px;">
        <div>
          <span class="eyebrow">Authenticated Session</span>
          <h1 class="section-title gold-text">MovieMitra Admin Command Center</h1>
          <p class="section-sub">Control seat tier pricing, catalog movies, theater showtimes, and booking ledger.</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" id="admin-reset-demo">Reset Demo Storage</button>
          <button type="button" class="btn btn-danger btn-sm" id="admin-logout-btn">Lock & Logout</button>
        </div>
      </div>

      <div class="admin-kpis">
        <div class="kpi-card">
          <span class="form-label">Confirmed Revenue</span>
          <div class="kpi-value">${MMApp.formatINR(revenue)}</div>
        </div>
        <div class="kpi-card">
          <span class="form-label">Active Bookings</span>
          <div class="kpi-value">${confirmed.length}</div>
        </div>
        <div class="kpi-card">
          <span class="form-label">Seats Sold</span>
          <div class="kpi-value">${totalSeatsSold}</div>
        </div>
        <div class="kpi-card">
          <span class="form-label">Catalog Films</span>
          <div class="kpi-value">${movies.length}</div>
        </div>
      </div>

      <div class="tab-pills">
        <button type="button" class="tab-pill ${activeAdminTab === 'tiers' ? 'active' : ''}" data-admin-tab="tiers">Price-Wise Seat Tiers</button>
        <button type="button" class="tab-pill ${activeAdminTab === 'movies' ? 'active' : ''}" data-admin-tab="movies">Movies Manager (${movies.length})</button>
        <button type="button" class="tab-pill ${activeAdminTab === 'theaters' ? 'active' : ''}" data-admin-tab="theaters">Theaters & Showtimes</button>
        <button type="button" class="tab-pill ${activeAdminTab === 'bookings' ? 'active' : ''}" data-admin-tab="bookings">Bookings Ledger (${bookings.length})</button>
      </div>

      <div id="admin-tab-content"></div>
    `;

    document.getElementById('admin-logout-btn').addEventListener('click', () => {
      MMStore.logoutAdmin();
      MMApp.renderHeader();
      MMApp.toast('Admin session locked.', 'info');
      renderLoginGate();
    });

    document.getElementById('admin-reset-demo').addEventListener('click', () => {
      MMStore.resetDemoData();
      MMStore.loginAdmin(window.MOVIEMITRA_SEED.adminCredentials.username, window.MOVIEMITRA_SEED.adminCredentials.pin);
      MMApp.toast('Demo LocalStorage restored to fresh defaults.', 'success');
      renderDashboard();
    });

    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeAdminTab = btn.dataset.adminTab;
        renderDashboard();
      });
    });

    if (activeAdminTab === 'tiers') renderTiersTab();
    if (activeAdminTab === 'movies') renderMoviesTab();
    if (activeAdminTab === 'theaters') renderTheatersTab();
    if (activeAdminTab === 'bookings') renderBookingsTab();
  }

  function renderTiersTab() {
    const mount = document.getElementById('admin-tab-content');
    const tiers = MMStore.getSeatTiers();

    mount.innerHTML = `
      <div class="luxury-card" style="padding:24px;">
        <h2 style="font-family:var(--font-display); margin-bottom:6px;">Configure Price-Wise Seat Tiers</h2>
        <p style="color:var(--text-secondary); font-size:0.88rem; margin-bottom:20px;">
          Changes saved here immediately update seat pricing on the Theater Seat Map & Home showcase.
        </p>
        <form id="admin-tiers-form" style="display:grid; gap:16px;">
          ${tiers
            .map(
              (t, idx) => `
            <div class="admin-tier-row">
              <div class="form-field">
                <label class="form-label">Tier Name (Rows ${t.rows.join(', ')})</label>
                <input class="form-input" name="name_${idx}" value="${MMApp.escapeHTML(t.name)}" required>
              </div>
              <div class="form-field">
                <label class="form-label">Price (₹)</label>
                <input class="form-input" type="number" min="50" step="10" name="price_${idx}" value="${t.price}" required>
              </div>
              <div class="form-field">
                <label class="form-label">Badge</label>
                <input class="form-input" name="badge_${idx}" value="${MMApp.escapeHTML(t.badge)}" required>
              </div>
              <div class="form-field">
                <label class="form-label">Description</label>
                <input class="form-input" name="desc_${idx}" value="${MMApp.escapeHTML(t.description)}" required>
              </div>
            </div>
          `
            )
            .join('')}
          <div style="display:flex; justify-content:flex-end;">
            <button type="submit" class="btn btn-gold">Save Seat Tier Prices</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('admin-tiers-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const updated = tiers.map((t, idx) => ({
        ...t,
        name: fd.get(`name_${idx}`).trim(),
        price: Math.max(50, Number(fd.get(`price_${idx}`))),
        badge: fd.get(`badge_${idx}`).trim(),
        description: fd.get(`desc_${idx}`).trim()
      }));
      MMStore.saveSeatTiers(updated);
      MMApp.renderFooter();
      MMApp.toast('Price-wise seat tiers updated across the entire site!', 'success');
    });
  }

  function renderMoviesTab() {
    const mount = document.getElementById('admin-tab-content');
    const movies = MMStore.getMovies();

    mount.innerHTML = `
      <div style="display:grid; gap:22px;">
        <div class="luxury-card" style="padding:24px;">
          <h2 style="font-family:var(--font-display); margin-bottom:14px;">Add New Movie</h2>
          <form id="admin-add-movie-form" class="admin-add-movie-grid">
            <div class="form-field">
              <label class="form-label">Movie Title</label>
              <input class="form-input" name="title" placeholder="e.g. Royal Shadow" required>
            </div>
            <div class="form-field">
              <label class="form-label">Genre</label>
              <input class="form-input" name="genre" placeholder="Action / Thriller" required>
            </div>
            <div class="form-field">
              <label class="form-label">Language</label>
              <input class="form-input" name="language" value="Hindi" required>
            </div>
            <div class="form-field">
              <label class="form-label">Duration</label>
              <input class="form-input" name="duration" value="2h 25m" required>
            </div>
            <div class="form-field">
              <label class="form-label">Certificate</label>
              <select class="form-select" name="certificate">
                <option>U/A 16+</option>
                <option>U/A 13+</option>
                <option>U</option>
                <option>A</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label">Status</label>
              <select class="form-select" name="status">
                <option value="now_showing">Now Showing</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label">Poster Artwork (assets/images)</label>
              <select class="form-select" name="poster">
                ${POSTER_CHOICES.map((p, i) => `<option value="${p}">Local Poster ${i + 1} (${p.split('/').pop()})</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label">Director</label>
              <input class="form-input" name="director" value="Vikram Sen" required>
            </div>
            <div class="form-field" style="grid-column: 1 / -1;">
              <label class="form-label">Synopsis</label>
              <input class="form-input" name="synopsis" placeholder="Short cinematic synopsis..." required>
            </div>
            <div style="grid-column: 1 / -1; display:flex; justify-content:flex-end;">
              <button type="submit" class="btn btn-gold">+ Add Movie to Catalog</button>
            </div>
          </form>
        </div>

        <div class="luxury-card admin-table-wrap" style="padding:20px;">
          <h3 style="font-family:var(--font-display); margin-bottom:14px;">Manage Movies (${movies.length})</h3>
          <table class="admin-table">
            <thead>
              <tr>
                <th>Movie</th>
                <th>Genre & Language</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${movies
                .map(
                  (m) => `
                <tr>
                  <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                      <img src="${MMApp.resolvePath(m.poster)}" alt="" style="width:36px; height:52px; object-fit:cover; border:1px solid var(--border-subtle); flex-shrink:0;">
                      <div>
                        <strong>${MMApp.escapeHTML(m.title)}</strong>
                        <div style="font-size:0.75rem; color:var(--text-muted);">${MMApp.escapeHTML(m.duration)} • ${MMApp.escapeHTML(m.certificate)}</div>
                      </div>
                    </div>
                  </td>
                  <td>${MMApp.escapeHTML(m.genre)}<br><small style="color:var(--text-secondary);">${MMApp.escapeHTML(m.language)}</small></td>
                  <td>★ ${m.rating}</td>
                  <td>
                    <span class="badge ${m.status === 'now_showing' ? 'badge-success' : 'badge-gold'}">
                      ${m.status === 'now_showing' ? 'Now Showing' : 'Coming Soon'}
                    </span>
                  </td>
                  <td>
                    <div class="admin-action-group">
                      <button type="button" class="btn btn-outline-gold btn-sm" data-toggle-movie="${m.id}">Toggle Status</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-movie="${m.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('admin-add-movie-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const list = MMStore.getMovies();
      list.unshift({
        id: 'm-' + Date.now(),
        title: fd.get('title').trim(),
        genre: fd.get('genre').trim(),
        language: fd.get('language').trim(),
        languages: [fd.get('language').trim(), 'English'],
        formats: ['IMAX 2D', 'Dolby Atmos', '2D'],
        rating: 4.8,
        votes: 'New',
        certificate: fd.get('certificate'),
        duration: fd.get('duration').trim(),
        releaseDate: MMStore.getTodayISO(0),
        status: fd.get('status'),
        featured: false,
        director: fd.get('director').trim(),
        cast: ['Lead Cast', 'Ensemble'],
        poster: fd.get('poster'),
        synopsis: fd.get('synopsis').trim()
      });
      MMStore.saveMovies(list);
      MMApp.toast('Movie added to catalog!', 'success');
      renderDashboard();
    });

    mount.querySelectorAll('[data-toggle-movie]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = MMStore.getMovies();
        const m = list.find((x) => x.id === btn.dataset.toggleMovie);
        if (m) {
          m.status = m.status === 'now_showing' ? 'coming_soon' : 'now_showing';
          MMStore.saveMovies(list);
          MMApp.toast(`Updated ${m.title} status.`, 'success');
          renderDashboard();
        }
      });
    });

    mount.querySelectorAll('[data-delete-movie]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = MMStore.getMovies();
        if (list.length <= 2) {
          MMApp.toast('Keep at least 2 movies in the demo catalog.', 'error');
          return;
        }
        MMStore.saveMovies(list.filter((x) => x.id !== btn.dataset.deleteMovie));
        MMApp.toast('Movie removed from catalog.', 'info');
        renderDashboard();
      });
    });
  }

  function renderTheatersTab() {
    const mount = document.getElementById('admin-tab-content');
    const theaters = MMStore.getTheaters();
    const cities = MMStore.getCities();

    mount.innerHTML = `
      <div class="luxury-card admin-table-wrap" style="padding:20px;">
        <h2 style="font-family:var(--font-display); margin-bottom:14px;">Theaters & Showtimes</h2>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Theater</th>
              <th>City</th>
              <th>Showtimes (comma-separated)</th>
              <th>Save</th>
            </tr>
          </thead>
          <tbody>
            ${theaters
              .map((t) => {
                const city = cities.find((c) => c.id === t.cityId);
                return `
                <tr>
                  <td>
                    <strong>${MMApp.escapeHTML(t.name)}</strong>
                    <div style="font-size:0.75rem; color:var(--text-muted);">${MMApp.escapeHTML(t.zone)}</div>
                  </td>
                  <td>${city ? MMApp.escapeHTML(city.name) : t.cityId}</td>
                  <td>
                    <input class="form-input" id="st-input-${t.id}" value="${MMApp.escapeHTML(t.showtimes.join(', '))}">
                  </td>
                  <td>
                    <button type="button" class="btn btn-outline-gold btn-sm" data-save-showtime="${t.id}">Save</button>
                  </td>
                </tr>
              `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    mount.querySelectorAll('[data-save-showtime]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.saveShowtime;
        const input = document.getElementById(`st-input-${tid}`);
        const times = input.value
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (!times.length) {
          MMApp.toast('Provide at least one showtime.', 'error');
          return;
        }
        const all = MMStore.getTheaters();
        const target = all.find((t) => t.id === tid);
        if (target) {
          target.showtimes = times;
          MMStore.saveTheaters(all);
          MMApp.toast(`Updated showtimes for ${target.name}.`, 'success');
        }
      });
    });
  }

  function renderBookingsTab() {
    const mount = document.getElementById('admin-tab-content');
    const bookings = MMStore.getBookings();

    mount.innerHTML = `
      <div class="luxury-card admin-table-wrap" style="padding:20px;">
        <h2 style="font-family:var(--font-display); margin-bottom:14px;">Customer Bookings Ledger</h2>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Guest</th>
              <th>Movie & Venue</th>
              <th>Seats</th>
              <th>Total</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${bookings
              .map(
                (b) => `
              <tr>
                <td><strong>${MMApp.escapeHTML(b.bookingId)}</strong></td>
                <td>${MMApp.escapeHTML(b.customerName)}<br><small style="color:var(--text-muted);">${MMApp.escapeHTML(b.customerPhone)}</small></td>
                <td>${MMApp.escapeHTML(b.movieTitle)}<br><small style="color:var(--text-secondary);">${MMApp.escapeHTML(b.theaterName)} • ${MMApp.escapeHTML(b.showtime)}</small></td>
                <td>${b.seats.map((s) => `${s.id} (${s.tierName.split(' ')[0]})`).join(', ')}</td>
                <td class="gold-text"><strong>${MMApp.formatINR(b.total)}</strong></td>
                <td><span class="badge ${b.status === 'Confirmed' ? 'badge-success' : 'badge-danger'}">${MMApp.escapeHTML(b.status)}</span></td>
                <td>
                  ${
                    b.status === 'Confirmed'
                      ? `<button type="button" class="btn btn-danger btn-sm" data-admin-cancel="${b.bookingId}">Cancel</button>`
                      : '<span style="color:var(--text-muted);">—</span>'
                  }
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    mount.querySelectorAll('[data-admin-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        MMStore.cancelBooking(btn.dataset.adminCancel);
        MMApp.toast(`Cancelled ${btn.dataset.adminCancel} and released seats.`, 'info');
        renderDashboard();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initAdmin);
})();
