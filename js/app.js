/**
 * MovieMitra Shared App Shell, Connected Navigation & UI Utilities
 */
(function () {
  function getRoot() {
    return document.body.dataset.root || '.';
  }

  function resolvePath(rel) {
    const root = getRoot();
    if (!rel) return '';
    if (/^(https?:|data:|\/)/.test(rel)) return rel;
    return `${root}/${rel}`;
  }

  function formatINR(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  }

  function formatDateLabel(iso) {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  }

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function toast(message, type = 'info') {
    let stack = document.getElementById('mm-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'mm-toast-stack';
      stack.className = 'mm-toast-stack';
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = 'mm-toast';
    if (type === 'error') el.style.borderColor = '#ef4444';
    if (type === 'success') el.style.borderColor = '#22c55e';
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function renderHeader() {
    const mount = document.getElementById('mm-header-mount');
    if (!mount) return;
    const activePage = document.body.dataset.page || 'home';
    const root = getRoot();
    const city = MMStore.getSelectedCity();
    const ticketsCount = MMStore.getBookings().filter((b) => b.status === 'Confirmed').length;
    const isAdmin = MMStore.isAdminLoggedIn();

    const navItems = [
      { id: 'home', label: 'Home', href: `${root}/index.html` },
      { id: 'movies', label: 'Movies', href: `${root}/pages/movies.html` },
      { id: 'location', label: 'Location', href: `${root}/pages/location.html` },
      { id: 'theater', label: 'Theater & Seats', href: `${root}/pages/theater.html` },
      { id: 'tickets', label: `Tickets${ticketsCount ? ` (${ticketsCount})` : ''}`, href: `${root}/pages/tickets.html` }
    ];

    // Admin link is strictly hidden from public visitors; only shown when an admin session is already authenticated
    const adminSessionChip = isAdmin
      ? `<a href="${root}/pages/admin.html" class="badge badge-gold" title="Admin Session Active">Admin Vault</a>`
      : '';

    mount.innerHTML = `
      <header class="mm-header">
        <div class="container mm-nav-wrap">
          <a href="${root}/index.html" class="mm-brand">
            <div class="mm-crest">MM</div>
            <div>
              <div class="mm-brand-name gold-text">MovieMitra</div>
              <div class="mm-brand-sub">Gold Class Cinema</div>
            </div>
          </a>

          <nav class="mm-nav-links" id="mm-nav-links">
            ${navItems
              .map(
                (item) =>
                  `<a href="${item.href}" class="mm-nav-link ${activePage === item.id ? 'active' : ''}">${item.label}</a>`
              )
              .join('')}
            <a href="${root}/pages/theater.html" class="btn btn-gold btn-sm mm-mobile-book-cta">Book Seats</a>
          </nav>

          <div class="mm-nav-actions">
            ${adminSessionChip}
            <button type="button" class="mm-city-pill" id="mm-city-trigger" title="Change City">
              <span>📍</span>
              <span id="mm-header-city-name">${escapeHTML(city.name)}</span>
              <span>▾</span>
            </button>
            <a href="${root}/pages/theater.html" class="btn btn-gold btn-sm mm-header-book-btn">Book Seats</a>
            <button type="button" class="mm-mobile-toggle" id="mm-mobile-toggle" aria-label="Menu">☰</button>
          </div>
        </div>
      </header>
    `;

    const toggle = document.getElementById('mm-mobile-toggle');
    const nav = document.getElementById('mm-nav-links');
    if (toggle && nav) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      });
      document.addEventListener('click', (e) => {
        if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('open')) {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    const cityBtn = document.getElementById('mm-city-trigger');
    if (cityBtn) {
      cityBtn.addEventListener('click', openCityQuickModal);
    }
  }

  function renderStepper(currentStep) {
    const mount = document.getElementById('mm-stepper-mount');
    if (!mount) return;
    const steps = [
      { id: 'movies', num: 1, label: 'Select Movie', href: resolvePath('pages/movies.html') },
      { id: 'theater', num: 2, label: 'Theater & Price-Wise Seats', href: resolvePath('pages/theater.html') },
      { id: 'payment', num: 3, label: 'Luxury Checkout', href: resolvePath('pages/payment.html') },
      { id: 'tickets', num: 4, label: 'Gold E-Ticket', href: resolvePath('pages/tickets.html') }
    ];
    const activeIndex = steps.findIndex((s) => s.id === currentStep);

    mount.innerHTML = `
      <div class="booking-stepper">
        <div class="container">
          <div class="stepper-list">
            ${steps
              .map((s, idx) => {
                const state = idx < activeIndex ? 'done' : idx === activeIndex ? 'active' : '';
                return `
                  <a href="${s.href}" class="step-item ${state}">
                    <span class="step-num">${idx < activeIndex ? '✓' : s.num}</span>
                    <span>${s.label}</span>
                  </a>
                  ${idx < steps.length - 1 ? '<span class="step-divider"></span>' : ''}
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderFooter() {
    const mount = document.getElementById('mm-footer-mount');
    if (!mount) return;
    const root = getRoot();

    // Note: No public Admin link in footer! Secret owner trigger: 5 clicks on crest or Ctrl+Shift+A
    mount.innerHTML = `
      <footer class="mm-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="mm-brand" style="margin-bottom: 14px;">
                <div class="mm-crest" id="mm-secret-crest" title="MovieMitra">MM</div>
                <div>
                  <div class="mm-brand-name gold-text">MovieMitra</div>
                  <div class="mm-brand-sub">Luxury Cinema Concierge</div>
                </div>
              </div>
              <p style="color: var(--text-secondary); font-size: 0.88rem; max-width: 36ch;">
                Experience IMAX Laser, Dolby Atmos, and Maharaja VIP recliners across India's most iconic auditoriums.
              </p>
            </div>

            <div>
              <h4 style="font-family: var(--font-display); color: var(--gold-200); margin-bottom: 12px;">Explore</h4>
              <ul class="footer-links">
                <li><a href="${root}/index.html">Home Showcase</a></li>
                <li><a href="${root}/pages/movies.html">Now Showing & Upcoming</a></li>
                <li><a href="${root}/pages/location.html">Cities & Neighborhoods</a></li>
                <li><a href="${root}/pages/theater.html">Theaters & Seat Map</a></li>
              </ul>
            </div>

            <div>
              <h4 style="font-family: var(--font-display); color: var(--gold-200); margin-bottom: 12px;">Guest Services</h4>
              <ul class="footer-links">
                <li><a href="${root}/pages/tickets.html">My Golden E-Tickets</a></li>
                <li><a href="${root}/pages/payment.html">Checkout & Promo Offers</a></li>
                <li><a href="${root}/pages/theater.html">Price-Wise Seat Guide</a></li>
              </ul>
            </div>

            <div>
              <h4 style="font-family: var(--font-display); color: var(--gold-200); margin-bottom: 12px;">Seat Tiers</h4>
              <ul class="footer-links">
                ${MMStore.getSeatTiers()
                  .map((t) => `<li>${escapeHTML(t.name)} — <strong style="color:var(--gold-300)">${formatINR(t.price)}</strong></li>`)
                  .join('')}
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© 2026 MovieMitra Luxury Cinemas. All rights reserved.</span>
            <span>Black & Gold Edition • Demo LocalStorage Engine</span>
          </div>
        </div>
      </footer>
    `;

    // Discreet 5-click crest shortcut for Admin owner
    const crest = document.getElementById('mm-secret-crest');
    if (crest) {
      let clicks = 0;
      let timer = null;
      crest.addEventListener('click', () => {
        clicks += 1;
        clearTimeout(timer);
        timer = setTimeout(() => { clicks = 0; }, 1600);
        if (clicks >= 5) {
          clicks = 0;
          window.location.href = resolvePath('pages/admin.html');
        }
      });
    }
  }

  function ensureModal() {
    let backdrop = document.getElementById('mm-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'mm-modal-backdrop';
      backdrop.className = 'mm-modal-backdrop';
      backdrop.innerHTML = `
        <div class="mm-modal" role="dialog" aria-modal="true">
          <button type="button" class="mm-modal-close" id="mm-modal-close">✕</button>
          <div id="mm-modal-body"></div>
        </div>
      `;
      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
      document.getElementById('mm-modal-close').addEventListener('click', closeModal);
    }
    return backdrop;
  }

  function openModal(html) {
    const backdrop = ensureModal();
    document.getElementById('mm-modal-body').innerHTML = html;
    backdrop.classList.add('open');
  }

  function closeModal() {
    const backdrop = document.getElementById('mm-modal-backdrop');
    if (backdrop) backdrop.classList.remove('open');
  }

  function openCityQuickModal() {
    const cities = MMStore.getCities();
    const currentId = MMStore.getSelectedCityId();
    const html = `
      <span class="eyebrow">Select Your City</span>
      <h3 class="section-title" style="margin: 8px 0 6px;">Choose Cinema Location</h3>
      <p class="section-sub" style="margin-bottom: 20px;">Switch cities anytime or explore neighborhoods on the Location page.</p>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 12px;">
        ${cities
          .map(
            (c) => `
          <button type="button" class="city-card ${c.id === currentId ? 'active' : ''}" data-pick-city="${c.id}" style="text-align:left; padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-family:var(--font-display); font-size:1.05rem;">${escapeHTML(c.name)}</strong>
              <span class="badge badge-gold">${c.venuesCount} Venues</span>
            </div>
            <span style="font-size:0.8rem; color:var(--text-secondary);">${escapeHTML(c.state)}</span>
          </button>
        `
          )
          .join('')}
      </div>
      <div style="margin-top:18px; display:flex; justify-content:flex-end;">
        <a href="${resolvePath('pages/location.html')}" class="btn btn-outline-gold btn-sm">Open Full Location Explorer →</a>
      </div>
    `;
    openModal(html);

    document.querySelectorAll('[data-pick-city]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.pickCity;
        MMStore.setSelectedCityId(cid);
        closeModal();
        renderHeader();
        toast(`Location switched to ${MMStore.getSelectedCity().name}`, 'success');
        window.dispatchEvent(new CustomEvent('mm:city-changed', { detail: { cityId: cid } }));
      });
    });
  }

  function openMovieModal(movieId) {
    const movie = MMStore.getMovieById(movieId);
    if (!movie) return;
    const isUpcoming = movie.status === 'coming_soon';
    const html = `
      <div class="mm-movie-modal-grid">
        <img src="${resolvePath(movie.poster)}" alt="${escapeHTML(movie.title)}" class="mm-movie-modal-poster">
        <div>
          <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <span class="badge badge-gold">★ ${movie.rating} (${escapeHTML(movie.votes)})</span>
            <span class="badge badge-dark">${escapeHTML(movie.certificate)}</span>
            <span class="badge badge-dark">${escapeHTML(movie.duration)}</span>
            ${isUpcoming ? '<span class="badge badge-gold">Coming Soon</span>' : '<span class="badge badge-success">Now Showing</span>'}
          </div>
          <h2 class="section-title" style="font-size:1.7rem; margin-bottom:8px;">${escapeHTML(movie.title)}</h2>
          <p style="color:var(--gold-300); font-size:0.88rem; margin-bottom:12px;">
            ${escapeHTML(movie.genre)} • ${escapeHTML((movie.languages || [movie.language]).join(', '))}
          </p>
          <p style="color:var(--text-secondary); font-size:0.94rem; margin-bottom:16px;">${escapeHTML(movie.synopsis)}</p>
          <div style="font-size:0.86rem; color:var(--text-secondary); margin-bottom:18px; display:grid; gap:6px;">
            <div><strong style="color:var(--gold-200);">Director:</strong> ${escapeHTML(movie.director)}</div>
            <div><strong style="color:var(--gold-200);">Starring:</strong> ${escapeHTML((movie.cast || []).join(', '))}</div>
            <div><strong style="color:var(--gold-200);">Formats:</strong> ${escapeHTML((movie.formats || ['2D']).join(' • '))}</div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            ${
              isUpcoming
                ? `<button type="button" class="btn btn-outline-gold" onclick="MMApp.toggleWatchlistAndRefresh('${movie.id}')">Notify & Watchlist</button>`
                : `<button type="button" class="btn btn-gold" onclick="MMApp.startBooking('${movie.id}')">Select Theater & Price-Wise Seats →</button>`
            }
          </div>
        </div>
      </div>
    `;
    openModal(html);
  }

  function startBooking(movieId, theaterId = null) {
    const movie = MMStore.getMovieById(movieId);
    const city = MMStore.getSelectedCity();
    const theaters = MMStore.getTheaters(city.id);
    const chosenTheater = (theaterId && theaters.find((t) => t.id === theaterId)) || theaters[0];
    const draft = {
      movieId: movie.id,
      cityId: city.id,
      theaterId: chosenTheater ? chosenTheater.id : null,
      date: MMStore.getTodayISO(0),
      showtime: chosenTheater ? chosenTheater.showtimes[0] : '07:55 PM',
      format: (movie.formats && movie.formats[0]) || '2D',
      language: movie.language,
      seats: []
    };
    MMStore.saveDraft(draft);
    window.location.href = resolvePath(`pages/theater.html?movie=${encodeURIComponent(movie.id)}`);
  }

  function toggleWatchlistAndRefresh(movieId) {
    const list = MMStore.toggleWatchlist(movieId);
    const added = list.includes(movieId);
    toast(added ? 'Added to your Gold Watchlist' : 'Removed from Watchlist', added ? 'success' : 'info');
    window.dispatchEvent(new CustomEvent('mm:watchlist-changed', { detail: { movieId, list } }));
  }

  function renderMovieCard(movie) {
    const watchlist = MMStore.getWatchlist();
    const saved = watchlist.includes(movie.id);
    const isUpcoming = movie.status === 'coming_soon';
    return `
      <article class="movie-card">
        <div class="movie-poster-box">
          <img src="${resolvePath(movie.poster)}" alt="${escapeHTML(movie.title)}" loading="lazy">
          <div class="movie-poster-top">
            <span class="badge ${isUpcoming ? 'badge-gold' : 'badge-dark'}">${isUpcoming ? 'Coming Soon' : escapeHTML(movie.certificate)}</span>
            <button type="button" class="watchlist-btn ${saved ? 'saved' : ''}" data-watchlist="${movie.id}" title="Save to Watchlist">
              ${saved ? '♥' : '♡'}
            </button>
          </div>
          <div class="movie-poster-bottom">
            <span style="color:var(--gold-300); font-weight:700;">★ ${movie.rating}</span>
            <span style="color:var(--text-secondary);">${escapeHTML(movie.duration)}</span>
          </div>
        </div>
        <div class="movie-body">
          <h3 class="movie-title">${escapeHTML(movie.title)}</h3>
          <div class="movie-meta">${escapeHTML(movie.genre)} • ${escapeHTML(movie.language)}</div>
          <div class="movie-tags">
            ${(movie.formats || ['2D']).slice(0, 3).map((f) => `<span class="chip">${escapeHTML(f)}</span>`).join('')}
          </div>
          <div class="movie-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-details="${movie.id}">Details</button>
            ${
              isUpcoming
                ? `<button type="button" class="btn btn-outline-gold btn-sm" data-watchlist="${movie.id}">${saved ? 'Saved' : 'Notify Me'}</button>`
                : `<button type="button" class="btn btn-gold btn-sm" data-book="${movie.id}">Book Now</button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function bindMovieCardEvents(container = document) {
    container.querySelectorAll('[data-details]').forEach((btn) => {
      btn.addEventListener('click', () => openMovieModal(btn.dataset.details));
    });
    container.querySelectorAll('[data-book]').forEach((btn) => {
      btn.addEventListener('click', () => startBooking(btn.dataset.book));
    });
    container.querySelectorAll('[data-watchlist]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleWatchlistAndRefresh(btn.dataset.watchlist);
      });
    });
  }

  // Deterministic scannable-style SVG QR generator for E-Tickets
  function createQRSVG(seedText, size = 112) {
    const cells = 15;
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const cellSize = size / cells;
    let rects = '';
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const isCorner =
          (r < 4 && c < 4) ||
          (r < 4 && c >= cells - 4) ||
          (r >= cells - 4 && c < 4);
        let dark = false;
        if (isCorner) {
          const lr = r < 4 ? r : r - (cells - 4);
          const lc = c < 4 ? c : c - (cells - 4);
          dark = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr === 1 && lc === 1) || (lr === 2 && lc === 2) || (lr === 1 && lc === 2) || (lr === 2 && lc === 1);
        } else {
          const val = Math.abs(Math.imul(hash ^ (r * 31 + c * 17), 2654435761));
          dark = val % 2 === 0;
        }
        if (dark) {
          rects += `<rect x="${(c * cellSize).toFixed(1)}" y="${(r * cellSize).toFixed(1)}" width="${cellSize.toFixed(1)}" height="${cellSize.toFixed(1)}" fill="#09090b"/>`;
        }
      }
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg"><rect width="${size}" height="${size}" fill="#fdf6dc"/>${rects}</svg>`;
  }

  // Secret keyboard shortcut for Admin: Ctrl+Shift+A or Cmd+Shift+A
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      window.location.href = resolvePath('pages/admin.html');
    }
  });

  window.MMApp = {
    resolvePath,
    formatINR,
    formatDateLabel,
    escapeHTML,
    toast,
    renderHeader,
    renderStepper,
    renderFooter,
    openModal,
    closeModal,
    openCityQuickModal,
    openMovieModal,
    startBooking,
    toggleWatchlistAndRefresh,
    renderMovieCard,
    bindMovieCardEvents,
    createQRSVG
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    const step = document.body.dataset.step;
    if (step) renderStepper(step);
  });
})();
