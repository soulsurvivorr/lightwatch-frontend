// ============================================================
//  SERVICES/GEO.JS
//  Client for LightWatch's geographical database (backend geo.js),
//  the same calls the mobile app makes (src/api/geo.ts).
//
//  Public, read-only lookups (regions / search / locate / place
//  details) work before an account exists. Saving a residence needs
//  the signed-in user's token.
//
//  window.LWGeo = { regions, search, locate, place, supplyAreas,
//                   myLocation, saveMyLocation, confirmationBody,
//                   searchLandmarks, GeoError }
// ============================================================

(function () {
    const TIMEOUT_MS = 12000;

    class GeoError extends Error {
        constructor(message, code, status, data) {
            super(message);
            this.code = code;
            this.status = status;
            this.data = data;
        }
    }

    async function request(path, init = {}, signal) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        const onAbort = () => controller.abort();
        signal?.addEventListener('abort', onAbort);
        let res;
        try {
            res = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
        } catch (err) {
            if (signal?.aborted) throw new GeoError('Cancelled', 'CANCELLED', 0);
            throw new GeoError(
                err?.name === 'AbortError'
                    ? 'LightWatch took too long to respond. Check your connection and try again.'
                    : 'No internet connection. Check your connection and try again.',
                'OFFLINE', 0);
        } finally {
            clearTimeout(timer);
            signal?.removeEventListener('abort', onAbort);
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            // A bare 404 (no code) means the server has no geo routes at
            // all, not that a place wasn't found.
            if (res.status === 404 && !data?.code) {
                throw new GeoError('Location lookup is not available on the server right now. Please try again later.', 'GEO_UNAVAILABLE', 404);
            }
            throw new GeoError(data?.error || `Request failed (${res.status})`, data?.code || 'HTTP_' + res.status, res.status, data);
        }
        return data;
    }

    const auth = (token) => ({ Authorization: `Bearer ${token}` });

    /** Request body for PUT /me/location and signup's residentialLocation. */
    function confirmationBody(c) {
        return {
            confirmed: true,
            placeId: c.placeId,
            source: c.source,
            detected: c.detected,
            unlistedAreaName: c.unlistedAreaName || null,
        };
    }

    const api = {
        regions: () => request('/geo/regions'),
        /** Scoped to one region so the server scans only that region's places. */
        search(q, opts = {}) {
            const p = new URLSearchParams({ q });
            if (opts.regionId) p.set('regionId', opts.regionId);
            if (opts.lat !== undefined && opts.lng !== undefined) { p.set('lat', String(opts.lat)); p.set('lng', String(opts.lng)); }
            return request(`/geo/search?${p}`, {}, opts.signal);
        },
        locate(lat, lng, accuracyM) {
            const p = new URLSearchParams({ lat: String(lat), lng: String(lng) });
            if (accuracyM) p.set('accuracy', String(Math.round(accuracyM)));
            return request(`/geo/locate?${p}`);
        },
        place: (id) => request(`/geo/places/${encodeURIComponent(id)}`),
        /** ECG electricity areas (lines) serving a place, each with its own status. */
        supplyAreas: (placeId) => request(`/geo/places/${encodeURIComponent(placeId)}/supply-areas`),
        myLocation: (token) => request('/me/location', { headers: auth(token) }),
        saveMyLocation: (token, c) => request('/me/location', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...auth(token) },
            body: JSON.stringify(confirmationBody(c)),
        }),
    };

    // ---- Markets, streets and landmarks (OpenStreetMap Nominatim) ----
    // Lets someone who only knows "Kejetia Market" or a street name find
    // the community it sits in. No account details are sent, only the
    // typed text and the region's bounding box.
    const REGION_BBOX = {
        'greater accra': [-0.55, 5.35, 0.65, 6.2],
        ashanti: [-2.5, 5.6, -0.6, 7.6],
        central: [-3.3, 4.7, -0.5, 6.2],
        western: [-3.3, 4.7, -1.8, 6.2],
        'western north': [-3.3, 5.8, -2.2, 7.0],
        eastern: [-1.5, 5.5, 0.2, 7.3],
        volta: [-0.2, 5.8, 1.3, 8.5],
        oti: [-0.1, 7.0, 0.9, 8.8],
        northern: [-2.0, 8.0, 0.5, 10.6],
        'north east': [-1.5, 9.9, -0.1, 11.0],
        savannah: [-2.7, 8.0, -0.3, 10.2],
        'upper east': [-1.2, 10.5, 0.3, 11.2],
        'upper west': [-2.9, 9.6, -1.6, 11.0],
        bono: [-3.0, 7.0, -1.4, 8.2],
        'bono east': [-1.8, 7.2, -0.1, 8.7],
        ahafo: [-2.9, 6.7, -2.2, 7.6],
    };
    const regionKey = (name) => String(name || '').toLowerCase().replace(/\bregion\b/g, '').replace(/\s+/g, ' ').trim();
    const KIND_LABELS = {
        marketplace: 'Market', school: 'School', college: 'College', university: 'University',
        hospital: 'Hospital', clinic: 'Clinic', place_of_worship: 'Church / mosque', fuel: 'Fuel station',
        bank: 'Bank', police: 'Police station', bus_station: 'Station', station: 'Station',
        residential: 'Street', primary: 'Road', secondary: 'Road', tertiary: 'Road', unclassified: 'Road',
        trunk: 'Road', service: 'Street', living_street: 'Street', mall: 'Mall', supermarket: 'Shop',
        suburb: 'Suburb', quarter: 'Area', neighbourhood: 'Area', village: 'Village', town: 'Town',
        hamlet: 'Hamlet', city: 'City', locality: 'Area', junction: 'Junction', estate: 'Estate',
    };
    function kindLabel(category, type) {
        if (KIND_LABELS[type]) return KIND_LABELS[type];
        if (category === 'highway') return 'Road';
        if (category === 'amenity' || category === 'shop') return 'Landmark';
        const t = type.replace(/_/g, ' ');
        return t.charAt(0).toUpperCase() + t.slice(1);
    }
    const landmarkCache = new Map();

    async function searchLandmarks(query, regionName, signal) {
        const q = query.trim();
        const key = `${regionKey(regionName)}|${q.toLowerCase()}`;
        if (landmarkCache.has(key)) return landmarkCache.get(key);

        const params = new URLSearchParams({ q, format: 'jsonv2', addressdetails: '1', countrycodes: 'gh', limit: '8', 'accept-language': 'en' });
        const box = REGION_BBOX[regionKey(regionName)];
        if (box) {
            const [minLon, minLat, maxLon, maxLat] = box;
            params.set('viewbox', `${minLon},${maxLat},${maxLon},${minLat}`);
            params.set('bounded', '1');
        }
        const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { headers: { Accept: 'application/json' }, signal });
        if (!res.ok) return [];
        const rows = await res.json().catch(() => []);
        const want = regionKey(regionName);

        const out = [];
        const seen = new Set();
        for (const r of Array.isArray(rows) ? rows : []) {
            const lat = Number(r.lat);
            const lng = Number(r.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            const state = regionKey(r.address?.state || '');
            if (state && want && !state.includes(want) && !want.includes(state)) continue;
            const name = String(r.name || r.display_name?.split(',')[0] || '').trim();
            if (!name) continue;
            const a = r.address || {};
            const context = [
                a.road && a.road !== name ? a.road : null,
                a.neighbourhood || a.suburb || a.quarter || null,
                a.village || a.town || a.city || null,
                a.county || a.state_district || null,
            ].filter((v, i, arr) => v && v !== name && arr.indexOf(v) === i).join(', ');
            const dedupe = `${name.toLowerCase()}|${context.toLowerCase()}`;
            if (seen.has(dedupe)) continue;
            seen.add(dedupe);
            out.push({
                key: `${r.osm_type || 'x'}${r.osm_id || out.length}`,
                name,
                kindLabel: kindLabel(String(r.category || r.class || ''), String(r.type || '')),
                context, lat, lng,
            });
        }
        landmarkCache.set(key, out);
        return out;
    }

    window.LWGeo = { ...api, confirmationBody, searchLandmarks, GeoError };
})();
