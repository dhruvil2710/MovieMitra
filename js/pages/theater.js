(function () {
  const MAX_SEATS = 10;
  let state = {
    movieId: null,
    cityId: null,
    theaterId: null,
    date: null,
    showtime: null,
    format: null,
    language: null,
    selectedSeats: [], // [{ id, tierId, tierName, price }]
    highlightedTier: null
  };

  function initTheater() {
    hydrateInitialState();
    renderSelectors();
    renderDates();
    renderTheaters();
    renderSeatArena();
    renderSummary();

    window.addEventListener('mm:city-changed', () => {
      state.cityId = MMStore.getSelectedCityId();
      const theaters = MMStore.getTheaters(state.cityId);
      state.theaterId = theaters[0] ? theaters[0].id : null;
      state.showtime = theaters[0] ? theaters[0].showtimes[0] : '07:55 PM';
      state.selectedSeats = [];
      renderTheaters();
      renderSeatArena();
      renderSummary();
    });
  }

  function hydrateInitialState() {
    const params = new URLSearchParams(window.location.search);
    const paramMovie = params.get('movie');
    const draft = MMStore.getDraft();
    const movies = MMStore.getMovies().filter((m) => m.status === 'now_showing');

    state.cityId = (draft && draft.cityId) || MMStore.getSelectedCityId();
    MMStore.setSelectedCityId(state.cityId);

    const movie =
      (paramMovie && MMStore.getMovieById(paramMovie)) ||
      (draft && MMStore.getMovieById(draft.movieId)) ||
      movies[0];

    state.movieId = movie.id;
    state.format = (draft && draft.format) || (movie.formats && movie.formats[0]) || '2D';
    state.language = (draft && draft.language) || movie.language;
    state.date = (draft && draft.date) || MMStore.getTodayISO(0);

    const cityTheaters = MMStore.getTheaters(state.cityId);
    const matchedTheater = (draft && cityTheaters.find((t) => t.id === draft.theaterId)) || cityTheaters[0];
    state.theaterId = matchedTheater ? matchedTheater.id : null;
    state.showtime =
      (draft && matchedTheater && matchedTheater.showtimes.includes(draft.showtime) && draft.showtime) ||
      (matchedTheater && matchedTheater.showtimes[0]) ||
      '07:55 PM';

    state.selectedSeats = (draft && Array.isArray(draft.seats)) ? draft.seats : [];
    // Ensure previously selected seats aren't already occupied
    const occupied = new Set(MMStore.getOccupiedSeats(state.movieId, state.theaterId, state.date, state.showtime));
    state.selectedSeats = state.selectedSeats.filter((s) => !occupied.has(s.id));
  }

  function persistDraft() {
    MMStore.saveDraft({
      movieId: state.movieId,
      cityId: state.cityId,
      theaterId: state.theaterId,
      date: state.date,
      showtime: state.showtime,
      format: state.format,
      language: state.language,
      seats: state.selectedSeats
    });
  }

  function renderSelectors() {
    const movieSel = document.getElementById('th-movie-select');
    const fmtSel = document.getElementById('th-format-select');
    const langSel = document.getElementById('th-lang-select');
    if (!movieSel || !fmtSel || !langSel) return;

    const movies = MMStore.getMovies().filter((m) => m.status === 'now_showing');
    movieSel.innerHTML = movies
      .map((m) => `<option value="${m.id}" ${m.id === state.movieId ? 'selected' : ''}>${MMApp.escapeHTML(m.title)}</option>`)
      .join('');

    function syncMovieOptions() {
      const m = MMStore.getMovieById(state.movieId);
      const fmts = m.formats || ['2D'];
      const langs = m.languages || [m.language];
      if (!fmts.includes(state.format)) state.format = fmts[0];
      if (!langs.includes(state.language)) state.language = langs[0];

      fmtSel.innerHTML = fmts.map((f) => `<option value="${MMApp.escapeHTML(f)}" ${f === state.format ? 'selected' : ''}>${MMApp.escapeHTML(f)}</option>`).join('');
      langSel.innerHTML = langs.map((l) => `<option value="${MMApp.escapeHTML(l)}" ${l === state.language ? 'selected' : ''}>${MMApp.escapeHTML(l)}</option>`).join('');

      const heroTitle = document.getElementById('th-selected-movie-title');
      const heroMeta = document.getElementById('th-selected-movie-meta');
      if (heroTitle) heroTitle.textContent = m.title;
      if (heroMeta) heroMeta.textContent = `${m.genre} • ${m.duration} • ${m.certificate} • ★ ${m.rating}`;
    }

    syncMovieOptions();

    movieSel.onchange = () => {
      state.movieId = movieSel.value;
      state.selectedSeats = [];
      syncMovieOptions();
      persistDraft();
      renderSeatArena();
      renderSummary();
    };

    fmtSel.onchange = () => {
      state.format = fmtSel.value;
      persistDraft();
      renderSummary();
    };

    langSel.onchange = () => {
      state.language = langSel.value;
      persistDraft();
      renderSummary();
    };
  }

  function renderDates() {
    const mount = document.getElementById('th-date-strip');
    if (!mount) return;
    const days = [0, 1, 2, 3, 4].map((offset) => {
      const iso = MMStore.getTodayISO(offset);
      const d = new Date(iso + 'T00:00:00');
      return {
        iso,
        day: offset === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
        num: d.toLocaleDateString('en-IN', { day: '2-digit' }),
        mon: d.toLocaleDateString('en-IN', { month: 'short' })
      };
    });

    mount.innerHTML = days
      .map(
        (d) => `
      <button type="button" class="date-pill ${d.iso === state.date ? 'active' : ''}" data-date="${d.iso}">
        <span>${d.day}</span>
        <strong>${d.num}</strong>
        <span>${d.mon}</span>
      </button>
    `
      )
      .join('');

    mount.querySelectorAll('[data-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.date = btn.dataset.date;
        state.selectedSeats = [];
        renderDates();
        persistDraft();
        renderSeatArena();
        renderSummary();
      });
    });
  }

  function renderTheaters() {
    const mount = document.getElementById('th-theaters-list');
    const cityLabel = document.getElementById('th-city-label');
    if (!mount) return;
    const city = MMStore.getSelectedCity();
    if (cityLabel) cityLabel.textContent = city.name;

    const theaters = MMStore.getTheaters(state.cityId);
    mount.innerHTML = theaters
      .map((t) => {
        const isCurrentTheater = t.id === state.theaterId;
        return `
        <div class="theater-card ${isCurrentTheater ? 'selected' : ''}">
          <div class="theater-thumb">
            <img src="${MMApp.resolvePath(t.image)}" alt="${MMApp.escapeHTML(t.name)}">
          </div>
          <div class="theater-info">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
              <div>
                <h3 style="font-family:var(--font-display); font-size:1.15rem;">${MMApp.escapeHTML(t.name)}</h3>
                <p style="font-size:0.82rem; color:var(--text-secondary);">${MMApp.escapeHTML(t.address)} • ${MMApp.escapeHTML(t.distance)}</p>
              </div>
              <span class="badge badge-gold">★ ${t.rating}</span>
            </div>
            <div class="movie-tags">
              ${t.amenities.map((a) => `<span class="chip">${MMApp.escapeHTML(a)}</span>`).join('')}
            </div>
            <div class="showtime-pills">
              ${t.showtimes
                .map((time) => {
                  const active = isCurrentTheater && time === state.showtime;
                  return `<button type="button" class="time-pill ${active ? 'active' : ''}" data-theater="${t.id}" data-time="${time}">${time}</button>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
      })
      .join('');

    mount.querySelectorAll('[data-theater]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.theaterId = btn.dataset.theater;
        state.showtime = btn.dataset.time;
        state.selectedSeats = [];
        persistDraft();
        renderTheaters();
        renderSeatArena();
        renderSummary();
        document.getElementById('seat-arena-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function renderSeatArena() {
    const legendMount = document.getElementById('tier-legend-bar');
    const gridMount = document.getElementById('seat-map-grid');
    if (!legendMount || !gridMount) return;

    const tiers = MMStore.getSeatTiers();
    const occupied = new Set(MMStore.getOccupiedSeats(state.movieId, state.theaterId, state.date, state.showtime));
    const selectedIds = new Set(state.selectedSeats.map((s) => s.id));

    legendMount.innerHTML = tiers
      .map(
        (t) => `
      <button type="button" class="tier-legend-btn ${state.highlightedTier === t.id ? 'highlighted' : ''}" data-tier-filter="${t.id}">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <span style="font-size:0.8rem; font-weight:700; color:var(--text-primary);">
            <span class="tier-dot" style="background:${t.color};"></span>${MMApp.escapeHTML(t.name)}
          </span>
          <strong style="color:var(--gold-300); font-size:0.9rem;">${MMApp.formatINR(t.price)}</strong>
        </div>
        <div style="font-size:0.72rem; color:var(--text-muted);">Rows ${t.rows.join(', ')} • ${MMApp.escapeHTML(t.badge)}</div>
      </button>
    `
      )
      .join('');

    legendMount.querySelectorAll('[data-tier-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.tierFilter;
        state.highlightedTier = state.highlightedTier === tid ? null : tid;
        renderSeatArena();
      });
    });

    gridMount.innerHTML = tiers
      .map((tier) => {
        const dimmed = state.highlightedTier && state.highlightedTier !== tier.id;
        const rowsHtml = tier.rows
          .map((rowLabel) => {
            const half = Math.floor(tier.seatsPerRow / 2);
            let seatsHtml = '';
            for (let n = 1; n <= tier.seatsPerRow; n++) {
              if (n === half + 1) seatsHtml += '<span class="seat-aisle"></span>';
              const seatId = `${rowLabel}${n}`;
              const isOccupied = occupied.has(seatId);
              const isSelected = selectedIds.has(seatId);
              const vipCls = tier.id === 'vip' ? 'vip-seat' : '';
              const statusCls = isOccupied ? 'occupied' : isSelected ? 'selected' : '';
              const dimCls = dimmed && !isSelected ? 'dimmed' : '';
              seatsHtml += `
                <button
                  type="button"
                  class="seat-btn ${vipCls} ${statusCls} ${dimCls}"
                  style="--seat-color:${tier.color};"
                  data-seat-id="${seatId}"
                  data-tier-id="${tier.id}"
                  title="${seatId} • ${MMApp.escapeHTML(tier.name)} (${MMApp.formatINR(tier.price)})"
                  ${isOccupied ? 'disabled' : ''}
                >${n}</button>
              `;
            }
            return `
              <div class="seat-row">
                <span class="row-label">${rowLabel}</span>
                ${seatsHtml}
                <span class="row-label">${rowLabel}</span>
              </div>
            `;
          })
          .join('');

        return `
          <div class="seat-tier-section">
            <div class="seat-tier-divider" style="--tier-accent:${tier.color};">
              <span>${MMApp.escapeHTML(tier.name)} (${MMApp.escapeHTML(tier.badge)})</span>
              <span style="color:var(--gold-200);">${MMApp.formatINR(tier.price)} / seat</span>
            </div>
            ${rowsHtml}
          </div>
        `;
      })
      .join('');

    gridMount.querySelectorAll('.seat-btn:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => toggleSeat(btn.dataset.seatId, btn.dataset.tierId));
    });
  }

  function toggleSeat(seatId, tierId) {
    const existingIdx = state.selectedSeats.findIndex((s) => s.id === seatId);
    if (existingIdx >= 0) {
      state.selectedSeats.splice(existingIdx, 1);
    } else {
      if (state.selectedSeats.length >= MAX_SEATS) {
        MMApp.toast(`Maximum ${MAX_SEATS} seats can be booked in one transaction.`, 'error');
        return;
      }
      const tier = MMStore.getSeatTiers().find((t) => t.id === tierId);
      state.selectedSeats.push({
        id: seatId,
        tierId: tier.id,
        tierName: tier.name,
        price: tier.price
      });
    }
    persistDraft();
    renderSeatArena();
    renderSummary();
  }

  function renderSummary() {
    const mount = document.getElementById('booking-summary-drawer');
    if (!mount) return;

    const movie = MMStore.getMovieById(state.movieId);
    const theater = MMStore.getTheaters().find((t) => t.id === state.theaterId);
    const seed = window.MOVIEMITRA_SEED.brand;

    // Group selected seats by price-wise tier
    const grouped = {};
    state.selectedSeats.forEach((s) => {
      if (!grouped[s.tierId]) {
        grouped[s.tierId] = { tierName: s.tierName, price: s.price, seats: [] };
      }
      grouped[s.tierId].seats.push(s.id);
    });

    const subtotal = state.selectedSeats.reduce((sum, s) => sum + Number(s.price), 0);
    const convFee = state.selectedSeats.length * seed.convenienceFeePerSeat;
    const gst = Math.round(convFee * seed.gstRate);
    const total = subtotal + convFee + gst;

    mount.innerHTML = `
      <span class="eyebrow">Price-Wise Summary</span>
      <h3 style="font-family:var(--font-display); font-size:1.3rem; margin:6px 0 12px;">${MMApp.escapeHTML(movie.title)}</h3>

      <div style="font-size:0.84rem; color:var(--text-secondary); display:grid; gap:4px; padding-bottom:14px; border-bottom:1px solid var(--border-subtle); margin-bottom:14px;">
        <div><strong style="color:var(--gold-200);">Theater:</strong> ${theater ? MMApp.escapeHTML(theater.name) : 'Select Theater'}</div>
        <div><strong style="color:var(--gold-200);">Show:</strong> ${MMApp.formatDateLabel(state.date)} • ${MMApp.escapeHTML(state.showtime)}</div>
        <div><strong style="color:var(--gold-200);">Format:</strong> ${MMApp.escapeHTML(state.language)} • ${MMApp.escapeHTML(state.format)}</div>
      </div>

      ${
        state.selectedSeats.length === 0
          ? `<div style="padding:20px 0; text-align:center; color:var(--text-muted); font-size:0.88rem;">
               Tap any available seat on the map to view price-wise tier breakdown.
             </div>`
          : `
            <div style="margin-bottom:12px;">
              ${Object.values(grouped)
                .map(
                  (g) => `
                <div class="summary-line">
                  <div>
                    <strong style="color:var(--text-primary);">${g.seats.length} × ${MMApp.escapeHTML(g.tierName)}</strong>
                    <div style="font-size:0.75rem; color:var(--gold-300);">Seats: ${g.seats.join(', ')} (${MMApp.formatINR(g.price)} each)</div>
                  </div>
                  <strong style="color:var(--text-primary);">${MMApp.formatINR(g.seats.length * g.price)}</strong>
                </div>
              `
                )
                .join('')}
            </div>

            <div style="border-top:1px solid rgba(255,255,255,0.08); padding-top:8px;">
              <div class="summary-line">
                <span>Seat Subtotal (${state.selectedSeats.length})</span>
                <span>${MMApp.formatINR(subtotal)}</span>
              </div>
              <div class="summary-line">
                <span>Convenience Fee</span>
                <span>${MMApp.formatINR(convFee)}</span>
              </div>
              <div class="summary-line">
                <span>GST (18% on fee)</span>
                <span>${MMApp.formatINR(gst)}</span>
              </div>
            </div>

            <div class="summary-total">
              <span>Total Payable</span>
              <span class="gold-text">${MMApp.formatINR(total)}</span>
            </div>
          `
      }

      <div style="margin-top:18px; display:grid; gap:10px;">
        <button type="button" class="btn btn-gold btn-lg" id="proceed-pay-btn" ${state.selectedSeats.length === 0 ? 'disabled' : ''}>
          Proceed to Payment (${MMApp.formatINR(total)}) →
        </button>
        ${
          state.selectedSeats.length > 0
            ? `<button type="button" class="btn btn-ghost btn-sm" id="clear-seats-btn">Clear Selected Seats</button>`
            : ''
        }
      </div>
    `;

    const payBtn = document.getElementById('proceed-pay-btn');
    if (payBtn) {
      payBtn.addEventListener('click', () => {
        persistDraft();
        window.location.href = MMApp.resolvePath('pages/payment.html');
      });
    }

    const clearBtn = document.getElementById('clear-seats-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.selectedSeats = [];
        persistDraft();
        renderSeatArena();
        renderSummary();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initTheater);
})();
