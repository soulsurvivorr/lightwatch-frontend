// ============================================================
//  VIEWS/HOME-CARDS.JS
//  Home cards the mobile app has and the web Home did not:
//
//    1. Your report         where ECG is with the last light on/off report
//                           you sent (GET /me/report-status)
//    2. Outage announcement notices that name your town or region, with
//                           the affected areas and the outage time read
//                           from the article (GET /news)
//    3. Emergency & support who serves your region, fault line, WhatsApp,
//                           112, safety and what to have ready
//
//  Ported from the mobile components MyReportStatus.tsx,
//  AnnouncementCard.tsx (+ utils/outageSchedule.ts) and
//  EcgEmergencyCard.tsx. The matching rules below are the same ones, so
//  a notice shown on the phone is shown here.
//
//  Each card hides itself when it has nothing to say. Everything polls
//  once a minute, only while Home is on screen and the tab is visible.
// ============================================================

(function () {
    const POLL_MS = 60000;
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const I = {
        chevron: icon('<path d="M9 5l7 7-7 7"/>'),
        arrow: icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
        pin: icon('<path d="M12 21s7-6.4 7-11.5A7 7 0 0 0 5 9.5C5 14.6 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/>'),
        map: icon('<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Z"/><path d="M9 4v13M15 6.5v13"/>'),
        time: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
        flashOff: icon('<path d="M13 2 9.5 6.7M7 10l-3 4h6l-1 8 4-5.3M14 11.5 18 10h-5l.6-4.6M3 3l18 18"/>'),
        home: icon('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8Z"/>'),
        globe: icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 2.7 15.4 0 18M12 3c-2.7 2.6-2.7 15.4 0 18"/>'),
        call: icon('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z"/>'),
        headset: icon('<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2v-2Zm16 0a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2v-2Zm-3 4c0 2-2 3-5 3"/>'),
        chat: icon('<path d="M4 5h16v11H9l-5 4V5Z"/>'),
        alert: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>'),
        warning: icon('<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 10v4M12 17v.5"/>'),
        branch: icon('<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7v10M18 11c0 4-12 2-12 6"/>'),
        card: icon('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18"/>'),
        tag: icon('<path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.5" cy="8.5" r="1.2"/>'),
        business: icon('<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M14 10h5a1 1 0 0 1 1 1v10M3 21h18M8 8h2M8 12h2M8 16h2"/>'),
        facebook: icon('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z"/>'),
        shield: icon('<path d="M12 3.5 5 6.3v5.4c0 4.7 3 8.6 7 9.8 4-1.2 7-5.1 7-9.8V6.3L12 3.5Z"/>'),
        flame: icon('<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z"/>'),
        medkit: icon('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M12 11v5M9.5 13.5h5"/>'),
        mail: icon('<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>'),
        tools: icon('<path d="M14 6a4 4 0 0 0 5 5l-8.5 8.5a2.1 2.1 0 0 1-3-3L16 8"/>'),
        up: icon('<circle cx="12" cy="12" r="9"/><path d="M12 16V8M8.5 11.5 12 8l3.5 3.5"/>'),
        check: icon('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
        cross: icon('<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'),
        plane: icon('<path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z"/>'),
    };

    function user() {
        try { return (typeof getSession === 'function' ? getSession() : null)?.user || null; } catch { return null; }
    }
    function myArea() {
        const u = user() || {};
        const r = u.residentialLocation && u.residentialLocation.communityId ? u.residentialLocation : null;
        return {
            city: (r?.neighbourhoodName || r?.communityName || u.city || '').trim(),
            district: (r?.districtName || '').trim(),
            region: (r?.regionName || u.region || '').replace(/\s*region$/i, '').trim(),
        };
    }
    async function getJson(path) {
        const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
    }
    const ago = (iso) => {
        const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return `${Math.floor(hours / 24)}d ago`;
    };

    // ============================================================
    //  1. Your report
    // ============================================================
    const UNANSWERED_MAX_AGE_MS = 24 * 60 * 60 * 1000;

    function describeReport(report) {
        const office = report.office ? `ECG ${String(report.office).replace(/^ECG\s+/i, '')}` : 'ECG’s district office';
        switch (report.stage) {
            case 'with_district': return { line: `With ${office} — not opened yet`, icon: I.mail, color: '#F5A524' };
            case 'in_progress': return { line: `${office} is looking into it`, icon: I.tools, color: '#4A90D9' };
            case 'escalated': return { line: `Passed to ECG’s ${report.escalatedTo === 'headquarters' ? 'head office' : 'regional office'}`, icon: I.up, color: '#4A90D9' };
            case 'confirmed': return { line: 'ECG confirmed it', icon: I.check, color: '#22b573' };
            case 'not_confirmed': return { line: 'ECG checked and could not confirm it', icon: I.cross, color: '#9aa3ad' };
            default: return { line: 'Sent — counted with your neighbours’ reports', icon: I.plane, color: '#9aa3ad' };
        }
    }

    function paintReport(el, reports) {
        const report = Array.isArray(reports) ? reports[0] : null;
        const age = report ? Date.now() - new Date(report.reportedAt).getTime() : NaN;
        if (!report || !Number.isFinite(age) || (report.stage === 'sent' && age > UNANSWERED_MAX_AGE_MS)) {
            el.hidden = true;
            return;
        }
        const d = describeReport(report);
        const together = (report.reportsTogether || 1) > 1 ? ` · ${report.reportsTogether} reports together` : '';
        el.hidden = false;
        el.style.setProperty('--tone', d.color);
        el.setAttribute('aria-label', `Your report that the light is ${report.status} in ${report.place}, ${ago(report.reportedAt)}. ${d.line}.`);
        el.innerHTML =
            `<span class="lw-myreport__icon">${d.icon}</span><span class="lw-myreport__body">` +
            `<span class="lw-myreport__eyebrow">YOUR REPORT · LIGHT ${esc(String(report.status).toUpperCase())} · ${esc(String(report.place || '').toUpperCase())}</span>` +
            `<span class="lw-myreport__line">${esc(d.line)}</span>` +
            `<span class="lw-myreport__meta">Sent ${esc(ago(report.reportedAt))}${esc(together)}</span></span>`;
    }

    // ============================================================
    //  2. Outage announcement
    // ============================================================
    const UPDATE_LIMIT = 3;
    const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
    const AREA_LIST_MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000;
    const REGION_AREA_LIMIT = 14;
    const UPDATES_PATH = `/news?${new URLSearchParams({ category: 'outage,maintenance,restoration,general', status: 'active', limit: '100' })}`;
    const RANK = { city: 0, region: 1, other: 2 };

    // Copied from the mobile app (AnnouncementCard.tsx) so both apps agree
    // on what counts as a power announcement.
    const RESTORE_TERMS =
        /\b(?:power|electricity|supply|lights?)\b.{0,40}\b(?:restored|restoration)\b|\b(?:ecg|nedco|gridco)\s+restores?\b/i;
    const POWER_TERMS =
        /\b(?:dumsor|load[\s-]?shedding|black[\s-]?outs?|lights?\s+(?:out|off|outages?)|no\s+lights?|off[\s-]supply|(?:power|electricity)(?:\s+supply)?\s+(?:cuts?|outages?|failures?|interruptions?|disruptions?|shut\s?downs?|rationing)|(?:planned|scheduled|emergency)\s+(?:maintenance|outages?|interruptions?|shut\s?downs?)|(?:ecg|nedco|gridco|electricity\s+company)\b.{0,80}\b(?:outages?|interruptions?|maintenance|shut\s?downs?|cuts?|affected|restor\w*))\b/i;
    const EXCLUDE_TERMS =
        /\b(?:gnfs|fire\s?service|blaze|gutted|razed|inferno|explosion|accident|crash\w*|robbery|arrest\w*|detain\w*|scam\w*|fraud\w*|police|court|jailed|convict\w*|murder\w*|kill\w*|water\s+(?:supply|outage|shortage)|gwcl|ghana\s+water|mtn|telecel|airteltigo|internet|network\s+outage|data\s+outage)\b/i;
    const NOT_AN_OUTAGE_TERMS =
        /\b(?:export\w*|import\w*|west\s+african?|neighbou?ring\s+countr\w*|togo|burkina|benin|c[oô]te\s+d.?ivoire|nigeria|invest\w*|billion|million|loan\w*|bond\w*|imf|world\s+bank|budget|tariff\w*|debt\w*|revenue|privati[sz]\w*|concession\w*|minister\s+says|parliament|policy|deal|agreement|contract)\b/i;
    const COMMENTARY_TERMS =
        /\b(?:meets?|meetings?|holds?|completed|switch[\s-]on|install\w*|deploys?|contact|how\s+to|fault\s+line|trust|trademark|deceitful|thanksgiving|candlelight|apologi[sz]es?|asks?|urges?|calls?\s+(?:on|for)|demands?|explains?|explanation|complain\w*|protest\w*|petition\w*|lament\w*|condemn\w*|criticis\w*|critiqu\w*|blames?|slams?|cites?|tells?|quer(?:y|ies)|appeals?|minority|opposition|levy|levies|drivers?|traders?|pledges?|assures?|vows?|promises?|insists?|hotspots?|unveils?|outlines?|clamp\s+down|theft|reliability|relief|thing\s+of\s+the\s+past|will\s+end|end\s+by|driving|behind|causes?|causing|contributing|reasons?|under\s+pressure|record|resolves?|live|watch|why|villain\w*|opinion|awkward|no\s+dumsor|contacts|raises?\s+alarm|meant\s+to|temporary|necessary|challenge|sustainable|completes?|advances?|addresses|concerns?|overload)\b/i;
    const HEADLINE_POWER_TERMS =
        /\b(?:ecg|nedco|gridco|vra|dumsor|dumor|load[\s-]?shedding|black[\s-]?outs?|power|electricity|outages?|lights?\s+(?:out|off)|no\s+lights?|maintenance|supply)\b/i;

    const isEcgNotice = (item) => !!item.isOfficial && /^ECG/i.test(item.eventType || '');
    function isAnnouncement(item) {
        if (isEcgNotice(item)) return true;
        if (item.category && item.category !== 'outage' && item.category !== 'maintenance') return false;
        const message = `${item.title || ''} ${item.summary || ''}`;
        if (EXCLUDE_TERMS.test(message)) return false;
        const title = item.title || '';
        if (!HEADLINE_POWER_TERMS.test(title)) return false;
        if (NOT_AN_OUTAGE_TERMS.test(title)) return false;
        if (COMMENTARY_TERMS.test(title) || title.includes('?')) return false;
        return POWER_TERMS.test(message) || RESTORE_TERMS.test(message);
    }
    const normalize = (value) => String(value || '').toLowerCase()
        .replace(/\b(region|metropolis|metropolitan|municipal|district)\b/g, ' ')
        .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const titleCase = (value) => String(value).replace(/\b\w/g, (c) => c.toUpperCase());
    const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mentions = (place, term) => !!place && !!term && term.length >= 3 && (place === term || new RegExp(`\\b${escapeRegex(term)}\\b`).test(place));
    const publishedMs = (u) => new Date(u.publishedAt || 0).getTime() || 0;
    const publishedDay = (u) => { const d = new Date(publishedMs(u)); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
    const isMine = (u) => u.relevance !== 'other';
    const isEnded = (u) => u.when?.status === 'ended';

    // Your town and your region are one group ("mine"), newest day first;
    // the town only wins on the same day. A notice in force now leads.
    function byTiming(a, b) {
        if (isMine(a) !== isMine(b)) return isMine(a) ? -1 : 1;
        const aLive = a.when?.status === 'live';
        const bLive = b.when?.status === 'live';
        if (aLive !== bLive) return aLive ? -1 : 1;
        const dayGap = publishedDay(b) - publishedDay(a);
        if (dayGap) return dayGap;
        if (a.relevance !== b.relevance) return RANK[a.relevance] - RANK[b.relevance];
        return publishedMs(b) - publishedMs(a);
    }
    function formatUpdateTime(update) {
        if (update.timeAgo) return update.timeAgo;
        if (!update.publishedAt) return '';
        if (Number.isNaN(new Date(update.publishedAt).getTime())) return '';
        const s = ago(update.publishedAt);
        return s === 'just now' ? 'Just now' : s;
    }

    // ---- When the power goes off (utils/outageSchedule.ts) ----
    const DAY = 86400000;
    const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const normRegion = (value) => String(value).toLowerCase().replace(/\bregion\b/g, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    function dayOf(iso) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
        return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() : null;
    }
    const todayStart = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    function clockMinutes(value) {
        const m = /^(\d{1,2})(?::(\d{2}))?(am|pm)$/.exec(value);
        if (!m) return null;
        let h = Number(m[1]) % 12;
        if (m[3] === 'pm') h += 12;
        return h * 60 + Number(m[2] || 0);
    }
    function dayLabel(day, today, withMonth = true) {
        if (day === today) return 'Today';
        if (day === today + DAY) return 'Tomorrow';
        if (day === today - DAY) return 'Yesterday';
        const d = new Date(day);
        return `${WEEKDAYS[d.getDay()]} ${d.getDate()}${withMonth ? ` ${MONTHS[d.getMonth()]}` : ''}`;
    }
    function dateLabel(date, today) {
        const start = dayOf(date?.start);
        if (start == null) return '';
        const end = dayOf(date?.end);
        if (end == null || end <= start) return dayLabel(start, today);
        const sameMonth = new Date(start).getMonth() === new Date(end).getMonth();
        return `${dayLabel(start, today, !sameMonth)} – ${dayLabel(end, today)}`;
    }
    function windowsFor(schedule, region) {
        const all = (schedule?.windows || []).filter((w) => w && w.start && w.end);
        if (!all.length) return [];
        const want = region ? normRegion(region) : '';
        if (want) {
            const mine = all.filter((w) => (w.regions || []).some((r) => normRegion(r) === want));
            if (mine.length) return mine;
            return all.filter((w) => !(w.regions || []).length);
        }
        return all;
    }
    function summarizeSchedule(schedule, region, now = new Date()) {
        const today = todayStart(now);
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        const windows = windowsFor(schedule, region);
        if (!windows.length) {
            const only = dateLabel(schedule?.dates, today);
            if (!only || (region && (schedule?.windows || []).length)) return null;
            const last = dayOf(schedule?.dates?.end) ?? dayOf(schedule?.dates?.start);
            return { label: only, status: last != null && last < today ? 'ended' : 'upcoming' };
        }
        const placed = windows.map((w) => {
            const date = w.date || schedule?.dates || null;
            const first = dayOf(date?.start);
            return { w, first, last: dayOf(date?.end) ?? first };
        });
        for (const p of placed) {
            if (p.first == null || p.last == null || today < p.first || today > p.last) continue;
            const start = clockMinutes(p.w.start);
            const end = clockMinutes(p.w.end);
            if (start == null || end == null) continue;
            const overnight = end <= start;
            const inWindow = overnight ? nowMinutes >= start || nowMinutes < end : nowMinutes >= start && nowMinutes < end;
            if (inWindow) return { label: `Off now · back by ${p.w.end}`, status: 'live' };
        }
        const isOver = (p) => {
            if (p.last == null) return false;
            if (p.last < today) return true;
            if (p.last > today) return false;
            const end = clockMinutes(p.w.end);
            const start = clockMinutes(p.w.start);
            return end != null && start != null && end > start && nowMinutes >= end;
        };
        const upcoming = placed.filter((p) => !isOver(p));
        const pool = upcoming.length ? upcoming : placed;
        const status = upcoming.length ? (pool.some((p) => p.first != null) ? 'upcoming' : 'unknown') : 'ended';
        const groups = new Map();
        for (const p of pool.sort((a, b) => (a.first ?? 0) - (b.first ?? 0))) {
            const key = `${p.w.start} – ${p.w.end}`;
            groups.set(key, [...(groups.get(key) || []), p]);
        }
        const parts = [];
        for (const [hours, list] of groups) {
            const days = list.map((p) => dateLabel(p.w.date || schedule?.dates || null, today)).filter((d, i, arr) => d && arr.indexOf(d) === i);
            const dayText = days.length > 2 ? `${days.slice(0, 2).join(', ')} +${days.length - 2}` : days.join(', ');
            parts.push(dayText ? `${dayText} · ${hours}` : hours);
            if (parts.length === 2) break;
        }
        const more = groups.size > 2 ? ` +${groups.size - 2}` : '';
        return { label: `${status === 'ended' ? 'Ended · ' : ''}${parts.join('; ')}${more}`, status };
    }
    // A schedule whose days are all before the article was published was
    // read from some other, older date in the text: don't show it.
    function usableSchedule(item) {
        const days = [];
        const add = (d) => { if (d?.start) days.push(d.start); if (d?.end) days.push(d.end); };
        add(item.schedule?.dates);
        for (const w of item.schedule?.windows || []) add(w?.date);
        const valid = days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
        if (!valid.length || !item.publishedAt) return item.schedule;
        const p = new Date(item.publishedAt);
        if (Number.isNaN(p.getTime())) return item.schedule;
        const pubDay = `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}-${String(p.getDate()).padStart(2, '0')}`;
        return valid.some((d) => d >= pubDay) ? item.schedule : null;
    }

    function scoreUpdates(updates, city, region) {
        const now = Date.now();
        const cityTerm = normalize(city);
        const regionTerm = region ? normalize(region) : '';
        const cityRe = cityTerm.length >= 3 ? new RegExp(`\\b${escapeRegex(cityTerm)}\\b`) : null;
        const regionTextRe = regionTerm.length >= 3 ? new RegExp(`\\b${escapeRegex(regionTerm)}\\s+region\\b`) : null;
        const out = [];
        const seenTitles = new Set();
        for (const item of updates) {
            const t = new Date(item.publishedAt || 0).getTime();
            if (!Number.isFinite(t) || t <= 0 || now - t > MAX_AGE_MS) continue;
            if (!isAnnouncement(item)) continue;
            const places = Array.from(new Set((item.locations || []).filter(Boolean).map((p) => p.trim())));
            const normPlaces = places.map(normalize);
            const text = normalize(`${item.title || ''} ${item.summary || ''}`);
            const rawText = `${item.title || ''} ${item.summary || ''}`.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ');
            const regionKey = regionTerm
                ? Object.keys(item.placesByRegion || {}).find((r) => normalize(r) === regionTerm) || (item.regions || []).find((r) => normalize(r) === regionTerm)
                : undefined;
            const regionTowns = regionKey ? (item.placesByRegion?.[regionKey] || []) : [];
            const allTowns = Object.values(item.placesByRegion || {}).flat().map(normalize);
            let relevance = 'other';
            if (cityRe && (normPlaces.some((p) => mentions(p, cityTerm)) || allTowns.some((x) => mentions(x, cityTerm)) || cityRe.test(text))) relevance = 'city';
            else if (regionTerm && (regionKey || normPlaces.some((p) => mentions(p, regionTerm)) || (regionTextRe && regionTextRe.test(rawText)))) relevance = 'region';
            if (relevance === 'region' && regionTowns.length) {
                const rest = places.filter((p) => !regionTowns.some((x) => normalize(x) === normalize(p)));
                places.splice(0, places.length, ...regionTowns, ...rest);
            }
            const titleKey = normalize(item.title || '').slice(0, 80);
            if (titleKey && seenTitles.has(titleKey)) continue;
            if (titleKey) seenTitles.add(titleKey);
            const schedule = usableSchedule(item);
            const when = relevance !== 'other' && region ? summarizeSchedule(schedule, region, new Date(now)) : summarizeSchedule(schedule, undefined, new Date(now));
            out.push({ ...item, relevance, places, regionTowns: relevance === 'other' ? [] : regionTowns, when });
        }
        return out.sort(byTiming);
    }
    function areaNotices(list) {
        const fresh = (u) => { const t = publishedMs(u); return t > 0 && Date.now() - t <= AREA_LIST_MAX_AGE_MS; };
        const withTowns = list.filter((u) => u.regionTowns.length && fresh(u));
        const current = withTowns.filter((u) => !isEnded(u));
        return [...(current.length ? current : withTowns)].sort(byTiming);
    }
    function logoFor(update) {
        let src = '';
        if (update.sourceIcon && /^https:\/\//i.test(update.sourceIcon)) src = update.sourceIcon;
        else if (update.url) {
            try {
                const host = new URL(update.url).hostname.replace(/^www\./, '');
                if (host) src = `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`;
            } catch {}
        }
        const initial = esc((update.source || 'N').trim().charAt(0).toUpperCase() || 'N');
        return `<span class="lw-ann__logo"><b>${initial}</b>${src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
    }
    const NOTICE_ICON = '<svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true"><defs><linearGradient id="lwAnnBolt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD36B"/><stop offset="1" stop-color="#F2A93B"/></linearGradient></defs>' +
        '<path d="M12 29 L16 6 L20 29" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M10.5 12 H21.5 M11.5 18 H20.5 M13 12 L19 18 M19 12 L13 18 M13.6 18 L18.4 29 M18.4 18 L13.6 29" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.75"/>' +
        '<path d="M3 12 H7.5 M24.5 12 H29" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2 2.2"/>' +
        '<circle cx="24.5" cy="7" r="5.6" fill="url(#lwAnnBolt)"/><path d="M25.3 3.9 L22.6 7.6 H24.6 L23.8 10.2 L26.5 6.4 H24.5 Z" fill="#1B1206"/></svg>';

    function paintAnnouncements(el, updates) {
        const { city, district, region } = myArea();
        const relevant = scoreUpdates(Array.isArray(updates) ? updates : [], city, region);
        if (!relevant.length) { el.hidden = true; return; }

        const shown = relevant.slice(0, UPDATE_LIMIT);
        const cityHits = relevant.filter((u) => u.relevance === 'city').length;
        const regionHits = relevant.filter((u) => u.relevance === 'region').length;
        const regionLabel = region ? `${region} Region` : '';
        const headline = cityHits ? `Power notice${cityHits > 1 ? 's' : ''} for ${city}`
            : regionHits ? `Power notice${regionHits > 1 ? 's' : ''} in ${regionLabel || 'your region'}` : 'Latest power announcements';
        const scopeBadge = (cityHits ? city : regionHits ? regionLabel || 'Your region' : 'Across Ghana').toUpperCase();
        const areaLabel = [city, district && district.toLowerCase() !== city.toLowerCase() ? district : '', region].filter(Boolean).join(' · ') || 'Set your area in Account';

        const sources = areaNotices(relevant);
        const areaSource = sources[0];
        const seen = new Set();
        const areaList = [];
        for (const u of sources) for (const town of u.regionTowns) {
            const key = normalize(town);
            if (!key || seen.has(key)) continue;
            seen.add(key);
            areaList.push(titleCase(town));
        }
        const areasShown = areaList.slice(0, REGION_AREA_LIMIT);
        const areasMore = areaList.length - areasShown.length;
        const cityKey = normalize(city);
        const areaSourceLine = areaSource ? [areaSource.source, formatUpdateTime(areaSource),
            sources.length > 1 ? `+${sources.length - 1} more notice${sources.length > 2 ? 's' : ''}` : ''].filter(Boolean).join(' · ') : '';

        let h = `<div class="lw-ann__head"><span class="lw-ann__icon">${NOTICE_ICON}</span><div class="lw-ann__headbody">` +
            `<div class="lw-ann__eyebrow-row"><span class="lw-ann__eyebrow">OUTAGE ANNOUNCEMENT</span><span class="lw-ann__badge"><i></i>${esc(scopeBadge)}</span></div>` +
            `<h3 class="lw-ann__title">${esc(headline)}</h3><p class="lw-ann__area">${I.pin}<span>${esc(areaLabel)}</span></p></div></div>`;

        if (areaList.length) {
            h += `<div class="lw-ann__areas" role="group" aria-label="Affected areas in ${esc(regionLabel || 'your region')}">` +
                `<button type="button" class="lw-ann__areas-head" data-open="${esc(areaSource?.id || '')}">${I.map}<strong>Affected areas in ${esc(regionLabel || 'your region')}</strong><em>${areaList.length}</em>${I.chevron}</button>` +
                (areaSourceLine ? `<p class="lw-ann__areas-meta">${I.time}<span>${esc(areaSourceLine)}</span></p>` : '') +
                (areaSource?.when ? `<span class="lw-ann__pill lw-ann__pill--${areaSource.when.status}" aria-label="Outage time: ${esc(areaSource.when.label)}">${areaSource.when.status === 'live' ? I.flashOff : I.time}<span>${esc(areaSource.when.label)}</span></span>` : '') +
                `<div class="lw-ann__chips">` +
                areasShown.map((town) => {
                    const mine = normalize(town) === cityKey;
                    const src = relevant.find((u) => u.regionTowns.some((x) => normalize(x) === normalize(town)));
                    return `<button type="button" class="lw-ann__chip${mine ? ' is-mine' : ''}" data-open="${esc(src?.id || '')}" aria-label="${esc(town)}: open the announcement where it's mentioned">${mine ? I.home : ''}${esc(town)}</button>`;
                }).join('') +
                (areasMore > 0 ? `<span class="lw-ann__chip lw-ann__chip--more">+${areasMore} more</span>` : '') + `</div></div>`;
        }

        h += '<div class="lw-ann__list">' + shown.map((update) => {
            const shownPlaces = update.places.slice(0, 3).map(titleCase);
            const extra = update.places.length - shownPlaces.length;
            const affected = update.places.length ? `${shownPlaces.join(', ')}${extra > 0 ? ` & ${extra} more` : ''}`
                : update.relevance === 'city' ? city : update.relevance === 'region' ? regionLabel : update.isNationwide ? 'Nationwide' : '';
            const mine = update.relevance !== 'other';
            const tag = update.relevance === 'city' ? city : update.relevance === 'region' ? regionLabel || region
                : update.isNationwide ? 'Nationwide' : update.places[0] ? titleCase(update.places[0]) : 'Ghana';
            const tagIcon = update.relevance === 'city' ? I.home : update.relevance === 'region' ? I.map : I.globe;
            const when = update.when;
            return `<button type="button" class="lw-ann__row" data-open="${esc(update.id || '')}" aria-label="${esc(`${update.title || 'Power supply announcement'}. Affected areas: ${affected}${when ? `. When: ${when.label}` : ''}`)}">` +
                logoFor(update) + `<span class="lw-ann__rowbody"><span class="lw-ann__rowtop"><span class="lw-ann__tag${mine ? ' is-mine' : ''}">${tagIcon}${esc(String(tag).toUpperCase())}</span>` +
                `<span class="lw-ann__time">${esc(formatUpdateTime(update))}</span></span>` +
                `<span class="lw-ann__rowtitle">${esc(update.title || 'Power supply notice')}</span>` +
                `<span class="lw-ann__source">${esc([update.source, affected].filter(Boolean).join(' · '))}</span>` +
                (when ? `<span class="lw-ann__when lw-ann__when--${when.status}">${when.status === 'live' ? I.flashOff : I.time}<span>${esc(when.label)}</span></span>` : '') +
                `</span>${I.chevron}</button>`;
        }).join('') + '</div>';

        h += `<button type="button" class="lw-ann__more" data-open="">${relevant.length > UPDATE_LIMIT ? `View all ${relevant.length} announcements` : 'View all announcements'}${I.arrow}</button>`;
        el.innerHTML = h;
        el.hidden = false;
        el._lwUpdates = relevant;
    }

    function openAnnouncement(el, id) {
        const update = id && (el._lwUpdates || []).find((u) => String(u.id) === String(id));
        // As on the phone: the News tab, with this story open in the reader
        // at the paragraph that names your town.
        (document.querySelector('#bottom_nav_wrapper [data-nav="news"]') || { click() { window.LWRouter?.navigate('chat'); } }).click();
        if (!update) return;
        const term = update.relevance === 'city' ? myArea().city : '';
        setTimeout(async () => {
            const opened = await window.LWNews?.openArticleById(update.id, term);
            if (!opened && update.url && /^https?:\/\//i.test(update.url)) window.open(update.url, '_blank', 'noopener');
        }, 250);
    }

    // ============================================================
    //  3. Emergency & support
    // ============================================================
    const ECG = { name: 'ECG', fullName: 'Electricity Company of Ghana', emergencyNumber: '0302611611', emergencyDisplay: '0302 611 611', whatsapp: '233302611611', altNumber: '0302676727', altDisplay: '0302 676 727', facebookLabel: 'ECG Ghana on Facebook', facebookUrl: 'https://www.facebook.com/ECGghOfficial' };
    const NEDCO = { name: 'NEDCo', fullName: 'Northern Electricity Distribution Company', emergencyNumber: '0372098711', emergencyDisplay: '037 209 8711', facebookLabel: 'NEDCo Ghana on Facebook', facebookUrl: 'https://www.facebook.com/NEDCoGhana' };
    const NEDCO_ONLY_REGIONS = new Set(['Northern', 'Upper East', 'Upper West', 'Savannah', 'North East', 'Bono', 'Bono East', 'Ahafo']);
    const SPLIT_REGIONS = new Set(['Ashanti', 'Volta']);
    const SAFETY = [
        'Never touch a fallen, hanging or sparking wire — stay well back and keep others away.',
        'Keep clear of poles and transformers that are smoking, humming loudly or on fire.',
        'During an outage, switch off sensitive appliances so the surge when power returns can’t damage them.',
    ];
    const HAVE_READY = [[I.card, 'Your meter or account number'], [I.pin, 'Exact location and a nearby landmark'], [I.tag, 'Pole or transformer number, if you can see it'], [I.chat, 'Is it just your house, or the whole street?']];

    function paintEmergency(el) {
        const { city, region } = myArea();
        const key = `${city}|${region}`;
        if (el.dataset.key === key) return;
        el.dataset.key = key;
        const primary = region && NEDCO_ONLY_REGIONS.has(region) ? NEDCO : ECG;
        const secondary = region && SPLIT_REGIONS.has(region) ? NEDCO : null;
        const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${primary.name} electricity office${city ? ` near ${city}` : region ? `, ${region}` : ''}, Ghana`)}`;
        const row = (ic, tone, title, detail, href, ext) =>
            `<a class="lw-ecg__row" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''} style="--tone:${tone}"><span class="lw-ecg__rowicon">${ic}</span><span class="lw-ecg__rowbody"><strong>${esc(title)}</strong><small>${esc(detail)}</small></span>${I.chevron}</a>`;

        el.innerHTML =
            `<div class="lw-ecg__header"><div class="lw-ecg__headertop"><span class="lw-ecg__headericon">${I.headset}</span><span class="lw-ecg__badge"><i></i>24/7</span></div>` +
            `<p class="lw-ecg__eyebrow">CUSTOMER SERVICE</p><h3>Emergency &amp; support</h3><p class="lw-ecg__sub">` +
            esc(region ? `${city ? `${city}, ` : ''}${region} is served by ${primary.fullName} (${primary.name})${secondary ? `; ${secondary.name} covers the north of the region` : ''}.`
                : 'Set your region in Account to see the right utility for your area.') + `</p></div><div class="lw-ecg__body">` +
            `<a class="lw-ecg__primary" href="tel:${primary.emergencyNumber}" aria-label="Report a power fault. Call ${esc(primary.name)} on ${esc(primary.emergencyDisplay)}"><span class="lw-ecg__primaryicon">${I.call}</span>` +
            `<span class="lw-ecg__rowbody"><strong>Report a power fault</strong><small>Call ${esc(primary.name)} · ${esc(primary.emergencyDisplay)}</small></span>${I.arrow}</a>` +
            `<div class="lw-ecg__quick">` +
            (primary.whatsapp ? `<a class="lw-ecg__quickitem" href="https://wa.me/${primary.whatsapp}" target="_blank" rel="noopener" style="--tone:#25D366">${I.chat}<span class="lw-ecg__rowbody"><strong>WhatsApp</strong><small>Chat with ${esc(primary.name)}</small></span></a>` : '') +
            `<a class="lw-ecg__quickitem" href="tel:112" aria-label="Call national emergency, 112" style="--tone:#f2555c">${I.alert}<span class="lw-ecg__rowbody"><strong>Emergency 112</strong><small>Fire, injury, danger</small></span></a></div>` +
            (secondary ? `<div class="lw-ecg__notice">${I.branch}<div><p>Most of ${esc(region)} is on ECG's network, but NEDCo serves the northern part of the region.</p>` +
                `<a class="lw-ecg__chip" href="tel:${secondary.emergencyNumber}">${I.call}Call ${esc(secondary.name)} · ${esc(secondary.emergencyDisplay)}</a></div></div>` : '') +
            `<div class="lw-ecg__safety"><p class="lw-ecg__safetyhead"><span>${I.warning}</span>Stay safe</p><ul>${SAFETY.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` +
            `<p class="lw-ecg__label">BEFORE YOU CALL, HAVE READY</p><div class="lw-ecg__ready">${HAVE_READY.map(([ic, text]) => `<span>${ic}${esc(text)}</span>`).join('')}</div>` +
            `<p class="lw-ecg__label">MORE WAYS TO REACH ${esc(primary.name.toUpperCase())}</p><div class="lw-ecg__list">` +
            (primary.altNumber ? row(I.call, '#4A90D9', 'Customer service line', primary.altDisplay, `tel:${primary.altNumber}`) : '') +
            row(I.business, '#D6A24A', `Nearest ${primary.name} office`, city ? `Offices near ${city} · Google Maps` : 'Open in Google Maps', maps, true) +
            row(I.facebook, '#4f86f7', primary.facebookLabel, 'Official updates and outage notices', primary.facebookUrl, true) + `</div>` +
            `<p class="lw-ecg__label">NATIONAL EMERGENCY NUMBERS</p><div class="lw-ecg__national">` +
            [['Police', '191', I.shield], ['Fire', '192', I.flame], ['Ambulance', '193', I.medkit]].map(([label, number, ic]) =>
                `<a href="tel:${number}" aria-label="Call ${label}, ${number}">${ic}<strong>${number}</strong><small>${label}</small></a>`).join('') + `</div></div>`;
    }

    // ============================================================
    //  Mounting and polling
    // ============================================================
    let els = null;
    let timer = null;
    let busy = false;
    let lastRun = 0;

    // The rest of the phone's Home arrangement: the outage-pace tiles sit
    // with the light history, and "More insights" stays closed until asked.
    function mountPhoneLayout(home) {
        // Real page only — the loading skeleton has look-alike blocks.
        home = document.getElementById('realPageContent') || home;
        const tiles = home.querySelector('.lw-stat-grid.lwx-stat-grid-2');
        const history = home.querySelector('.lw-section--history');
        if (tiles && history) history.insertAdjacentElement('afterend', tiles);
        const insights = home.querySelector('.lw-section--insights');
        const head = insights?.querySelector('.lw-section__head');
        if (insights && head && !head.dataset.toggle) {
            head.dataset.toggle = '1';
            head.setAttribute('role', 'button');
            head.setAttribute('tabindex', '0');
            head.setAttribute('aria-expanded', 'false');
            head.insertAdjacentHTML('beforeend', '<svg class="lw-insights-chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
            insights.classList.add('lw-insights-closed');
            const flip = () => {
                const closed = insights.classList.toggle('lw-insights-closed');
                head.setAttribute('aria-expanded', closed ? 'false' : 'true');
            };
            head.addEventListener('click', flip);
            head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
        }
    }

    function mount() {
        if (els) return els;
        const home = document.getElementById('view-home');
        const anchor = document.getElementById('lwxWeatherCard');
        if (!home || !anchor) return null;
        const make = (id, cls, role, label) => {
            const el = document.createElement('div');
            el.id = id;
            el.className = cls;
            el.hidden = true;
            el.setAttribute('role', role);
            if (label) el.setAttribute('aria-label', label);
            return el;
        };
        const report = make('lwMyReportStatus', 'lw-myreport', 'status');
        const ann = make('lwAnnouncementCard', 'lw-ann', 'region', 'Outage announcements');
        const ecg = make('lwEcgEmergencyCard', 'lw-ecg', 'region', 'Emergency and support');
        ecg.hidden = false;
        // The status hero and the weather share one row here, so your
        // report and the announcements follow that row; emergency
        // contacts close the page.
        // Phone order: status, your report, announcements, then weather.
        const row = anchor.closest('.lwx-row') || anchor;
        anchor.insertAdjacentElement('beforebegin', report);
        anchor.insertAdjacentElement('beforebegin', ann);
        mountPhoneLayout(home);
        const last = document.getElementById('lwxTodaySummaryCard') || document.getElementById('achievementCard');
        (last?.parentNode || row.parentNode).appendChild(ecg);
        ann.addEventListener('click', (e) => {
            const t = e.target.closest('[data-open]');
            if (t) openAnnouncement(ann, t.dataset.open);
        });
        els = { home, report, ann, ecg };
        return els;
    }

    const onScreen = () => !!els && !els.home.hidden && document.visibilityState === 'visible' && !!user();

    async function refresh(force) {
        if (!mount() || !onScreen() || busy) return;
        // Route changes and visibility flips can arrive in bursts.
        if (!force && Date.now() - lastRun < 5000) return;
        lastRun = Date.now();
        busy = true;
        paintEmergency(els.ecg);
        try {
            const [reports, news] = await Promise.all([
                getJson('/me/report-status').catch(() => null),
                getJson(UPDATES_PATH).catch(() => null),
            ]);
            if (reports) paintReport(els.report, reports.reports);
            if (news) paintAnnouncements(els.ann, news);
        } finally {
            busy = false;
        }
    }

    function start() {
        if (!mount()) return;
        void refresh(true);
        if (!timer) timer = setInterval(() => refresh(true), POLL_MS);
        // The router shows Home after sign-in without a page load.
        new MutationObserver(() => void refresh()).observe(els.home, { attributes: true, attributeFilter: ['hidden'] });
    }

    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refresh(); });
    window.addEventListener('lw:lightstatus-changed', () => setTimeout(() => refresh(true), 1500));
    window.addEventListener('lw:user-updated', () => { if (els) els.ecg.dataset.key = ''; void refresh(true); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.LWHomeCards = { refresh: () => refresh(true) };
})();
