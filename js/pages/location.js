(function () {
  function initLocation() {
    renderCities();
    renderLocalVenues();

    const searchInput = document.getElementById('location-search');
    if (searchInput) {
      searchInput.addEventListener('input', () =>
        renderCities(searchInput.value.trim().toLowerCase())
      );
    }

    window.addEventListener('mm:city-changed', () => {
      renderCities(searchInput ? searchInput.value.trim().toLowerCase() : '');
      renderLocalVenues();
    });
  }

  function renderCities(query = '') {
    const mount = document.getElementById('cities-grid');
    if (!mount) return;

    // ── Only Gujarat cities ──────────────────────────────
    const GUJARAT_IDS = ['ahmedabad', 'surat', 'vadodara', 'rajkot', 'gandhinagar', 'bhavnagar'];
    const selectedId  = MMStore.getSelectedCityId();
    const allCities   = MMStore.getCities();
    const gujaratCities = allCities
      .filter(c => GUJARAT_IDS.includes(c.id))
      .filter(c => {
        if (!query) return true;
        const hay = `${c.name} ${c.state} ${c.zones.join(' ')}`.toLowerCase();
        return hay.includes(query);
      });

    mount.innerHTML = gujaratCities.map(c => {
      const active = c.id === selectedId;
      return `
        <div class="city-card ${active ? 'active' : ''}" data-select-city="${c.id}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <span style="font-size:0.72rem; color:var(--gold-300); text-transform:uppercase; letter-spacing:0.14em;">Gujarat, India</span>
              <h3 style="font-family:var(--font-display); font-size:1.35rem;">${MMApp.escapeHTML(c.name)}</h3>
            </div>
            <span class="badge ${active ? 'badge-gold' : 'badge-dark'}">${active ? '✓ Active' : c.venuesCount + ' Venues'}</span>
          </div>

          <p style="font-size:0.86rem; color:var(--text-secondary);">${MMApp.escapeHTML(c.highlight)}</p>

          <div class="zone-chips">
            ${c.zones.map(z => `<span class="chip">📍 ${MMApp.escapeHTML(z)}</span>`).join('')}
          </div>

          <div style="margin-top:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <span style="font-size:0.8rem; color:${active ? 'var(--gold-200)' : 'var(--text-muted)'};">
              ${active ? '✓ Selected for bookings' : 'Click to switch city'}
            </span>
            <a href="${MMApp.resolvePath('pages/theater.html')}" class="btn btn-outline-gold btn-sm"
               onclick="event.stopPropagation(); MMStore.setSelectedCityId('${c.id}');">
              View Theaters →
            </a>
          </div>
        </div>
      `;
    }).join('');

    mount.querySelectorAll('[data-select-city]').forEach(card => {
      card.addEventListener('click', () => {
        const cid = card.dataset.selectCity;
        MMStore.setSelectedCityId(cid);
        MMApp.renderHeader();
        renderCities(query);
        renderLocalVenues();
        MMApp.toast(`Active city switched to ${MMStore.getSelectedCity().name}`, 'success');
        window.dispatchEvent(new CustomEvent('mm:city-changed', { detail: { cityId: cid } }));
      });
    });
  }

  function renderLocalVenues() {
    const mount  = document.getElementById('city-venues-preview');
    const title  = document.getElementById('selected-city-heading');
    if (!mount) return;

    const city    = MMStore.getSelectedCity();
    const theaters = MMStore.getTheaters(city.id);

    if (title) title.textContent = `Auditoriums in ${city.name}, Gujarat`;

    if (!theaters.length) {
      mount.innerHTML = `
        <div class="luxury-card" style="padding:36px; text-align:center;">
          <p style="color:var(--text-secondary);">No theaters found for this city yet. Select another Gujarat city above.</p>
        </div>`;
      return;
    }

    mount.innerHTML = theaters.map(t => `
      <div class="theater-card">
        <div class="theater-thumb">
          <img src="${MMApp.resolvePath(t.image)}" alt="${MMApp.escapeHTML(t.name)}">
        </div>
        <div class="theater-info">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div>
              <h3 style="font-family:var(--font-display); font-size:1.12rem;">${MMApp.escapeHTML(t.name)}</h3>
              <p style="font-size:0.82rem; color:var(--text-secondary); margin-top:3px;">
                📍 ${MMApp.escapeHTML(t.address)}
              </p>
              <p style="font-size:0.8rem; color:var(--gold-300); margin-top:2px;">
                ${MMApp.escapeHTML(t.zone)} • ${MMApp.escapeHTML(t.distance)} from centre
              </p>
            </div>
            <span class="badge badge-gold">★ ${t.rating}</span>
          </div>

          <div class="movie-tags" style="margin-top:10px;">
            ${t.amenities.map(a => `<span class="chip">${MMApp.escapeHTML(a)}</span>`).join('')}
          </div>

          <div style="margin-top:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <span style="font-size:0.8rem; color:var(--gold-300);">
              ${t.screens.join(' &bull; ')}
            </span>
            <button type="button" class="btn btn-gold btn-sm" data-book-venue="${t.id}">
              Select Show & Seats →
            </button>
          </div>
        </div>
      </div>
    `).join('');

    mount.querySelectorAll('[data-book-venue]').forEach(btn => {
      btn.addEventListener('click', () => {
        const movie = MMStore.getMovies().find(m => m.status === 'now_showing') || MMStore.getMovies()[0];
        MMApp.startBooking(movie.id, btn.dataset.bookVenue);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initLocation);
})();
