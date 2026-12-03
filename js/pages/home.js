(function () {
  function initHome() {
    renderSpotlight();
    renderQuickBookBar();
    renderTiersShowcase();
    renderNowShowing();
    renderComingSoon();

    window.addEventListener('mm:city-changed', () => {
      renderQuickBookBar();
    });
    window.addEventListener('mm:watchlist-changed', () => {
      renderNowShowing();
      renderComingSoon();
    });
  }

  function renderSpotlight() {
    const mount = document.getElementById('home-spotlight');
    if (!mount) return;
    const movies = MMStore.getMovies().filter((m) => m.status === 'now_showing');
    const featured = movies.find((m) => m.featured) || movies[0];
    if (!featured) return;

    mount.innerHTML = `
      <div class="spotlight-card">
        <div class="spotlight-poster-wrap">
          <img src="${MMApp.resolvePath(featured.poster)}" alt="${MMApp.escapeHTML(featured.title)}">
        </div>
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:8px;">
            <span class="badge badge-gold">★ ${featured.rating} • ${MMApp.escapeHTML(featured.votes)}</span>
            <span class="badge badge-dark">${MMApp.escapeHTML((featured.formats || ['IMAX'])[0])}</span>
          </div>
          <h3 class="spotlight-title">${MMApp.escapeHTML(featured.title)}</h3>
          <p class="spotlight-meta">
            ${MMApp.escapeHTML(featured.genre)} • ${MMApp.escapeHTML(featured.duration)}
          </p>
          <div class="spotlight-actions">
            <button type="button" class="btn btn-gold" id="spotlight-book-btn">Book Tickets</button>
            <button type="button" class="btn btn-outline-gold" id="spotlight-info-btn">Info</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('spotlight-book-btn').addEventListener('click', () => MMApp.startBooking(featured.id));
    document.getElementById('spotlight-info-btn').addEventListener('click', () => MMApp.openMovieModal(featured.id));
  }

  function renderQuickBookBar() {
    const citySel = document.getElementById('qb-city');
    const movieSel = document.getElementById('qb-movie');
    const theaterSel = document.getElementById('qb-theater');
    const dateInput = document.getElementById('qb-date');
    const goBtn = document.getElementById('qb-go');
    if (!citySel || !movieSel || !theaterSel || !dateInput || !goBtn) return;

    const cities = MMStore.getCities();
    const currentCityId = MMStore.getSelectedCityId();
    const movies = MMStore.getMovies().filter((m) => m.status === 'now_showing');

    citySel.innerHTML = cities
      .map((c) => `<option value="${c.id}" ${c.id === currentCityId ? 'selected' : ''}>${MMApp.escapeHTML(c.name)}</option>`)
      .join('');

    movieSel.innerHTML = movies
      .map((m) => `<option value="${m.id}">${MMApp.escapeHTML(m.title)} (${MMApp.escapeHTML(m.language)})</option>`)
      .join('');

    function syncTheaters() {
      const theaters = MMStore.getTheaters(citySel.value);
      theaterSel.innerHTML = theaters
        .map((t) => `<option value="${t.id}">${MMApp.escapeHTML(t.name)} — ${MMApp.escapeHTML(t.zone)}</option>`)
        .join('');
    }

    syncTheaters();
    dateInput.value = MMStore.getTodayISO(0);
    dateInput.min = MMStore.getTodayISO(0);

    citySel.onchange = () => {
      MMStore.setSelectedCityId(citySel.value);
      MMApp.renderHeader();
      syncTheaters();
    };

    goBtn.onclick = () => {
      const movie = MMStore.getMovieById(movieSel.value);
      const theaters = MMStore.getTheaters(citySel.value);
      const chosen = theaters.find((t) => t.id === theaterSel.value) || theaters[0];
      MMStore.saveDraft({
        movieId: movie.id,
        cityId: citySel.value,
        theaterId: chosen ? chosen.id : null,
        date: dateInput.value || MMStore.getTodayISO(0),
        showtime: chosen ? chosen.showtimes[0] : '07:55 PM',
        format: (movie.formats && movie.formats[0]) || '2D',
        language: movie.language,
        seats: []
      });
      window.location.href = MMApp.resolvePath(`pages/theater.html?movie=${encodeURIComponent(movie.id)}`);
    };
  }

  function renderTiersShowcase() {
    const mount = document.getElementById('home-tiers-grid');
    if (!mount) return;
    const tiers = MMStore.getSeatTiers();
    mount.innerHTML = tiers
      .map(
        (t) => `
      <div class="tier-card" style="--tier-accent: ${t.color};">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="badge badge-dark">${MMApp.escapeHTML(t.badge)}</span>
          <span style="font-size:0.75rem; color:var(--text-muted);">Rows ${t.rows.join(', ')}</span>
        </div>
        <div class="tier-price">${MMApp.formatINR(t.price)}</div>
        <h3 style="font-family:var(--font-display); font-size:1.1rem; margin-bottom:6px;">${MMApp.escapeHTML(t.name)}</h3>
        <p style="font-size:0.84rem; color:var(--text-secondary);">${MMApp.escapeHTML(t.description)}</p>
      </div>
    `
      )
      .join('');
  }

  function renderNowShowing() {
    const mount = document.getElementById('home-now-showing');
    if (!mount) return;
    const list = MMStore.getMovies().filter((m) => m.status === 'now_showing').slice(0, 12);
    mount.innerHTML = list.map((m) => MMApp.renderMovieCard(m)).join('');
    MMApp.bindMovieCardEvents(mount);
  }

  function renderComingSoon() {
    const mount = document.getElementById('home-coming-soon');
    if (!mount) return;
    const list = MMStore.getMovies().filter((m) => m.status === 'coming_soon');
    mount.innerHTML = list.map((m) => MMApp.renderMovieCard(m)).join('');
    MMApp.bindMovieCardEvents(mount);
  }

  document.addEventListener('DOMContentLoaded', initHome);
})();
