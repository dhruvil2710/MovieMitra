(function () {
  const state = {
    tab: 'all',
    search: '',
    genre: 'all',
    language: 'all',
    format: 'all'
  };

  function initMovies() {
    populateFilters();
    bindEvents();
    renderMovies();

    window.addEventListener('mm:watchlist-changed', renderMovies);
  }

  function populateFilters() {
    const movies = MMStore.getMovies();
    const genres = new Set();
    const langs = new Set();
    const formats = new Set();

    movies.forEach((m) => {
      m.genre.split('/').forEach((g) => genres.add(g.trim()));
      (m.languages || [m.language]).forEach((l) => langs.add(l));
      (m.formats || ['2D']).forEach((f) => formats.add(f));
    });

    const genreEl = document.getElementById('filter-genre');
    const langEl = document.getElementById('filter-language');
    const fmtEl = document.getElementById('filter-format');

    genreEl.innerHTML = '<option value="all">All Genres</option>' +
      Array.from(genres).sort().map((g) => `<option value="${MMApp.escapeHTML(g)}">${MMApp.escapeHTML(g)}</option>`).join('');

    langEl.innerHTML = '<option value="all">All Languages</option>' +
      Array.from(langs).sort().map((l) => `<option value="${MMApp.escapeHTML(l)}">${MMApp.escapeHTML(l)}</option>`).join('');

    fmtEl.innerHTML = '<option value="all">All Formats</option>' +
      Array.from(formats).sort().map((f) => `<option value="${MMApp.escapeHTML(f)}">${MMApp.escapeHTML(f)}</option>`).join('');
  }

  function bindEvents() {
    document.querySelectorAll('[data-movie-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-movie-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.tab = btn.dataset.movieTab;
        renderMovies();
      });
    });

    document.getElementById('filter-search').addEventListener('input', (e) => {
      state.search = e.target.value.trim().toLowerCase();
      renderMovies();
    });
    document.getElementById('filter-genre').addEventListener('change', (e) => {
      state.genre = e.target.value;
      renderMovies();
    });
    document.getElementById('filter-language').addEventListener('change', (e) => {
      state.language = e.target.value;
      renderMovies();
    });
    document.getElementById('filter-format').addEventListener('change', (e) => {
      state.format = e.target.value;
      renderMovies();
    });
    document.getElementById('filter-reset').addEventListener('click', () => {
      state.tab = 'all';
      state.search = '';
      state.genre = 'all';
      state.language = 'all';
      state.format = 'all';
      document.getElementById('filter-search').value = '';
      document.getElementById('filter-genre').value = 'all';
      document.getElementById('filter-language').value = 'all';
      document.getElementById('filter-format').value = 'all';
      document.querySelectorAll('[data-movie-tab]').forEach((b) => b.classList.toggle('active', b.dataset.movieTab === 'all'));
      renderMovies();
    });
  }

  function renderMovies() {
    const mount = document.getElementById('movies-catalog-grid');
    const countEl = document.getElementById('movies-result-count');
    if (!mount) return;

    const watchlist = MMStore.getWatchlist();
    const filtered = MMStore.getMovies().filter((m) => {
      if (state.tab === 'now_showing' && m.status !== 'now_showing') return false;
      if (state.tab === 'coming_soon' && m.status !== 'coming_soon') return false;
      if (state.tab === 'watchlist' && !watchlist.includes(m.id)) return false;

      if (state.search) {
        const hay = `${m.title} ${m.genre} ${m.director} ${(m.cast || []).join(' ')}`.toLowerCase();
        if (!hay.includes(state.search)) return false;
      }
      if (state.genre !== 'all' && !m.genre.toLowerCase().includes(state.genre.toLowerCase())) return false;
      if (state.language !== 'all' && !(m.languages || [m.language]).includes(state.language)) return false;
      if (state.format !== 'all' && !(m.formats || ['2D']).includes(state.format)) return false;
      return true;
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'film' : 'films'}`;
    }

    if (!filtered.length) {
      mount.innerHTML = `
        <div class="luxury-card empty-state-card" style="grid-column:1/-1; max-width:none; margin:0;">
          <h3 style="font-family:var(--font-display); margin-bottom:8px;">No Matching Films Found</h3>
          <p style="color:var(--text-secondary); margin-bottom:16px;">Try clearing a filter or switching back to All Movies.</p>
        </div>
      `;
      return;
    }

    mount.innerHTML = filtered.map((m) => MMApp.renderMovieCard(m)).join('');
    MMApp.bindMovieCardEvents(mount);
  }

  document.addEventListener('DOMContentLoaded', initMovies);
})();
