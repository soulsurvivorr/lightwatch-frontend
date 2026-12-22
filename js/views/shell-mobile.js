// ============================================================
//  VIEWS/SHELL-MOBILE.JS
//  Two pieces of the app shell drawn the way the mobile app draws them:
//
//  1. Bottom nav (mobile navigation/MainTabNavigator.tsx): the same
//     icons (outline, filled when active), a plus on the Report
//     button, and the bar's scooped notch around that button.
//  2. Home status card backdrop (mobile components/HeroGridBackdrop.tsx):
//     the faint map grid, two transmission towers with sagging lines
//     and a glow whose colour follows the light status — replacing
//     the web's city skyline.
//
//  Both are the phone's own geometry, computed the same way.
// ============================================================

(function () {
    // ---------------- 1. Bottom nav ----------------
    const S = 'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
    const NAV_ICONS = {
        home: [
            `<path d="M3.5 11.2 12 3.8l8.5 7.4" ${S} stroke-width="1.9"/><path d="M5.6 9.9V18.6a1.4 1.4 0 0 0 1.4 1.4h2.6v-4.6a2.4 2.4 0 0 1 2.4-2.4 2.4 2.4 0 0 1 2.4 2.4V20h2.6a1.4 1.4 0 0 0 1.4-1.4V9.9" ${S} stroke-width="1.9"/>`,
            '<path fill-rule="evenodd" clip-rule="evenodd" fill="currentColor" d="M12 3.4 20.4 10.75V19.1A1.3 1.3 0 0 1 19.1 20.4H4.9A1.3 1.3 0 0 1 3.6 19.1V10.75Z M10.1 20.4V15.6A1.9 1.9 0 0 1 13.9 15.6V20.4Z"/>',
        ],
        location: [
            `<path d="M12 21.2s7.4-7.28 7.4-12.6a7.4 7.4 0 1 0-14.8 0c0 5.32 7.4 12.6 7.4 12.6Z" ${S} stroke-width="1.85"/><circle cx="12" cy="8.6" r="2.6" stroke="currentColor" stroke-width="1.85"/>`,
            '<path fill-rule="evenodd" clip-rule="evenodd" fill="currentColor" d="M12 21.2C12 21.2 19.4 13.92 19.4 8.6A7.4 7.4 0 1 0 4.6 8.6C4.6 13.92 12 21.2 12 21.2Z M12 11.2A2.6 2.6 0 1 0 12 6A2.6 2.6 0 0 0 12 11.2Z"/>',
        ],
        news: [
            `<path d="M6.4 4.6h8.4l3.8 3.8v9.6a1.4 1.4 0 0 1-1.4 1.4H6.4A1.4 1.4 0 0 1 5 18V6a1.4 1.4 0 0 1 1.4-1.4Z" ${S} stroke-width="1.7"/><path d="M14.8 4.6V7.6a0.9 0.9 0 0 0 0.9 0.9h3" ${S} stroke-width="1.7"/><path d="M8 12.4h8M8 15.2h8M8 18h5" ${S} stroke-width="1.5"/>`,
            '<path fill-rule="evenodd" clip-rule="evenodd" fill="currentColor" d="M6.4 4.6H14.8L18.6 8.4V18A1.4 1.4 0 0 1 17.2 19.4H6.4A1.4 1.4 0 0 1 5 18V6A1.4 1.4 0 0 1 6.4 4.6Z M14.8 4.6 18.6 8.4H15.7A0.9 0.9 0 0 1 14.8 7.5Z M8 11.9H16V12.9H8Z M8 14.7H16V15.7H8Z M8 17.5H13V18.5H8Z"/>',
        ],
        account: [
            `<circle cx="12" cy="7.8" r="3.6" stroke="currentColor" stroke-width="1.8"/><path d="M4.6 19.6c0.7-3.9 3.6-6.2 7.4-6.2s6.7 2.3 7.4 6.2a1 1 0 0 1-1 1.2H5.6a1 1 0 0 1-1-1.2Z" ${S} stroke-width="1.8"/>`,
            '<circle cx="12" cy="7.8" r="3.6" fill="currentColor"/><path fill="currentColor" d="M4.6 19.6c0.7-3.9 3.6-6.2 7.4-6.2s6.7 2.3 7.4 6.2a1 1 0 0 1-1 1.2H5.6a1 1 0 0 1-1-1.2Z"/>',
        ],
    };
    const svg = (cls, inner) => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;

    function mountNav() {
        const wrap = document.getElementById('bottom_nav_wrapper');
        if (!wrap || wrap.dataset.mobileNav === '1') return;
        wrap.dataset.mobileNav = '1';
        wrap.classList.add('nm-nav');
        wrap.querySelectorAll('.bottom-nav-link').forEach((link) => {
            const slot = link.querySelector('.bottom-nav-icon');
            if (!slot) return;
            const badge = slot.querySelector('.bottom-nav-badge');
            if (link.classList.contains('bottom-nav-link--elevated')) {
                slot.innerHTML = svg('nm-ico', '<path d="M12 5.5v13M5.5 12h13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>');
            } else {
                const pair = NAV_ICONS[link.dataset.nav];
                if (!pair) return;
                slot.innerHTML = svg('nm-ico nm-ico--line', pair[0]) + svg('nm-ico nm-ico--fill', pair[1]);
            }
            if (badge) slot.appendChild(badge);
        });
        const shape = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        shape.setAttribute('class', 'nm-shape');
        shape.setAttribute('aria-hidden', 'true');
        shape.innerHTML = '<path/>';
        wrap.insertBefore(shape, wrap.firstChild);

        // The bar's outline: flat, with a scoop around the Report button
        // (same numbers as the phone: 39px badge radius, 22px clearance).
        const draw = () => {
            const width = wrap.clientWidth;
            const height = wrap.clientHeight;
            const report = wrap.querySelector('.bottom-nav-link--elevated');
            if (!width || !height || !report) return;
            const box = report.getBoundingClientRect();
            const cx = box.left + box.width / 2 - wrap.getBoundingClientRect().left;
            const half = 39 + 22;
            const depth = 39 + 22 * 0.6;
            const reach = half * 0.8;
            const left = Math.max(cx - half, 0);
            const right = Math.min(cx + half, width);
            shape.setAttribute('viewBox', `0 0 ${width} ${height}`);
            shape.setAttribute('width', width);
            shape.setAttribute('height', height);
            shape.firstChild.setAttribute('d', `M0,0 H${left} C${left + reach},0 ${cx - reach},${depth} ${cx},${depth} C${cx + reach},${depth} ${right - reach},0 ${right},0 H${width} V${height} H0 Z`);
        };
        draw();
        if (window.ResizeObserver) new ResizeObserver(draw).observe(wrap);
        window.addEventListener('resize', draw);
        window.addEventListener('lw:route-changed', () => requestAnimationFrame(draw));
        setTimeout(draw, 400);
    }

    // ---------------- 2. Home status backdrop ----------------
    const W = 400, H = 200;
    function tower(cx, top, s) {
        const X = (lx) => +(cx + lx * s).toFixed(2);
        const Y = (ly) => +(top + ly * s).toFixed(2);
        const P = (lx, ly) => `${X(lx)},${Y(ly)}`;
        const base = (H - top) / s;
        const half = (ly) => (ly <= 8 ? (3 * ly) / 8 : ly <= 52 ? 3 + (4 * (ly - 8)) / 44 : 7 + (13 * (ly - 52)) / (base - 52));
        const outline = `M${P(-half(base), base)} L${P(-7, 52)} L${P(-3, 8)} L${P(0, 0)} L${P(3, 8)} L${P(7, 52)} L${P(half(base), base)}`;
        let arms = '';
        [[20, 25, 6], [40, 31, 7]].forEach(([y, tip, depth]) => {
            [-1, 1].forEach((d) => {
                arms += ` M${P(d * half(y), y)} L${P(d * tip, y)} L${P(d * half(y + depth), y + depth)}`;
                for (let i = 1; i <= 3; i++) {
                    const x1 = half(y) + ((tip - half(y)) * (i - 1)) / 3;
                    const x2 = half(y) + ((tip - half(y)) * i) / 3;
                    arms += ` M${P(d * x1, y + depth * (1 - (i - 1) / 3))} L${P(d * x2, y)}`;
                }
            });
        });
        arms += ` M${P(-6, 4)} L${P(6, 4)}`;
        const levels = [8, 20, 26, 40, 47, 52];
        const seg = (base - 52) / 4;
        for (let i = 1; i <= 4; i++) levels.push(52 + seg * i);
        let brace = '';
        for (let i = 0; i < levels.length - 1; i++) {
            const a = levels[i], b = levels[i + 1];
            brace += ` M${P(-half(a), a)} L${P(half(b), b)} M${P(half(a), a)} L${P(-half(b), b)}`;
            if (i > 0) brace += ` M${P(-half(a), a)} L${P(half(a), a)}`;
        }
        let insulators = '';
        const attach = [[-25, 20], [25, 20], [-31, 40], [31, 40]].map(([lx, ly]) => {
            insulators += ` M${P(lx, ly)} L${P(lx, ly + 7)}`;
            return [X(lx), Y(ly + 7)];
        });
        return { outline, arms, brace, insulators, attach, peak: [[X(-6), Y(4)], [X(6), Y(4)]] };
    }
    const sag = (a, b, d) => `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${Math.max(a[1], b[1]) + d} ${b[0]},${b[1]}`;

    function backdropSvg() {
        const far = tower(148, 104, 0.92);
        const near = tower(256, 42, 1.6);
        const wires = [];
        for (let i = 0; i < 4; i++) {
            const f = far.attach[i], n = near.attach[i];
            wires.push(sag([-20, f[1] + 18], f, 10), sag(f, n, 12), sag(n, [430, n[1] - 14], 26));
        }
        wires.push(sag([-20, far.peak[0][1] + 16], far.peak[0], 8), sag(far.peak[0], near.peak[0], 8), sag(near.peak[1], [430, near.peak[1][1] - 14], 18));
        const shape = (t, o, w) => `<g stroke-opacity="${o}" stroke-width="${w}"><path d="${t.outline}"/><path d="${t.arms}"/><path d="${t.brace}" stroke-opacity="${o * 0.55}" stroke-width="${w * 0.7}"/><path d="${t.insulators}" stroke-width="${w * 1.3}"/></g>`;
        let grid = '';
        for (let i = 0; i < 17; i++) grid += `<line x1="${i * 25}" y1="0" x2="${i * 25}" y2="${H}"/>`;
        for (let i = 0; i < 9; i++) grid += `<line x1="0" y1="${i * 25}" x2="${W}" y2="${i * 25}"/>`;
        return `<svg class="hg-backdrop" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
                <linearGradient id="hgBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1220"/><stop offset="1" stop-color="#121D2E"/></linearGradient>
                <radialGradient id="hgGlow" cx="0.78" cy="1.05" r="0.66" gradientTransform="translate(0.78 1.05) scale(0.94 1.06) translate(-0.78 -1.05)">
                    <stop offset="0" class="hg-glow" stop-opacity="0.34"/><stop offset="0.55" class="hg-glow" stop-opacity="0.08"/><stop offset="1" class="hg-glow" stop-opacity="0"/></radialGradient>
                <linearGradient id="hgFade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0B1220" stop-opacity="0.85"/><stop offset="0.45" stop-color="#0B1220" stop-opacity="0.3"/><stop offset="1" stop-color="#0B1220" stop-opacity="0"/></linearGradient>
            </defs>
            <rect width="${W}" height="${H}" fill="url(#hgBg)"/>
            <g stroke="#FFFFFF" stroke-opacity="0.035" stroke-width="0.6">${grid}</g>
            <rect width="${W}" height="${H}" fill="url(#hgGlow)"/>
            <g fill="none" stroke="#C9D4E3" stroke-linecap="round" stroke-linejoin="round">${shape(far, 0.16, 0.7)}${shape(near, 0.26, 0.9)}<g stroke-opacity="0.2" stroke-width="0.6">${wires.map((d) => `<path d="${d}"/>`).join('')}</g></g>
            <rect width="${W}" height="${H}" fill="url(#hgFade)"/>
        </svg>`;
    }

    function mountBackdrop() {
        const host = document.querySelector('#view-home .lw-status-hero .lwx-hero-bg');
        const card = host?.closest('.lw-status-hero');
        if (!host || host.querySelector('.hg-backdrop')) return;
        host.insertAdjacentHTML('afterbegin', backdropSvg());
        card.classList.add('hg-card');
        // Glow follows the status: green on, red off, blue while unknown.
        const icon = document.getElementById('statusIcon');
        const sync = () => {
            const state = icon?.classList.contains('status-hero__icon--on') ? 'on' : icon?.classList.contains('status-hero__icon--off') ? 'off' : 'unknown';
            card.dataset.hgState = state;
        };
        sync();
        if (icon && window.MutationObserver) new MutationObserver(sync).observe(icon, { attributes: true, attributeFilter: ['class'] });
    }

    function start() { mountNav(); mountBackdrop(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
