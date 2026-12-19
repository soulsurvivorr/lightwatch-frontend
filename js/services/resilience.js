// ============================================================
//  SERVICES/RESILIENCE.JS
//  Two things the mobile app does that the web app did not:
//
//  1. Crash reports. An uncaught error is sent to POST /client-errors
//     (message, stack, where, app version, platform) so a broken
//     screen is known about without the person having to say so.
//     At most 10 a session, each distinct error once, never from
//     localhost. No account details are attached by this file.
//
//  2. Offline light reports. A light on/off report that could not
//     reach the server (no connection) is kept for up to 30 minutes
//     and sent when the connection is back. One per place: a newer
//     report for the same place replaces the waiting one. A report
//     the server refused is not retried.
// ============================================================

(function () {
    // ---------------- 1. Crash reports ----------------
    const MAX_PER_SESSION = 10;
    const sent = new Set();
    const isLocal = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) || location.protocol === 'file:';

    function reportCrash(error, info = {}) {
        try {
            const message = String(error?.message || error || '').slice(0, 500);
            if (!message || message === 'Script error.') return;
            const key = `${info.where || ''}|${message}`;
            if (sent.has(key) || sent.size >= MAX_PER_SESSION) return;
            sent.add(key);
            if (isLocal || typeof API_URL === 'undefined') return;
            fetch(`${API_URL}/client-errors`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                keepalive: true,
                body: JSON.stringify({
                    message,
                    stack: String(error?.stack || '').slice(0, 6000),
                    where: info.where || '',
                    fatal: !!info.fatal,
                    appVersion: document.querySelector('meta[name="app-version"]')?.content || '',
                    platform: 'web',
                    osVersion: String(navigator.userAgent || '').slice(0, 200),
                }),
            }).catch(() => undefined);
        } catch (_) {}
    }
    window.addEventListener('error', (e) => {
        if (!e.error && !e.message) return; // a failed <img>/<script> load, not a crash
        reportCrash(e.error || e.message, { where: `window:${String(e.filename || '').split('/').pop()}:${e.lineno || 0}` });
    });
    window.addEventListener('unhandledrejection', (e) => {
        const reason = e.reason;
        // A request that failed because the connection dropped is not a bug.
        if (reason?.name === 'AbortError' || /Failed to fetch|NetworkError|Load failed/i.test(String(reason?.message || reason))) return;
        reportCrash(reason, { where: 'promise' });
    });
    window.LWCrash = { report: reportCrash };

    // ---------------- 2. Offline light reports ----------------
    const KEY = 'lw_queued_status_reports';
    const MAX_WAIT_MS = 30 * 60 * 1000;
    let sending = false;

    function read() {
        try {
            const list = JSON.parse(localStorage.getItem(KEY) || '[]');
            return (Array.isArray(list) ? list : []).filter((r) => r && r.location && Date.now() - r.queuedAt <= MAX_WAIT_MS);
        } catch (_) { return []; }
    }
    function write(list) {
        try {
            if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
            else localStorage.removeItem(KEY);
        } catch (_) {}
    }
    function add(report) {
        if (!report?.location || !report.status) return;
        const others = read().filter((r) => r.location.toLowerCase() !== report.location.toLowerCase());
        write([...others, { location: report.location, status: report.status, userId: report.userId, queuedAt: Date.now() }]);
    }
    async function flush() {
        if (sending || typeof API_URL === 'undefined') return [];
        const waiting = read();
        if (!waiting.length) { write([]); return []; }
        sending = true;
        const done = [];
        const still = [];
        try {
            for (const report of waiting) {
                try {
                    const res = await fetch(`${API_URL}/lightstatus`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ location: report.location, status: report.status, userId: report.userId }),
                    });
                    if (res.ok) done.push(report); // refused by the server: dropped, not retried
                } catch (_) {
                    still.push(report); // still no connection
                }
            }
            write(still);
        } finally {
            sending = false;
        }
        if (done.length) {
            const last = done[done.length - 1];
            window.lwToast?.(`Back online. Your light ${last.status} report for ${last.location} was sent.`);
            // Views repaint from the server on this event.
            window.dispatchEvent(new CustomEvent('lw:lightstatus-changed', { detail: { status: last.status, fromQueue: true } }));
        }
        return done;
    }
    window.addEventListener('online', () => void flush());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void flush(); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(flush, 2500));
    else setTimeout(flush, 2500);

    window.LWReportQueue = { add, flush, waiting: read };
})();
