// ============================================================
//  VIEWS/NEWS-READER.JS
//  Two things the mobile News tab has that the web feed did not
//  (ported from the mobile NewsPanel):
//
//  1. Article reader. Tapping a story opens it in the app: picture,
//     category, headline, publisher, places, and the full text from
//     GET /news/:id/content. "Read more" goes to the publisher. When
//     opened for a place (from an announcement), the paragraph that
//     names the place is highlighted and scrolled to.
//
//  2. Article actions (long-press or right-click a story): Share
//     article, Copy link, Share to Reports, Quote in Report.
//
//  window.LWNewsReader = { open(article, highlightTerm), actions(article), close() }
// ============================================================

(function () {
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const escapeRegExp = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const svg = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const I = {
        down: svg('<path d="m6 9 6 6 6-6"/>', 26),
        pin: svg('<path d="M12 21s7-6.4 7-11.5A7 7 0 0 0 5 9.5C5 14.6 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/>', 14),
        arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
        share: svg('<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.7 7.4-4.3M8.3 13.3l7.4 4.3"/>', 19),
        copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', 19),
        check: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>', 19),
        chat: svg('<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>', 19),
        paper: svg('<path d="M4 5h13v14a1 1 0 0 0 1 1H6a2 2 0 0 1-2-2V5Z"/><path d="M17 9h3v10a1 1 0 0 1-2 0M8 9h5M8 13h5M8 16h3"/>', 19),
        reload: svg('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>', 16),
    };

    const TAGS = {
        official: { label: 'ECG Official', cls: 'official' },
        outage: { label: 'Outage Update', cls: 'outage' },
        maintenance: { label: 'Maintenance', cls: 'maintenance' },
        restoration: { label: 'Power Restored', cls: 'restoration' },
    };
    const tagFor = (a) => TAGS[a.category] || { label: 'MEDIA', cls: 'media' };

    function sourceName(a) {
        const s = String(a.source || a.sourceName || '').trim();
        if (s) return s;
        if (a.url) { try { return new URL(a.url).hostname.replace(/^www\./, '').split('.')[0]; } catch (_) {} }
        return 'News source';
    }
    function sourceBrandHtml(a, prominent) {
        const label = sourceName(a);
        const icon = a.sourceIcon && /^https:\/\//i.test(a.sourceIcon) ? a.sourceIcon
            : a.url ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(a.url)}&sz=64` : '';
        return `<span class="lw-src${prominent ? ' lw-src--lg' : ''}"><span class="lw-src__logo"><b>${esc(label.charAt(0).toUpperCase())}</b>` +
            (icon ? `<img src="${esc(icon)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '') +
            `</span><span class="lw-src__name">${esc(label)}</span></span>`;
    }
    const articleLink = (a) => a.url || `https://lightwatch.app/news/${encodeURIComponent(a.id)}`;
    const locationText = (a) => {
        const raw = a.location || a.locations;
        return Array.isArray(raw) ? raw.filter(Boolean).join(', ') : String(raw || '').trim();
    };
    const timeLabel = (a) => a.timeAgo || (a.publishedAt && !Number.isNaN(new Date(a.publishedAt).getTime())
        ? new Date(a.publishedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '');

    // A "body" that only repeats the headline is not a body.
    function isRealBodyText(body, title) {
        if (!body) return false;
        const n = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const b = n(body);
        const t = n(title);
        if (!b || b === t) return false;
        return !(b.startsWith(t) && b.length - t.length < 30);
    }

    // ---------------- 1. Reader ----------------
    let root = null;
    let current = null;
    let loadToken = 0;

    function ensureRoot() {
        if (root) return root;
        root = document.createElement('div');
        root.className = 'lw-reader';
        root.hidden = true;
        root.innerHTML =
            '<div class="lw-reader__backdrop" data-close></div>' +
            '<div class="lw-reader__panel" role="dialog" aria-modal="true" aria-label="Article">' +
            `<div class="lw-reader__head"><button type="button" class="lw-reader__close" data-close aria-label="Close article">${I.down}</button></div>` +
            '<div class="lw-reader__scroll"></div></div>';
        document.body.appendChild(root);
        root.addEventListener('click', (e) => {
            if (e.target.closest('[data-close]')) return close();
            const more = e.target.closest('[data-read-more]');
            if (more && current?.url) {
                close();
                window.open(current.url, '_blank', 'noopener,noreferrer');
            }
        });
        // Pull the sheet down from its header to dismiss, as on the phone.
        const head = root.querySelector('.lw-reader__head');
        const panel = root.querySelector('.lw-reader__panel');
        let startY = null;
        head.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; panel.style.transition = 'none'; }, { passive: true });
        head.addEventListener('touchmove', (e) => {
            if (startY == null) return;
            panel.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - startY)}px)`;
        }, { passive: true });
        head.addEventListener('touchend', (e) => {
            if (startY == null) return;
            const dy = (e.changedTouches[0]?.clientY ?? startY) - startY;
            startY = null;
            panel.style.transition = '';
            panel.style.transform = '';
            if (dy > 120) close();
        });
        return root;
    }

    function bodyHtml(article, content, loading, term) {
        const best = content || article.content || article.body || article.description || article.summary || '';
        const real = isRealBodyText(best, article.title);
        if (loading && !real) return `<p class="lw-reader__loading">${I.reload}<span>Loading full article…</span></p>`;
        if (!real) return '<p class="lw-reader__body lw-reader__body--none">The full text of this article isn\'t available in-app. Tap "Read more" below to view it on the original site.</p>';
        const termRe = term ? new RegExp(`(${escapeRegExp(term).replace(/\s+/g, '[\\s-]+')})`, 'i') : null;
        const paragraphs = best.split(/\n{2,}/);
        const hit = termRe ? paragraphs.findIndex((p) => termRe.test(p)) : -1;
        if (hit === -1) return `<p class="lw-reader__body">${esc(best)}</p>`;
        const before = paragraphs.slice(0, hit).join('\n\n');
        const after = paragraphs.slice(hit + 1).join('\n\n');
        const parts = paragraphs[hit].split(new RegExp(termRe.source, 'gi'));
        return (before ? `<p class="lw-reader__body">${esc(before)}</p>` : '') +
            `<div class="lw-reader__hit"><p class="lw-reader__hitlabel">${I.pin}<span>Mentions ${esc(term)}</span></p><p class="lw-reader__body">` +
            parts.map((part) => (termRe.test(part) && part.length <= term.length + 4 ? `<mark>${esc(part)}</mark>` : esc(part))).join('') +
            `</p></div>` + (after ? `<p class="lw-reader__body">${esc(after)}</p>` : '');
    }

    function paint(article, content, loading, term) {
        const tag = tagFor(article);
        const place = locationText(article);
        const scroll = root.querySelector('.lw-reader__scroll');
        scroll.innerHTML =
            (article.image && /^https?:\/\//i.test(article.image)
                ? `<div class="lw-reader__image"><img src="${esc(article.image)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('is-empty');this.remove()"></div>`
                : '<div class="lw-reader__image is-empty"></div>') +
            `<div class="lw-reader__meta"><span class="lw-newstag lw-newstag--${tag.cls}">${esc(tag.label)}</span><span class="lw-reader__time">${esc(timeLabel(article))}</span></div>` +
            `<h2 class="lw-reader__title">${esc(article.title || 'Untitled news article')}</h2>` +
            sourceBrandHtml(article, true) +
            (place ? `<p class="lw-reader__place">${I.pin}<span>${esc(place)}</span></p>` : '') +
            `<div class="lw-reader__text">${bodyHtml(article, content, loading, term)}</div>` +
            (article.url ? `<button type="button" class="lw-reader__more" data-read-more>Read more${I.arrow}</button>` : '');
        if (!loading && term) {
            const hit = scroll.querySelector('.lw-reader__hit');
            if (hit) setTimeout(() => scroll.scrollTo({ top: Math.max(0, hit.offsetTop - 90), behavior: 'smooth' }), 420);
        }
    }

    async function open(article, highlightTerm) {
        if (!article) return;
        ensureRoot();
        current = article;
        const token = ++loadToken;
        const term = highlightTerm && String(highlightTerm).trim() ? String(highlightTerm).trim() : null;
        paint(article, null, true, term);
        root.hidden = false;
        document.documentElement.classList.add('lw-reader-open');
        requestAnimationFrame(() => root.classList.add('is-open'));
        root.querySelector('.lw-reader__scroll').scrollTop = 0;
        let content = null;
        try {
            const res = await fetch(`${API_URL}/news/${encodeURIComponent(article.id)}/content`);
            const data = res.ok ? await res.json() : null;
            if (data?.content && isRealBodyText(data.content, article.title)) content = data.content;
        } catch (_) {}
        if (token !== loadToken || root.hidden) return;
        paint(article, content, false, term);
    }

    function close() {
        if (!root || root.hidden) return;
        loadToken++;
        root.classList.remove('is-open');
        document.documentElement.classList.remove('lw-reader-open');
        setTimeout(() => { if (!root.classList.contains('is-open')) root.hidden = true; }, 220);
    }

    // ---------------- 2. Action sheet ----------------
    let sheet = null;
    let sheetArticle = null;
    let copyTimer = null;

    function ensureSheet() {
        if (sheet) return sheet;
        sheet = document.createElement('div');
        sheet.className = 'lw-newsheet';
        sheet.hidden = true;
        sheet.innerHTML = '<div class="lw-newsheet__backdrop" data-cancel></div><div class="lw-newsheet__panel" role="dialog" aria-modal="true" aria-label="Article actions"></div>';
        document.body.appendChild(sheet);
        sheet.addEventListener('click', (e) => {
            if (e.target.closest('[data-cancel]')) return closeSheet();
            const act = e.target.closest('[data-act]')?.dataset.act;
            if (!act || !sheetArticle) return;
            const a = sheetArticle;
            if (act === 'share') closeSheet(() => shareArticle(a));
            else if (act === 'copy') copyLink(a, e.target.closest('[data-act]'));
            else if (act === 'report') closeSheet(() => toReports(a, false));
            else if (act === 'quote') closeSheet(() => toReports(a, true));
        });
        return sheet;
    }

    function actions(article) {
        if (!article) return;
        ensureSheet();
        sheetArticle = article;
        sheet.querySelector('.lw-newsheet__panel').innerHTML =
            '<span class="lw-newsheet__handle"></span>' +
            `<p class="lw-newsheet__title">${esc(article.title || '')}</p>` +
            `<p class="lw-newsheet__source">${esc(sourceName(article))}</p>` +
            `<p class="lw-newsheet__link">${esc(articleLink(article))}</p>` +
            `<button type="button" class="lw-newsheet__btn lw-newsheet__btn--primary" data-act="share">${I.share}<span>Share article</span></button>` +
            `<button type="button" class="lw-newsheet__btn" data-act="copy">${I.copy}<span>Copy link</span></button>` +
            `<button type="button" class="lw-newsheet__btn" data-act="report">${I.chat}<span>Share to Reports</span></button>` +
            `<button type="button" class="lw-newsheet__btn" data-act="quote">${I.paper}<span>Quote in Report</span></button>` +
            '<button type="button" class="lw-newsheet__cancel" data-cancel>Cancel</button>';
        sheet.hidden = false;
        requestAnimationFrame(() => sheet.classList.add('is-open'));
    }

    function closeSheet(after) {
        if (!sheet || sheet.hidden) return;
        clearTimeout(copyTimer);
        sheet.classList.remove('is-open');
        setTimeout(() => {
            if (!sheet.classList.contains('is-open')) sheet.hidden = true;
            sheetArticle = null;
            after?.();
        }, 190);
    }

    async function shareArticle(a) {
        const url = articleLink(a);
        try {
            if (navigator.share) await navigator.share({ title: a.title, text: a.title, url });
            else {
                await navigator.clipboard.writeText(`${a.title}\n${url}`);
                window.lwToast?.('Link copied — sharing is not available in this browser.', 3000);
            }
        } catch (_) { /* the person closed the share dialog */ }
    }

    async function copyLink(a, btn) {
        try { await navigator.clipboard.writeText(articleLink(a)); }
        catch (_) { window.lwToast?.('Could not copy the link.'); return; }
        if (btn) {
            btn.classList.add('is-done');
            btn.disabled = true;
            btn.innerHTML = `${I.check}<span>Link copied</span>`;
        }
        copyTimer = setTimeout(() => closeSheet(), 520);
    }

    // Hands the article to the community composer (report.js listens).
    function toReports(a, quote) {
        const detail = { title: a.title, url: articleLink(a), image: a.image || '', source: sourceName(a), quote: !!quote };
        close();
        window.__lwPendingSharedArticle = detail;
        const link = document.querySelector('[data-action="report-elevated"]');
        if (link) link.click();
        else window.LWRouter?.navigate('chat');
        setTimeout(() => window.dispatchEvent(new CustomEvent('lw:share-article', { detail })), 350);
    }

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (sheet && !sheet.hidden) closeSheet();
        else if (root && !root.hidden) close();
    });
    window.addEventListener('lw:route-changed', () => { close(); closeSheet(); });

    window.LWNewsReader = { open, close, actions, sourceBrandHtml, sourceName };
})();
