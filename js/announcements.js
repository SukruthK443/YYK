/* ============================================================
   YAJNAVALKYA YOGA KENDRA — Public Announcements, Ribbon,
   Right-Side Navigation Sidebar & Newsletter Signup
   Fails gracefully when offline / file:// / before KV binding.
   ============================================================ */

(function () {
  const DISMISS_KEY = 'yyk_ribbon_dismissed_id';
  let cachedNotices = [];
  let drawerFilter = 'all';
  let pageFilter = 'all';

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    let el = document.getElementById('yykToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'yykToast';
      el.className = 'yyk-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function typeLabel(t) {
    if (t === 'holiday') return 'Holiday Notice';
    if (t === 'special') return 'Special Class';
    return 'Notice';
  }

  function noticeType(n) {
    if (!n) return 'note';
    if (typeof n.badge === 'undefined' && n.posterMeta && n.posterMeta.badge) {
      const b = String(n.posterMeta.badge);
      if (/holiday|closed|no class|ರಜೆ|ರಜಾ/i.test(b)) return 'holiday';
      if (/note|notice|update|reminder|timing|schedule|info|alert|ಸೂಚನೆ|ಮಾಹಿತಿ/i.test(b)) return 'note';
    }
    return n.type || 'note';
  }

  function noticeBadge(n) {
    const custom = n && (n.badge || (n.posterMeta && n.posterMeta.badge));
    return String(custom || '').trim() || typeLabel(noticeType(n));
  }

  function typeClass(t) {
    if (t === 'holiday') return 'notice-badge--holiday';
    if (t === 'special') return 'notice-badge--special';
    return 'notice-badge--note';
  }

  function ribbonTagClass(t) {
    if (t === 'holiday') return 'notice-ribbon__tag--holiday';
    if (t === 'special') return 'notice-ribbon__tag--special';
    return 'notice-ribbon__tag--note';
  }

  function formatDateTile(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return {
      day: String(d.getDate()).padStart(2, '0'),
      month: months[d.getMonth()],
      pretty: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    };
  }

  function waUrl(n) {
    const text = [
      'Namaste Yajnavalkya Yoga Kendra,',
      '',
      `I would like to inquire about: *${n.title}*`,
      n.eventDate ? `Date: ${n.eventDate}` : '',
      n.eventTime ? `Time: ${n.eventTime}` : ''
    ].filter(Boolean).join('\n');
    return `https://wa.me/919241381238?text=${encodeURIComponent(text)}`;
  }

  function openPosterLightbox(src, alt) {
    let lb = document.getElementById('lightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'lightbox';
      lb.className = 'lightbox';
      lb.innerHTML = `<span class="lightbox__close">&times;</span><img src="" alt="">`;
      lb.addEventListener('click', (e) => {
        if (e.target === lb || e.target.classList.contains('lightbox__close')) {
          lb.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
      document.body.appendChild(lb);
    }
    const img = lb.querySelector('img');
    if (img) {
      img.src = src;
      img.alt = alt || 'YYK Announcement Poster';
    }
    lb.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  /* ---- Subtle Top Ribbon ---- */
  function syncRibbon() {
    const ribbon = document.getElementById('noticeRibbon');
    if (!ribbon) return;
    const pinned = cachedNotices.find(n => n.pinned);
    let dismissedId = '';
    try { dismissedId = sessionStorage.getItem(DISMISS_KEY) || ''; } catch {}

    if (!pinned || dismissedId === pinned.id) {
      ribbon.classList.remove('visible');
      document.documentElement.style.setProperty('--ribbon-offset', '0px');
      return;
    }

    const pinnedType = noticeType(pinned);
    ribbon.innerHTML = `
      <div class="notice-ribbon__inner">
        <div class="notice-ribbon__left">
          <span class="notice-ribbon__tag ${ribbonTagClass(pinnedType)}">${esc(noticeBadge(pinned))}</span>
          <span class="notice-ribbon__text"><strong>${esc(pinned.title)}</strong>${pinned.message ? ` — ${esc(pinned.message)}` : ''}</span>
        </div>
        <div class="notice-ribbon__actions">
          <button type="button" class="notice-ribbon__link" id="yykRibbonOpenBtn">View Details →</button>
          <button type="button" class="notice-ribbon__close" id="yykRibbonCloseBtn" aria-label="Dismiss notice">&times;</button>
        </div>
      </div>
    `;
    ribbon.classList.add('visible');
    requestAnimationFrame(() => {
      document.documentElement.style.setProperty('--ribbon-offset', `${ribbon.offsetHeight}px`);
    });

    document.getElementById('yykRibbonOpenBtn')?.addEventListener('click', openDrawer);
    document.getElementById('yykRibbonCloseBtn')?.addEventListener('click', () => {
      try { sessionStorage.setItem(DISMISS_KEY, pinned.id); } catch {}
      syncRibbon();
    });
  }

  /* ---- Nav Badge Count ---- */
  function syncNavCounts() {
    const count = cachedNotices.length;
    document.querySelectorAll('.js-notice-count').forEach(el => {
      el.textContent = count;
      el.classList.toggle('has-items', count > 0);
    });
  }

  /* ---- Right-Side Navigation Sidebar (Drawer) ---- */
  function ensureDrawer() {
    if (document.getElementById('yykNoticeDrawer')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'yykNoticeBackdrop';
    backdrop.className = 'notice-backdrop';

    const drawer = document.createElement('aside');
    drawer.id = 'yykNoticeDrawer';
    drawer.className = 'notice-drawer';
    drawer.setAttribute('aria-label', 'Kendra Announcements');
    drawer.innerHTML = `
      <div class="notice-drawer__head">
        <div>
          <span class="section-label" style="margin-bottom:2px;">Notice Board</span>
          <h3>Announcements</h3>
        </div>
        <button type="button" class="notice-drawer__close" id="yykDrawerCloseBtn" aria-label="Close announcements">&times;</button>
      </div>
      <div class="notice-drawer__filters">
        <div class="notice-filter-bar" id="yykDrawerFilters">
          <button type="button" class="notice-filter-btn active" data-filter="all">All</button>
          <button type="button" class="notice-filter-btn" data-filter="holiday">Holidays</button>
          <button type="button" class="notice-filter-btn" data-filter="special">Special</button>
          <button type="button" class="notice-filter-btn" data-filter="note">Notes</button>
        </div>
      </div>
      <div class="notice-drawer__list" id="yykDrawerList"></div>
      <div class="notice-drawer__foot">
        <span>Updates from Sumathi S</span>
        <a href="announcements.html" style="font-weight:700;">Shareable Page ↗</a>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const close = () => {
      backdrop.classList.remove('open');
      drawer.classList.remove('open');
      document.body.style.overflow = '';
    };
    backdrop.addEventListener('click', close);
    document.getElementById('yykDrawerCloseBtn').addEventListener('click', close);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) close();
    });

    document.getElementById('yykDrawerFilters').querySelectorAll('.notice-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        drawerFilter = btn.dataset.filter;
        document.getElementById('yykDrawerFilters').querySelectorAll('.notice-filter-btn')
          .forEach(b => b.classList.toggle('active', b === btn));
        renderDrawerList();
      });
    });
  }

  function renderDrawerList() {
    const box = document.getElementById('yykDrawerList');
    if (!box) return;
    const list = drawerFilter === 'all'
      ? cachedNotices
      : cachedNotices.filter(n => noticeType(n) === drawerFilter);

    if (!list.length) {
      box.innerHTML = `<p style="text-align:center; color:#7A5B47; padding:2.5rem 0.5rem;">No active announcements right now. Regular Mon–Fri batches run as scheduled.</p>`;
      return;
    }

    box.innerHTML = list.map(n => {
      const nType = noticeType(n);
      const dt = formatDateTile(n.eventDate);
      const waHtml = n.showWhatsApp
        ? `<a href="${waUrl(n)}" target="_blank" rel="noopener" class="drawer-item__wa">WhatsApp →</a>`
        : '';
      const metaText = dt ? dt.pretty : (n.eventTime || n.mode || '');
      const bodyHtml = `
        <div>
          <div class="notice-card__tags">
            ${n.pinned ? '<span class="notice-badge notice-badge--pin">Pinned</span>' : ''}
            <span class="notice-badge ${typeClass(nType)}">${esc(noticeBadge(n))}</span>
          </div>
          <h4>${esc(n.title)}</h4>
          <p>${esc(n.message)}</p>
          ${(metaText || waHtml) ? `<div class="drawer-item__meta"><span>${esc(metaText)}</span>${waHtml}</div>` : ''}
        </div>
      `;
      if (n.posterUrl) {
        return `
          <div class="drawer-item ${nType === 'holiday' ? 'drawer-item--holiday' : ''}">
            <div class="drawer-item__grid">
              <div class="drawer-item__thumb" data-poster-src="${esc(n.posterUrl)}" data-poster-alt="${esc(n.title)}" title="Click to enlarge">
                <img src="${esc(n.posterUrl)}" alt="${esc(n.title)}" loading="lazy">
              </div>
              ${bodyHtml}
            </div>
          </div>
        `;
      }
      return `<div class="drawer-item ${nType === 'holiday' ? 'drawer-item--holiday' : ''}">${bodyHtml}</div>`;
    }).join('');

    box.querySelectorAll('[data-poster-src]').forEach(el => {
      el.addEventListener('click', () => openPosterLightbox(el.dataset.posterSrc, el.dataset.posterAlt));
    });
  }

  function openDrawer() {
    ensureDrawer();
    renderDrawerList();
    document.getElementById('yykNoticeBackdrop').classList.add('open');
    document.getElementById('yykNoticeDrawer').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  /* ---- Shareable Announcements Page Renderer ---- */
  function renderAnnouncementsPage() {
    const root = document.getElementById('announcementsPageRoot');
    if (!root) return;
    const pinnedSlot = document.getElementById('pinnedNoticeSlot');
    const filtered = pageFilter === 'all'
      ? cachedNotices
      : cachedNotices.filter(n => noticeType(n) === pageFilter);

    const pinned = pageFilter === 'all' ? cachedNotices.find(n => n.pinned) : null;
    const rest = pinned ? filtered.filter(n => n.id !== pinned.id) : filtered;

    if (pinnedSlot) {
      if (pinned) {
        const dt = formatDateTile(pinned.eventDate);
        pinnedSlot.innerHTML = `
          <div class="notice-pinned-card">
            ${dt ? `<div class="notice-date-tile"><b>${dt.day}</b><small>${dt.month}</small></div>` : ''}
            <div style="flex:1;">
              <div class="notice-card__tags" style="margin-bottom:0.35rem;">
                <span class="notice-badge notice-badge--pin">Pinned</span>
                <span class="notice-badge ${typeClass(noticeType(pinned))}">${esc(noticeBadge(pinned))}</span>
              </div>
              <h2 style="font-size:1.75rem; margin-bottom:0.25rem;">${esc(pinned.title)}</h2>
              <p>${esc(pinned.message)}</p>
              <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:0.75rem;">
                ${pinned.posterUrl ? `<button type="button" class="btn btn--outline-dark" data-poster-src="${esc(pinned.posterUrl)}" data-poster-alt="${esc(pinned.title)}" style="padding:0.5rem 1.1rem; font-size:0.74rem;">View Poster ⤢</button>` : ''}
                ${pinned.showWhatsApp ? `<a class="btn btn--primary" href="${waUrl(pinned)}" target="_blank" rel="noopener" style="padding:0.5rem 1.1rem; font-size:0.74rem; background:#128C7E; border-color:#128C7E;">WhatsApp →</a>` : ''}
              </div>
            </div>
          </div>
        `;
      } else {
        pinnedSlot.innerHTML = '';
      }
    }

    if (!rest.length && !pinned) {
      root.innerHTML = `<div style="text-align:center; padding:3rem 1.5rem; background:var(--color-warm-white); border:1px solid var(--color-border); border-radius:var(--radius-lg);"><h3>No active announcements right now</h3><p style="margin:0.4rem auto 0; color:#7A5B47;">All regular Monday – Friday batches run as scheduled.</p></div>`;
      return;
    }

    root.innerHTML = `<div class="notices-grid">` + rest.map(n => {
      const dt = formatDateTile(n.eventDate);
      const waHtml = n.showWhatsApp
        ? `<a href="${waUrl(n)}" target="_blank" rel="noopener" style="color:#128C7E; font-weight:700;">WhatsApp →</a>`
        : '';
      return `
        <article class="notice-card">
          ${n.posterUrl ? `
            <div class="notice-card__poster" data-poster-src="${esc(n.posterUrl)}" data-poster-alt="${esc(n.title)}" title="Click to enlarge">
              <img src="${esc(n.posterUrl)}" alt="${esc(n.title)}" loading="lazy">
              <span class="notice-card__zoom">Enlarge ⤢</span>
            </div>
          ` : ''}
          <div class="notice-card__body">
            <div class="notice-card__tags">
              ${n.pinned ? '<span class="notice-badge notice-badge--pin">Pinned</span>' : ''}
              <span class="notice-badge ${typeClass(noticeType(n))}">${esc(noticeBadge(n))}</span>
            </div>
            <h3>${esc(n.title)}</h3>
            <p>${esc(n.message)}</p>
            <div class="notice-card__meta">
              <span>${dt ? esc(dt.pretty) : esc(n.mode || '')}${n.eventTime ? ` · ${esc(n.eventTime)}` : ''}</span>
              ${waHtml}
            </div>
          </div>
        </article>
      `;
    }).join('') + `</div>`;

    document.querySelectorAll('[data-poster-src]').forEach(el => {
      el.addEventListener('click', () => openPosterLightbox(el.dataset.posterSrc, el.dataset.posterAlt));
    });
  }

  /* ---- Newsletter Signup Form ---- */
  function bindNewsletterForm() {
    const form = document.getElementById('newsletterForm');
    if (!form) return;
    const statusEl = document.getElementById('newsletterStatus');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = form.querySelector('[name="email"]')?.value.trim() || '';
      const name = form.querySelector('[name="name"]')?.value.trim() || '';
      const bot = form.querySelector('[name="bot-field"]')?.value || '';
      const btn = form.querySelector('button[type="submit"]');
      if (!email) return;

      if (statusEl) {
        statusEl.classList.remove('is-error');
        statusEl.textContent = 'Subscribing...';
      }
      if (btn) btn.disabled = true;

      try {
        const res = await fetch('/api/newsletter/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, 'bot-field': bot })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          form.reset();
          if (statusEl) {
            statusEl.textContent = data.alreadyActive
              ? 'You are already subscribed to YYK updates.'
              : 'Subscribed! Check your inbox for a gentle welcome note.';
          }
        } else {
          if (statusEl) {
            statusEl.classList.add('is-error');
            statusEl.textContent = data.error || 'Could not subscribe right now. Please try again shortly.';
          }
        }
      } catch {
        if (statusEl) {
          statusEl.classList.add('is-error');
          statusEl.textContent = 'Newsletter activates once deployed to yyk.co.in.';
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ---- Load Public Notices Quietly ---- */
  async function loadAnnouncements() {
    if (window.location.protocol === 'file:') {
      cachedNotices = [];
      syncRibbon();
      syncNavCounts();
      renderAnnouncementsPage();
      return;
    }
    try {
      const res = await fetch('/api/announcements');
      if (!res.ok) return;
      const data = await res.json();
      if (data && Array.isArray(data.notices)) {
        cachedNotices = data.notices;
        syncRibbon();
        syncNavCounts();
        renderAnnouncementsPage();
      }
    } catch {
      // Quiet fallback so public site stays serene
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.js-open-notices').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer();
      });
    });

    const pageBar = document.getElementById('pageFilterBar');
    if (pageBar) {
      pageBar.querySelectorAll('.notice-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pageFilter = btn.dataset.filter;
          pageBar.querySelectorAll('.notice-filter-btn').forEach(b => b.classList.toggle('active', b === btn));
          renderAnnouncementsPage();
        });
      });
    }

    bindNewsletterForm();
    loadAnnouncements();
    window.addEventListener('resize', () => {
      const r = document.getElementById('noticeRibbon');
      if (r && r.classList.contains('visible')) {
        document.documentElement.style.setProperty('--ribbon-offset', `${r.offsetHeight}px`);
      }
    }, { passive: true });
  });

  window.YYKNotices = { openDrawer, showToast };
})();
