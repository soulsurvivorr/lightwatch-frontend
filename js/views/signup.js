// ============================================================
//  VIEWS/SIGNUP.JS
//  Sends data to backend to START signup. User is NOT saved to
//  users.json until they pass the verification view.
//
//  Wrapped into mount()/show()/hide() for the router: all the DOM
//  queries and event binding that used to run at module-load time
//  now run once, from mount(), the first time someone actually
//  reaches this view. isValidEmail/isValidPhone now come from
//  utils/validators.js instead of being redeclared here.
//
//  Navigation change: on successful signup, this now calls
//  window.LWRouter.navigate('verification') instead of
//  window.location.replace('../pages/verification.html').
//
//  Everything that used to be an inline <script> at the bottom of
//  the #view-signup markup (name title-casing, the "use my
//  location" flow, and the back-button/login-link nav) now lives
//  here in mount(), alongside the rest of this view's JS.
// ============================================================

(function () {
    let nameInput, emailPhoneInput, notifyUpdatesInput, form, errorEl, submitBtn;
    // The confirmed residence from the "Where do you live?" flow
    // (LWLocationDiscovery): { placeId, place, source, detected?, unlistedAreaName? }.
    let residence = null;
    let isMounted = false;

    const EMOJI_RE = /[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;

    function isNativeApp() {
        return Boolean(
            window.Capacitor &&
            typeof window.Capacitor.isNativePlatform === 'function' &&
            window.Capacitor.isNativePlatform()
        );
    }

    // Capacitor-wrapped app OR a homescreen-installed PWA (iOS "Add to
    // Home Screen", or any browser's own standalone install) — both run
    // with no browser chrome, so both need the same keyboard-aware
    // handling. isNativeApp() alone used to gate this, which is why it
    // never ran for anyone using the installed PWA rather than the native
    // shell: a regular in-tab browser gets native scroll-into-view
    // behavior, but a standalone PWA doesn't reliably get the same
    // treatment on iOS, and used to fall through with nothing at all.
    function isStandaloneOrNative() {
        if (isNativeApp()) return true;
        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.navigator.standalone) return true; // legacy iOS Safari flag
        return false;
    }

    // ---- Keyboard-aware viewport height, for the full-bleed backgrounds.
    // 100dvh alone doesn't reliably shrink with the on-screen keyboard in
    // iOS standalone display mode, which is what left the edge-to-edge
    // background (.lw-ambient, #authShell) with a gap/cut at the bottom
    // the instant any input was focused — the full-bleed elements stayed
    // sized to the old, pre-keyboard height. visualViewport.height does
    // track the real, keyboard-aware visible height, so this pipes it
    // into a CSS var those elements read instead. Runs everywhere (not
    // just standalone) since it's a no-op improvement in a normal tab. ----
    function bindViewportHeightSync() {
        if (!window.visualViewport) return;
        const root = document.documentElement;
        const sync = () => {
            // Kept steady by services/keyboard.js while the keyboard is up.
            if (window.LWKeyboard) { window.LWKeyboard.refresh(); return; }
            root.style.setProperty('--lw-viewport-height', `${window.visualViewport.height}px`);
        };
        sync();
        window.visualViewport.addEventListener('resize', sync);
        window.visualViewport.addEventListener('scroll', sync);
    }

    function prefillFromPriorAttempt() {
        try {
            const saved = JSON.parse(localStorage.getItem('signupUser') || 'null');
            if (!saved) return;
            if (saved.name) nameInput.value = saved.name;
            if (saved.emailPhone) emailPhoneInput.value = saved.emailPhone;
            if (notifyUpdatesInput && typeof saved.wantsAlerts === 'boolean') {
                notifyUpdatesInput.checked = saved.wantsAlerts;
            }
        } catch {
            // Ignore malformed/missing data — form just starts blank.
        }
    }

    function setLoading(isLoading) {
        if (!submitBtn) return;
        submitBtn.classList.toggle('is-loading', isLoading);
        submitBtn.disabled = isLoading;
    }

    async function requestPushIfWanted() {
        if (notifyUpdatesInput?.checked && typeof window.enableLightWatchPush === 'function') {
            try {
                await window.enableLightWatchPush();
            } catch (err) {
                console.error('Push opt-in failed (continuing signup):', err);
            }
        }
    }

    async function handleSignup() {
        const place = residence?.place;
        const userData = {
            name: nameInput.value.trim(),
            emailPhone: emailPhoneInput.value.trim(),
            region: place?.region?.name || '',
            city: place?.name || '',
            wantsAlerts: Boolean(notifyUpdatesInput?.checked),
            ...(residence ? { residentialLocation: window.LWGeo.confirmationBody(residence) } : {})
        };

        errorEl.textContent = "";

        if (!userData.name) {
            errorEl.textContent = "Full Name is required";
            nameInput.focus();
            return;
        }
        if (!userData.emailPhone) {
            errorEl.textContent = "Email or phone number is required";
            emailPhoneInput.focus();
            return;
        }

        const validEmail = isValidEmail(userData.emailPhone);
        const validPhone = isValidPhone(userData.emailPhone);

        if (!validEmail && !validPhone) {
            errorEl.textContent = "Enter a valid email or 10-digit phone number";
            emailPhoneInput.focus();
            return;
        }
        if (!residence) {
            errorEl.textContent = "Choose and confirm where you live";
            openLocationDiscovery();
            return;
        }

        await requestPushIfWanted();

        setLoading(true);

        try {
            // Cloudflare Turnstile before an OTP is sent (never instead of it).
            const turnstileToken = await window.LWSecurity.getTurnstileToken('signup');
            const response = await fetchWithBackendTimeout(`${API_URL}/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...userData, turnstileToken })
            });

            const result = await response.json();

            if (!response.ok) {
                errorEl.textContent = result.error || "Something went wrong";
                setLoading(false);
                return;
            }

            localStorage.setItem("userIdentifier", result.emailPhone);
            localStorage.setItem("maskedContact", result.maskedContact);
            localStorage.setItem("verificationId", result.verificationId || "");
            sessionStorage.removeItem("verificationId");
            localStorage.setItem("signupUser", JSON.stringify(userData));
            localStorage.setItem("rememberMePending", "true");
            sessionStorage.setItem('lw_signin_origin', 'signup');

            showPageTransitionOverlay('Setting up verification…');
            setTimeout(() => {
                hidePageTransitionOverlay();
                window.LWRouter.navigate('verification');
            }, 260);

        } catch (error) {
            console.error("Signup failed:", error);
            errorEl.textContent = getBackendErrorMessage(error);
            setLoading(false);
        }
    }

    // ---- Full Name: auto Title Case + block emoji input ----
    function bindNameFormatting() {
        if (!nameInput) return;

        function toTitleCase(str) {
            return str.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
        }

        nameInput.addEventListener('input', () => {
            const start = nameInput.selectionStart;
            const before = nameInput.value;
            const stripped = before.replace(EMOJI_RE, '');
            const removedBeforeCaret = before.slice(0, start).replace(EMOJI_RE, '').length;
            nameInput.value = toTitleCase(stripped);
            try { nameInput.setSelectionRange(removedBeforeCaret, removedBeforeCaret); } catch {}
        });
    }

    // ---- City / Town: search-as-you-type + "use my location", both via
    // the shared picker (js/utils/location-picker.js) so this behaves
    // identically to the account page's city editor. ----
    function paintResidence() {
        const btn = document.getElementById('signupLocationBtn');
        const nameEl = document.getElementById('signupLocationName');
        const contextEl = document.getElementById('signupLocationContext');
        const actionEl = document.getElementById('signupLocationAction');
        const hintEl = document.getElementById('signupLocationHint');
        if (!btn || !nameEl) return;
        const place = residence?.place;
        btn.classList.toggle('is-set', Boolean(place));
        if (place) {
            nameEl.textContent = place.name + (residence.unlistedAreaName ? ` · ${residence.unlistedAreaName}` : '');
            nameEl.classList.remove('is-placeholder');
            contextEl.textContent = place.context || '';
            contextEl.hidden = !place.context;
            actionEl.textContent = 'Change';
            btn.setAttribute('aria-label', `Residential location: ${place.label}. Tap to change`);
            hintEl.textContent = "Confirmed. Used for your area's electricity status and alerts.";
        } else {
            nameEl.textContent = 'Where do you live?';
            nameEl.classList.add('is-placeholder');
            contextEl.hidden = true;
            actionEl.textContent = 'Find';
            btn.setAttribute('aria-label', 'Choose your residential location');
            hintEl.textContent = 'Use your location or search for your town, community or neighbourhood.';
        }
    }

    function openLocationDiscovery() {
        if (!window.LWLocationDiscovery) return;
        document.activeElement?.blur?.();
        window.LWLocationDiscovery.open({
            appearance: 'dark',
            title: 'Where do you live?',
            subtitle: 'Your residential area sets the electricity status, outage alerts and news you see.',
            confirmLabel: 'Confirm location',
            onConfirm: (confirmation) => {
                residence = confirmation;
                errorEl.textContent = '';
                paintResidence();
            }
        });
    }

    function bindLocationField() {
        document.getElementById('signupLocationBtn')?.addEventListener('click', openLocationDiscovery);
        paintResidence();
    }

    function bindCustomRouteLinks() {
        document.querySelectorAll('#view-signup [data-route-custom]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const target = el.dataset.routeCustom;
                if (target) window.LWRouter.navigate(target);
            });
        });
    }

    function mount() {
        if (isMounted) return;
        isMounted = true;

        nameInput = document.getElementById('name');
        emailPhoneInput = document.getElementById('email-phone');
        notifyUpdatesInput = document.getElementById('notifyUpdates');
        form = document.getElementById('signupForm');
        errorEl = document.getElementById('email_phone-error');
        submitBtn = document.getElementById('signUpBtn');

        prefillFromPriorAttempt();
        bindNameFormatting();
        bindLocationField();
        bindCustomRouteLinks();
        bindViewportHeightSync();

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            if (submitBtn?.disabled) return;
            handleSignup();
        });

        document.getElementById('view-signup')?.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !submitBtn?.disabled) {
                e.preventDefault();
                form.requestSubmit();
            }
        });

        if (notifyUpdatesInput) {
            notifyUpdatesInput.addEventListener('change', () => {
                if (!notifyUpdatesInput.checked) return;
                if (typeof window.enableLightWatchPush === 'function') {
                    window.enableLightWatchPush();
                }
            });
        }
    }

    // ============================================================
    //  show() / hide() — called by the router when this view becomes
    //  visible or hidden.
    //
    //  This used to force a pile of inline styles (display:block,
    //  height:auto, etc.) onto html/body/#authShell/#view-signup to
    //  "fix" scrolling. That was the actual bug behind the view not
    //  stretching full-height on mobile: signup.css already handles
    //  height/scroll declaratively via `:has(#view-signup:not([hidden]))`,
    //  which depends on #view-signup staying `display: flex` — but the
    //  inline `display: 'block'` set here overrode that (inline styles
    //  beat stylesheet rules), breaking the flex chain `.signup-main`
    //  relies on to fill the screen. CSS already owns this now, so
    //  show()/hide() just handle the one thing that IS this view's
    //  concern: the login-view leftover class.
    // ============================================================

    function show() {
        document.body.classList.remove('login-active');
    }

    function hide() {
        // Nothing to reset — show() no longer sets anything outside
        // this view's own styles.
    }

    window.LWViews = window.LWViews || {};
    window.LWViews.signup = { mount, show, hide };
})();