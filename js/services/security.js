// ============================================================
// LWSecurity — bot protection helpers for the web app.
//
//  1. Every request to the LightWatch API carries:
//       Authorization: Bearer <session token>   (when signed in)
//       X-Device-Id: <random id for this browser>  (hashed server-side,
//         used only as an abuse signal)
//     The backend identifies reporters from the token, never from a
//     userId in the request body.
//
//  2. LWSecurity.getTurnstileToken(action) runs Cloudflare Turnstile and
//     resolves with a single-use token (or undefined when the backend has
//     Turnstile switched off). The widget is "interaction-only": most
//     people see nothing; a small checkbox appears only when Cloudflare
//     wants one. CAPTCHA is an extra check before an OTP is sent — it never
//     replaces OTP verification.
// ============================================================
(function () {
    const DEVICE_KEY = 'lw_device_id';

    function deviceId() {
        let id = null;
        try { id = localStorage.getItem(DEVICE_KEY); } catch (_) {}
        if (!id || !/^[A-Za-z0-9_-]{8,128}$/.test(id)) {
            const bytes = new Uint8Array(18);
            (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
            id = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
            try { localStorage.setItem(DEVICE_KEY, id); } catch (_) {}
        }
        return id;
    }

    function sessionToken() {
        try {
            const s = typeof getSession === 'function' ? getSession() : null;
            const t = s && s.token;
            return t && t.split('.').length === 3 ? t : null;
        } catch (_) { return null; }
    }

    function isApiUrl(url) {
        if (typeof API_URL === 'undefined' || !API_URL) return false;
        return String(url).startsWith(API_URL);
    }

    // Add the headers to every fetch aimed at the API (one place, so no
    // view has to remember to do it).
    const nativeFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (!isApiUrl(url)) return nativeFetch(input, init);
        const opts = Object.assign({}, init || {});
        const headers = new Headers(opts.headers || (typeof input !== 'string' && input.headers) || {});
        if (!headers.has('X-Device-Id')) headers.set('X-Device-Id', deviceId());
        if (!headers.has('X-Client-Platform')) headers.set('X-Client-Platform', 'web');
        const token = sessionToken();
        if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
        opts.headers = headers;
        return nativeFetch(input, opts);
    };

    // ── Turnstile ─────────────────────────────────────────────────
    let configPromise = null;
    function loadConfig() {
        if (!configPromise) {
            configPromise = nativeFetch(`${API_URL}/security/config`)
                .then(r => (r.ok ? r.json() : null))
                .catch(() => null)
                .then(cfg => { if (!cfg) configPromise = null; return cfg; });
        }
        return configPromise;
    }

    let scriptPromise = null;
    function loadScript() {
        if (window.turnstile) return Promise.resolve();
        if (!scriptPromise) {
            scriptPromise = new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                s.async = true;
                s.onload = () => resolve();
                s.onerror = () => { scriptPromise = null; reject(new Error('Security check could not load. Check your connection and try again.')); };
                document.head.appendChild(s);
            });
        }
        return scriptPromise;
    }

    function container() {
        let el = document.getElementById('lw-turnstile');
        if (!el) {
            el = document.createElement('div');
            el.id = 'lw-turnstile';
            el.setAttribute('aria-live', 'polite');
            el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;display:none;';
            document.body.appendChild(el);
        }
        return el;
    }

    async function getTurnstileToken(action) {
        const cfg = await loadConfig();
        // Config unreachable: let the backend decide (it will answer
        // CAPTCHA_REQUIRED if a token was needed).
        if (!cfg || !cfg.turnstile || !cfg.turnstile.enabled || !cfg.turnstile.siteKey) return undefined;
        await loadScript();
        const host = container();
        const slot = document.createElement('div');
        host.appendChild(slot);
        return new Promise((resolve, reject) => {
            let widgetId = null;
            const done = (fn, val) => {
                clearTimeout(timer);
                try { if (widgetId !== null) window.turnstile.remove(widgetId); } catch (_) {}
                slot.remove();
                if (!host.childElementCount) host.style.display = 'none';
                fn(val);
            };
            const timer = setTimeout(() => done(reject, new Error('The security check did not finish. Please try again.')), 60000);
            widgetId = window.turnstile.render(slot, {
                sitekey: cfg.turnstile.siteKey,
                action,
                appearance: 'interaction-only',
                callback: (token) => done(resolve, token),
                'error-callback': () => { done(reject, new Error('The security check failed. Please try again.')); return true; },
                'before-interactive-callback': () => { host.style.display = 'block'; },
            });
        });
    }

    window.LWSecurity = { getTurnstileToken, deviceId };
})();
