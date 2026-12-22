// ============================================================
//  VIEWS/REPORT-SHEETS.JS
//  The full-screen pages the mobile app opens from the Report tab
//  (ported from mobile report/ReportParts.tsx):
//
//    Thread   — a report in full, with its replies and quotes and a
//               reply bar                       (PostDetailSheet)
//    Profile  — anyone's reporter profile, and your own, with the
//               "Report it right" cover          (UserProfileSheet)
//    Search   — Posts and Accounts               (SearchOverlay)
//
//  Opened from: tapping a report card (thread), an avatar or @handle
//  (profile), the header's search button (search) and the header's
//  own-avatar button (your profile).
//
//  Every list comes from the backend; nothing here is made up:
//    GET  /chats?scope=all&profileHandle=   GET /chats?scope=all
//    GET  /chats/:id/comments               GET /chats?quoteOf=
//    POST /chats/:id/comments               POST /chats/:id/like
//    GET  /accounts/search|featured|following
//    POST|PATCH|DELETE /accounts/:handle/follow
//    GET  /chats/trends                     POST /users/report
// ============================================================

(function () {
    const RECENT_KEY = 'lw_report_recent_searches';
    const ACCENT = '#4A90D9';
    const CATEGORY = {
        outage: { label: 'Outage', color: '#f2555c' },
        restored: { label: 'Restored', color: '#2fbf6e' },
        review: { label: 'Under review', color: '#d6a24a' },
        maintenance: { label: 'Maintenance', color: '#4a90d9' },
    };
    const TIPS = [
        ['Be precise', '#3DD9C2', 'Name your exact area, street or landmark.', '"Near Kejetia market" points ECG crews to the right transformer faster than just "Kumasi".'],
        ['Be timely', '#F2B33D', 'Report as soon as the lights go off.', 'The first reports show when and where a fault began, so engineers can trace it quickly.'],
        ['Get noticed', '#4A90D9', 'Many reports from one area raise the alarm.', 'A cluster of reports stands out on the map and pushes the outage up the list for attention.'],
        ['Be accurate', '#3DD9C2', 'Only report what you can see yourself.', 'Rumours and guesses bury real outages and make the community map harder to trust.'],
        ['Add proof', '#A78BFA', 'A photo of a fallen pole or sparking line helps.', 'Clear pictures show the danger and the cause, so the right team and equipment are sent.'],
        ['Close the loop', '#F2B33D', 'Report when power comes back, too.', 'Restoration reports show how long outages really last and which areas keep being missed.'],
        ['Stay safe', '#EF4444', 'Seen a hazard? Report it and keep clear.', 'Mark it as dangerous and call ECG on 0302 611 611. Never touch a fallen line.'],
        ['Describe it', '#3DD9C2', 'Say what happened: full outage, low voltage or flickering.', 'Different problems need different fixes. Details help ECG judge how urgent it is.'],
        ['Get noticed', '#4A90D9', 'Patterns in reports become evidence.', 'Repeated outages logged over weeks give your community a record to take to ECG and your assembly member.'],
        ['Confirm others', '#A78BFA', 'Same outage? Confirm it instead of posting again.', 'Confirmations make one report stronger without flooding the feed with duplicates.'],
        ['Be accurate', '#3DD9C2', 'Check if it is just your home first.', 'If neighbours still have light, check your meter or credit. It keeps area reports reliable.'],
        ['Get noticed', '#4A90D9', 'Trusted reporters get taken seriously.', 'A history of accurate reports gives your posts more weight when an outage needs attention.'],
    ];
    const ICON = {
        back: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
        more: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>',
        search: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
        send: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
        pin: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>',
        shield: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.600-1.600 8-6 8-11V5l-8-3Zm-1.200 13.600-3.400-3.400 1.400-1.400 2 2 4.400-4.400 1.400 1.400-5.800 5.800Z"/></svg>',
        people: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><circle cx="9" cy="8" r="3.500"/><path d="M2 19c.500-3.500 3.200-5.500 7-5.500s6.500 2 7 5.500H2Z"/><circle cx="17.500" cy="9" r="2.600"/><path d="M17.500 13.200c2.700 0 4.300 1.600 4.700 4.300h-4.300c-.300-1.700-1-3.100-2.200-4.100.600-.100 1.200-.200 1.800-.200Z"/></svg>',
        bell: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.500 7 2.500 7h-17S6 15 6 9ZM10 20a2 2 0 0 0 4 0"/></svg>',
        share: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.600"/><circle cx="6" cy="12" r="2.600"/><circle cx="18" cy="19" r="2.600"/><path d="m8.300 10.800 7.400-4.400M8.300 13.200l7.400 4.400"/></svg>',
        mute: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500H4ZM16 9.500l5 5M21 9.500l-5 5"/></svg>',
        check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>',
        add: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.600"/><path d="M3 19.500c.600-3.600 3.300-5.700 7-5.700 1.300 0 2.500.300 3.500.800M18 13v6M15 16h6"/></svg>',
        verified: '<svg viewBox="0 0 24 24" width="18" height="18" fill="#4A90D9"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.400 14.200-3.700-3.700 1.400-1.400 2.300 2.300 5.100-5.100 1.400 1.400-6.500 6.500Z"/></svg>',
    };

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const count = (n) => { n = Number(n) || 0; return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}K` : String(n); };
    const idOf = (c) => String(c?._id || c?.id || '');
    const session = () => { try { return typeof getSession === 'function' ? getSession() : null; } catch (_) { return null; } };
    const me = () => session()?.user || null;
    const myHandle = () => me()?.chatHandle || (() => { try { return localStorage.getItem('chatHandle') || ''; } catch (_) { return ''; } })();
    const sameHandle = (a, b) => String(a || '').replace(/^@/, '').toLowerCase() === String(b || '').replace(/^@/, '').toLowerCase();
    const toast = (m, ms) => window.lwToast?.(m, ms);
    const cleanText = (t) => String(t || '').replace(/\[(?:status|category|light)[:=][^\]]*\]/gi, '').trim();

    function ago(iso) {
        const t = Date.parse(iso || '');
        if (!t) return '';
        const s = Math.max(0, (Date.now() - t) / 1000);
        if (s < 60) return 'now';
        if (s < 3600) return `${Math.floor(s / 60)}m`;
        if (s < 86400) return `${Math.floor(s / 3600)}h`;
        if (s < 604800) return `${Math.floor(s / 86400)}d`;
        return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    }

    async function api(path, options) {
        const res = await fetch(`${API_URL}${path}`, options && options.body
            ? { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, body: JSON.stringify(options.body) }
            : options);
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
        return data;
    }

    // Reports seen so far, so a tapped card opens at once.
    const known = new Map();
    const remember = (list) => (Array.isArray(list) ? list : []).forEach((c) => { const id = idOf(c); if (id) known.set(id, { ...known.get(id), ...c }); });
    window.addEventListener('lw:chats-loaded', (e) => remember(e.detail?.chats));

    // ---------------- shared pieces ----------------
    function avatar(handle, url, size) {
        const el = document.createElement('span');
        el.className = 'rs-avatar';
        el.style.width = el.style.height = `${size}px`;
        if (url && /^(?:data:image\/|https?:\/\/)/i.test(url)) {
            const img = document.createElement('img');
            img.src = url; img.alt = ''; img.loading = 'lazy';
            el.appendChild(img);
        } else if (window.LWAvatar && handle) {
            window.LWAvatar.renderInto(el, handle);
            // Nothing drawn (unknown seed, or it styles only its own
            // class): fall back to the initial on a steady colour.
            if (!el.childNodes.length) {
                let hash = 0;
                for (let i = 0; i < handle.length; i++) hash = (hash * 31 + handle.charCodeAt(i)) >>> 0;
                el.style.background = `hsl(${hash % 360} 45% 38%)`;
                el.style.color = '#fff';
                el.style.fontSize = `${Math.round(size * 0.42)}px`;
                el.textContent = handle.slice(0, 1).toUpperCase();
            }
        } else {
            el.textContent = String(handle || '?').slice(0, 1).toUpperCase();
        }
        return el;
    }

    function richText(text) {
        return esc(text).replace(/(https?:\/\/[^\s<]+)|(@[a-zA-Z0-9_-]+)/g, (m, url, mention) => url
            ? `<a class="rs-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
            : `<button type="button" class="rs-mention" data-profile="${mention.slice(1)}">${mention}</button>`);
    }

    function mediaHtml(c) {
        const list = (Array.isArray(c.gallery) && c.gallery.length ? c.gallery : (c.media?.url ? [c.media] : [])).filter((m) => m?.url);
        if (!list.length) return '';
        return `<div class="rs-media rs-media--${Math.min(list.length, 4)}">${list.slice(0, 4).map((m) => m.kind === 'video'
            ? `<video src="${esc(m.url)}" controls playsinline preload="metadata"></video>`
            : `<img src="${esc(m.url)}" alt="" loading="lazy">`).join('')}</div>`;
    }

    function postHtml(c, opts) {
        opts = opts || {};
        const cat = CATEGORY[c.reportCategory];
        const handle = c.isEcg ? 'ECG' : `@${esc(c.handle)}`;
        const text = cleanText(c.text);
        const quoted = c.quote || c.quoted || null;
        const where = c.location && !/^(everyone|all areas|global|ghana)$/i.test(String(c.location).trim()) ? c.location : '';
        return `<article class="rs-post${opts.full ? ' rs-post--full' : ''}" data-thread="${esc(idOf(c))}"${cat ? ` style="--rs-cat:${cat.color}"` : ''}>
            ${c.repost?.handle || c.profileReposted ? `<div class="rs-post__repost">↻ Reposted${c.repost?.handle ? ` from @${esc(c.repost.handle)}` : ''}</div>` : ''}
            <header class="rs-post__head">
                <button type="button" class="rs-post__avatar" data-profile="${esc(c.handle)}" data-avatar="${esc(c.avatarUrl || c.avatarImage || '')}" aria-label="Open ${handle}'s profile"></button>
                <div class="rs-post__who">
                    <button type="button" class="rs-post__handle" data-profile="${esc(c.handle)}">${handle}</button>
                    <span class="rs-post__time">· ${esc(ago(c.createdAt))}</span>
                    ${where ? `<span class="rs-post__place">${ICON.pin}${esc(where)}</span>` : ''}
                </div>
                ${cat ? `<span class="rs-chip">${cat.label}</span>` : ''}
            </header>
            ${text ? `<p class="rs-post__text">${richText(text)}</p>` : ''}
            ${mediaHtml(c)}
            ${quoted?.handle ? `<div class="rs-quoted" data-thread="${esc(quoted.chatId || '')}"><b>@${esc(quoted.handle)}</b><p>${esc(cleanText(quoted.text))}</p></div>` : ''}
            ${c.article?.url ? `<a class="rs-article" href="${esc(c.article.url)}" target="_blank" rel="noopener noreferrer">${c.article.image ? `<img src="${esc(c.article.image)}" alt="" loading="lazy">` : ''}<span>${esc(c.article.title || c.article.url)}</span></a>` : ''}
            ${opts.full ? '' : `<footer class="rs-post__foot"><span>💬 ${count(c.commentCount)}</span><span>↻ ${count((c.repostCount || 0) + (c.quoteCount || 0))}</span><span>♥ ${count(c.likeCount)}</span></footer>`}
        </article>`;
    }

    function hydrate(root) {
        root.querySelectorAll('.rs-post__avatar:empty, .rs-row__avatar:empty').forEach((slot) => {
            slot.appendChild(avatar(slot.dataset.profile, slot.dataset.avatar, Number(slot.dataset.size) || 38));
        });
    }

    const empty = (title, body) => `<div class="rs-empty"><strong>${esc(title)}</strong>${body ? `<span>${esc(body)}</span>` : ''}</div>`;
    const loading = () => '<div class="rs-loading"><i></i><i></i><i></i></div>';

    // ---------------- sheet stack ----------------
    const stack = [];
    function openSheet(className, html) {
        const el = document.createElement('section');
        el.className = `rs-sheet ${className}`;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.innerHTML = html;
        document.body.appendChild(el);
        stack.push(el);
        document.documentElement.classList.add('rs-open');
        requestAnimationFrame(() => el.classList.add('is-open'));
        el.addEventListener('click', onSheetClick);
        return el;
    }
    function closeTop() {
        const el = stack.pop();
        if (!el) return false;
        el.classList.remove('is-open');
        el._cleanup?.();
        setTimeout(() => el.remove(), 240);
        if (!stack.length) document.documentElement.classList.remove('rs-open');
        return true;
    }
    function onSheetClick(e) {
        if (e.target.closest('[data-close]')) { closeTop(); return; }
        const link = e.target.closest('a, video, input, textarea');
        if (link) return;
        const profile = e.target.closest('[data-profile]');
        if (profile) { e.stopPropagation(); openProfile(profile.dataset.profile, profile.dataset.avatar); return; }
        const action = e.target.closest('[data-act]');
        if (action) return; // handled by the sheet's own listener
        const thread = e.target.closest('[data-thread]');
        if (thread && thread.dataset.thread && !thread.classList.contains('rs-post--full')) openThread(thread.dataset.thread);
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.length) { e.stopPropagation(); closeTop(); } }, true);

    // ---------------- Thread ----------------
    async function findChat(id) {
        if (known.has(id)) return known.get(id);
        const uid = me()?.id ? `&userId=${encodeURIComponent(me().id)}` : '';
        remember(await api(`/chats?scope=all${uid}`).catch(() => []));
        return known.get(id) || null;
    }

    function openThread(id) {
        if (!id) return;
        const sheet = openSheet('rs-thread', `
            <header class="rs-bar"><button type="button" class="rs-bar__btn" data-close aria-label="Back">${ICON.back}</button>
                <div class="rs-bar__title"><strong>Report</strong><span data-sub></span></div></header>
            <div class="rs-scroll" data-body>${loading()}</div>
            <form class="rs-reply" data-reply data-kb-shift>
                <div class="rs-reply__to" data-to hidden><span></span><button type="button" data-act="clear-to" aria-label="Cancel">×</button></div>
                <div class="rs-reply__row"><textarea rows="1" maxlength="240" placeholder="Write a reply…" aria-label="Write a reply"></textarea>
                <button type="submit" class="rs-reply__send" aria-label="Send reply" disabled>${ICON.send}</button></div>
            </form>`);
        const body = sheet.querySelector('[data-body]');
        const form = sheet.querySelector('[data-reply]');
        const input = form.querySelector('textarea');
        const send = form.querySelector('.rs-reply__send');
        const toBox = form.querySelector('[data-to]');
        let chat = null, tab = 'replies', replies = null, quotes = null, replyTo = null;

        const paintList = () => {
            const host = body.querySelector('[data-list]');
            if (!host) return;
            const list = tab === 'replies' ? replies : quotes;
            if (list === null) { host.innerHTML = loading(); return; }
            if (!list.length) {
                host.innerHTML = tab === 'replies' ? empty('No replies yet', 'Be the first to comment on this report.') : empty('No quotes yet', 'Nobody has added their own take on this one.');
                return;
            }
            host.innerHTML = tab === 'quotes' ? list.map((q) => postHtml(q)).join('') : list.map((c) => `
                <div class="rs-comment" data-comment="${esc(idOf(c))}">
                    <button type="button" class="rs-row__avatar" data-profile="${esc(c.handle)}" data-avatar="${esc(c.avatarUrl || c.avatarImage || '')}" data-size="32" aria-label="Open profile"></button>
                    <div class="rs-comment__body">
                        <div class="rs-comment__who"><button type="button" class="rs-post__handle" data-profile="${esc(c.handle)}">${c.isEcg ? 'ECG' : `@${esc(c.handle)}`}</button><span class="rs-post__time">· ${esc(ago(c.createdAt))}</span></div>
                        ${c.replyToComment?.handle ? `<div class="rs-comment__to">Replying to @${esc(c.replyToComment.handle)}</div>` : ''}
                        ${c.text ? `<p class="rs-post__text">${richText(c.text)}</p>` : ''}
                        ${mediaHtml(c)}
                        <div class="rs-comment__acts"><button type="button" data-act="reply" data-handle="${esc(c.handle)}" data-id="${esc(idOf(c))}">Reply</button></div>
                    </div>
                </div>`).join('');
            hydrate(host);
        };

        const paint = () => {
            if (!chat) { body.innerHTML = empty('This report is no longer available', 'It may have been deleted.'); form.hidden = true; return; }
            const where = chat.location && !/^(everyone|all areas|global)$/i.test(chat.location) ? chat.location : '';
            sheet.querySelector('[data-sub]').textContent = [where, ago(chat.createdAt)].filter(Boolean).join(' · ');
            body.innerHTML = `${postHtml(chat, { full: true })}
                <div class="rs-counts">
                    <button type="button" data-act="tab" data-tab="replies"><b>${count(chat.commentCount)}</b>Replies</button>
                    <span><b>${count(chat.repostCount)}</b>Reposts</span>
                    <button type="button" data-act="tab" data-tab="quotes"><b>${count(chat.quoteCount)}</b>Quotes</button>
                    <button type="button" data-act="like" class="${chat.liked ? 'is-on' : ''}"><b>${count(chat.likeCount)}</b>Likes</button>
                </div>
                <div class="rs-seg" role="tablist">
                    <button type="button" data-act="tab" data-tab="replies" class="${tab === 'replies' ? 'is-active' : ''}">Replies</button>
                    <button type="button" data-act="tab" data-tab="quotes" class="${tab === 'quotes' ? 'is-active' : ''}" ${chat.quoteCount ? '' : 'disabled'}>${chat.quoteCount ? 'Quotes' : 'No quotes yet'}</button>
                </div>
                <div data-list></div>`;
            hydrate(body);
            paintList();
        };

        const load = (which) => {
            const path = which === 'replies' ? `/chats/${encodeURIComponent(id)}/comments` : `/chats?quoteOf=${encodeURIComponent(id)}`;
            api(path).then((d) => { if (which === 'replies') replies = Array.isArray(d) ? d : []; else quotes = Array.isArray(d) ? d : []; })
                .catch(() => { if (which === 'replies') replies = []; else quotes = []; })
                .finally(paintList);
        };

        sheet.addEventListener('click', async (e) => {
            const act = e.target.closest('[data-act]');
            if (!act) return;
            const kind = act.dataset.act;
            if (kind === 'tab') {
                if (act.disabled) return;
                tab = act.dataset.tab;
                sheet.querySelectorAll('.rs-seg button').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
                if (tab === 'quotes' && quotes === null) load('quotes');
                paintList();
            } else if (kind === 'like') {
                const uid = me()?.id;
                if (!uid) { toast('Sign in to like reports.'); return; }
                try {
                    const d = await api(`/chats/${encodeURIComponent(id)}/like`, { method: 'POST', body: { userId: uid, notify: true } });
                    chat.liked = !!d.liked; chat.likeCount = Number(d.likeCount) || 0;
                    act.classList.toggle('is-on', chat.liked);
                    act.querySelector('b').textContent = count(chat.likeCount);
                } catch (_) { toast('Could not update like. Try again.'); }
            } else if (kind === 'reply') {
                replyTo = { id: act.dataset.id, handle: act.dataset.handle };
                toBox.hidden = false;
                toBox.querySelector('span').textContent = `Replying to @${replyTo.handle}`;
                if (!input.value.trim()) input.value = `@${replyTo.handle} `;
                input.focus();
                send.disabled = !input.value.trim();
            } else if (kind === 'clear-to') {
                replyTo = null; toBox.hidden = true;
            }
        });

        input.addEventListener('input', () => {
            send.disabled = !input.value.trim();
            input.style.height = 'auto';
            input.style.height = `${Math.min(input.scrollHeight, 110)}px`;
        });
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = input.value.trim();
            const user = me();
            if (!text) return;
            if (!user?.id) { toast('Sign in to reply.'); return; }
            send.disabled = true;
            try {
                const saved = await api(`/chats/${encodeURIComponent(id)}/comments`, { method: 'POST', body: {
                    userId: user.id, handle: user.chatHandle || user.name, text,
                    ...(replyTo && text.toLowerCase().startsWith(`@${replyTo.handle.toLowerCase()}`) ? { toCommentId: replyTo.id } : {}),
                } });
                replies = [...(replies || []), saved && saved.text ? saved : { handle: user.chatHandle || user.name, text, createdAt: new Date().toISOString(), avatarUrl: user.avatarImage }];
                chat.commentCount = (chat.commentCount || 0) + 1;
                input.value = ''; input.style.height = 'auto';
                replyTo = null; toBox.hidden = true;
                tab = 'replies';
                paint();
                body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
            } catch (err) {
                toast(err.message || 'Could not send your reply. Try again.', 4000);
                send.disabled = false;
            }
        });

        findChat(id).then((c) => { chat = c ? { ...c } : null; paint(); if (chat) load('replies'); });
    }

    // ---------------- Profile ----------------
    function coverHtml(handle) {
        let hash = 0;
        for (let i = 0; i < handle.length; i++) hash = (hash * 31 + handle.charCodeAt(i)) >>> 0;
        return `<div class="rs-cover" data-act="next-tip" data-tip="${hash % TIPS.length}" role="button" tabindex="0">
            <div class="rs-cover__eyebrow">REPORT IT RIGHT</div>
            <div class="rs-cover__fact"><span class="rs-cover__icon"></span><div><span class="rs-cover__tag"></span><strong></strong><p></p></div></div>
            <div class="rs-cover__track"><i></i></div></div>`;
    }
    function paintTip(cover) {
        const tip = TIPS[Number(cover.dataset.tip) % TIPS.length];
        cover.style.setProperty('--tip', tip[1]);
        cover.querySelector('.rs-cover__tag').textContent = tip[0];
        cover.querySelector('strong').textContent = tip[2];
        cover.querySelector('p').textContent = tip[3];
        cover.setAttribute('aria-label', `Reporting tip: ${tip[2]} ${tip[3]} Tap for the next tip.`);
        const bar = cover.querySelector('.rs-cover__track i');
        bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
        const fact = cover.querySelector('.rs-cover__fact');
        fact.classList.remove('is-in'); void fact.offsetWidth; fact.classList.add('is-in');
    }

    function openProfile(rawHandle, avatarUrl) {
        const handle = String(rawHandle || '').replace(/^@/, '').trim();
        if (!handle) return;
        const own = sameHandle(handle, myHandle());
        const isEcg = handle.toUpperCase() === 'ECG';
        const sheet = openSheet('rs-profile', `
            <div class="rs-scroll" data-body>
                ${coverHtml(handle)}
                <div class="rs-id">
                    <span class="rs-id__ring" data-avatar></span>
                    <div class="rs-id__handle"><strong>${isEcg ? 'ECG' : `@${esc(handle)}`}</strong><span data-verified></span></div>
                    ${isEcg ? '<div class="rs-id__sub">Electricity Company of Ghana · @ECG</div>' : ''}
                    <div class="rs-badges" data-badges></div>
                    <div class="rs-id__sub" data-since></div>
                    <div class="rs-actions" data-actions></div>
                </div>
                <div data-following></div>
                <div class="rs-stats" data-stats></div>
                <div class="rs-seg rs-seg--profile" data-tabs></div>
                <div class="rs-list" data-list>${loading()}</div>
            </div>
            <div class="rs-topbar"><button type="button" class="rs-topbtn" data-close aria-label="Close profile">${ICON.back}</button>
                <button type="button" class="rs-topbtn" data-act="menu" aria-label="Profile options" aria-haspopup="true">${ICON.more}</button></div>
            <div class="rs-menu" data-menu hidden></div>`);
        const cover = sheet.querySelector('.rs-cover');
        paintTip(cover);
        const timer = setInterval(() => { cover.dataset.tip = String((Number(cover.dataset.tip) + 1) % TIPS.length); paintTip(cover); }, 9000);
        sheet._cleanup = () => clearInterval(timer);
        const ring = sheet.querySelector('[data-avatar]');
        ring.appendChild(avatar(handle, avatarUrl || (own ? me()?.avatarImage : ''), 86));

        let items = null, info = null, tab = 'posts', following = null;
        const isReply = (c) => !!c.replyTo;
        const isRepost = (c) => !!c.repost || !!c.profileReposted;

        const paintActions = () => {
            const canFollow = !own && !!info && !!me()?.id;
            sheet.querySelector('[data-actions]').innerHTML = `
                ${canFollow ? `<button type="button" class="${info.following ? 'rs-btn rs-btn--wide' : 'rs-btn rs-btn--primary'}" data-act="follow">${info.following ? ICON.check : ICON.add}<span>${info.following ? 'Following' : 'Follow'}</span></button>` : ''}
                ${canFollow && info.following ? `<button type="button" class="rs-btn${info.notify ? ' is-on' : ''}" data-act="bell" aria-label="${info.notify ? 'Stop' : 'Get'} notifications when they post" aria-pressed="${info.notify ? 'true' : 'false'}">${ICON.bell}</button>` : ''}
                <button type="button" class="${canFollow ? 'rs-btn' : 'rs-btn rs-btn--primary'}" data-act="share" aria-label="Share profile">${ICON.share}${canFollow ? '' : '<span>Share profile</span>'}</button>
                ${own || isEcg ? '' : `<button type="button" class="rs-btn" data-act="mute">${ICON.mute}<span>Mute</span></button>`}`;
        };
        const paintHead = () => {
            const ownPosts = (items || []).filter((c) => !isReply(c) && !isRepost(c));
            const dates = (items || []).map((c) => Date.parse(c.createdAt || '')).filter(Boolean);
            const area = info?.area || ownPosts.find((c) => c.location && !/^(everyone|all areas|global)$/i.test(c.location))?.location || '';
            sheet.querySelector('[data-verified]').innerHTML = info?.verified || isEcg ? ICON.verified : '';
            sheet.querySelector('[data-badges]').innerHTML =
                (isEcg ? `<span class="rs-badge" style="--b:#E0A526">${ICON.shield}Official ECG account</span>`
                    : info?.kind === 'media' ? `<span class="rs-badge rs-badge--plain">${info.placeholder ? 'Media outlet · sample account' : 'Media outlet'}</span>`
                    : `<span class="rs-badge" style="--b:${ACCENT}">${ICON.shield}Community reporter</span>`) +
                (typeof info?.followers === 'number' ? `<span class="rs-badge rs-badge--plain">${ICON.people}${count(info.followers)} ${info.followers === 1 ? 'follower' : 'followers'}</span>` : '') +
                (area && !isEcg ? `<span class="rs-badge" style="--b:#D6A24A">${ICON.pin}${esc(area)}</span>` : '');
            const first = dates.length ? new Date(Math.min(...dates)) : null;
            const last = ownPosts.length ? ownPosts.map((c) => c.createdAt).sort().pop() : null;
            sheet.querySelector('[data-since]').textContent = [
                first ? `Reporting since ${first.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}` : '',
                last ? `Last report ${ago(last)}` : '',
            ].filter(Boolean).join('  ·  ');
            const sums = { posts: ownPosts.length, comments: (items || []).filter(isReply).length, reposts: (items || []).filter(isRepost).length };
            sheet.querySelector('[data-stats]').innerHTML = [['Reports', sums.posts], ['Replies', sums.comments], ['Reposts', sums.reposts]]
                .map(([label, value]) => `<div><b>${count(value)}</b><span>${label}</span></div>`).join('');
            sheet.querySelector('[data-tabs]').innerHTML = [['posts', 'Reports', sums.posts], ['comments', 'Replies', sums.comments], ['reposts', 'Reposts', sums.reposts]]
                .map(([key, label, n]) => `<button type="button" data-act="ptab" data-tab="${key}" class="${tab === key ? 'is-active' : ''}">${label}<i>${count(n)}</i></button>`).join('');
            paintActions();
        };
        const paintList = () => {
            const host = sheet.querySelector('[data-list]');
            if (items === null) { host.innerHTML = loading(); return; }
            const visible = items.filter((c) => tab === 'comments' ? isReply(c) : tab === 'reposts' ? isRepost(c) : !isReply(c) && !isRepost(c));
            host.innerHTML = visible.length ? visible.map((c) => postHtml(c)).join('')
                : empty(tab === 'posts' ? 'No reports yet' : tab === 'comments' ? 'No replies yet' : 'No reposts yet', 'Activity from this reporter will appear here.');
            hydrate(host);
        };
        const paintFollowing = () => {
            const host = sheet.querySelector('[data-following]');
            if (!own || following === null) { host.innerHTML = ''; return; }
            host.innerHTML = `<div class="rs-following"><div class="rs-following__head">ACCOUNTS YOU FOLLOW${following.length ? ` · ${following.length}` : ''}</div>${
                following.length ? `<div class="rs-following__row">${following.map((a) => `<button type="button" class="rs-following__item" data-profile="${esc(a.handle)}" data-avatar="${esc(a.avatarUrl || '')}"><span class="rs-row__avatar" data-profile="${esc(a.handle)}" data-avatar="${esc(a.avatarUrl || '')}" data-size="48"></span><small>${esc(a.kind === 'ecg' ? 'ECG' : a.name || `@${a.handle}`)}</small></button>`).join('')}</div>`
                    : '<p>You don’t follow anyone yet. Open Search, then Accounts, to find ECG and other reporters.</p>'}</div>`;
            hydrate(host);
        };

        const menu = sheet.querySelector('[data-menu]');
        const followPath = `/accounts/${encodeURIComponent(handle)}/follow`;
        sheet.addEventListener('click', async (e) => {
            const act = e.target.closest('[data-act]');
            if (!menu.hidden && !e.target.closest('[data-menu]') && act?.dataset.act !== 'menu') menu.hidden = true;
            if (!act) return;
            const kind = act.dataset.act;
            if (kind === 'next-tip') { cover.dataset.tip = String((Number(cover.dataset.tip) + 1) % TIPS.length); paintTip(cover); }
            else if (kind === 'ptab') { tab = act.dataset.tab; sheet.querySelectorAll('[data-tabs] button').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab)); paintList(); }
            else if (kind === 'share' || kind === 'menu-share') {
                menu.hidden = true;
                const message = `@${handle} on LightWatch community reports.`;
                if (navigator.share) navigator.share({ text: message }).catch(() => {});
                else { try { await navigator.clipboard.writeText(message); toast('Copied'); } catch (_) { toast(message); } }
            } else if (kind === 'follow') {
                if (!info) return;
                if (info.following && !window.confirm(`Unfollow ${isEcg ? 'ECG' : '@' + handle}? Their reports will stop showing in your notifications.`)) return;
                const before = { ...info };
                info = { ...info, following: !before.following, notify: false, followers: typeof before.followers === 'number' ? Math.max(0, before.followers + (before.following ? -1 : 1)) : before.followers };
                paintHead();
                try { await api(followPath, before.following ? { method: 'DELETE' } : { method: 'POST', body: {} }); }
                catch (err) { info = before; paintHead(); toast(err.message || 'Not saved', 4000); }
            } else if (kind === 'bell') {
                if (!info) return;
                const before = { ...info };
                info = { ...info, notify: !before.notify };
                paintActions();
                try { await api(followPath, { method: 'PATCH', body: { notify: info.notify } }); toast(info.notify ? 'You’ll be told when they post.' : 'Post alerts off.'); }
                catch (err) { info = before; paintActions(); toast(err.message || 'Not saved', 4000); }
            } else if (kind === 'mute' || kind === 'menu-mute') {
                menu.hidden = true;
                const uid = me()?.id;
                if (!uid) { toast('Sign in to mute accounts.'); return; }
                if (!window.confirm(`Mute @${handle}? Their reports will be hidden from your feed.`)) return;
                try {
                    const current = await api(`/user/${encodeURIComponent(uid)}/muted-handles`).catch(() => ({ handles: [] }));
                    const next = [...new Set([...(current?.handles || []), handle])];
                    await api(`/user/${encodeURIComponent(uid)}/muted-handles`, { method: 'PATCH', body: { handles: next } });
                    toast(`@${handle} muted`);
                } catch (err) { toast(err.message || 'Could not mute. Try again.', 4000); }
            } else if (kind === 'menu') {
                menu.innerHTML = `<button type="button" data-act="menu-share">Share profile<small>Send a link to this reporter</small></button>${
                    own || isEcg ? '' : '<button type="button" data-act="menu-mute">Mute<small>Hide their reports from your feed</small></button><button type="button" class="is-danger" data-act="menu-report">Report account<small>Spam, abuse or impersonation</small></button>'}`;
                menu.hidden = !menu.hidden;
            } else if (kind === 'menu-report') {
                menu.hidden = true;
                const uid = me()?.id;
                if (!uid) { toast('Sign in to report an account.'); return; }
                const note = window.prompt(`Report @${handle}. What is wrong with this account?`);
                if (note === null) return;
                try { await api('/users/report', { method: 'POST', body: { userId: uid, handle, reason: 'other', note: note.slice(0, 500) } }); toast('Thanks. The team will review this account.', 4000); }
                catch (err) { toast(err.message || 'Could not send the report.', 4000); }
            }
        });
        cover.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cover.click(); } });

        const uid = me()?.id ? `&userId=${encodeURIComponent(me().id)}` : '';
        api(`/chats?scope=all&profileHandle=${encodeURIComponent(handle)}${uid}`)
            .then((d) => { items = (Array.isArray(d) ? d : []).map((c) => ({ ...c, avatarUrl: c.avatarUrl || c.avatarImage })); remember(items); })
            .catch(() => { items = []; })
            .finally(() => {
                const pic = items.find((c) => sameHandle(c.handle, handle) && c.avatarUrl)?.avatarUrl;
                if (pic && !ring.querySelector('img')) { ring.innerHTML = ''; ring.appendChild(avatar(handle, pic, 86)); }
                paintHead(); paintList();
            });
        api(`/accounts/search?q=${encodeURIComponent(handle)}`)
            .then((d) => { info = (d?.accounts || []).find((a) => sameHandle(a.handle, handle)) || null; if (info?.avatarUrl && !ring.querySelector('img')) { ring.innerHTML = ''; ring.appendChild(avatar(handle, info.avatarUrl, 86)); } })
            .catch(() => {})
            .finally(paintHead);
        if (own && me()?.id) api('/accounts/following').then((d) => { following = d?.accounts || []; }).catch(() => { following = []; }).finally(paintFollowing);
        paintHead();
    }

    // ---------------- Search ----------------
    const recents = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((s) => typeof s === 'string').slice(0, 8); } catch (_) { return []; } };
    const saveRecent = (q) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([q, ...recents().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 8))); } catch (_) {} };

    function openSearch() {
        const sheet = openSheet('rs-search', `
            <header class="rs-bar rs-bar--search"><button type="button" class="rs-bar__btn" data-close aria-label="Back">${ICON.back}</button>
                <label class="rs-searchbox">${ICON.search}<input type="search" placeholder="Search reports, areas, @accounts" autocomplete="off" enterkeyhint="search" aria-label="Search reports, areas and accounts"><button type="button" data-act="clear" aria-label="Clear" hidden>×</button></label></header>
            <div class="rs-seg rs-seg--search"><button type="button" data-act="stab" data-tab="posts" class="is-active">Posts</button><button type="button" data-act="stab" data-tab="people">Accounts</button></div>
            <div class="rs-scroll" data-body>${loading()}</div>`);
        const body = sheet.querySelector('[data-body]');
        const input = sheet.querySelector('input');
        const clear = sheet.querySelector('[data-act="clear"]');
        let tab = 'posts', all = null, trends = null, featured = null, following = null, hits = null, hitsFor = '', timer = null;
        const heading = (title, action) => `<div class="rs-h"><span>${esc(title)}</span>${action ? `<button type="button" data-act="${action[0]}">${action[1]}</button>` : ''}</div>`;
        const accountRow = (a) => `<div class="rs-acct">
            <button type="button" class="rs-row__avatar" data-profile="${esc(a.handle)}" data-avatar="${esc(a.avatarUrl || '')}" data-size="44" aria-label="Open profile"></button>
            <button type="button" class="rs-acct__main" data-profile="${esc(a.handle)}" data-avatar="${esc(a.avatarUrl || '')}"><strong>${esc(a.kind === 'ecg' ? 'ECG' : a.name || `@${a.handle}`)}${a.verified ? ICON.verified : ''}</strong>
                <small>${[a.name ? `@${esc(a.handle)}` : '', a.area ? esc(a.area) : '', `${count(a.posts || 0)} ${a.posts === 1 ? 'report' : 'reports'}`].filter(Boolean).join(' · ')}</small></button>
            ${sameHandle(a.handle, myHandle()) || !me()?.id ? '' : `<button type="button" class="rs-btn rs-btn--sm${a.following ? '' : ' rs-btn--primary'}" data-act="afollow" data-handle="${esc(a.handle)}">${a.following ? 'Following' : 'Follow'}</button>`}</div>`;

        function paint() {
            const q = input.value.trim();
            clear.hidden = !q;
            if (tab === 'people') {
                if (q.length >= 2) {
                    body.innerHTML = hitsFor !== q || hits === null ? loading()
                        : hits === false ? empty('Couldn’t search accounts. Check your connection and try again.')
                        : hits.length ? hits.map(accountRow).join('') : empty(`No accounts matching “${q}”`);
                } else {
                    const official = (featured || []).filter((a) => a.kind);
                    const reporters = (featured || []).filter((a) => !a.kind);
                    const mine = (following || []).filter((a) => !a.kind);
                    body.innerHTML = `${heading('Accounts')}<p class="rs-hint">Search an account by its @handle. Follow it to keep up, and tap the bell to be told when it posts a report.</p>
                        ${featured === null ? loading() : ''}
                        ${official.length ? heading('Official and media') + official.map(accountRow).join('') : ''}
                        ${mine.length ? heading(`Following · ${mine.length}`) + mine.map(accountRow).join('') : ''}
                        ${reporters.length ? heading('Active reporters') + reporters.map(accountRow).join('') : ''}`;
                }
            } else if (q) {
                if (all === null) { body.innerHTML = loading(); return; }
                const needle = q.toLowerCase().replace(/^@/, '');
                const found = all.filter((c) => !c.replyTo && [c.text, c.handle, c.location, c.reportCategory].some((v) => String(v || '').toLowerCase().includes(needle)));
                body.innerHTML = found.length ? `<div class="rs-h"><span>${found.length} ${found.length === 1 ? 'report' : 'reports'}</span></div>${found.slice(0, 60).map((c) => postHtml(c)).join('')}` : empty(`No reports matching “${q}”`);
            } else {
                const recent = recents();
                const areas = all ? [...new Set(all.map((c) => c.location).filter((l) => l && !/^(everyone|all areas|global|ghana)$/i.test(l)))].slice(0, 10) : [];
                body.innerHTML = `${heading("What's happening")}
                    ${trends === null ? loading() : trends.length ? trends.slice(0, 6).map((t) => `<button type="button" class="rs-topic" data-act="q" data-q="${esc((t.keywords && t.keywords[0]) || t.place || t.title)}">
                        <span class="rs-topic__rank">${esc(t.rank)}</span><span class="rs-topic__body"><strong>${esc(t.title)}</strong>${t.summary ? `<small>${esc(t.summary)}</small>` : ''}
                        <em>${count(t.reports)} ${t.reports === 1 ? 'report' : 'reports'} · ${count(t.people)} ${t.people === 1 ? 'person' : 'people'}${t.momentum === 'rising' ? ' · rising' : ''}</em></span></button>`).join('')
                        : '<p class="rs-hint">Not enough recent reports to spot a trend yet.</p>'}
                    ${trends && trends.basis ? `<p class="rs-hint">${esc(trends.basis)}</p>` : ''}
                    ${recent.length ? heading('Recent', ['clear-recent', 'Clear']) + `<div class="rs-pills">${recent.map((r) => `<button type="button" data-act="q" data-q="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : ''}
                    ${heading('Search by issue')}<div class="rs-pills">${Object.entries(CATEGORY).map(([k, v]) => `<button type="button" data-act="q" data-q="${k}" style="--p:${v.color}">${v.label}</button>`).join('')}</div>
                    ${areas.length ? heading('Browse by area') + `<div class="rs-pills">${areas.map((a) => `<button type="button" data-act="q" data-q="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}
                    <p class="rs-hint">Start typing to search across every report.</p>`;
            }
            hydrate(body);
        }

        function searchAccounts() {
            const q = input.value.trim().replace(/^@/, '');
            if (tab !== 'people' || q.length < 2) return;
            hits = null; hitsFor = input.value.trim();
            const asked = hitsFor;
            api(`/accounts/search?q=${encodeURIComponent(q)}`).then((d) => { if (asked === hitsFor) hits = d?.accounts || []; }).catch(() => { if (asked === hitsFor) hits = false; }).finally(paint);
        }
        function loadPeople() {
            if (featured === null) api('/accounts/featured').then((d) => { featured = d?.accounts || []; }).catch(() => { featured = []; }).finally(paint);
            if (following === null && me()?.id) api('/accounts/following').then((d) => { following = d?.accounts || []; }).catch(() => { following = []; }).finally(paint);
        }

        input.addEventListener('input', () => {
            if (/^@/.test(input.value.trim()) && tab !== 'people') setTab('people');
            clearTimeout(timer);
            timer = setTimeout(() => { searchAccounts(); paint(); }, 220);
        });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const q = input.value.trim(); if (q) saveRecent(q); input.blur(); } });
        function setTab(next) {
            tab = next;
            sheet.querySelectorAll('.rs-seg--search button').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
            if (tab === 'people') { loadPeople(); searchAccounts(); }
            paint();
        }
        sheet.addEventListener('click', async (e) => {
            const act = e.target.closest('[data-act]');
            if (!act) return;
            const kind = act.dataset.act;
            if (kind === 'stab') setTab(act.dataset.tab);
            else if (kind === 'clear') { input.value = ''; input.focus(); paint(); }
            else if (kind === 'q') { input.value = act.dataset.q; saveRecent(act.dataset.q); if (tab !== 'posts') setTab('posts'); else paint(); }
            else if (kind === 'clear-recent') { try { localStorage.removeItem(RECENT_KEY); } catch (_) {} paint(); }
            else if (kind === 'afollow') {
                const handle = act.dataset.handle;
                const lists = [hits, featured, following].filter(Array.isArray);
                const row = lists.map((l) => l.find((a) => sameHandle(a.handle, handle))).find(Boolean);
                if (!row) return;
                if (row.following && !window.confirm(`Unfollow @${handle}?`)) return;
                const was = row.following;
                lists.forEach((l) => l.forEach((a) => { if (sameHandle(a.handle, handle)) a.following = !was; }));
                paint();
                try { await api(`/accounts/${encodeURIComponent(handle)}/follow`, was ? { method: 'DELETE' } : { method: 'POST', body: {} }); }
                catch (err) { lists.forEach((l) => l.forEach((a) => { if (sameHandle(a.handle, handle)) a.following = was; })); paint(); toast(err.message || 'Not saved', 4000); }
            }
        });

        const uid = me()?.id ? `&userId=${encodeURIComponent(me().id)}` : '';
        api(`/chats?scope=all${uid}`).then((d) => { all = Array.isArray(d) ? d : []; remember(all); }).catch(() => { all = []; }).finally(paint);
        api('/chats/trends').then((d) => { trends = d?.topics || []; trends.basis = d?.basis || ''; }).catch(() => { trends = []; }).finally(paint);
        paint();
        setTimeout(() => input.focus(), 260);
    }

    // ---------------- wiring into the Report tab ----------------
    function wire() {
        const panel = document.getElementById('reportPanelCommunity');
        if (!panel || panel.dataset.sheets === '1') return;
        panel.dataset.sheets = '1';

        // Header: the search button opens the search page; an avatar
        // button for your own profile joins it, as on the phone.
        const searchBtn = document.getElementById('communitySearchBtn');
        searchBtn?.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); openSearch(); }, true);
        const actions = panel.querySelector('.community-banner__actions');
        if (actions && !actions.querySelector('.rs-me')) {
            const mine = document.createElement('button');
            mine.type = 'button';
            mine.className = 'community-banner__icon-btn rs-me';
            mine.setAttribute('aria-label', 'My profile and the accounts I follow');
            const paintMe = () => { mine.innerHTML = ''; const a = avatar(myHandle() || 'me', me()?.avatarImage, 26); a.classList.add('rs-me__ring'); mine.appendChild(a); };
            paintMe();
            window.addEventListener('lw:route-changed', paintMe);
            mine.addEventListener('click', () => { const h = myHandle(); if (h) openProfile(h, me()?.avatarImage); else toast('Sign in to see your profile.'); });
            actions.appendChild(mine);
        }

        // Feed: avatar / @handle opens the profile, the card body the thread.
        const thread = document.getElementById('chatThread');
        thread?.addEventListener('click', (e) => {
            const card = e.target.closest('.report-card');
            if (!card || !thread.contains(card)) return;
            const top = card.closest('#chatThread > .report-card') || card;
            if (e.target.closest('.report-card__avatar, .report-card__name')) {
                const handle = card.dataset.handle || (card.querySelector('.report-card__name')?.textContent || '').replace(/^[^@\w]*@?/, '').trim();
                if (handle) { e.stopPropagation(); openProfile(handle, card.querySelector('.report-card__avatar img')?.src); }
                return;
            }
            if (e.target.closest('button, a, input, textarea, video, .report-card__menu-wrap, .report-card__repost-wrap, .report-card__media-thumb, .report-card__reply-box, .report-card__replies, .report-card__replies-toggle, .report-card__footer')) return;
            if (window.getSelection && String(window.getSelection())) return;
            const id = top.dataset.chatId;
            if (id) openThread(id);
        });
    }

    window.LWReportSheets = { openThread, openProfile, openSearch, closeTop, isOpen: () => stack.length > 0 };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
    else wire();
    window.addEventListener('lw:route-changed', wire);
})();
