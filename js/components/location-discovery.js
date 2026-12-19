// ============================================================
//  COMPONENTS/LOCATION-DISCOVERY.JS
//  "Where do you live?" — the same three-step flow as the mobile app
//  (src/components/location/LocationDiscovery.tsx):
//
//    find    use my current location, or choose a region and search for
//            a town / community (markets, streets and landmarks too)
//    card    the district the place is in, then exactly which area:
//            the place itself, one of its neighbourhoods, or "my area is
//            not listed"; nearby communities to switch to
//    review  region / district / community before confirming
//
//  Usage:
//    LWLocationDiscovery.open({
//      title, subtitle, confirmLabel, currentLabel,
//      appearance: 'dark' | 'theme',     // auth screens are always dark
//      purpose: 'home' | 'watch',
//      onConfirm: async (confirmation) => {},   // throw to keep it open
//      onCancel: () => {},
//    })
//  `confirmation` = { placeId, place, source: 'gps'|'search', detected?,
//                     unlistedAreaName? } — pass it to
//  LWGeo.confirmationBody() for /signup or PUT /me/location.
//
//  Not ported yet from mobile: "Add a missing location" and "Move this
//  place's pin" (both need the map pin picker).
// ============================================================

(function () {
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const formatMetres = (m) => (m === null || m === undefined ? '?' : m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`);

    const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
    const ICON = {
        close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
        back: svg('<path d="M15 5l-7 7 7 7"/>'),
        forward: svg('<path d="M9 5l7 7-7 7"/>'),
        navigate: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5 3.8 10.4c-.8.3-.7 1.4.1 1.6l6.300 1.800 1.800 6.300c.2.8 1.300.9 1.600.1L20.500 3.500Z"/></svg>',
        home: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8Z"/>'),
        pin: svg('<path d="M12 21s7-6.4 7-11.500A7 7 0 0 0 5 9.500C5 14.600 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.400"/>'),
        pinSolid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 22s7.500-6.700 7.500-12.200A7.500 7.500 0 0 0 4.500 9.800C4.500 15.300 12 22 12 22Zm0-9.300a2.900 2.900 0 1 1 0-5.800 2.900 2.900 0 0 1 0 5.800Z"/></svg>',
        map: svg('<path d="M9 4 3 6.500v13L9 17l6 2.500 6-2.500v-13L15 6.500 9 4Z"/><path d="M9 4v13M15 6.500v13"/>'),
        search: svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'),
        chevDown: svg('<path d="M6 9l6 6 6-6"/>'),
        chevUp: svg('<path d="M6 15l6-6 6 6"/>'),
        earth: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.700 2.600 2.700 15.400 0 18M12 3c-2.700 2.600-2.700 15.400 0 18"/>'),
        business: svg('<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M14 10h5a1 1 0 0 1 1 1v10M3 21h18M8 8h2M8 12h2M8 16h2"/>'),
        pencil: svg('<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19l-4 1Z"/>'),
        info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.500"/>'),
        alert: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.500v.500"/>'),
        clear: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Zm3.900 12.300-1.100 1.100-2.800-2.800-2.800 2.800-1.100-1.100 2.800-2.800-2.800-2.800 1.100-1.100 2.800 2.800 2.800-2.800 1.100 1.100-2.800 2.800 2.800 2.800Z"/></svg>',
        store: svg('<path d="M4 9l1.500-5h13L20 9M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M4 9h16M9 20v-6h6v6"/>'),
        sign: svg('<path d="M12 3v18M5 6h11l3 3-3 3H5V6Z"/>'),
        school: svg('<path d="M3 9l9-5 9 5-9 5-9-5Z"/><path d="M7 11.500V16c1.500 1.500 8.500 1.500 10 0v-4.500"/>'),
        flag: svg('<path d="M5 21V4M5 5h11l-2 3.500 2 3.500H5"/>'),
        radioOff: svg('<circle cx="12" cy="12" r="8.500"/>'),
        radioOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="1.800"/><circle cx="12" cy="12" r="4.600" fill="currentColor"/></svg>',
    };

    let active = null; // one sheet at a time

    function open(options = {}) {
        if (active) active.destroy();

        const opts = {
            title: 'Where do you live?',
            subtitle: '',
            confirmLabel: 'Confirm location',
            currentLabel: '',
            appearance: 'theme',
            purpose: 'home',
            onConfirm: async () => {},
            onCancel: () => {},
            ...options,
        };
        const watching = opts.purpose === 'watch';
        const Geo = window.LWGeo;

        const state = {
            step: 'find',
            query: '', results: [], searching: false, searchError: '',
            locating: false, notice: null,
            gps: null, located: null,
            centre: null, loadingCentre: false,
            chosen: null, unlisted: false, unlistedName: '',
            source: 'search',
            saving: false, saveError: '',
            regions: [], regionsError: '', region: null, regionPickerOpen: false,
            landmarks: [], landmarksLoading: false, viaLandmark: null,
        };
        let searchSeq = 0;
        let landmarkSeq = 0;
        let searchTimer = null;
        let landmarkTimer = null;
        let searchAbort = null;
        let landmarkAbort = null;
        let destroyed = false;

        const root = document.createElement('div');
        root.className = `lw-locd lw-locd--${opts.appearance === 'dark' ? 'dark' : 'theme'}`;
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', opts.title);
        root.innerHTML =
            '<div class="lw-locd__panel">' +
            '  <div class="lw-locd__header"></div>' +
            '  <div class="lw-locd__body"></div>' +
            '  <div class="lw-locd__footer" hidden></div>' +
            '</div>';
        document.body.appendChild(root);
        document.documentElement.classList.add('lw-locd-open');
        const headerEl = root.querySelector('.lw-locd__header');
        const bodyEl = root.querySelector('.lw-locd__body');
        const footerEl = root.querySelector('.lw-locd__footer');
        requestAnimationFrame(() => root.classList.add('is-open'));

        function destroy() {
            if (destroyed) return;
            destroyed = true;
            clearTimeout(searchTimer);
            clearTimeout(landmarkTimer);
            searchAbort?.abort();
            landmarkAbort?.abort();
            document.removeEventListener('keydown', onKey, true);
            root.classList.remove('is-open');
            document.documentElement.classList.remove('lw-locd-open');
            setTimeout(() => root.remove(), 320);
            if (active === handle) active = null;
        }
        function cancel() {
            destroy();
            try { opts.onCancel(); } catch {}
        }
        function onKey(e) {
            if (e.key === 'Escape') { e.stopPropagation(); back(); }
        }
        document.addEventListener('keydown', onKey, true);

        // ---------- rendering ----------
        const noticeHtml = (n, actionId) => {
            if (!n) return '';
            return `<div class="lw-locd__notice lw-locd__notice--${n.tone}">${n.tone === 'info' ? ICON.info : ICON.alert}<div><p>${esc(n.text)}</p>` +
                (n.action ? `<button type="button" class="lw-locd__notice-action" data-act="${actionId}">${esc(n.action.label)}</button>` : '') + `</div></div>`;
        };
        const placeRow = (p, how, showDistance) =>
            `<button type="button" class="lw-locd__row" data-place="${esc(p.id)}" data-how="${how}" aria-label="${esc(p.label)}">` +
            `<span class="lw-locd__row-icon">${p.level === 'neighbourhood' ? ICON.pin : ICON.home}</span>` +
            `<span class="lw-locd__row-main"><span class="lw-locd__row-title">${esc(p.name)} <small>${esc(p.kindLabel)}</small></span>` +
            `<span class="lw-locd__row-context">${esc(p.context)}</span></span>` +
            (showDistance && p.distanceKm !== undefined ? `<small class="lw-locd__row-side">${esc(p.distanceKm)} km</small>`
                : p.sharesName ? '<span class="lw-locd__dup">Same name</span>' : '') +
            `</button>`;
        const landmarkIcon = (k) => (k === 'Market' || k === 'Shop' || k === 'Mall' ? ICON.store
            : k === 'Road' || k === 'Street' ? ICON.sign
                : k === 'School' || k === 'College' || k === 'University' ? ICON.school : ICON.flag);
        const choiceRow = (id, selected, title, subtitle, icon) =>
            `<button type="button" class="lw-locd__choice${selected ? ' is-selected' : ''}" role="radio" aria-checked="${selected}" data-choice="${esc(id)}">` +
            `<span class="lw-locd__choice-mark">${selected ? ICON.radioOn : icon || ICON.radioOff}</span>` +
            `<span class="lw-locd__choice-main"><span class="lw-locd__choice-title">${esc(title)}</span>` +
            (subtitle ? `<span class="lw-locd__choice-sub">${esc(subtitle)}</span>` : '') + `</span></button>`;
        const reviewLine = (icon, label, value, cls = '') =>
            `<div class="lw-locd__review-line">${icon}<span class="lw-locd__review-label">${esc(label)}</span><span class="lw-locd__review-value ${cls}">${esc(value)}</span></div>`;

        function extraLandmarks() {
            const names = new Set(state.results.map((r) => r.name.toLowerCase()));
            return state.landmarks.filter((l) => !names.has(l.name.toLowerCase()));
        }

        function renderHeader() {
            const i = state.step === 'find' ? 0 : state.step === 'card' ? 1 : 2;
            headerEl.innerHTML =
                `<button type="button" class="lw-locd__header-btn" data-act="back" aria-label="${state.step === 'find' ? 'Cancel' : 'Back'}">${state.step === 'find' ? ICON.close : ICON.back}</button>` +
                `<div class="lw-locd__header-main"><h2>${esc(state.step === 'review' ? (watching ? 'Review this place' : 'Review your location') : opts.title)}</h2>` +
                `<div class="lw-locd__dots">${[0, 1, 2].map((n) => `<span class="${n === i ? 'is-current' : ''}${n <= i ? ' is-done' : ''}"></span>`).join('')}</div></div>` +
                (state.step !== 'find' ? '<button type="button" class="lw-locd__header-btn lw-locd__cancel" data-act="cancel">Cancel</button>' : '<span class="lw-locd__header-btn"></span>');
        }

        function findHtml() {
            const q = state.query.trim();
            const extras = extraLandmarks();
            const located = state.located;
            let h = '';
            if (opts.subtitle) h += `<p class="lw-locd__lead">${esc(opts.subtitle)}</p>`;
            if (opts.currentLabel) h += `<div class="lw-locd__current">${ICON.home}<span>Current: <strong>${esc(opts.currentLabel)}</strong></span></div>`;

            h += `<button type="button" class="lw-locd__gps" data-act="gps" ${state.locating ? 'disabled' : ''}>` +
                `<span class="lw-locd__gps-icon">${state.locating ? '<span class="lw-locd__spinner"></span>' : ICON.navigate}</span>` +
                `<span class="lw-locd__gps-main"><strong>${state.locating ? 'Finding your location…' : 'Use my current location'}</strong>` +
                `<small>We'll show your district and the communities around you to choose from.</small></span>${ICON.forward}</button>`;

            h += noticeHtml(state.notice, 'notice');

            if (located && !located.suggested && located.nearby.length > 0) {
                h += `<div class="lw-locd__group"><p class="lw-locd__section">Near you in ${esc(located.district.name)}</p>` +
                    located.nearby.map((p) => placeRow(p, 'gps', true)).join('') + `</div>`;
            }

            h += '<div class="lw-locd__or"><span></span><em>or search</em><span></span></div>';

            h += '<p class="lw-locd__field-label">1. Your region</p>' +
                `<button type="button" class="lw-locd__box${state.regionPickerOpen ? ' is-active' : ''}" data-act="region-toggle" aria-expanded="${state.regionPickerOpen}">` +
                `<span class="lw-locd__box-icon${state.region ? ' is-accent' : ''}">${ICON.map}</span>` +
                `<span class="lw-locd__box-text${state.region ? '' : ' is-placeholder'}">${esc(state.region ? state.region.name : 'Choose your region')}</span>` +
                `${state.regionPickerOpen ? ICON.chevUp : ICON.chevDown}</button>`;
            if (state.regionPickerOpen) {
                h += '<div class="lw-locd__regions">' +
                    (state.regions.length === 0 && !state.regionsError ? '<span class="lw-locd__spinner"></span>' : '') +
                    state.regions.map((r) => `<button type="button" class="lw-locd__region${state.region?.id === r.id ? ' is-selected' : ''}" data-region="${esc(r.id)}">${esc(r.name)}</button>`).join('') +
                    '</div>';
            }
            if (state.regionsError) h += noticeHtml({ tone: 'error', text: state.regionsError, action: { label: 'Try again' } }, 'regions-retry');

            h += `<p class="lw-locd__field-label lw-locd__field-label--second${state.region ? '' : ' is-disabled'}">2. Your town or community</p>` +
                `<label class="lw-locd__box lw-locd__box--input${state.region ? '' : ' is-disabled'}"><span class="lw-locd__box-icon">${ICON.search}</span>` +
                `<input type="text" class="lw-locd__input" id="lwLocdSearch" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" ` +
                `aria-label="Search for your town or community" placeholder="${esc(state.region ? `Search in ${state.region.name}` : 'Choose a region first')}" value="${esc(state.query)}" ${state.region ? '' : 'disabled'}>` +
                `<span class="lw-locd__box-trail" id="lwLocdTrail"></span></label>`;

            h += '<div id="lwLocdResults"></div>';
            return h;
        }

        // Only this part re-renders while typing, so the input keeps focus.
        function resultsHtml() {
            const q = state.query.trim();
            const extras = extraLandmarks();
            let h = '';
            if (state.searchError) h += noticeHtml({ tone: 'error', text: state.searchError }, '');
            if (state.loadingCentre) h += '<div class="lw-locd__loading"><span class="lw-locd__spinner"></span></div>';
            if (q.length >= 2 && !state.searching && !state.landmarksLoading && !state.searchError && state.results.length === 0 && extras.length === 0) {
                h += `<div class="lw-locd__empty">${ICON.map}<strong>No place called “${esc(q)}” in ${esc(state.region?.name ?? 'this region')} yet</strong>` +
                    '<span>Check the spelling and the region. If your area is part of a bigger town, search for that town, then choose “My area is not listed”.</span></div>';
            }
            if (state.results.length > 0) {
                h += '<div class="lw-locd__group">' + (extras.length > 0 ? '<p class="lw-locd__section">Towns and communities</p>' : '') +
                    state.results.map((p) => placeRow(p, 'search', false)).join('') + '</div>';
            }
            if (extras.length > 0) {
                h += '<div class="lw-locd__group"><p class="lw-locd__section">Markets, streets and landmarks</p>' +
                    extras.map((l) =>
                        `<button type="button" class="lw-locd__row" data-landmark="${esc(l.key)}" aria-label="${esc(`${l.name}, ${l.context}`)}">` +
                        `<span class="lw-locd__row-icon">${landmarkIcon(l.kindLabel)}</span><span class="lw-locd__row-main">` +
                        `<span class="lw-locd__row-title">${esc(l.name)} <small>${esc(l.kindLabel)}</small></span>` +
                        (l.context ? `<span class="lw-locd__row-context">${esc(l.context)}</span>` : '') + `</span></button>`).join('') + '</div>';
            }
            if (state.landmarksLoading && state.results.length > 0 && extras.length === 0) {
                h += '<p class="lw-locd__hint">Looking for markets, streets and landmarks…</p>';
            }
            if (q.length < 2 && !state.located) {
                h += '<p class="lw-locd__hint">Tip: many communities share a name. Each suggestion shows its town, district and region so you can pick the right one.</p>';
            }
            return h;
        }

        function renderResults() {
            const box = bodyEl.querySelector('#lwLocdResults');
            if (box) box.innerHTML = resultsHtml();
            const trail = bodyEl.querySelector('#lwLocdTrail');
            if (trail) {
                trail.innerHTML = state.searching ? '<span class="lw-locd__spinner lw-locd__spinner--small"></span>'
                    : state.query ? `<button type="button" class="lw-locd__clear" data-act="clear" aria-label="Clear search">${ICON.clear}</button>` : '';
            }
        }

        function cardHtml() {
            const c = state.centre;
            const located = state.located;
            let h = '';
            if (state.source === 'gps' && located && located.warnings.length > 0) {
                const w = located.warnings;
                h += noticeHtml({
                    tone: 'warn',
                    text: w.includes('gps_inaccurate')
                        ? `Your GPS position is rough (±${formatMetres(located.accuracyM)}). Check the district and pick your community below.`
                        : w.includes('no_close_place')
                            ? "This is the closest community we know to your position. If it isn't yours, pick another below or search."
                            : w.includes('near_boundary')
                                ? "You're close to a district boundary. Check the district carefully."
                                : `Your GPS position is approximate (±${formatMetres(located.accuracyM)}). Please check it.`,
                }, '');
            }
            if (state.viaLandmark) {
                h += noticeHtml({ tone: 'info', text: `${state.viaLandmark.name} is in or near ${c.name}. We've filled it in as your area. Change it below if you need to.` }, '');
            }

            h += '<div class="lw-locd__card"><div class="lw-locd__card-top">' +
                `<span class="lw-locd__region-chip">${ICON.earth}${esc(c.region ? `${c.region.name} Region` : 'Ghana')}</span>` +
                (c.sharesName ? '<span class="lw-locd__dup">Name used elsewhere too</span>' : '') + '</div>' +
                '<p class="lw-locd__district-label">DISTRICT</p>' +
                `<p class="lw-locd__district-name">${esc(c.district?.name || 'Unknown district')}</p><hr>` +
                `<div class="lw-locd__card-place"><span class="lw-locd__pin">${ICON.pinSolid}</span><div><strong>${esc(c.name)}</strong>` +
                `<small>${esc(c.kindLabel)}${c.parent ? ` · part of ${esc(c.parent.name)}` : ''}</small></div></div></div>`;

            h += `<p class="lw-locd__section">${watching ? 'Which area exactly?' : 'Where exactly do you live?'}</p><div role="radiogroup">`;
            const selfSelected = !!state.chosen && state.chosen.id === c.id && !state.unlisted;
            const selfTitle = c.level === 'neighbourhood' || !c.neighbourhoods.length
                ? (watching ? `Yes, ${c.name}` : `Yes, I live in ${c.name}`) : `${c.name} (no smaller area)`;
            h += choiceRow('self', selfSelected, selfTitle, c.context);
            h += c.neighbourhoods.map((n) => choiceRow(`n:${n.id}`, state.chosen?.id === n.id && !state.unlisted, n.name,
                `${n.kindLabel} in ${c.name}${n.district && c.district && n.district.id !== c.district.id ? ` · ${n.district.name}` : ''}`)).join('');
            h += choiceRow('unlisted', state.unlisted, 'My area is not listed', `Use ${c.name} and tell us your area's name`, ICON.pencil);
            h += '</div>';
            if (state.unlisted) {
                h += `<label class="lw-locd__box lw-locd__box--input lw-locd__box--unlisted"><span class="lw-locd__box-icon">${ICON.pencil}</span>` +
                    `<input type="text" class="lw-locd__input" id="lwLocdUnlisted" maxlength="60" autocapitalize="words" autocomplete="off" placeholder="Your area's name (optional)" value="${esc(state.unlistedName)}"></label>`;
            }

            if (c.nearby.length > 0) {
                h += '<p class="lw-locd__section lw-locd__section--spaced">Nearby towns and communities</p>' +
                    '<p class="lw-locd__section-help">Not quite right? Tap the community you live in.</p><div class="lw-locd__chips">' +
                    c.nearby.map((p) => `<button type="button" class="lw-locd__chip" data-nearby="${esc(p.id)}" aria-label="${esc(p.label)}"><strong>${esc(p.name)}</strong>` +
                        `<small>${esc(p.distanceKm !== undefined ? `${p.distanceKm} km` : p.kindLabel)}${p.otherDistrict && p.district ? ` · ${esc(p.district.name)}` : ''}</small></button>`).join('') +
                    '</div>';
            }
            return h;
        }

        function reviewHtml() {
            const c = state.chosen;
            let h = `<p class="lw-locd__lead">${watching
                ? "Please check this is the place you want to watch. You'll see its electricity status and get its outage alerts."
                : "Please check this is where you live. LightWatch uses it for your area's electricity status, alerts, news and the reports you send."}</p>`;
            h += '<div class="lw-locd__review">' +
                reviewLine(ICON.earth, 'Region', c.region ? `${c.region.name} Region` : '—') +
                reviewLine(ICON.business, 'District', c.district?.name || '—', 'is-strong') +
                reviewLine(ICON.home, c.level === 'neighbourhood' ? 'Town / community' : 'Community', c.level === 'neighbourhood' ? (c.parent?.name || c.name) : c.name) +
                (c.level === 'neighbourhood' ? reviewLine(ICON.pin, 'Neighbourhood', c.name) : '') +
                (state.unlisted ? reviewLine(ICON.pencil, 'Your area', state.unlistedName.trim() || 'Not listed', 'is-muted') : '') +
                '</div>';
            if (!watching) h += "<p class=\"lw-locd__hint\">Reports you've already sent stay with the place they were sent from.</p>";
            h += noticeHtml(state.saveError ? { tone: 'error', text: state.saveError } : null, '');
            return h;
        }

        function renderFooter() {
            if (state.step === 'card') {
                footerEl.hidden = false;
                footerEl.innerHTML = `<button type="button" class="lw-locd__primary" data-act="continue" ${state.chosen ? '' : 'disabled'}>` +
                    `${state.chosen ? 'Continue' : watching ? 'Choose the area' : 'Choose where you live'}</button>`;
            } else if (state.step === 'review') {
                footerEl.hidden = false;
                footerEl.innerHTML = `<button type="button" class="lw-locd__primary" data-act="confirm" ${state.saving ? 'disabled' : ''}>` +
                    `${state.saving ? '<span class="lw-locd__spinner lw-locd__spinner--dark"></span>' : esc(opts.confirmLabel)}</button>` +
                    `<button type="button" class="lw-locd__secondary" data-act="back" ${state.saving ? 'disabled' : ''}>Change selection</button>`;
            } else {
                footerEl.hidden = true;
                footerEl.innerHTML = '';
            }
        }

        function render({ animate = false, keepScroll = false } = {}) {
            if (destroyed) return;
            const top = bodyEl.scrollTop;
            renderHeader();
            bodyEl.innerHTML = `<div class="lw-locd__step${animate ? ' is-entering' : ''}">` +
                (state.step === 'find' ? findHtml() : state.step === 'card' && state.centre ? cardHtml() : state.step === 'review' && state.chosen ? reviewHtml() : '') + '</div>';
            renderFooter();
            if (state.step === 'find') renderResults();
            bodyEl.scrollTop = keepScroll ? top : 0;
            if (animate) requestAnimationFrame(() => bodyEl.querySelector('.lw-locd__step')?.classList.remove('is-entering'));
        }

        function go(next) {
            state.step = next;
            render({ animate: true });
        }

        function back() {
            if (state.saving) return;
            if (state.step === 'review') go('card');
            else if (state.step === 'card') go('find');
            else cancel();
        }

        // ---------- data ----------
        async function loadRegions() {
            state.regionsError = '';
            try {
                const out = await Geo.regions();
                state.regions = out.regions || [];
            } catch (err) {
                state.regionsError = err.message;
            }
            if (state.step === 'find') render({ keepScroll: true });
        }

        function scheduleSearch() {
            const q = state.query.trim();
            clearTimeout(searchTimer);
            clearTimeout(landmarkTimer);
            searchAbort?.abort();
            landmarkAbort?.abort();

            if (!state.region || q.length < 2) {
                state.results = []; state.searching = false; state.searchError = '';
            } else {
                const seq = ++searchSeq;
                state.searching = true;
                searchTimer = setTimeout(async () => {
                    const ctrl = new AbortController();
                    searchAbort = ctrl;
                    try {
                        const out = await Geo.search(q, { regionId: state.region.id, ...(state.gps ? { lat: state.gps.lat, lng: state.gps.lng } : {}), signal: ctrl.signal });
                        if (seq !== searchSeq) return;
                        state.results = out.results || [];
                        state.searchError = '';
                    } catch (err) {
                        if (seq !== searchSeq || err.code === 'CANCELLED') return;
                        state.searchError = err.message;
                    } finally {
                        if (seq === searchSeq) { state.searching = false; renderResults(); }
                    }
                }, 220);
            }

            if (!state.region || q.length < 3) {
                state.landmarks = []; state.landmarksLoading = false;
            } else {
                const seq = ++landmarkSeq;
                state.landmarksLoading = true;
                const ctrl = new AbortController();
                landmarkAbort = ctrl;
                landmarkTimer = setTimeout(async () => {
                    try {
                        const out = await Geo.searchLandmarks(q, state.region.name, ctrl.signal);
                        if (seq === landmarkSeq) state.landmarks = out;
                    } catch {
                        if (seq === landmarkSeq) state.landmarks = [];
                    } finally {
                        if (seq === landmarkSeq) { state.landmarksLoading = false; renderResults(); }
                    }
                }, 650);
            }
            renderResults();
        }

        async function openPlace(place, how, { keepStep = false } = {}) {
            state.loadingCentre = true;
            state.saveError = '';
            if (state.step === 'find') renderResults();
            try {
                const detail = await Geo.place(place.id);
                state.centre = detail;
                state.chosen = null;
                state.unlisted = false;
                state.unlistedName = '';
                state.viaLandmark = null;
                state.source = how;
                state.loadingCentre = false;
                if (keepStep) render(); else go('card');
            } catch (err) {
                state.loadingCentre = false;
                state.notice = { tone: 'error', text: err.message };
                if (state.step !== 'find') state.step = 'find';
                render();
            }
        }

        async function openLandmark(mark) {
            state.loadingCentre = true;
            state.notice = null;
            renderResults();
            try {
                const near = await Geo.locate(mark.lat, mark.lng);
                const candidates = [near.suggested, ...(near.nearby || [])].filter(Boolean);
                const context = mark.context.toLowerCase();
                const place = candidates.find((p) => context.includes(p.name.toLowerCase())) || candidates[0];
                if (!place) {
                    state.loadingCentre = false;
                    state.notice = { tone: 'warn', text: `We couldn't find a community near ${mark.name}. Search for the nearest town instead.` };
                    render();
                    return;
                }
                const detail = await Geo.place(place.id);
                state.centre = detail;
                state.source = 'search';
                state.chosen = detail;
                state.unlisted = true;
                state.unlistedName = mark.name;
                state.viaLandmark = mark;
                state.loadingCentre = false;
                go('card');
            } catch (err) {
                state.loadingCentre = false;
                state.notice = { tone: 'error', text: err.message };
                render();
            }
        }

        function currentPosition() {
            return new Promise((resolve, reject) => {
                if (!navigator.geolocation) {
                    reject(new Geo.GeoError('This browser cannot share your location. Search for your area instead.', 'GPS_UNSUPPORTED', 0));
                    return;
                }
                navigator.geolocation.getCurrentPosition(resolve, (err) => {
                    if (err.code === err.PERMISSION_DENIED) reject(new Geo.GeoError('Location permission was not given. You can search for your area instead.', 'GPS_DENIED', 0));
                    else if (err.code === err.TIMEOUT) reject(new Geo.GeoError("We couldn't get a GPS fix. Move somewhere with a clearer view of the sky, or search instead.", 'GPS_TIMEOUT', 0));
                    else reject(new Geo.GeoError("Your device's location is switched off or unavailable. Turn it on and try again, or search instead.", 'GPS_UNAVAILABLE', 0));
                }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
            });
        }

        async function useMyLocation() {
            if (state.locating) return;
            state.notice = null;
            state.locating = true;
            render({ keepScroll: true });
            try {
                const pos = await currentPosition();
                const fix = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyM: pos.coords.accuracy ?? null };
                state.gps = fix;
                const out = await Geo.locate(fix.lat, fix.lng, fix.accuracyM);
                state.located = out;
                if (out.region) state.region = out.region;
                state.locating = false;
                if (out.suggested) {
                    await openPlace(out.suggested, 'gps');
                } else {
                    state.notice = { tone: 'warn', text: `You're in ${out.district.name}, but no community is recorded right at your position. Pick the closest one you know below, or search.` };
                    render();
                }
            } catch (err) {
                state.locating = false;
                if (err.code === 'OUTSIDE_GHANA') state.notice = { tone: 'warn', text: 'Your position is outside Ghana. Search for your area in Ghana instead.' };
                else if (err.code === 'GPS_DENIED' || err.code === 'GPS_UNSUPPORTED') state.notice = { tone: 'warn', text: err.message };
                else state.notice = { tone: 'error', text: err.message || 'Something went wrong finding your location.', action: { label: 'Try again', run: useMyLocation } };
                render({ keepScroll: true });
            }
        }

        async function confirm() {
            const place = state.chosen;
            if (!place || state.saving) return;
            state.saving = true;
            state.saveError = '';
            renderFooter();
            try {
                await opts.onConfirm({
                    placeId: place.id,
                    place,
                    source: state.source,
                    detected: state.source === 'gps' && state.gps ? state.gps : undefined,
                    unlistedAreaName: state.unlisted ? state.unlistedName.trim() || null : null,
                });
                destroy();
            } catch (err) {
                state.saving = false;
                state.saveError = err?.message || 'Could not save your location.';
                render({ keepScroll: true });
            }
        }

        // ---------- events ----------
        root.addEventListener('click', (e) => {
            const t = e.target.closest('button, [data-act]');
            if (!t || !root.contains(t)) return;
            const act = t.dataset.act;
            if (act === 'back') return back();
            if (act === 'cancel') return cancel();
            if (act === 'gps') return void useMyLocation();
            if (act === 'notice') return void state.notice?.action?.run?.();
            if (act === 'regions-retry') return void loadRegions();
            if (act === 'continue') return state.chosen ? go('review') : undefined;
            if (act === 'confirm') return void confirm();
            if (act === 'clear') {
                state.query = '';
                const input = bodyEl.querySelector('#lwLocdSearch');
                if (input) { input.value = ''; input.focus(); }
                return scheduleSearch();
            }
            if (act === 'region-toggle') {
                state.regionPickerOpen = !state.regionPickerOpen;
                if (!state.regions.length) void loadRegions();
                return render({ keepScroll: true });
            }
            if (t.dataset.region) {
                state.region = state.regions.find((r) => r.id === t.dataset.region) || null;
                state.regionPickerOpen = false;
                state.results = [];
                render({ keepScroll: true });
                scheduleSearch();
                setTimeout(() => bodyEl.querySelector('#lwLocdSearch')?.focus(), 50);
                return;
            }
            if (t.dataset.place) {
                const pool = [...state.results, ...(state.located?.nearby || [])];
                const place = pool.find((p) => p.id === t.dataset.place);
                if (place) void openPlace(place, t.dataset.how === 'gps' ? 'gps' : 'search');
                return;
            }
            if (t.dataset.landmark) {
                const mark = state.landmarks.find((l) => l.key === t.dataset.landmark);
                if (mark) void openLandmark(mark);
                return;
            }
            if (t.dataset.nearby) {
                const place = state.centre?.nearby.find((p) => p.id === t.dataset.nearby);
                if (place) void openPlace(place, state.source, { keepStep: true });
                return;
            }
            if (t.dataset.choice) {
                const c = state.centre;
                const id = t.dataset.choice;
                if (id === 'self') { state.chosen = c; state.unlisted = false; }
                else if (id === 'unlisted') { state.chosen = c; state.unlisted = true; }
                else { state.chosen = c.neighbourhoods.find((n) => `n:${n.id}` === id) || null; state.unlisted = false; }
                render({ keepScroll: true });
                if (id === 'unlisted') setTimeout(() => bodyEl.querySelector('#lwLocdUnlisted')?.focus(), 30);
            }
        });

        root.addEventListener('input', (e) => {
            if (e.target.id === 'lwLocdSearch') {
                state.query = e.target.value;
                scheduleSearch();
            } else if (e.target.id === 'lwLocdUnlisted') {
                state.unlistedName = e.target.value;
            }
        });

        const handle = { destroy, close: cancel };
        active = handle;
        render();
        void loadRegions();
        return handle;
    }

    window.LWLocationDiscovery = { open };
})();
