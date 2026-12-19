// ============================================================
//  SERVICES/KEYBOARD.JS
//  One place that decides how the app reacts to the on-screen
//  keyboard, so the screen stops jumping when a field is tapped.
//
//  What used to happen: every full-height layout (sign in, sign up,
//  the app shell) was sized from the *visible* height, so the moment
//  the keyboard opened the whole screen re-laid itself out into the
//  smaller space, and sign in / sign up were then pushed up by a
//  fixed -120px / -95px on top of that, whether or not the field was
//  actually covered.
//
//  What happens now:
//    1. Heights stay put. --app-vh and --lw-viewport-height keep the
//       height the screen had before the keyboard opened; the
//       keyboard simply covers the bottom of the screen.
//    2. Only if the field you tapped would be covered, the nearest
//       scrolling area is scrolled by exactly the hidden amount. If
//       nothing can scroll (the fixed sign-in layout), the form is
//       slid up by exactly that amount, smoothly, and slid back when
//       the keyboard closes.
//    3. <html> gets .lw-kb-open and --lw-kb-height while the keyboard
//       is up, for the few fixed bars that need to get out of the way.
//
//  Loaded before every other script that reads the viewport height.
// ============================================================

(function () {
    const root = document.documentElement;
    const vv = window.visualViewport || null;
    const GAP = 20;              // breathing room kept above the keyboard
    const MIN_KEYBOARD = 120;    // a shrink smaller than this is a toolbar, not a keyboard
    const SHIFT_TARGETS = '.login-box, .signup-wrap, [data-kb-shift]';

    let baseHeight = 0;          // visible height with no keyboard
    let baseWidth = 0;
    let open = false;
    let shifted = null;          // element currently slid up
    let shiftBy = 0;
    let revealTimer = null;

    const visibleHeight = () => (vv ? vv.height : window.innerHeight);
    const visibleTop = () => (vv ? vv.offsetTop : 0);

    function isEditable(el) {
        if (!el || el === document.body) return false;
        if (el.isContentEditable) return true;
        if (el.tagName === 'TEXTAREA') return !el.readOnly && !el.disabled;
        if (el.tagName !== 'INPUT' || el.readOnly || el.disabled) return false;
        return !/^(button|submit|reset|checkbox|radio|range|file|color|image|hidden)$/i.test(el.type || 'text');
    }

    function writeHeights() {
        root.style.setProperty('--app-vh', `${baseHeight}px`);
        root.style.setProperty('--lw-viewport-height', `${baseHeight}px`);
        // Screen-height classes used by the sign in / sign up / verify
        // styles in place of height media queries (which the keyboard
        // would flip on and off).
        const h = baseHeight;
        root.classList.toggle('lw-h-max560', h <= 560);
        root.classList.toggle('lw-h-max700', h <= 700);
        root.classList.toggle('lw-h-min800', h >= 800);
        root.classList.toggle('lw-h-max860', h <= 860);
        root.classList.toggle('lw-h-min1111', h >= 1111);
    }

    function clearShift() {
        if (shifted) shifted.style.translate = '';
        shifted = null;
        shiftBy = 0;
    }

    function scrollParent(el) {
        for (let node = el.parentElement; node && node !== document.body && node !== root; node = node.parentElement) {
            const flow = getComputedStyle(node).overflowY;
            if ((flow === 'auto' || flow === 'scroll') && node.scrollHeight > node.clientHeight + 1) return node;
        }
        const page = document.scrollingElement || root;
        const pageFlow = getComputedStyle(root).overflowY;
        if (pageFlow !== 'hidden' && pageFlow !== 'clip' && page.scrollHeight > page.clientHeight + 1) return page;
        return null;
    }

    // Bring the focused field just above the keyboard, moving nothing
    // if it is already in view.
    function reveal() {
        const field = document.activeElement;
        if (!open || !isEditable(field)) return;
        const rect = field.getBoundingClientRect();
        const keyboardTop = visibleTop() + visibleHeight();
        const hidden = Math.round(rect.bottom + GAP - keyboardTop);
        if (hidden <= 0) return;

        const scroller = scrollParent(field);
        if (scroller) {
            const room = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
            if (room >= hidden) {
                scroller.scrollBy({ top: hidden, behavior: 'smooth' });
                return;
            }
        }
        const target = field.closest(SHIFT_TARGETS);
        if (!target) {
            // Last resort: let the browser place it, once.
            try { field.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {}
            return;
        }
        if (shifted && shifted !== target) clearShift();
        // Never push the field itself off the top of the screen.
        const headroom = Math.max(0, Math.round(rect.top - visibleTop() - 12));
        shiftBy += Math.min(hidden, headroom);
        shifted = target;
        target.style.translate = `0 ${-shiftBy}px`;
    }

    function queueReveal(delay) {
        clearTimeout(revealTimer);
        revealTimer = setTimeout(reveal, delay);
    }

    function setOpen(next, keyboardHeight) {
        root.style.setProperty('--lw-kb-height', `${next ? Math.round(keyboardHeight) : 0}px`);
        if (next === open) return;
        open = next;
        root.classList.toggle('lw-kb-open', open);
        if (!open) clearShift();
        window.dispatchEvent(new CustomEvent('lw:keyboard', { detail: { open, height: next ? keyboardHeight : 0 } }));
    }

    function measure() {
        const height = visibleHeight();
        const width = window.innerWidth;
        const focused = isEditable(document.activeElement);

        // A turned phone or a resized window is a new screen, not a keyboard.
        if (!baseHeight || Math.abs(width - baseWidth) > 1) {
            baseWidth = width;
            baseHeight = height;
            writeHeights();
            setOpen(false, 0);
            return;
        }
        const lost = baseHeight - height;
        if (focused && lost > MIN_KEYBOARD) {
            setOpen(true, lost);
            queueReveal(60);
            return;
        }
        setOpen(false, 0);
        // With no field focused the height is the real one: follow it
        // (browser toolbars showing and hiding, split screen).
        if (!focused && Math.abs(height - baseHeight) > 1) {
            baseHeight = height;
            writeHeights();
        }
    }

    measure();
    setTimeout(measure, 300);
    if (vv) {
        vv.addEventListener('resize', measure);
        vv.addEventListener('scroll', () => { if (open) queueReveal(80); });
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', () => setTimeout(() => { baseHeight = 0; measure(); }, 250));
    document.addEventListener('focusin', (event) => {
        if (!isEditable(event.target)) return;
        // Moving between fields with the keyboard already up.
        if (open) queueReveal(60);
    });
    document.addEventListener('focusout', () => {
        setTimeout(() => { if (!isEditable(document.activeElement)) measure(); }, 120);
    });

    window.LWKeyboard = {
        isOpen: () => open,
        stableHeight: () => baseHeight || visibleHeight(),
        refresh: measure,
    };
})();
