(function () {
  let paymentMethod = 'Gold UPI';
  let appliedPromo = null;

  function initPayment() {
    const draft = MMStore.getDraft();
    const container = document.getElementById('payment-workspace');
    if (!container) return;

    if (!draft || !draft.seats || draft.seats.length === 0) {
      container.innerHTML = `
        <div class="luxury-card" style="padding:48px; text-align:center; max-width:620px; margin:30px auto;">
          <span class="eyebrow">No Active Seat Selection</span>
          <h2 class="section-title" style="margin:10px 0;">Select Your Seats First</h2>
          <p style="color:var(--text-secondary); margin-bottom:22px;">
            Choose a movie, theater, showtime, and your preferred price-wise seats before completing checkout.
          </p>
          <a href="${MMApp.resolvePath('pages/theater.html')}" class="btn btn-gold btn-lg">Go to Theater & Seat Map →</a>
        </div>
      `;
      return;
    }

    renderCheckout(draft);
  }

  function calcPricing(draft) {
    const brand = window.MOVIEMITRA_SEED.brand;
    const subtotal = draft.seats.reduce((s, item) => s + Number(item.price), 0);
    const convFee = draft.seats.length * brand.convenienceFeePerSeat;
    const gst = Math.round(convFee * brand.gstRate);

    let discount = 0;
    if (appliedPromo && subtotal >= appliedPromo.minSubtotal) {
      if (appliedPromo.type === 'percent') {
        discount = Math.min(Math.round((subtotal * appliedPromo.value) / 100), appliedPromo.maxDiscount);
      } else {
        discount = appliedPromo.value;
      }
    }

    const total = Math.max(0, subtotal + convFee + gst - discount);
    return { subtotal, convFee, gst, discount, total };
  }

  function renderCheckout(draft) {
    const movie = MMStore.getMovieById(draft.movieId);
    const theater = MMStore.getTheaters().find((t) => t.id === draft.theaterId) || MMStore.getTheaters()[0];
    const city = MMStore.getCities().find((c) => c.id === draft.cityId) || MMStore.getSelectedCity();
    const promos = window.MOVIEMITRA_SEED.promoCodes;

    const container = document.getElementById('payment-workspace');
    container.innerHTML = `
      <div class="checkout-grid">
        <div style="display:grid; gap:22px;">
          <section class="luxury-card" style="padding:24px;">
            <span class="eyebrow">Step 1 • Guest Details</span>
            <h2 style="font-family:var(--font-display); font-size:1.35rem; margin:6px 0 16px;">Ticket Holder Information</h2>
            <div class="guest-details-grid">
              <div class="form-field">
                <label class="form-label" for="guest-name">Full Name</label>
                <input id="guest-name" class="form-input" type="text" placeholder="e.g. Dhruvil Patel" required>
              </div>
              <div class="form-field">
                <label class="form-label" for="guest-phone">Mobile Number</label>
                <input id="guest-phone" class="form-input" type="tel" placeholder="+91 98765 43210" required>
              </div>
              <div class="form-field" style="grid-column: 1 / -1;">
                <label class="form-label" for="guest-email">Email Address (for E-Ticket PDF/QR)</label>
                <input id="guest-email" class="form-input" type="email" placeholder="guest@moviemitra.com" required>
              </div>
            </div>
          </section>

          <section class="luxury-card" style="padding:24px;">
            <span class="eyebrow">Step 2 • Privileges & Offers</span>
            <h2 style="font-family:var(--font-display); font-size:1.35rem; margin:6px 0 14px;">Apply Promo Code</h2>
            <div class="promo-input-row">
              <input id="promo-input" class="form-input" placeholder="Enter code (e.g. MITRA20)" value="${appliedPromo ? appliedPromo.code : ''}">
              <button type="button" class="btn btn-outline-gold" id="apply-promo-btn">Apply</button>
              ${appliedPromo ? '<button type="button" class="btn btn-ghost" id="remove-promo-btn">Remove</button>' : ''}
            </div>
            <div class="promo-chips-list">
              ${promos
                .map(
                  (p) => `
                <button type="button" class="promo-chip-btn ${appliedPromo && appliedPromo.code === p.code ? 'active' : ''}" data-quick-promo="${p.code}">
                  <strong>${p.code}</strong> — ${MMApp.escapeHTML(p.label)}
                </button>
              `
                )
                .join('')}
            </div>
          </section>

          <section class="luxury-card" style="padding:24px;">
            <span class="eyebrow">Step 3 • Payment Method</span>
            <h2 style="font-family:var(--font-display); font-size:1.35rem; margin:6px 0 16px;">Select Payment Mode</h2>
            <div class="payment-tabs">
              ${['Gold UPI', 'Luxury Card', 'NetBanking', 'Mitra Wallet']
                .map(
                  (m) => `<button type="button" class="pay-tab ${paymentMethod === m ? 'active' : ''}" data-pay-tab="${m}">${m}</button>`
                )
                .join('')}
            </div>
            <div id="pay-method-panel"></div>
          </section>
        </div>

        <aside class="luxury-card summary-drawer" id="payment-order-summary"></aside>
      </div>
    `;

    renderPayMethodPanel();
    renderOrderSummary(draft, movie, theater, city);

    document.querySelectorAll('[data-pay-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        paymentMethod = btn.dataset.payTab;
        document.querySelectorAll('[data-pay-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderPayMethodPanel();
      });
    });

    function applyCode(codeStr) {
      const code = (codeStr || '').trim().toUpperCase();
      const found = promos.find((p) => p.code === code);
      const pricing = calcPricing(draft);
      if (!found) {
        MMApp.toast('Invalid promo code. Try MITRA20, GOLD150, or FIRSTSHOW.', 'error');
        return;
      }
      if (pricing.subtotal < found.minSubtotal) {
        MMApp.toast(`Minimum seat subtotal of ${MMApp.formatINR(found.minSubtotal)} required for ${found.code}.`, 'error');
        return;
      }
      appliedPromo = found;
      MMApp.toast(`Promo ${found.code} applied!`, 'success');
      renderCheckout(draft);
    }

    document.getElementById('apply-promo-btn').addEventListener('click', () => {
      applyCode(document.getElementById('promo-input').value);
    });
    const rmBtn = document.getElementById('remove-promo-btn');
    if (rmBtn) {
      rmBtn.addEventListener('click', () => {
        appliedPromo = null;
        renderCheckout(draft);
      });
    }
    document.querySelectorAll('[data-quick-promo]').forEach((btn) => {
      btn.addEventListener('click', () => applyCode(btn.dataset.quickPromo));
    });
  }

  function renderPayMethodPanel() {
    const panel = document.getElementById('pay-method-panel');
    if (!panel) return;

    if (paymentMethod === 'Gold UPI') {
      panel.innerHTML = `
        <div class="form-field">
          <label class="form-label" for="upi-id">UPI ID (GPay / PhonePe / Paytm / BHIM)</label>
          <input id="upi-id" class="form-input" type="text" value="guest@okaxis" placeholder="yourname@upi">
        </div>
        <p style="font-size:0.82rem; color:var(--text-secondary); margin-top:10px;">
          Instant zero-fee verification in demo mode. Your golden e-ticket generates immediately.
        </p>
      `;
    } else if (paymentMethod === 'Luxury Card') {
      panel.innerHTML = `
        <div class="virtual-gold-card">
          <div class="pay-card-header">
            <span style="font-family:var(--font-display); color:var(--gold-200); letter-spacing:0.12em;">MOVIEMITRA PRIVILEGE</span>
            <span class="badge badge-gold">VISA / MASTERCARD</span>
          </div>
          <div class="pay-card-number">4532 •••• •••• 8894</div>
          <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:var(--text-secondary);">
            <span>CARDHOLDER</span>
            <span>EXP 09/29</span>
          </div>
        </div>
        <div class="card-fields-grid">
          <div class="form-field">
            <label class="form-label">Card Number</label>
            <input class="form-input" type="text" value="4532 8910 2201 8894" maxlength="19">
          </div>
          <div class="form-field">
            <label class="form-label">Expiry</label>
            <input class="form-input" type="text" value="09/29" maxlength="5">
          </div>
          <div class="form-field">
            <label class="form-label">CVV</label>
            <input class="form-input" type="password" value="842" maxlength="4">
          </div>
        </div>
      `;
    } else if (paymentMethod === 'NetBanking') {
      panel.innerHTML = `
        <div class="form-field">
          <label class="form-label">Select Bank</label>
          <select class="form-select">
            <option>HDFC Bank Imperia</option>
            <option>ICICI Wealth NetBanking</option>
            <option>State Bank of India</option>
            <option>Axis Bank Burgundy</option>
            <option>Kotak Mahindra Bank</option>
          </select>
        </div>
      `;
    } else {
      panel.innerHTML = `
        <div style="padding:16px; background:rgba(212,175,55,0.08); border:1px solid var(--border-strong); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <strong style="color:var(--gold-200);">MovieMitra Gold Wallet</strong>
            <div style="font-size:0.82rem; color:var(--text-secondary);">Available Demo Balance: ₹15,000</div>
          </div>
          <span class="badge badge-success">Verified</span>
        </div>
      `;
    }
  }

  function renderOrderSummary(draft, movie, theater, city) {
    const mount = document.getElementById('payment-order-summary');
    if (!mount) return;
    const pricing = calcPricing(draft);

    const grouped = {};
    draft.seats.forEach((s) => {
      if (!grouped[s.tierId]) grouped[s.tierId] = { tierName: s.tierName, price: s.price, seats: [] };
      grouped[s.tierId].seats.push(s.id);
    });

    mount.innerHTML = `
      <div style="display:flex; gap:14px; align-items:center; padding-bottom:16px; border-bottom:1px solid var(--border-subtle); margin-bottom:14px;">
        <img src="${MMApp.resolvePath(movie.poster)}" alt="${MMApp.escapeHTML(movie.title)}" style="width:74px; aspect-ratio:2/3; object-fit:cover; border:1px solid var(--border-strong); flex-shrink:0;">
        <div>
          <span class="badge badge-gold" style="margin-bottom:6px;">${MMApp.escapeHTML(draft.format)} • ${MMApp.escapeHTML(draft.language)}</span>
          <h3 style="font-family:var(--font-display); font-size:1.12rem; line-height:1.25;">${MMApp.escapeHTML(movie.title)}</h3>
          <div style="font-size:0.8rem; color:var(--text-secondary); margin-top:4px;">
            ${MMApp.escapeHTML(theater.name)}, ${MMApp.escapeHTML(city.name)}
          </div>
          <div style="font-size:0.8rem; color:var(--gold-300); margin-top:2px;">
            ${MMApp.formatDateLabel(draft.date)} • ${MMApp.escapeHTML(draft.showtime)}
          </div>
        </div>
      </div>

      <div style="margin-bottom:10px;">
        ${Object.values(grouped)
          .map(
            (g) => `
          <div class="summary-line">
            <span>${g.seats.length} × ${MMApp.escapeHTML(g.tierName)} <small style="color:var(--gold-300);">(${g.seats.join(', ')})</small></span>
            <strong>${MMApp.formatINR(g.seats.length * g.price)}</strong>
          </div>
        `
          )
          .join('')}
      </div>

      <div style="border-top:1px solid rgba(255,255,255,0.08); padding-top:8px;">
        <div class="summary-line"><span>Subtotal</span><span>${MMApp.formatINR(pricing.subtotal)}</span></div>
        <div class="summary-line"><span>Convenience Fee</span><span>${MMApp.formatINR(pricing.convFee)}</span></div>
        <div class="summary-line"><span>GST (18%)</span><span>${MMApp.formatINR(pricing.gst)}</span></div>
        ${
          pricing.discount > 0
            ? `<div class="summary-line" style="color:#86efac;"><span>Promo (${appliedPromo.code})</span><span>−${MMApp.formatINR(pricing.discount)}</span></div>`
            : ''
        }
      </div>

      <div class="summary-total">
        <span>Total Payable</span>
        <span class="gold-text">${MMApp.formatINR(pricing.total)}</span>
      </div>

      <div style="margin-top:18px; display:grid; gap:10px;">
        <button type="button" class="btn btn-gold btn-lg" id="confirm-pay-btn">
          Confirm & Pay ${MMApp.formatINR(pricing.total)}
        </button>
        <a href="${MMApp.resolvePath('pages/theater.html')}" class="btn btn-ghost btn-sm">← Change Seats</a>
      </div>
    `;

    document.getElementById('confirm-pay-btn').addEventListener('click', () => completePayment(draft, movie, theater, city, pricing));
  }

  function completePayment(draft, movie, theater, city, pricing) {
    const nameEl = document.getElementById('guest-name');
    const phoneEl = document.getElementById('guest-phone');
    const emailEl = document.getElementById('guest-email');

    const name = (nameEl && nameEl.value.trim()) || '';
    const phone = (phoneEl && phoneEl.value.trim()) || '';
    const email = (emailEl && emailEl.value.trim()) || '';

    if (!name || !phone || !email) {
      MMApp.toast('Please fill in your Name, Mobile Number, and Email.', 'error');
      return;
    }

    const btn = document.getElementById('confirm-pay-btn');
    btn.disabled = true;
    btn.textContent = 'Authorizing Gold Pass...';

    setTimeout(() => {
      const bookingId = 'MM-' + Math.floor(100000 + Math.random() * 900000);
      const booking = {
        bookingId,
        createdAt: new Date().toISOString(),
        status: 'Confirmed',
        movieId: movie.id,
        movieTitle: movie.title,
        poster: movie.poster,
        language: draft.language,
        format: draft.format,
        cityId: city.id,
        cityName: city.name,
        theaterId: theater.id,
        theaterName: theater.name,
        screen: (theater.screens && theater.screens[0]) || 'Gold Audi 1',
        date: draft.date,
        showtime: draft.showtime,
        seats: draft.seats,
        subtotal: pricing.subtotal,
        convenienceFee: pricing.convFee,
        gst: pricing.gst,
        discount: pricing.discount,
        total: pricing.total,
        paymentMethod,
        customerName: name,
        customerEmail: email,
        customerPhone: phone
      };

      MMStore.addBooking(booking);
      MMStore.clearDraft();
      window.location.href = MMApp.resolvePath(`pages/tickets.html?new=${encodeURIComponent(bookingId)}`);
    }, 650);
  }

  document.addEventListener('DOMContentLoaded', initPayment);
})();
