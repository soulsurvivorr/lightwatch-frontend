// ============================================================
//  COMPONENTS/POWER-SCENE.JS
//  Drawn night scene of a Ghanaian street on the grid: block houses (one
//  with a roof tank), a container shop, palms, a concrete distribution pole
//  with a transformer and streetlight, a transmission tower and a phone
//  mast on the ridge. Same drawing as the mobile app's PowerScene.tsx.
//
//    on         lights on across the street, streetlight lit
//    reporting  supply off; residents' reports rise to the phone mast
//    fault      unplanned outage: a snapped conductor sparks, everything dark
//
//  The SVG is static. The few moving parts (spark flicker, report pulses,
//  mast beacon, a torch in one window) are small elements on top, animated
//  in css/views/onboarding.css and switched off under reduced motion.
//
//  Usage: window.LWPowerScene.render('on' | 'reporting' | 'fault') -> HTML
// ============================================================

(function () {
    const VW = 360;
    const VH = 220;
    const GROUND = 190;
    let uid = 0;

    // Lattice transmission tower.
    function tower(cx, top, ground, s) {
        const X = (lx) => +(cx + lx * s).toFixed(2);
        const Y = (ly) => +(top + ly * s).toFixed(2);
        const P = (lx, ly) => `${X(lx)},${Y(ly)}`;
        const base = (ground - top) / s;
        const half = (ly) =>
            ly <= 8 ? (3 * ly) / 8 : ly <= 52 ? 3 + (4 * (ly - 8)) / 44 : 7 + (13 * (ly - 52)) / (base - 52);
        const outline = `M${P(-half(base), base)} L${P(-7, 52)} L${P(-3, 8)} L${P(0, 0)} L${P(3, 8)} L${P(7, 52)} L${P(half(base), base)}`;
        let arms = '';
        for (const [y, tip, depth] of [[20, 25, 6], [40, 31, 7]]) {
            for (const d of [-1, 1]) arms += ` M${P(d * half(y), y)} L${P(d * tip, y)} L${P(d * half(y + depth), y + depth)}`;
        }
        const levels = [8, 20, 26, 40, 47, 52];
        const seg = (base - 52) / 3;
        for (let i = 1; i <= 3; i++) levels.push(52 + seg * i);
        let brace = '';
        for (let i = 0; i < levels.length - 1; i++) {
            const a = levels[i];
            const b = levels[i + 1];
            brace += ` M${P(-half(a), a)} L${P(half(b), b)} M${P(half(a), a)} L${P(-half(b), b)}`;
        }
        const attach = [[-25, 27], [25, 27], [-31, 47], [31, 47]].map(([lx, ly]) => [X(lx), Y(ly)]);
        return { outline, arms, brace, attach };
    }

    const sag = (a, b, d) => `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${Math.max(a[1], b[1]) + d} ${b[0]},${b[1]}`;

    const TOWER = tower(46, 58, 158, 0.82);
    const STARS = (() => {
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        return Array.from({ length: 46 }, () => ({ x: rnd() * VW, y: rnd() * 112, r: 0.35 + rnd() * 0.75, o: 0.25 + rnd() * 0.6 }));
    })();

    // Distribution poles and their three conductors.
    const POLE_A = 74;
    const POLE_B = 304;
    const ARM_Y = 104;
    const INS = [-13, 0, 13];

    const WINDOWS = [
        // House 1 (pitched roof)
        { x: 93, y: 160, w: 10, h: 10, litOn: true },
        { x: 119, y: 160, w: 10, h: 10, litOn: false },
        // House 2 (two storeys, roof tank)
        { x: 142, y: 136, w: 10, h: 11, litOn: true },
        { x: 159, y: 136, w: 10, h: 11, litOn: true },
        { x: 176, y: 136, w: 10, h: 11, litOn: false },
        { x: 142, y: 160, w: 10, h: 11, litOn: true },
        { x: 176, y: 160, w: 10, h: 11, litOn: true },
        // House 3 (hip roof)
        { x: 203, y: 163, w: 10, h: 10, litOn: true },
        { x: 222, y: 163, w: 10, h: 10, litOn: true },
    ];

    function palm(x, s, flip = 1) {
        const topX = x + 10 * s * flip;
        const topY = GROUND - 70 * s;
        const fronds = [[-26, 4, -14, -6], [-22, 14, -12, 2], [24, 6, 12, -6], [20, 16, 10, 4], [-6, -16, -3, -8], [10, -14, 4, -8]]
            .map(([ex, ey, cx2, cy2]) => {
                const e = [topX + ex * s * flip, topY + ey * s];
                const c = [topX + cx2 * s * flip, topY + cy2 * s - 6 * s];
                return `<path d="M${topX},${topY} Q${c[0]},${c[1]} ${e[0]},${e[1]}"/>`;
            }).join('');
        return `<g><path d="M${x},${GROUND} Q${x + 2 * s * flip},${GROUND - 40 * s} ${topX},${topY}" stroke="#070B13" stroke-width="${3.2 * s}" fill="none" stroke-linecap="round"/>` +
            `<g stroke="#070B13" stroke-width="${2.6 * s}" fill="none" stroke-linecap="round">${fronds}</g></g>`;
    }

    // Position of a moving part, as percentages of the scene box.
    const at = (x, y) => `left:${(x / VW) * 100}%;top:${(y / VH) * 100}%`;
    const size = (px) => `width:${(px / VW) * 100}%`;

    function render(mode) {
        const id = `ps${++uid}`;
        const lit = mode === 'on';
        const fault = mode === 'fault';
        const reporting = mode === 'reporting';

        const wires = INS.map((dx, i) => {
            const a = [POLE_A + dx, ARM_Y - 4];
            const b = [POLE_B + dx, ARM_Y - 4];
            if (fault && i === 2) {
                // Snapped conductor: both ends hang from the poles.
                return [
                    `M${a[0]},${a[1]} Q${a[0] + 60},${a[1] + 20} ${a[0] + 92},${a[1] + 58}`,
                    `M${b[0]},${b[1]} Q${b[0] - 30},${b[1] + 18} ${b[0] - 44},${b[1] + 64}`,
                ];
            }
            return [sag(a, b, 12 + i)];
        }).flat();

        const skyTop = lit ? '#0B1426' : '#060A13';
        const skyBottom = lit ? '#1E2D4C' : '#0F1729';
        const wall = lit ? '#202B40' : '#141B2A';
        const wallSide = lit ? '#1A2335' : '#101724';
        const roof = lit ? '#2C374C' : '#1B2333';
        const dark = '#0D1320';
        const u = (name) => `url(#${id}-${name})`;

        let s = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs>` +
            `<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/></linearGradient>` +
            `<radialGradient id="${id}-cityGlow" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="#FFB85C" stop-opacity="${lit ? 0.22 : 0}"/><stop offset="1" stop-color="#FFB85C" stop-opacity="0"/></radialGradient>` +
            `<radialGradient id="${id}-moonGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#DCE6FF" stop-opacity="0.28"/><stop offset="1" stop-color="#DCE6FF" stop-opacity="0"/></radialGradient>` +
            `<radialGradient id="${id}-winGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFC75A" stop-opacity="0.5"/><stop offset="1" stop-color="#FFC75A" stop-opacity="0"/></radialGradient>` +
            `<linearGradient id="${id}-win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A0"/><stop offset="1" stop-color="#F5AE43"/></linearGradient>` +
            `<linearGradient id="${id}-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE6A8" stop-opacity="0.34"/><stop offset="1" stop-color="#FFE6A8" stop-opacity="0"/></linearGradient>` +
            `<radialGradient id="${id}-hazard" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FF9A3D" stop-opacity="0.55"/><stop offset="1" stop-color="#FF9A3D" stop-opacity="0"/></radialGradient>` +
            `<linearGradient id="${id}-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#111827"/><stop offset="1" stop-color="#080C15"/></linearGradient>` +
            `</defs>`;

        // Sky
        s += `<rect width="${VW}" height="${VH}" fill="${u('sky')}"/><g fill="#FFFFFF">` +
            STARS.map((st) => `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.r.toFixed(2)}" opacity="${(st.o * (lit ? 0.55 : 1)).toFixed(2)}"/>`).join('') + `</g>`;
        s += `<circle cx="318" cy="34" r="26" fill="${u('moonGlow')}"/><circle cx="318" cy="34" r="9" fill="#E8EEFA" opacity="0.92"/><circle cx="322" cy="31" r="8" fill="${skyTop}" opacity="0.88"/>`;

        // Ridge
        s += `<path d="M0,150 C40,138 70,146 110,140 C160,132 200,146 250,136 C290,128 330,140 360,134 L360,192 L0,192 Z" fill="${lit ? '#101A2D' : '#0B1220'}"/>`;
        s += `<rect width="${VW}" height="${VH}" fill="${u('cityGlow')}"/>`;

        // Transmission line on the ridge
        s += `<g fill="none" stroke="#9FB0C9" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.32">` +
            `<path d="${TOWER.outline}" stroke-width="0.8"/><path d="${TOWER.arms}" stroke-width="0.8"/><path d="${TOWER.brace}" stroke-width="0.5" stroke-opacity="0.2"/>` +
            TOWER.attach.map((p, i) => `<path d="${sag(p, [372, p[1] + 6 - i * 2], 22)}" stroke-width="0.5" stroke-opacity="0.22"/>`).join('') +
            TOWER.attach.map((p) => `<path d="${sag([-12, p[1] + 10], p, 6)}" stroke-width="0.5" stroke-opacity="0.22"/>`).join('') + `</g>`;

        // Phone mast on the ridge
        s += `<g stroke="#8C9BB4" stroke-opacity="${reporting ? 0.6 : 0.32}" stroke-width="0.7" fill="none">` +
            `<path d="M254,138 L262,62 L270,138"/>` +
            `<path d="M256,120 L268,120 M257.5,104 L266.5,104 M259,88 L265,88 M260.5,74 L263.5,74"/>` +
            `<path d="M256,120 L266.5,104 L259,88 L263.5,74 M268,120 L257.5,104 L265,88 L260.5,74" stroke-opacity="${reporting ? 0.35 : 0.18}"/>` +
            `<rect x="257" y="78" width="3" height="8" fill="#8C9BB4" fill-opacity="0.4"/><rect x="264" y="78" width="3" height="8" fill="#8C9BB4" fill-opacity="0.4"/></g>`;
        if (reporting) {
            s += `<g fill="none" stroke="#7FA3FF" stroke-linecap="round">` +
                [10, 18, 26].map((r, i) => `<g stroke-opacity="${0.55 - i * 0.15}" stroke-width="0.9"><path d="M${262 - r * 0.7},${62 - r * 0.7} A${r},${r} 0 0 1 ${262 + r * 0.7},${62 - r * 0.7}"/></g>`).join('') +
                `<g stroke-dasharray="2 3" stroke-opacity="0.55" stroke-width="0.9"><path d="M110,128 Q170,70 258,68"/><path d="M164,104 Q210,70 259,70"/><path d="M216,136 Q236,96 260,74"/></g></g>`;
        }

        s += palm(14, 1.05);

        // Distribution poles
        for (const x of [POLE_A, POLE_B]) {
            s += `<g><rect x="${x - 2.2}" y="${ARM_Y - 6}" width="4.4" height="${GROUND - ARM_Y + 6}" fill="#3A4558"/><rect x="${x - 18}" y="${ARM_Y}" width="36" height="3" fill="#4A5568"/>` +
                INS.map((dx) => `<rect x="${x + dx - 1.4}" y="${ARM_Y - 5}" width="2.8" height="5" rx="1" fill="#9AA8BD"/>`).join('') + `</g>`;
        }
        s += `<g fill="none" stroke="#5B687F" stroke-width="1" stroke-linecap="round">` +
            wires.map((d, i) => (fault && i >= 2 ? `<path d="${d}" stroke="#8C98AD" stroke-width="1.3"/>` : `<path d="${d}"/>`)).join('') +
            // Service drops to the houses
            `<path d="M${POLE_A + 13},${ARM_Y - 4} Q100,128 112,136" stroke-width="0.7"/>` +
            `<path d="M${POLE_B - 13},${ARM_Y - 4} Q262,140 236,150" stroke-width="0.7"/>` +
            `<path d="M${POLE_B - 13},${ARM_Y - 4} Q280,150 272,162" stroke-width="0.7"/></g>`;

        // Transformer on pole B
        s += `<g><rect x="${POLE_B + 3}" y="118" width="15" height="24" rx="3" fill="#4C586C"/><g stroke="#3A4458" stroke-width="1">` +
            [6, 10.5, 15].map((dx) => `<line x1="${POLE_B + dx}" y1="121" x2="${POLE_B + dx}" y2="139"/>`).join('') + `</g>` +
            `<path d="M${POLE_B + 7},118 L${POLE_B + 7},${ARM_Y + 3} M${POLE_B + 14},118 L${POLE_B + 13},${ARM_Y + 3}" stroke="#9AA8BD" stroke-width="0.8"/>` +
            (fault ? `<path d="M${POLE_B + 3},124 q-6,-10 2,-18 q6,-6 2,-14" stroke="#5A6375" stroke-opacity="0.5" stroke-width="2" fill="none"/>` : '') + `</g>`;

        // Streetlight on pole B
        s += `<path d="M${POLE_B - 2},132 Q${POLE_B - 12},122 ${POLE_B - 26},125" stroke="#3A4558" stroke-width="1.6" fill="none"/>` +
            `<rect x="${POLE_B - 33}" y="124" width="12" height="3.2" rx="1.4" fill="${lit ? '#FFE9B5' : '#2A3344'}"/>` +
            (lit ? `<polygon points="${POLE_B - 33},127 ${POLE_B - 21},127 ${POLE_B - 2},${GROUND} ${POLE_B - 54},${GROUND}" fill="${u('cone')}"/>` : '');

        // House 1: pitched corrugated roof
        s += `<rect x="86" y="150" width="46" height="40" fill="${wall}"/><path d="M82,152 L109,135 L136,152 Z" fill="${roof}"/>` +
            `<g stroke="${lit ? '#3A4660' : '#242D3F'}" stroke-width="0.5">` +
            [90, 96, 102, 108, 114, 120, 126].map((x) => `<line x1="${x}" y1="151" x2="${109 + (x - 109) * 0.15}" y2="138"/>`).join('') + `</g>` +
            `<rect x="106" y="172" width="9" height="18" fill="${dark}"/>`;

        // House 2: two storeys, flat roof with a water tank
        s += `<rect x="136" y="126" width="56" height="64" fill="${wall}"/><rect x="186" y="126" width="6" height="64" fill="${wallSide}"/>` +
            `<rect x="133" y="123" width="62" height="4" fill="${roof}"/><rect x="170" y="110" width="13" height="13" rx="2" fill="#0E1422"/>` +
            `<rect x="168.5" y="108.5" width="16" height="3" rx="1.5" fill="#0E1422"/><line x1="136" y1="152" x2="192" y2="152" stroke="${roof}" stroke-width="1.4"/>` +
            `<rect x="158" y="176" width="12" height="14" fill="${dark}"/>`;

        // House 3: hip roof, low compound wall
        s += `<rect x="196" y="154" width="40" height="36" fill="${wall}"/><path d="M192,156 L204,144 L228,144 L240,156 Z" fill="${roof}"/>` +
            `<rect x="192" y="181" width="48" height="9" fill="${lit ? '#253046' : '#161D2C'}"/><rect x="192" y="180" width="48" height="1.5" fill="${roof}"/>`;

        // Container shop with awning
        s += `<rect x="244" y="162" width="36" height="28" fill="${lit ? '#2A3A55' : '#172033'}"/><g stroke="${lit ? '#34466A' : '#1E293D'}" stroke-width="0.6">` +
            [248, 252, 256, 260, 264, 268, 272, 276].map((x) => `<line x1="${x}" y1="162" x2="${x}" y2="190"/>`).join('') + `</g>` +
            `<rect x="248" y="169" width="28" height="11" fill="${lit ? u('win') : '#0F1624'}"/>` +
            (lit ? `<rect x="240" y="164" width="44" height="30" fill="${u('winGlow')}"/>` : '') +
            `<path d="M240,162 L284,162 L280,169 L244,169 Z" fill="${lit ? '#B8452F' : '#3A1E1A'}"/>` +
            `<g stroke="${lit ? '#E3D3B0' : '#4A3A33'}" stroke-width="3" stroke-opacity="0.7">` +
            [248, 256, 264, 272].map((x) => `<line x1="${x}" y1="162.5" x2="${x - 0.6}" y2="168.5"/>`).join('') + `</g>`;

        // Windows
        for (const w of WINDOWS) {
            const on = lit && w.litOn;
            s += `<g>` + (on ? `<circle cx="${w.x + w.w / 2}" cy="${w.y + w.h / 2}" r="13" fill="${u('winGlow')}"/>` : '') +
                `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="${on ? u('win') : '#0C1220'}"/>` +
                `<g stroke="${on ? '#C98A2E' : '#1C2537'}" stroke-width="0.7"><line x1="${w.x + w.w / 2}" y1="${w.y}" x2="${w.x + w.w / 2}" y2="${w.y + w.h}"/>` +
                `<line x1="${w.x}" y1="${w.y + w.h / 2}" x2="${w.x + w.w}" y2="${w.y + w.h / 2}"/></g></g>`;
        }

        s += palm(344, 0.9, -1);

        // Road
        s += `<rect y="${GROUND}" width="${VW}" height="${VH - GROUND}" fill="${u('road')}"/>` +
            `<line x1="0" y1="${GROUND + 0.5}" x2="${VW}" y2="${GROUND + 0.5}" stroke="#2A3446" stroke-width="1"/>` +
            `<g stroke="#3B465B" stroke-width="1.4" stroke-dasharray="12 10"><line x1="0" y1="206" x2="${VW}" y2="206"/></g>` +
            (lit ? `<ellipse cx="${POLE_B - 28}" cy="${GROUND + 4}" rx="30" ry="4" fill="#FFE6A8" opacity="0.18"/>` : '');

        const sparkA = [POLE_A + 13 + 92, ARM_Y - 4 + 58];
        const sparkB = [POLE_B + 13 - 44, ARM_Y - 4 + 64];
        if (fault) {
            s += `<g><circle cx="${sparkA[0]}" cy="${sparkA[1]}" r="16" fill="${u('hazard')}"/><circle cx="${sparkB[0]}" cy="${sparkB[1]}" r="13" fill="${u('hazard')}"/></g>`;
        }

        // Report pins above the dark houses
        if (reporting) {
            s += `<g>` + [[110, 128], [164, 104], [216, 136]].map(([x, y]) =>
                `<g><path d="M${x},${y + 9} C${x - 1},${y + 6} ${x - 6},${y + 2} ${x - 6},${y - 2} A6,6 0 1 1 ${x + 6},${y - 2} C${x + 6},${y + 2} ${x + 1},${y + 6} ${x},${y + 9} Z" fill="#E5484D"/>` +
                `<circle cx="${x}" cy="${y - 2}" r="2.3" fill="#FFFFFF"/></g>`).join('') + `</g>`;
        }
        s += `</svg>`;

        // Moving parts
        const spark = (p, px, delay) =>
            `<span class="lw-scene__spark" style="${at(p[0], p[1])};${size(px)};animation-delay:${delay}ms">` +
            `<svg viewBox="-12 -12 24 24" aria-hidden="true"><defs><radialGradient id="${id}-spark${delay}" cx="50%" cy="50%" r="50%">` +
            `<stop offset="0" stop-color="#FFF6D0"/><stop offset="0.35" stop-color="#FFB547" stop-opacity="0.7"/><stop offset="1" stop-color="#FF7A1A" stop-opacity="0"/></radialGradient></defs>` +
            `<circle r="12" fill="url(#${id}-spark${delay})"/><g stroke="#FFF1C2" stroke-width="0.9" stroke-linecap="round">` +
            `<line x1="0" y1="0" x2="9" y2="-5"/><line x1="0" y1="0" x2="-8" y2="-7"/><line x1="0" y1="0" x2="4" y2="10"/><line x1="0" y1="0" x2="-10" y2="3"/><line x1="0" y1="0" x2="2" y2="-11"/></g></svg></span>`;

        let moving = `<span class="lw-scene__beacon" style="${at(262, 61)};${size(7)}"></span>`;
        if (reporting) {
            moving += [[110, 126], [164, 102], [216, 134]].map(([x, y], i) =>
                `<span class="lw-scene__pulse" style="${at(x, y)};${size(26)};animation-delay:${i * 500}ms"></span>`).join('');
        }
        if (fault) {
            moving += spark(sparkA, 22, 0) + spark(sparkB, 18, 380) +
                `<span class="lw-scene__torch" style="${at(142, 160)};width:${(10 / VW) * 100}%;height:${(11 / VH) * 100}%"></span>`;
        }

        return `<div class="lw-scene lw-scene--${mode}">${s}${moving}</div>`;
    }

    window.LWPowerScene = { render };
})();
