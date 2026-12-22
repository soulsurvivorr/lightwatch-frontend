// ============================================================
//  VIEWS/ACCOUNT-EXTRAS.JS
//  Account features the mobile app has and the web Account did not:
//
//  1. Residence. The City row opens the same "find your area" flow
//     used at sign-up (LWLocationDiscovery) and saves with
//     PUT /me/location, so the web and the phone store the same
//     residence (town, district, region) instead of a typed city.
//  2. Delete account. DELETE /me/account after two confirmations,
//     then sign out.
// ============================================================

(function () {
    const $ = (id) => document.getElementById(id);
    const session = () => { try { return typeof getSession === 'function' ? getSession() : null; } catch (_) { return null; } };

    function paintResidence(user) {
        const r = user?.residentialLocation;
        const town = r?.neighbourhoodName || r?.communityName || user?.city || '';
        const region = (r?.regionName || user?.region || '').replace(/\s*region$/i, '');
        if ($('profileCity') && town) $('profileCity').textContent = town;
        if ($('acctProfileRegion') && region) $('acctProfileRegion').textContent = region;
    }

    // ---------------- 1. Residence ----------------
    function openResidence() {
        const s = session();
        if (!s?.token || !window.LWLocationDiscovery || !window.LWGeo) return false;
        const current = s.user?.residentialLocation;
        window.LWLocationDiscovery.open({
            title: 'Where do you live?',
            subtitle: 'LightWatch follows the power status, announcements and reports for this area.',
            confirmLabel: 'Save my residence',
            currentLabel: current?.neighbourhoodName || current?.communityName || s.user?.city || '',
            appearance: 'theme',
            purpose: 'home',
            onConfirm: async (confirmation) => {
                const out = await window.LWGeo.saveMyLocation(s.token, confirmation);
                const fresh = session() || s;
                const user = {
                    ...fresh.user,
                    city: out.user.city,
                    region: out.user.region,
                    residentialLocation: out.user.residentialLocation,
                };
                if (typeof saveSession === 'function') saveSession(user, fresh.token, fresh.remembered);
                paintResidence(user);
                const name = user.residentialLocation?.neighbourhoodName || user.residentialLocation?.communityName || user.city;
                window.lwToast?.(`Saved. LightWatch now follows ${name}.`);
                window.dispatchEvent(new CustomEvent('lw:user-updated', { detail: { user } }));
                // Home status, nearby and chat room are keyed by the old
                // town in several scripts: reload so all of them follow.
                setTimeout(() => window.location.reload(), 900);
            },
        });
        return true;
    }

    // Capture phase: runs before the old inline city editor's own handler.
    document.addEventListener('click', (e) => {
        const row = e.target.closest?.('#cityRowToggle');
        if (!row) return;
        if (openResidence()) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);

    // ---------------- 2. Delete account ----------------
    function mountDelete() {
        // The section itself is in index.html: a closed row at the end of
        // "About & support", away from Sign out. The button only works
        // once DELETE has been typed, so a stray tap cannot delete anything.
        const btn = $('accountDeleteBtn');
        const input = $('accountDeleteConfirm');
        if (!btn || !input || btn.dataset.bound) return;
        btn.dataset.bound = '1';
        const armed = () => input.value.trim().toUpperCase() === 'DELETE';
        input.addEventListener('input', () => { btn.disabled = !armed(); });
        btn.addEventListener('click', (e) => { if (armed()) deleteAccount(e); });
        // Closing the row, or leaving the page, clears what was typed.
        const disarm = () => { input.value = ''; btn.disabled = true; };
        $('accountDeleteZone')?.querySelector('.accordion-item__trigger')?.addEventListener('click', disarm);
        window.addEventListener('lw:route-changed', disarm);
    }

    async function deleteAccount(e) {
        const btn = e.currentTarget;
        const s = session();
        if (!s?.token || btn.disabled) return;
        if (!window.confirm('Delete your LightWatch account permanently? Your posts, replies, saved news and follows will be removed. This cannot be undone.')) return;
        btn.disabled = true;
        btn.textContent = 'Deleting…';
        try {
            const res = await fetch(`${API_URL}/me/account`, { method: 'DELETE', headers: { Authorization: `Bearer ${s.token}` } });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || (res.status === 404 ? 'Deleting accounts is not available on the server yet. Please try again later.' : `Could not delete the account (${res.status}).`));
            window.lwToast?.('Your account has been deleted.');
            if (typeof signOut === 'function') signOut();
        } catch (err) {
            btn.disabled = ($('accountDeleteConfirm')?.value || '').trim().toUpperCase() !== 'DELETE';
            btn.textContent = 'Delete my account';
            window.lwToast?.(err?.message && !/Failed to fetch/i.test(err.message) ? err.message : 'Could not reach LightWatch. Check your connection and try again.', 5000);
        }
    }

    function start() {
        mountDelete();
        const u = session()?.user;
        if (u?.residentialLocation?.communityId) paintResidence(u);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
