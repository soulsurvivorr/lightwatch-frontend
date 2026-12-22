// ============================================================
//  VIEWS/ACCOUNT-MOBILE.JS
//  The Account tab arranged and worded like the mobile app
//  (mobile AccountScreen.tsx):
//
//    profile card  (Contact · Location · Chat handle · Member since)
//    My locations
//    Notifications (Power at your places · Reminders · Community chat)
//    Display       (Appearance · Home screen · Community report chat ·
//                   Comfort & data)
//    Recent chat activity · About & support (Delete account is its last,
//    closed row) · Sign out
//
//  Nothing is re-wired: every switch keeps its id and its handler in
//  account.js. This file only re-orders cards and replaces labels.
// ============================================================

(function () {
    // Existing web title  ->  [phone title, phone description]
    const ROWS = {
        'Outage alerts in my area': ['Light goes off', 'As soon as neighbours report it, or when a scheduled ECG cut starts.'],
        'Power restored alerts': ['Light comes back', "So you don't have to keep checking whether it's back."],
        'Outage news alerts': ['Planned outages & news', 'When ECG announces maintenance that lists {town}, with the date and time, plus major outage news.'],
        'Daily check-in reminder': ['Daily check-in', "One “Do you still have light?” nudge a day, so your area's status stays fresh."],
        'Replies & @mentions': ['Replies & @mentions', 'When someone replies to you or mentions you — even with Everyone chat muted.'],
        'Mute Everyone-audience chat': ['Mute Everyone chat', 'No pushes for ordinary messages sent to Everyone.'],
        'Theme mode': ['Theme', "System follows your phone's light or dark setting."],
        'Home outage summary': ['Outage summary', 'Show how often light goes off and for how long on Home.'],
        'Larger report text': ['Text size', 'Easier reading for longer reports.'],
        'Simplified motion': ['Reduce motion', 'Fewer transitions and pulsing effects.'],
        'Data saver': ['Data saver', 'Lower-resolution images and no auto-playing previews on mobile data.'],
    };
    const GROUPS = {
        'Your location': 'Power at your places',
        'News & official updates': 'Reminders',
        'Community Report chat': 'Community chat',
        'Community reports': 'Community report chat',
        'Comfort & data use': 'Comfort & data',
    };

    function town() {
        try { return (typeof getSession === 'function' && getSession()?.user?.city) || 'your town'; } catch (_) { return 'your town'; }
    }

    function apply() {
        const view = document.getElementById('view-account');
        if (!view || view.dataset.mobileLayout === '1') return;
        const notif = document.getElementById('accountNotificationsCard');
        if (!notif) return;
        view.dataset.mobileLayout = '1';
        view.classList.add('am-page');

        // Notifications above Display.
        const display = [...view.querySelectorAll('.card')].find((c) => c.querySelector('.card__title')?.textContent.trim() === 'Display');
        if (display && display.parentNode === notif.parentNode) display.parentNode.insertBefore(notif, display);

        view.querySelectorAll('.pref-row__title').forEach((el) => {
            const next = ROWS[el.textContent.trim()];
            if (!next) return;
            el.textContent = next[0];
            const sub = el.parentElement.querySelector('.pref-row__sub');
            if (sub) sub.textContent = next[1].replace('{town}', town());
        });
        view.querySelectorAll('.pref-group__title').forEach((el) => {
            const next = GROUPS[el.textContent.trim()];
            if (next) el.textContent = next;
        });

        // Daily check-in belongs under Reminders, planned outages & news
        // under Power at your places (the phone's grouping).
        const group = (title) => [...notif.querySelectorAll('.pref-group')].find((g) => g.querySelector('.pref-group__title')?.textContent.trim() === title);
        const rowOf = (id) => document.getElementById(id)?.closest('.pref-row');
        const power = group('Power at your places');
        const reminders = group('Reminders');
        const news = rowOf('prefOutageNewsAlerts') || [...notif.querySelectorAll('.pref-row')].find((r) => r.querySelector('.pref-row__title')?.textContent.trim() === 'Planned outages & news');
        const daily = [...notif.querySelectorAll('.pref-row')].find((r) => r.querySelector('.pref-row__title')?.textContent.trim() === 'Daily check-in');
        if (power && reminders && news && daily) {
            power.appendChild(news);
            reminders.appendChild(daily);
        }

        // Card headings and their one-line descriptions, as on the phone.
        const CARDS = {
            'Recent chat activity': ['Activity & bookmarks', 'Messages, saved news, likes, reposts and muted accounts'],
            'About & support': ['About & support', 'Service information, reporting guidance and customer support'],
        };
        view.querySelectorAll('.card__title').forEach((el) => {
            const next = CARDS[el.textContent.trim()];
            if (!next) return;
            el.textContent = next[0];
            const meta = el.parentElement.querySelector('.card__meta');
            if (meta) meta.textContent = next[1];
        });
        // Display's subtitle says what is set: "Dark theme · Default text".
        const themeSelect = document.getElementById('prefThemeSelect');
        const largeText = document.getElementById('prefLargerText');
        const displayMeta = display?.querySelector('.card__meta');
        const paintDisplayMeta = () => {
            if (!displayMeta) return;
            const mode = themeSelect?.value === 'device' ? 'System' : themeSelect?.value === 'light' ? 'Light' : 'Dark';
            displayMeta.textContent = `${mode} theme · ${largeText?.checked ? 'Large' : 'Default'} text`;
        };
        paintDisplayMeta();
        themeSelect?.addEventListener('change', paintDisplayMeta);
        largeText?.addEventListener('change', paintDisplayMeta);
        setTimeout(paintDisplayMeta, 1200);

        // Settings the phone does not have (accent colour, card spacing,
        // compact cards) are folded away rather than removed: their saved
        // values keep working, and "More display options" brings them back.
        const extras = ['Primary accent', 'Home card spacing', 'Compact report cards']
            .map((title) => [...view.querySelectorAll('.pref-row__title')].find((el) => el.textContent.trim() === title)?.closest('.pref-row'))
            .filter(Boolean);
        if (extras.length && display && !display.querySelector('.am-more')) {
            extras.forEach((row) => row.classList.add('am-extra'));
            const more = document.createElement('button');
            more.type = 'button';
            more.className = 'am-more';
            more.setAttribute('aria-expanded', 'false');
            more.textContent = 'More display options';
            more.addEventListener('click', () => {
                const open = display.classList.toggle('am-extras-open');
                more.setAttribute('aria-expanded', open ? 'true' : 'false');
                more.textContent = open ? 'Fewer display options' : 'More display options';
            });
            (display.querySelector('.pref-group:last-of-type') || display).insertAdjacentElement('afterend', more);
        }

        // One "Location" row (town, region) in place of Region + City.
        const cityLabel = document.querySelector('#cityRowToggle .detail-row__label');
        if (cityLabel) cityLabel.textContent = 'Location';
        // The row reads "Town, Region", whichever script fills it in.
        const cityValue = document.getElementById('profileCity');
        const regionValue = document.getElementById('acctProfileRegion');
        const joinPlace = () => {
            const city = (cityValue?.textContent || '').trim();
            const region = (regionValue?.textContent || '').trim().replace(/\s+Region$/i, '');
            if (!city || city === '—' || !region || region === '—' || city.includes(',')) return;
            cityValue.textContent = `${city}, ${region}`;
        };
        if (cityValue && regionValue && window.MutationObserver) {
            const watch = new MutationObserver(joinPlace);
            watch.observe(cityValue, { childList: true, characterData: true, subtree: true });
            watch.observe(regionValue, { childList: true, characterData: true, subtree: true });
            joinPlace();
        }
        const intro = view.querySelector('.hero-banner__sub, .account-banner__sub');
        if (intro) intro.textContent = 'Manage your profile, preferences and locations.';
    }

    document.addEventListener('DOMContentLoaded', apply);
    window.addEventListener('lw:route-changed', apply);
    if (document.readyState !== 'loading') apply();
})();
