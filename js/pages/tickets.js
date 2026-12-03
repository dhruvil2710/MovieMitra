(function () {
  let activeTab = 'Confirmed';

  function initTickets() {
    const params = new URLSearchParams(window.location.search);
    const newId = params.get('new');
    if (newId) {
      MMApp.toast(`Booking ${newId} confirmed! Your Golden E-Ticket is ready.`, 'success');
    }

    document.querySelectorAll('[data-ticket-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ticketTab;
        document.querySelectorAll('[data-ticket-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderTickets(newId);
      });
    });

    renderTickets(newId);
  }

  function renderTickets(highlightId = null) {
    const mount = document.getElementById('tickets-list');
    if (!mount) return;
    const all = MMStore.getBookings();
    const list = activeTab === 'All' ? all : all.filter((b) => b.status === activeTab);

    if (!list.length) {
      mount.innerHTML = `
        <div class="luxury-card" style="padding:48px; text-align:center;">
          <span class="eyebrow">No Passes Here</span>
          <h3 class="section-title" style="margin:8px 0 8px;">No ${activeTab === 'All' ? '' : activeTab} Tickets Yet</h3>
          <p style="color:var(--text-secondary); margin-bottom:20px;">
            Book your next IMAX or Gold Lounge screening and your digital pass will appear right here.
          </p>
          <a href="${MMApp.resolvePath('pages/movies.html')}" class="btn btn-gold">Browse Movies →</a>
        </div>
      `;
      return;
    }

    mount.innerHTML = list
      .map((b) => {
        const isCancelled = b.status === 'Cancelled';
        const isNew = highlightId && b.bookingId === highlightId;
        const grouped = {};
        b.seats.forEach((s) => {
          if (!grouped[s.tierName]) grouped[s.tierName] = [];
          grouped[s.tierName].push(s.id);
        });
        const tierBreakdown = Object.entries(grouped)
          .map(([tier, ids]) => `${tier}: ${ids.join(', ')}`)
          .join(' • ');

        return `
        <article class="e-ticket" style="${isNew ? 'box-shadow: 0 0 36px rgba(212,175,55,0.45);' : ''}">
          <div class="e-ticket-poster">
            <img src="${MMApp.resolvePath(b.poster)}" alt="${MMApp.escapeHTML(b.movieTitle)}">
          </div>

          <div class="e-ticket-body">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <span class="badge ${isCancelled ? 'badge-danger' : 'badge-success'}">${MMApp.escapeHTML(b.status)}</span>
                <span class="badge badge-gold">${MMApp.escapeHTML(b.format)} • ${MMApp.escapeHTML(b.language)}</span>
              </div>
              <h3 style="font-family:var(--font-display); font-size:1.4rem; margin-bottom:4px;">${MMApp.escapeHTML(b.movieTitle)}</h3>
              <p style="font-size:0.86rem; color:var(--text-secondary);">
                ${MMApp.escapeHTML(b.theaterName)} • ${MMApp.escapeHTML(b.cityName)} (${MMApp.escapeHTML(b.screen)})
              </p>
            </div>

            <div class="e-ticket-meta-grid">
              <div>
                <span>Date</span>
                <strong>${MMApp.formatDateLabel(b.date)}</strong>
              </div>
              <div>
                <span>Showtime</span>
                <strong>${MMApp.escapeHTML(b.showtime)}</strong>
              </div>
              <div>
                <span>Total Paid</span>
                <strong class="gold-text">${MMApp.formatINR(b.total)}</strong>
              </div>
              <div style="grid-column: 1 / -1;">
                <span>Price-Wise Seats (${b.seats.length})</span>
                <strong style="color:var(--gold-200);">${MMApp.escapeHTML(tierBreakdown)}</strong>
              </div>
              <div>
                <span>Guest</span>
                <strong>${MMApp.escapeHTML(b.customerName)}</strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>${MMApp.escapeHTML(b.paymentMethod)}</strong>
              </div>
            </div>

            <div class="no-print e-ticket-actions">
              <button type="button" class="btn btn-outline-gold btn-sm" onclick="window.print()">Print / Save PDF Pass</button>
              ${
                !isCancelled
                  ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-ticket="${b.bookingId}">Cancel & Release Seats</button>`
                  : ''
              }
            </div>
          </div>

          <div class="e-ticket-stub">
            <span style="font-size:0.7rem; letter-spacing:0.18em; text-transform:uppercase; color:var(--gold-300);">Booking ID</span>
            <strong class="e-ticket-id">${MMApp.escapeHTML(b.bookingId)}</strong>
            <div class="qr-box">${MMApp.createQRSVG(b.bookingId + b.movieTitle, 110)}</div>
            <span style="font-size:0.74rem; color:var(--text-secondary);">Scan at Gold Entry Gate</span>
          </div>
        </article>
      `;
      })
      .join('');

    mount.querySelectorAll('[data-cancel-ticket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cancelTicket;
        MMStore.cancelBooking(id);
        MMApp.renderHeader();
        MMApp.toast(`Booking ${id} cancelled and seats released.`, 'info');
        renderTickets();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initTickets);
})();
