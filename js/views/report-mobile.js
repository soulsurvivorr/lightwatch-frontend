// ============================================================
//  VIEWS/REPORT-MOBILE.JS
//  The Report tab's header laid out like the mobile app
//  (ported from mobile ReportScreen.tsx):
//
//    logo · title · bell · search
//    [ your town | Everyone ]            (the audience switch, moved
//                                         into the header)
//    LIVE  12 reports · 24h | 3 outages | 5 restored
//    [ Latest | Trending ]
//    COMMUNITY FEED
//
//  report.js still owns the feed, the composer and every action.
//  This file only moves existing controls, adds the LIVE strip
//  (counted from the feed report.js just loaded) and receives an
//  article shared from the News tab into the composer.
// ============================================================

(function () {
    const fmt = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}K` : String(n));
    let strip = null;

    function mount() {
        const panel = document.getElementById('reportPanelCommunity');
        const banner = panel?.querySelector('.community-banner');
        if (!panel || !banner || banner.dataset.mobileLayout === '1') return !!banner;
        banner.dataset.mobileLayout = '1';
        panel.classList.add('rm-panel');

        const text = banner.querySelector('.community-banner__text');
        if (text && !banner.querySelector('.rm-logo')) {
            const logo = document.createElement('img');
            logo.className = 'rm-logo';
            logo.alt = '';
            logo.src = document.querySelector('.topbar img, .brand img, header img')?.getAttribute('src') || './images/dev-logo.png';
            text.parentNode.insertBefore(logo, text);
        }
        const title = banner.querySelector('.community-banner__title');
        if (title) title.textContent = 'Community Reports';

        // Audience switch into the header, as a two-part segment.
        const scopeRow = panel.querySelector('.chat-scope-row');
        if (scopeRow) banner.appendChild(scopeRow);

        strip = document.createElement('div');
        strip.className = 'rm-ops';
        strip.setAttribute('aria-label', 'Reports in the last 24 hours');
        strip.innerHTML =
            '<span class="rm-ops__live"><i></i>LIVE</span>' +
            '<span class="rm-ops__stat"><b data-k="today">0</b><small>reports · 24h</small></span><i class="rm-ops__div"></i>' +
            '<span class="rm-ops__stat rm-ops__stat--off"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 9.5 6.7M7 10l-3 4h6l-1 8 4-5.3M14 11.5 18 10h-5l.6-4.6M3 3l18 18"/></svg><b data-k="outages">0</b><small>outages</small></span><i class="rm-ops__div"></i>' +
            '<span class="rm-ops__stat rm-ops__stat--on"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg><b data-k="restored">0</b><small>restored</small></span>';
        banner.appendChild(strip);

        const head = panel.querySelector('.community-reports-head');
        if (head && !panel.querySelector('.rm-feedlabel')) {
            const label = document.createElement('p');
            label.className = 'rm-feedlabel';
            label.textContent = 'COMMUNITY FEED';
            head.insertAdjacentElement('afterend', label);
        }
        return true;
    }

    // Same count as the phone: top-level reports from the last 24 hours.
    function paintStats(chats) {
        if (!strip) return;
        const since = Date.now() - 24 * 60 * 60 * 1000;
        const s = { today: 0, outages: 0, restored: 0 };
        (chats || []).forEach((m) => {
            if (m?.replyTo && (m.replyTo.chatId || typeof m.replyTo === 'string')) return;
            const at = m?.createdAt ? Date.parse(m.createdAt) : 0;
            if (!(at >= since)) return;
            s.today += 1;
            if (m.reportCategory === 'outage') s.outages += 1;
            if (m.reportCategory === 'restored') s.restored += 1;
        });
        Object.keys(s).forEach((k) => { const el = strip.querySelector(`[data-k="${k}"]`); if (el) el.textContent = fmt(s[k]); });
    }

    // An article handed over from the News tab ("Share to Reports" /
    // "Quote in Report"): open the composer with it filled in.
    function receiveArticle(detail) {
        if (!detail?.url) return;
        window.__lwPendingSharedArticle = null;
        const input = document.getElementById('chatInput');
        if (!input) return;
        const box = document.getElementById('communityComposerContainer');
        if (box && box.hidden) document.getElementById('communityFabBtn')?.click();
        const max = Number(input.getAttribute('maxlength')) || 240;
        let text = detail.url;
        if (detail.quote) {
            const room = max - detail.url.length - 4;
            const title = String(detail.title || '');
            text = room > 12 ? `“${title.length > room ? `${title.slice(0, room - 1)}…` : title}”\n${detail.url}` : detail.url;
        }
        input.value = text.slice(0, max);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
        try { input.setSelectionRange(0, 0); } catch (_) {}
    }

    window.addEventListener('lw:chats-loaded', (e) => { if (mount()) paintStats(e.detail?.chats); });
    window.addEventListener('lw:share-article', (e) => receiveArticle(e.detail));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
})();
