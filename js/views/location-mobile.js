// ============================================================
//  VIEWS/LOCATION-MOBILE.JS
//  The Map tab laid out like the mobile app's "Grid map" screen
//  (ported from mobile LocationScreen.tsx):
//
//    search with live suggestions   ·  outage strip
//    the map (still owned by location.js) with legend / my area /
//    full screen controls
//    Favourites · Nearby · All Ghana pills with counts
//    area cards: status, 7-day sparkline, Map / Share / Details,
//    and in Details: weather, rain chance, grid risk, 7-day stats,
//    latest changes, full history
//    "Across the regions" breakdown and the reporting tip
//
//  location.js keeps drawing the map and its markers. This file
//  replaces the old search box, filter tabs and "Nearby Locations"
//  list (hidden by css/views/location-mobile.css) and reads the same
//  GET /locations/map feed and the same favourites storage.
// ============================================================

(function () {
    const COLORS = { on: '#2fbf6e', off: '#f2555c', unknown: '#D6A24A' };
    const PARTIAL_COLOR = '#F2B33D';
    const FAVORITES_KEY = 'lw_location_favorites';
    const LABELS_KEY = 'lw_location_labels';
    const TRACKED_KEY = 'lw_tracked_locations';
    const COLLAPSED_ROW_COUNT = 4;
    const MAX_TRACKED = 8;
    const HISTORY_PREVIEW_COUNT = 6;
    const HISTORY_FETCH_LIMIT = 100;
    const ALL_PAGE = 40;
    const POLL_MS = 45000;

    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const svg = (d, w = 16, fill) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const P = {
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/>',
        close: '<path d="M6 6l12 12M18 6 6 18"/>',
        arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        warning: '<path d="M12 3 2.500 20h19L12 3Z"/><path d="M12 10v4M12 17v.500"/>',
        star: '<path d="m12 3.500 2.600 5.300 5.900.900-4.300 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800-4.300-4.100 5.900-.900L12 3.500Z"/>',
        navigate: '<path d="M21 3 3 10.500l7 2.500 2.500 7L21 3Z"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.700 2.600 2.700 15.400 0 18M12 3c-2.700 2.600-2.700 15.400 0 18"/>',
        flash: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
        flashOff: '<path d="M13 2 9.500 6.700M7 10l-3 4h6l-1 8 4-5.300M14 11.500 18 10h-5l.600-4.600M3 3l18 18"/>',
        radio: '<circle cx="12" cy="12" r="2.500"/><path d="M7.500 7.500a6.400 6.400 0 0 0 0 9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15"/>',
        home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8Z"/>',
        map: '<path d="M9 4 3 6.500v13L9 17l6 2.500 6-2.500v-13L15 6.500 9 4Z"/><path d="M9 4v13M15 6.500v13"/>',
        share: '<circle cx="18" cy="5" r="2.600"/><circle cx="6" cy="12" r="2.600"/><circle cx="18" cy="19" r="2.600"/><path d="m8.300 10.700 7.400-4.300M8.300 13.300l7.400 4.300"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        up: '<path d="m6 15 6-6 6 6"/>',
        right: '<path d="m9 5 7 7-7 7"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>',
        cloud: '<path d="M7 18a4.500 4.500 0 0 1-.500-9A6 6 0 0 1 18 10.500 3.800 3.800 0 0 1 17.500 18H7Z"/>',
        rain: '<path d="M7 15a4.500 4.500 0 0 1-.500-9A6 6 0 0 1 18 7.500 3.800 3.800 0 0 1 17.500 15H7ZM8 18.500l-1 2.500M12 18.500l-1 2.500M16 18.500l-1 2.500"/>',
        storm: '<path d="M7 14a4.500 4.500 0 0 1-.500-9A6 6 0 0 1 18 6.500 3.800 3.800 0 0 1 17.500 14M13 12l-3 5h4l-2 5"/>',
        shield: '<path d="M12 3.500 5 6.300v5.400c0 4.700 3 8.600 7 9.800 4-1.200 7-5.100 7-9.800V6.300L12 3.500Z"/>',
        chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
        pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
        person: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20a7 7 0 0 1 14 0"/>',
        info: '<path d="M12 11v6M12 7.500v.500"/>',
        expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
        contract: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
        bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.600.500 1 1.200 1 2V17h5v-1.100c0-.800.400-1.500 1-2A6 6 0 0 0 12 3Z"/>',
        stats: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>',
    };
    const ic = (name, w, fill) => svg(P[name], w, fill);

    const SCOPES = [
        { key: 'favorites', label: 'Favourites', icon: 'star' },
        { key: 'nearby', label: 'Nearby', icon: 'navigate' },
        { key: 'all', label: 'All Ghana', icon: 'globe' },
    ];
    const STATUS_META = {
        on: { color: COLORS.on, icon: 'flash', label: 'Power on', since: 'Confirmed', empty: 'No confirmation yet' },
        off: { color: COLORS.off, icon: 'flashOff', label: 'Outage reported', since: 'Reported', empty: 'No confirmation yet' },
        unknown: { color: '#8A94A8', icon: 'radio', label: 'Awaiting reports', since: 'Last report', empty: 'Nobody has reported here recently' },
    };
    const PARTIAL_META = { color: COLORS.unknown, icon: 'flash', label: 'Off in some parts', since: 'ECG update', empty: 'Reported by ECG' };

    // ---------------- state ----------------
    const state = {
        locations: [],
        records: {},
        insights: {},
        scope: 'nearby',
        listExpanded: false,
        allShown: ALL_PAGE,
        expandedRow: null,
        picked: null,
        query: '',
        error: '',
        showLegend: false,
    };
    let els = null;
    let pollTimer = null;
    let loadedOnce = false;

    const readJson = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; } catch (_) { return fallback; } };
    const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
    const favorites = () => { const f = readJson(FAVORITES_KEY, []); return Array.isArray(f) ? f : []; };
    const tracked = () => { const t = readJson(TRACKED_KEY, []); return Array.isArray(t) ? t : []; };
    const labelFor = (name) => (readJson(LABELS_KEY, {}) || {})[name] || '';

    function user() { try { return (typeof getSession === 'function' ? getSession() : null)?.user || null; } catch (_) { return null; } }
    function myCity() {
        const u = user() || {};
        const r = u.residentialLocation && u.residentialLocation.communityId ? u.residentialLocation : null;
        return String(r?.neighbourhoodName || r?.communityName || u.city || '').trim();
    }

    function haversineKm(a, b) {
        const R = 6371;
        const rad = Math.PI / 180;
        const dLat = (b.lat - a.lat) * rad;
        const dLng = (b.lng - a.lng) * rad;
        const h = Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(a.lat * rad) * Math.cos(b.lat * rad);
        return 2 * R * Math.asin(Math.sqrt(h));
    }
    function timeAgo(iso) {
        if (!iso) return '—';
        const then = new Date(iso).getTime();
        if (Number.isNaN(then)) return '—';
        const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hours = Math.round(mins / 60);
        if (hours < 24) return `${hours}h ago`;
        return `${Math.round(hours / 24)}d ago`;
    }
    function clock12(iso) {
        const d = new Date(iso || '');
        if (Number.isNaN(d.getTime())) return { time: '—', ampm: '', date: '' };
        const h = d.getHours();
        return {
            time: `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`,
            ampm: h >= 12 ? 'PM' : 'AM',
            date: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
        };
    }
    const statusLabel = (status, partial) => (partial && status === 'unknown' ? 'Off in some parts' : status === 'on' ? 'Power on' : status === 'off' ? 'Power off' : 'Unconfirmed');
    function weatherIcon(condition) {
        const c = String(condition || '').toLowerCase();
        if (c.includes('storm') || c.includes('thunder')) return 'storm';
        if (c.includes('rain') || c.includes('shower') || c.includes('drizzle')) return 'rain';
        if (c.includes('cloud') || c.includes('overcast') || c.includes('fog') || c.includes('mist') || c.includes('haze')) return 'cloud';
        return 'sun';
    }

    // ---------------- derived ----------------
    function buildAreas() {
        const byName = new Map();
        state.locations.forEach((l) => { if (l?.name) byName.set(String(l.name).toLowerCase(), l); });
        const gazetteer = Array.from(byName.values());
        const city = myCity();
        const mineHit = city ? gazetteer.find((g) => g.name.toLowerCase() === city.toLowerCase()) : null;
        const myCoords = mineHit?.lat != null && mineHit?.lng != null ? { lat: mineHit.lat, lng: mineHit.lng } : null;
        const favs = favorites().map((f) => String(f).toLowerCase());
        const trk = tracked().map((t) => String(t).toLowerCase());
        const areas = gazetteer.map((g) => {
            const key = g.name.toLowerCase();
            const record = state.records[key];
            const status = record?.status ?? g.status ?? 'unknown';
            return {
                name: g.name,
                region: g.region,
                status: ['on', 'off'].includes(status) ? status : 'unknown',
                partial: !!(record ? record.partial : g.partial) && status === 'unknown',
                reportedAt: record?.reportedAt ?? g.reportedAt,
                reports: record?.reports ?? g.confirmations ?? 0,
                distanceKm: myCoords && g.lat != null && g.lng != null ? haversineKm(myCoords, { lat: g.lat, lng: g.lng }) : null,
                lat: g.lat,
                lng: g.lng,
                isMine: !!city && g.name.trim().toLowerCase() === city.toLowerCase(),
                isFav: favs.includes(key),
                isTracked: trk.includes(key),
            };
        });
        return { areas, myCoords };
    }

    function scoped(areas) {
        if (state.scope === 'all') return [...areas].sort((a, b) => a.name.localeCompare(b.name));
        let list;
        if (state.scope === 'favorites') list = areas.filter((a) => a.isFav);
        else {
            list = areas.filter((a) => a.distanceKm != null && a.distanceKm <= 60);
            if (list.length < 4) list = areas.filter((a) => a.distanceKm != null);
        }
        return list.sort((a, b) => {
            if (a.isMine !== b.isMine) return a.isMine ? -1 : 1;
            if (a.isFav !== b.isFav) return a.isFav ? -1 : 1;
            const ad = a.distanceKm ?? 1e9;
            const bd = b.distanceKm ?? 1e9;
            if (ad !== bd) return ad - bd;
            return a.name.localeCompare(b.name);
        });
    }

    // ---------------- templates ----------------
    function sparkline(events) {
        let h = '<span class="gm-spark">';
        for (let i = 6; i >= 0; i--) {
            const day = new Date();
            day.setDate(day.getDate() - i);
            const key = day.toDateString();
            const same = (events || []).filter((e) => e.reportedAt && new Date(e.reportedAt).toDateString() === key)
                .sort((a, b) => new Date(a.reportedAt) - new Date(b.reportedAt));
            const s = same[same.length - 1]?.status || '';
            h += `<i class="gm-spark__bar${s ? ` gm-spark__bar--${esc(s)}` : ''}"></i>`;
        }
        return h + '</span>';
    }

    function detailHtml(area, insight) {
        if (insight?.loading && !insight?.history) return '<div class="gm-card__detail"><span class="gm-spinner" aria-label="Loading"></span></div>';
        const weather = insight?.weather?.current;
        const risk = insight?.weather?.risk;
        const history = insight?.history || [];
        const visible = history.slice(0, HISTORY_PREVIEW_COUNT);
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const recent = history.filter((e) => { const t = e.reportedAt ? new Date(e.reportedAt).getTime() : NaN; return Number.isFinite(t) && t >= weekAgo; });
        const offs = recent.filter((e) => e.status === 'off').length;
        const riskColor = risk?.level === 'high' ? COLORS.off : risk?.level === 'medium' ? COLORS.unknown : COLORS.on;
        const stat = (label, value, color) => `<span class="gm-stat"><b${color ? ` style="color:${color}"` : ''}>${esc(value)}</b><small>${esc(label)}</small></span>`;

        return '<div class="gm-card__detail">' +
            `<div class="gm-weather"><div class="gm-weather__item"><span class="gm-weather__icon">${ic(weatherIcon(weather?.condition), 18)}</span><div><b>${weather?.temperatureC != null ? `${Math.round(weather.temperatureC)}°C` : '—'}</b>` +
            `<small>${esc(weather?.condition || (insight?.loading ? 'Loading…' : 'Weather unavailable'))}</small></div></div><i class="gm-weather__divider"></i>` +
            `<div class="gm-weather__item"><span class="gm-weather__icon">${ic('rain', 18)}</span><div><b>${weather?.rainChance != null ? `${esc(weather.rainChance)}%` : '—'}</b><small>Rain chance</small></div></div></div>` +
            `<div class="gm-detail__row"><span class="gm-detail__heading">LIGHT HISTORY</span><span class="gm-detail__spark"><small>Past 7 days</small>${sparkline(history)}</span></div>` +
            (risk?.gridRiskDescription ? `<p class="gm-detail__note"><span style="color:${riskColor}">${ic('shield', 13)}</span><span>${esc(risk.gridRiskDescription)}</span></p>` : '') +
            (recent.length ? `<div class="gm-stats">${stat('Reports (7d)', String(recent.length))}${stat('Outages (7d)', String(offs), offs > 0 ? COLORS.off : '')}${stat('Stability', `${Math.round(100 - (offs / Math.max(1, recent.length)) * 100)}%`, COLORS.on)}</div>` : '') +
            '<span class="gm-detail__heading">LATEST CHANGES</span>' +
            (visible.length === 0 ? '<p class="gm-detail__empty">No light history recorded here yet.</p>'
                : `<div class="gm-timeline">${visible.map(timelineRow).join('')}</div>`) +
            `<button type="button" class="gm-viewall" data-act="history" data-name="${esc(area.name)}">${ic('chart', 15)}<span>${history.length > HISTORY_PREVIEW_COUNT ? `View more (${history.length - HISTORY_PREVIEW_COUNT} more)` : 'View full history'}</span>${ic('right', 14)}</button>` +
            '</div>';
    }

    function timelineRow(event) {
        const color = event.status === 'partial' ? PARTIAL_COLOR : COLORS[event.status] || COLORS.unknown;
        const icon = event.status === 'on' ? 'flash' : event.status === 'off' ? 'flashOff' : event.status === 'partial' ? 'flash' : 'pulse';
        const text = event.status === 'on' ? 'Power came on' : event.status === 'off' ? 'Power went off' : event.status === 'partial' ? 'Power off in some parts' : 'Status update';
        const c = clock12(event.reportedAt);
        return `<div class="gm-timeline__row"><span class="gm-timeline__icon" style="color:${color};background:${color}1F">${ic(icon, 13, icon === 'flash')}</span>` +
            `<span class="gm-timeline__body"><b>${text}</b><small class="gm-timeline__source">${ic('person', 11)}Source: ${esc(String(event.source || '').trim() || 'A volunteer')}</small>` +
            `<small>Reason: ${esc(String(event.reason || '').trim() || 'Unknown')}</small></span>` +
            `<span class="gm-timeline__when"><b>${c.time}<em> ${c.ampm}</em></b><small>${esc(c.date)}</small></span></div>`;
    }

    function cardHtml(area) {
        const meta = area.partial && area.status === 'unknown' ? PARTIAL_META : STATUS_META[area.status] || STATUS_META.unknown;
        const insight = state.insights[area.name.toLowerCase()];
        const expanded = state.expandedRow === area.name;
        const distance = area.distanceKm != null ? `${area.distanceKm < 1 ? '<1' : area.distanceKm.toFixed(area.distanceKm < 10 ? 1 : 0)} km away` : null;
        const label = area.isFav ? labelFor(area.name) : '';
        const n = esc(area.name);
        return `<article class="gm-card${expanded ? ' is-expanded' : ''}" style="--tone:${meta.color}" data-area="${n}">` +
            `<div class="gm-card__body" data-act="toggle" data-name="${n}" role="button" tabindex="0" aria-expanded="${expanded}">` +
            `<div class="gm-card__top"><span class="gm-card__tile">${ic(meta.icon, 18, meta.icon === 'flash')}</span><div class="gm-card__id"><div class="gm-card__namerow"><span class="gm-card__name">${n}</span>` +
            (area.isMine ? `<span class="gm-badge"><span class="gm-badge__icon gm-badge__icon--blue">${ic('home', 9, true)}</span>Your area</span>` : '') +
            (label ? `<span class="gm-badge"><span class="gm-badge__icon gm-badge__icon--amber">${ic('star', 9, true)}</span>${esc(label)}</span>` : '') +
            `</div><span class="gm-card__meta">${esc([area.region ? `${String(area.region).replace(/\s*region$/i, '')} Region` : 'Ghana', distance].filter(Boolean).join(' · '))}</span></div>` +
            `<button type="button" class="gm-card__star${area.isFav ? ' is-on' : ''}" data-act="favorite" data-name="${n}" aria-label="${area.isFav ? 'Remove from favourites' : 'Add to favourites'}" aria-pressed="${area.isFav}">${ic('star', 19, area.isFav)}</button></div>` +
            `<div class="gm-card__status"><div class="gm-card__statustext"><span class="gm-card__statusline"><i></i><b>${meta.label}</b></span>` +
            `<small>${esc(area.reportedAt ? `${meta.since} ${timeAgo(area.reportedAt)}` : meta.empty)}${area.reports > 0 ? ` · ${area.reports} ${area.reports === 1 ? 'confirmation' : 'confirmations'}` : ''}</small></div>` +
            (insight?.history?.length ? `<span class="gm-card__spark">${sparkline(insight.history)}<small>7d</small></span>` : '') + '</div></div>' +
            `<div class="gm-card__actions"><button type="button" data-act="focus" data-name="${n}">${ic('map', 15)}Map</button><i></i>` +
            `<button type="button" data-act="share" data-name="${n}">${ic('share', 15)}Share</button><i></i>` +
            `<button type="button" data-act="toggle" data-name="${n}" class="${expanded ? 'is-on' : ''}">${expanded ? 'Hide details' : 'Details'}${ic(expanded ? 'up' : 'down', 14)}</button></div>` +
            (expanded ? detailHtml(area, insight) : '') + '</article>';
    }

    // ---------------- render ----------------
    function render() {
        if (!els) return;
        const { areas, myCoords } = buildAreas();
        state._areas = areas;
        const q = state.query.trim().toLowerCase();
        const city = myCity();
        els.sub.textContent = city ? `Live power status around ${city}` : 'Live power status across Ghana';

        // Suggestions
        if (q) {
            const hits = areas.filter((a) => a.name.toLowerCase().includes(q) || String(a.region || '').toLowerCase().includes(q))
                .sort((a, b) => {
                    const as = a.name.toLowerCase().startsWith(q) ? 0 : 1;
                    const bs = b.name.toLowerCase().startsWith(q) ? 0 : 1;
                    return as !== bs ? as - bs : (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9);
                }).slice(0, 12);
            state._suggestions = hits;
            els.suggest.hidden = false;
            els.suggest.innerHTML = hits.length === 0
                ? `<p class="gm-suggest__empty">No match yet — press search to look up “${esc(state.query.trim())}” directly.</p>`
                : hits.map((a) => `<button type="button" class="gm-suggest__row" data-act="pick" data-name="${esc(a.name)}"><i style="background:${COLORS[a.status]}"></i><span class="gm-suggest__body"><b>${esc(a.name)}</b>` +
                    `<small>${esc([a.region, a.distanceKm != null ? `${a.distanceKm.toFixed(0)} km away` : null, statusLabel(a.status, a.partial)].filter(Boolean).join(' · '))}</small></span>` +
                    `${a.isFav ? `<span class="gm-suggest__star">${ic('star', 13, true)}</span>` : ''}${ic('arrow', 14)}</button>`).join('');
        } else {
            state._suggestions = [];
            els.suggest.hidden = true;
            els.suggest.innerHTML = '';
        }
        els.clear.hidden = !state.query;
        els.error.textContent = state.error;
        els.error.hidden = !state.error;

        // Outage strip
        const outages = areas.filter((a) => a.status === 'off').sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9)).slice(0, 6);
        els.alert.hidden = !outages.length || !!q;
        if (outages.length) {
            els.alert.innerHTML = `<p class="gm-alert__head">${ic('warning', 13, true)}<span>${outages.length} ${outages.length === 1 ? 'area is' : 'areas are'} reporting an outage</span></p><div class="gm-alert__strip">` +
                outages.map((a) => `<button type="button" class="gm-alert__chip" data-act="pick" data-name="${esc(a.name)}"><i></i><b>${esc(a.name)}</b><small>${esc(timeAgo(a.reportedAt))}</small></button>`).join('') + '</div>';
        }

        // Search result
        const picked = state.picked ? areas.find((a) => a.name.toLowerCase() === state.picked.toLowerCase()) : null;
        els.picked.hidden = !picked;
        els.picked.innerHTML = picked
            ? `<div class="gm-picked__head"><span class="gm-picked__icon">${ic('search', 13)}</span><b>Search result</b><button type="button" data-act="unpick" aria-label="Clear search result">${ic('close', 18)}</button></div>${cardHtml(picked)}`
            : '';

        // Pills
        const counts = {
            favorites: areas.filter((a) => a.isFav).length,
            nearby: areas.filter((a) => a.distanceKm != null && a.distanceKm <= 60).length,
            all: areas.length,
        };
        els.scopes.innerHTML = SCOPES.map((s) => `<button type="button" class="gm-pill${state.scope === s.key ? ' is-active' : ''}" data-act="scope" data-scope="${s.key}" role="tab" aria-selected="${state.scope === s.key}">` +
            `${ic(s.icon, 13, s.key !== 'globe' && s.icon !== 'globe')}<span>${s.label}</span>${counts[s.key] > 0 ? `<em>${counts[s.key]}</em>` : ''}</button>`).join('');

        // List
        const list = scoped(areas);
        const visible = state.scope === 'all' ? list.slice(0, state.allShown) : state.listExpanded ? list : list.slice(0, COLLAPSED_ROW_COUNT);
        const subtitle = state.scope === 'favorites' ? 'Areas you pinned for quick access'
            : state.scope === 'nearby' ? (myCoords ? 'Sorted by distance from your area' : 'Set your city in Account to sort by distance')
                : 'Every registered town and city, A to Z';
        els.listHead.innerHTML = `<div class="gm-listhead__text"><b>${SCOPES.find((s) => s.key === state.scope).label}</b><small>${subtitle}</small></div>` +
            (state.scope !== 'all' && list.length > COLLAPSED_ROW_COUNT
                ? `<button type="button" class="gm-listhead__toggle" data-act="expand-list">${state.listExpanded ? 'Show less' : `All ${list.length}`}${ic(state.listExpanded ? 'up' : 'down', 13)}</button>` : '');
        if (!loadedOnce) {
            els.list.innerHTML = '<div class="gm-skeleton"></div><div class="gm-skeleton"></div><div class="gm-skeleton"></div>';
        } else if (visible.length === 0) {
            els.list.innerHTML = `<div class="gm-empty"><span class="gm-empty__icon">${ic('map', 22)}</span><b>Nothing here yet</b><p>` +
                (state.scope === 'nearby' && !myCoords ? 'Add your city in Account and we’ll work out which areas are closest to you.'
                    : 'Search for a town above, then tap the star to keep an eye on it here.') +
                `</p><button type="button" data-act="focus-search">${ic('search', 14)}Search areas</button></div>`;
        } else {
            els.list.innerHTML = visible.map(cardHtml).join('') +
                (state.scope === 'all' && list.length > visible.length
                    ? `<button type="button" class="gm-more" data-act="more">Show more (${list.length - visible.length} more)${ic('down', 14)}</button>` : '');
        }

        // Regions
        const byRegion = new Map();
        areas.forEach((a) => {
            const key = a.region || 'Unknown region';
            const entry = byRegion.get(key) || { region: key, off: 0, on: 0 };
            if (a.status === 'off') entry.off += 1;
            if (a.status === 'on') entry.on += 1;
            byRegion.set(key, entry);
        });
        const regions = Array.from(byRegion.values()).filter((r) => r.off + r.on > 0).sort((a, b) => b.off - a.off || b.on - a.on).slice(0, 5);
        els.regions.hidden = !regions.length;
        if (regions.length) {
            els.regions.innerHTML = `<div class="gm-panel__head"><span class="gm-panel__icon">${ic('stats', 14)}</span><div><b>Across the regions</b><small>Where reports are concentrated right now</small></div></div><div class="gm-regions">` +
                regions.map((r) => {
                    const offPct = (r.off / Math.max(1, r.on + r.off)) * 100;
                    return `<div class="gm-regions__row"><b>${esc(r.region)}</b><span class="gm-regions__track"><i style="width:${100 - offPct}%;background:${COLORS.on}"></i><i style="width:${offPct}%;background:${COLORS.off}"></i></span><small>${r.off} out</small></div>`;
                }).join('') +
                `</div><div class="gm-regions__legend"><span><i style="background:${COLORS.on}"></i>Powered</span><span><i style="background:${COLORS.off}"></i>Reported out</span></div>`;
        }

        // Sparklines for the first few cards, as on the phone.
        list.slice(0, 3).forEach((a) => { if (!state.insights[a.name.toLowerCase()]) void loadInsight(a.name); });
    }

    // ---------------- data ----------------
    const api = () => (typeof API_URL !== 'undefined' ? API_URL : '');
    async function getJson(path) {
        const res = await fetch(`${api()}${path}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
    }

    async function loadLocations() {
        try {
            const data = await getJson('/locations/map');
            const list = Array.isArray(data?.locations) ? data.locations : [];
            state.locations = list.map((l) => ({ ...l, name: l.name || l.locationKey })).filter((l) => l.name);
            state.locations.forEach((l) => {
                if (l.status && l.reportedAt) {
                    const key = String(l.name).toLowerCase();
                    state.records[key] = { ...state.records[key], status: l.status, partial: !!l.partial, reportedAt: l.reportedAt, reports: l.confirmations };
                }
            });
        } catch (_) { /* keep what is on screen */ }
        loadedOnce = true;
        render();
    }

    async function fetchOne(town) {
        const record = await getJson(`/lightstatus?location=${encodeURIComponent(town)}`);
        state.records[town.toLowerCase()] = { ...record, location: town };
        return record;
    }

    async function refreshWatched() {
        const set = new Set();
        const city = myCity();
        if (city) set.add(city);
        favorites().forEach((f) => set.add(f));
        tracked().forEach((t) => set.add(t));
        if (!set.size) return;
        await Promise.all(Array.from(set).map((town) => fetchOne(town).catch(() => {})));
        render();
    }

    async function loadInsight(town) {
        const key = town.toLowerCase();
        if (state.insights[key]) return;
        state.insights[key] = { loading: true };
        const [weather, history] = await Promise.all([
            getJson(`/weather?location=${encodeURIComponent(town)}`).catch(() => null),
            getJson(`/lightstatus/history?location=${encodeURIComponent(town)}&days=0&limit=${HISTORY_FETCH_LIMIT}&partial=1`).catch(() => []),
        ]);
        state.insights[key] = { weather, history: Array.isArray(history) ? history : [], loading: false };
        render();
    }

    function trackPlace(name) {
        writeJson(TRACKED_KEY, [...tracked().filter((t) => String(t).toLowerCase() !== name.toLowerCase()), name].slice(-MAX_TRACKED));
    }

    const areaByName = (name) => (state._areas || []).find((a) => a.name === name) || null;

    // ---------------- actions ----------------
    function flyTo(area, zoom) {
        const map = window.__locMap;
        if (!map || area?.lat == null || area?.lng == null) return;
        // The street map can be pointed at a place; the heat map cannot.
        const streetBtn = document.querySelector('#locMapStyleToggle [data-style="street"]');
        if (streetBtn && !streetBtn.classList.contains('is-active')) streetBtn.click();
        setTimeout(() => { try { map.resize(); map.flyTo({ center: [area.lng, area.lat], zoom, essential: true }); } catch (_) {} }, 120);
    }

    function pickLocation(area) {
        state.query = '';
        els.input.value = '';
        els.input.blur();
        state.expandedRow = area.name;
        state.picked = area.name;
        state.error = '';
        trackPlace(area.name);
        void loadInsight(area.name);
        fetchOne(area.name).then(render).catch(() => {});
        render();
        flyTo(area, 14);
        setTimeout(() => els.mapHost.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
    }

    function showOnMap(area) {
        trackPlace(area.name);
        fetchOne(area.name).then(render).catch(() => {});
        setFullscreen(true);
        flyTo(area, 13);
    }

    async function submitSearch() {
        const town = state.query.trim();
        if (!town) return;
        const match = (state._suggestions || [])[0];
        if (match) return pickLocation(match);
        state.error = `“${town}” isn’t on LightWatch yet. Check the spelling, or pick the nearest town from the list.`;
        render();
    }

    function toggleFavorite(name) {
        const list = favorites();
        const idx = list.findIndex((f) => String(f).toLowerCase() === name.toLowerCase());
        const nowFav = idx === -1;
        if (nowFav) list.push(name); else list.splice(idx, 1);
        writeJson(FAVORITES_KEY, list);
        // Same server sync the old list used (notifications follow favourites).
        Promise.resolve(window.setFavoriteLocationPreference?.(name, nowFav)).catch(() => {});
        window.lwToast?.(nowFav ? `${name} added to favourites` : `${name} removed from favourites`);
        render();
    }

    async function shareArea(area) {
        const meta = area.partial && area.status === 'unknown' ? PARTIAL_META : STATUS_META[area.status];
        const region = area.region ? `, ${String(area.region).replace(/\s*region$/i, '')} Region` : '';
        const when = area.reportedAt ? ` — ${meta.since.toLowerCase()} ${timeAgo(area.reportedAt)}` : '';
        const text = `${area.name}${region}: ${meta.label}${when}. Live power status on LightWatch.`;
        const url = location.origin && /^https?:/.test(location.origin) ? `${location.origin}/` : '';
        try {
            if (navigator.share) await navigator.share({ title: `Power status in ${area.name}`, text, ...(url ? { url } : {}) });
            else {
                await navigator.clipboard.writeText(url ? `${text} ${url}` : text);
                window.lwToast?.('Status copied — sharing is not available in this browser.', 3000);
            }
        } catch (_) { /* share dialog closed */ }
    }

    function toggleRow(name) {
        state.expandedRow = state.expandedRow === name ? null : name;
        if (state.expandedRow) void loadInsight(name);
        render();
    }

    // Full history sheet
    let sheet = null;
    function openHistory(name) {
        const area = areaByName(name);
        const history = state.insights[name.toLowerCase()]?.history || [];
        if (!sheet) {
            sheet = document.createElement('div');
            sheet.className = 'gm-sheet';
            sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeHistory(); });
            document.body.appendChild(sheet);
        }
        sheet.innerHTML = '<div class="gm-sheet__backdrop" data-close></div><div class="gm-sheet__panel" role="dialog" aria-modal="true" aria-label="Light history">' +
            `<div class="gm-sheet__head"><div><b>Light history</b><small>${esc([name, area?.region ? `${String(area.region).replace(/\s*region$/i, '')} Region` : ''].filter(Boolean).join(' · '))}</small></div>` +
            `<button type="button" data-close aria-label="Close">${ic('close', 20)}</button></div><div class="gm-sheet__scroll">` +
            (history.length ? `<div class="gm-timeline">${history.map(timelineRow).join('')}</div>` : '<p class="gm-detail__empty">No light history recorded here yet.</p>') +
            '</div></div>';
        sheet.hidden = false;
        document.documentElement.classList.add('gm-sheet-open');
        requestAnimationFrame(() => sheet.classList.add('is-open'));
    }
    function closeHistory() {
        if (!sheet || sheet.hidden) return;
        sheet.classList.remove('is-open');
        document.documentElement.classList.remove('gm-sheet-open');
        setTimeout(() => { sheet.hidden = true; }, 220);
    }

    // Map controls
    function setFullscreen(on) {
        els.mapHost.classList.toggle('loc-map--fullscreen', on);
        document.documentElement.classList.toggle('gm-map-fullscreen', on);
        els.fsBtn.innerHTML = ic(on ? 'contract' : 'expand', 16);
        els.fsBtn.setAttribute('aria-label', on ? 'Exit full screen map' : 'Full screen map');
        els.fsClose.hidden = !on;
        setTimeout(() => { try { window.__locMap?.resize(); } catch (_) {} window.dispatchEvent(new Event('resize')); }, 80);
    }
    function paintLegend() {
        els.legend.hidden = !state.showLegend;
        els.legendBtn.innerHTML = ic(state.showLegend ? 'close' : 'info', 16);
    }

    function onClick(e) {
        const t = e.target.closest('[data-act]');
        if (!t) return;
        const act = t.dataset.act;
        const name = t.dataset.name;
        const area = name ? areaByName(name) : null;
        if (act === 'toggle') toggleRow(name);
        else if (act === 'favorite') { e.stopPropagation(); toggleFavorite(name); }
        else if (act === 'focus' && area) showOnMap(area);
        else if (act === 'share' && area) void shareArea(area);
        else if (act === 'history') openHistory(name);
        else if (act === 'pick' && area) pickLocation(area);
        else if (act === 'unpick') {
            state.picked = null;
            render();
            const mine = (state._areas || []).find((a) => a.isMine);
            if (mine) flyTo(mine, 12);
        } else if (act === 'scope') { state.scope = t.dataset.scope; state.listExpanded = false; state.allShown = ALL_PAGE; render(); }
        else if (act === 'expand-list') { state.listExpanded = !state.listExpanded; render(); }
        else if (act === 'more') { state.allShown += ALL_PAGE; render(); }
        else if (act === 'focus-search') els.input.focus();
        else if (act === 'my-area') { const mine = (state._areas || []).find((a) => a.isMine); if (mine) flyTo(mine, 13); else window.lwToast?.('Set your area in Account to jump to it.'); }
        else if (act === 'legend') { state.showLegend = !state.showLegend; paintLegend(); }
        else if (act === 'fullscreen') setFullscreen(!els.mapHost.classList.contains('loc-map--fullscreen'));
    }

    // ---------------- mount ----------------
    function mount() {
        if (els) return els;
        const page = document.getElementById('locationRealContent');
        const mapHost = document.getElementById('locMap');
        if (!page || !mapHost) return null;
        page.classList.add('gm-page');

        const title = page.querySelector('.loc-header__title');
        const sub = page.querySelector('.loc-header__sub');
        if (title) title.textContent = 'Grid map';

        const make = (cls, html = '') => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; return el; };
        const search = make('gm-search',
            `<div class="gm-search__bar">${ic('search', 17)}<input type="search" id="gmSearchInput" placeholder="Search any city, town or region…" autocomplete="off" enterkeyhint="search" aria-label="Search any city, town or region">` +
            `<button type="button" class="gm-search__clear" data-clear hidden aria-label="Clear search">${ic('close', 15)}</button></div>` +
            '<div class="gm-suggest" hidden></div><p class="gm-search__error" hidden role="alert"></p>');
        const alert = make('gm-alert');
        alert.hidden = true;
        mapHost.parentNode.insertBefore(search, mapHost);
        mapHost.parentNode.insertBefore(alert, mapHost);

        const picked = make('gm-picked');
        picked.hidden = true;
        const scopes = make('gm-pills');
        scopes.setAttribute('role', 'tablist');
        const listHead = make('gm-listhead');
        const list = make('gm-list');
        const regions = make('gm-panel');
        regions.hidden = true;
        const tip = make('gm-tip', `<span class="gm-tip__icon">${ic('bulb', 15)}</span><div><b>The map is only as good as the reports</b><p>An area turns grey after a few hours without a fresh report. If your light state has changed, confirm it from the Report tab — it re-colours your area for everyone.</p></div>`);
        let after = mapHost;
        [picked, scopes, listHead, list, regions, tip].forEach((el) => { after.insertAdjacentElement('afterend', el); after = el; });

        // Map overlay controls
        const controls = make('gm-mapctl',
            `<button type="button" data-act="my-area" aria-label="Go to my area">${ic('navigate', 16, true)}</button>` +
            `<button type="button" data-act="legend" aria-label="What the dots mean">${ic('info', 16)}</button>` +
            `<button type="button" data-act="fullscreen" aria-label="Full screen map">${ic('expand', 16)}</button>`);
        const legend = make('gm-legend',
            `<div class="gm-legend__head"><b>What the dots mean</b><button type="button" data-act="legend" aria-label="Close">${ic('close', 14)}</button></div>` +
            `<p><i style="background:${COLORS.on}"></i>Power confirmed on</p><p><i style="background:${COLORS.off}"></i>Outage reported</p><p><i style="background:${COLORS.unknown}"></i>No recent report</p>` +
            '<small>Bigger, brighter dots mean more neighbours have confirmed the same status.</small>');
        legend.hidden = true;
        const fsClose = document.createElement('button');
        fsClose.type = 'button';
        fsClose.className = 'gm-fsclose';
        fsClose.dataset.act = 'fullscreen';
        fsClose.hidden = true;
        fsClose.innerHTML = `${ic('close', 16)}Close`;
        mapHost.append(controls, legend, fsClose);

        els = {
            page, mapHost, sub, search, alert, picked, scopes, listHead, list, regions,
            input: search.querySelector('input'), clear: search.querySelector('[data-clear]'),
            suggest: search.querySelector('.gm-suggest'), error: search.querySelector('.gm-search__error'),
            legend, legendBtn: controls.querySelector('[data-act="legend"]'), fsBtn: controls.querySelector('[data-act="fullscreen"]'), fsClose,
        };

        page.addEventListener('click', onClick);
        page.addEventListener('keydown', (e) => {
            if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.gm-card__body')) { e.preventDefault(); toggleRow(e.target.dataset.name); }
        });
        els.input.addEventListener('input', () => { state.query = els.input.value; state.error = ''; render(); });
        els.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); void submitSearch(); } });
        els.clear.addEventListener('click', () => { state.query = ''; els.input.value = ''; state.error = ''; render(); els.input.focus(); });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (sheet && !sheet.hidden) closeHistory();
            else if (els.mapHost.classList.contains('loc-map--fullscreen')) setFullscreen(false);
        });
        render();
        return els;
    }

    const onScreen = () => { const view = document.getElementById('view-location'); return !!view && !view.hidden && document.visibilityState === 'visible'; };

    async function tick() {
        if (!mount() || !onScreen()) return;
        await loadLocations();
        await refreshWatched();
    }

    function sync() {
        if (!mount()) return;
        if (onScreen()) {
            void tick();
            if (!pollTimer) pollTimer = setInterval(tick, POLL_MS);
        } else {
            clearInterval(pollTimer);
            pollTimer = null;
            if (els.mapHost.classList.contains('loc-map--fullscreen')) setFullscreen(false);
            closeHistory();
        }
    }

    function start() {
        if (!mount()) return;
        const view = document.getElementById('view-location');
        new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ['hidden'] });
        document.addEventListener('visibilitychange', sync);
        window.addEventListener('lw:lightstatus-changed', () => { if (onScreen()) setTimeout(tick, 1200); });
        window.addEventListener('lw:user-updated', render);
        setInterval(() => { if (onScreen()) render(); }, 60000); // keep "5m ago" honest
        sync();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
