// ============================================================
//  VIEWS/ONBOARDING.JS
//  First-run introduction shown over the sign-in screen, once per
//  browsing session, to a signed-out visitor. Same three steps as the
//  mobile app (OnboardingModal.tsx), each with a drawn street scene
//  (components/power-scene.js): what LightWatch shows, how reports
//  update your area and ECG, and why the app can miss an unplanned
//  outage. Brand header with Skip, a segmented progress bar and
//  Back / Continue. Left/right swipe and the arrow keys also move
//  between steps.
//
//  Permission prompts (push, location, camera) are deliberately not
//  asked for here: each is requested where the feature that needs it
//  is used.
//
//  The router (js/app.js) calls LWOnboarding.init() the first time it
//  shows the login view. Gates kept from the earlier version: the
//  once-per-session flag (SHOWN_THIS_SESSION_KEY) and the one-shot
//  "just signed out, don't replay this" skip (SKIP_ONBOARDING_ONCE_KEY).
// ============================================================

(function () {
    const GOLD = '#F2B33D';

    const STEPS = [
        {
            scene: 'on',
            accent: GOLD,
            eyebrow: 'Live supply status',
            title: 'Know the supply status of your area',
            body: 'LightWatch brings together confirmed reports from customers around you, official ECG notices and planned-maintenance schedules, so you can see at a glance whether your area has light.',
            points: [
                'Live status for your area and the places you save',
                'Alerts when supply goes off and when it is restored',
                'Planned maintenance shown before it starts',
            ],
        },
        {
            scene: 'reporting',
            accent: '#FF7A7E',
            eyebrow: 'Customer reports',
            title: 'Your report updates your area and ECG',
            body: 'When the light goes off, reports from you and your neighbours confirm the status, alert other customers nearby and reach the responsible ECG district office.',
            points: [
                'Report OFF as soon as you confirm it, and ON when supply is restored',
                'Report only what you can see at your own location',
                'A false report misleads your whole area and can send ECG staff to the wrong place',
                'Your identity is never shared with ECG, only the number of reports',
            ],
        },
        {
            scene: 'fault',
            accent: '#F5A524',
            eyebrow: 'Important',
            title: 'Power can go off without any notice',
            body: 'Most outages are not planned. A fault, an overloaded transformer, a storm or damaged cables can cut supply suddenly, with no announcement from ECG. LightWatch can only show what has been reported or announced.',
            points: [
                'In the first minutes of an unplanned outage, your area may still show as ON and you may receive no alert',
                'The status updates once customers report it, which is why your report matters',
                'Do not rely on LightWatch alone for critical needs such as medical equipment, cold storage or business operations',
                'Fallen line, sparks or fire: keep away and call 112, then ECG',
            ],
        },
    ];

    const ICON_FORWARD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    let step = 0;
    let busy = false;
    let closing = false;
    let initialized = false;
    let el = null; // elements, filled by build()

    const still = () => {
        try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
    };
    const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Guarantees this fixed-position overlay can never be mispositioned
    // by an ancestor's transform/filter/contain.
    function ensureOverlayOnBody() {
        const overlay = document.getElementById('onboardingOverlay');
        if (overlay && overlay.parentElement !== document.body) document.body.appendChild(overlay);
    }

    function consumeSkipOnboardingOnce() {
        try {
            const skip = sessionStorage.getItem(SKIP_ONBOARDING_ONCE_KEY) === '1';
            sessionStorage.removeItem(SKIP_ONBOARDING_ONCE_KEY);
            return skip;
        } catch {
            return false;
        }
    }

    function hasShownOnboardingThisSession() {
        try { return sessionStorage.getItem(SHOWN_THIS_SESSION_KEY) === '1'; } catch { return false; }
    }

    function markOnboardingShownThisSession() {
        try { sessionStorage.setItem(SHOWN_THIS_SESSION_KEY, '1'); } catch {}
    }

    function hideOverlay(overlay) {
        overlay.hidden = true;
        overlay.classList.remove('is-open', 'is-instant', 'is-entered', 'is-closing');
        overlay.style.removeProperty('display');
        overlay.style.removeProperty('visibility');
    }

    function revealBootContent() {
        document.documentElement.classList.remove('lw-boot');
    }

    function build(overlay) {
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'Welcome to LightWatch');
        overlay.innerHTML =
            '<div class="onboarding-glow"></div>' +
            '<div class="onboarding-inner">' +
            '  <div class="onboarding-header">' +
            '    <div class="onboarding-brand">' +
            '      <img class="onboarding-brand__logo" src="./images/dev-logo.png?v=2.0.0" alt="" width="30" height="30">' +
            '      <span class="onboarding-brand__name">LightWatch</span>' +
            '    </div>' +
            '    <button type="button" class="onboarding-skip" aria-label="Skip introduction">Skip</button>' +
            '  </div>' +
            '  <div class="onboarding-scroll"><div class="onboarding-step" aria-live="polite"></div></div>' +
            '  <div class="onboarding-footer">' +
            '    <div class="onboarding-progress">' +
            STEPS.map((_, i) => `<button type="button" class="onboarding-progress__segment" aria-label="Go to step ${i + 1}"></button>`).join('') +
            '    </div>' +
            '    <div class="onboarding-actions">' +
            '      <button type="button" class="onboarding-back" hidden>' +
            '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>' +
            '        <span>Back</span>' +
            '      </button>' +
            '      <button type="button" class="onboarding-next" id="onboardingNextBtn"></button>' +
            '    </div>' +
            '  </div>' +
            '</div>';

        el = {
            overlay,
            scroll: overlay.querySelector('.onboarding-scroll'),
            step: overlay.querySelector('.onboarding-step'),
            skip: overlay.querySelector('.onboarding-skip'),
            back: overlay.querySelector('.onboarding-back'),
            next: overlay.querySelector('.onboarding-next'),
            segments: Array.from(overlay.querySelectorAll('.onboarding-progress__segment')),
        };

        el.skip.addEventListener('click', finish);
        el.back.addEventListener('click', () => go(step - 1));
        el.next.addEventListener('click', () => (step === STEPS.length - 1 ? finish() : go(step + 1)));
        el.segments.forEach((segment, i) => segment.addEventListener('click', () => go(i)));

        // Swipe left/right to move between steps (and off the last one).
        let swipeX = null;
        let swipeY = null;
        el.scroll.addEventListener('touchstart', (e) => {
            swipeX = e.touches[0].clientX;
            swipeY = e.touches[0].clientY;
        }, { passive: true });
        el.scroll.addEventListener('touchend', (e) => {
            if (swipeX === null || closing) return;
            const dx = e.changedTouches[0].clientX - swipeX;
            const dy = e.changedTouches[0].clientY - swipeY;
            swipeX = null;
            if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
            if (dx < 0) (step === STEPS.length - 1 ? finish() : go(step + 1));
            else go(step - 1);
        }, { passive: true });

        overlay.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') go(step + 1);
            else if (e.key === 'ArrowLeft') go(step - 1);
            else if (e.key === 'Escape') finish();
        });
    }

    function paint() {
        const s = STEPS[step];
        const isLast = step === STEPS.length - 1;
        el.overlay.style.setProperty('--onb-accent', s.accent);
        el.step.innerHTML =
            `<div class="onboarding-scene">${window.LWPowerScene ? window.LWPowerScene.render(s.scene) : ''}</div>` +
            `<p class="onboarding-eyebrow">Step ${step + 1} of ${STEPS.length} · ${escapeHtml(s.eyebrow)}</p>` +
            `<h2 class="onboarding-title">${escapeHtml(s.title)}</h2>` +
            `<p class="onboarding-body">${escapeHtml(s.body)}</p>` +
            `<ul class="onboarding-points">${s.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`;
        el.segments.forEach((segment, i) => segment.classList.toggle('is-done', i <= step));
        el.skip.hidden = isLast;
        el.back.hidden = step === 0;
        el.next.innerHTML = `<span>${isLast ? 'Get started' : 'Continue'}</span>${isLast ? ICON_CHECK : ICON_FORWARD}`;
    }

    function go(next) {
        if (closing || busy || next === step || next < 0 || next >= STEPS.length) return;
        const dir = next > step ? 1 : -1;
        if (still()) {
            step = next;
            paint();
            el.scroll.scrollTop = 0;
            return;
        }
        busy = true;
        el.step.style.setProperty('--onb-dir', String(dir));
        el.step.classList.add('is-leaving');
        setTimeout(() => {
            // Content is invisible now: swap it, place it on the far side
            // for one frame, then let it slide in.
            step = next;
            paint();
            el.scroll.scrollTop = 0;
            el.step.classList.remove('is-leaving');
            el.step.classList.add('is-arriving');
            void el.step.offsetWidth;
            requestAnimationFrame(() => {
                el.step.classList.remove('is-arriving');
                setTimeout(() => { busy = false; }, 260);
            });
        }, 150);
    }

    // The sign-in screen is already underneath: lift the content away and
    // dissolve the layer straight into it.
    function finish() {
        const overlay = document.getElementById('onboardingOverlay');
        if (!overlay || closing) return;
        closing = true;
        markOnboardingShownThisSession();
        document.documentElement.classList.remove('lw-onboarding-needed');
        overlay.classList.add('is-closing');
        overlay.classList.remove('is-open');
        // .is-open also carries display:flex; keep the layer on screen
        // while it fades.
        overlay.style.display = 'flex';
        overlay.style.visibility = 'visible';
        setTimeout(() => {
            hideOverlay(overlay);
            document.documentElement.classList.remove('lw-onboarding-open');
            document.body.classList.remove('lw-onboarding-open');
            closing = false;
            window.dispatchEvent(new CustomEvent('lw-onboarding-closed'));
        }, still() ? 0 : 460);
    }

    function open() {
        const overlay = document.getElementById('onboardingOverlay');
        if (!overlay) return;
        if (!el) build(overlay);
        markOnboardingShownThisSession();
        closing = false;
        busy = false;
        step = 0;
        paint();
        overlay.hidden = false;
        overlay.style.visibility = 'visible';
        overlay.style.display = 'flex';
        overlay.classList.remove('is-closing', 'is-entered');
        overlay.classList.add('is-instant');
        // Lock page scroll while the introduction is open.
        document.documentElement.classList.add('lw-onboarding-open');
        document.body.classList.add('lw-onboarding-open');
        void overlay.offsetWidth;
        overlay.classList.add('is-open');
        requestAnimationFrame(() => {
            overlay.classList.remove('is-instant');
            overlay.classList.add('is-entered');
            requestAnimationFrame(revealBootContent);
        });
    }

    function init() {
        if (initialized) return; // the login view only needs this wired once
        initialized = true;

        ensureOverlayOnBody();
        const overlay = document.getElementById('onboardingOverlay');
        if (!overlay) return;

        if (consumeSkipOnboardingOnce()) {
            hideOverlay(overlay);
            revealBootContent();
            return;
        }
        if (hasShownOnboardingThisSession()) {
            hideOverlay(overlay);
            revealBootContent();
            return;
        }
        open();
    }

    window.LWOnboarding = { init, close: finish, open };
})();
