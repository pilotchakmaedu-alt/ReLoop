/* ==========================================================================
   ReLoop Dynamic Application Engine
   Handles: Theme Toggle (Light/Dark), Auth & Account State, Live Marketplace,
   Digital Product Passports, Pricing & Transaction Simulators, Modals & Toasts.
   ========================================================================== */

(() => {
    'use strict';

    // ===== Optional Supabase backend =====
    // The host page (the Streamlit app) sets window.RELOOP_CONFIG = { supabaseUrl, anonKey }.
    // Without it the site runs exactly as before, entirely in this browser's localStorage.
    const CFG = (typeof window.RELOOP_CONFIG === 'object' && window.RELOOP_CONFIG &&
                 window.RELOOP_CONFIG.supabaseUrl && window.RELOOP_CONFIG.anonKey) ? window.RELOOP_CONFIG : null;
    const BACKEND = !!CFG;
    const SFX = BACKEND ? '_sb' : '';   // separate cache keys so old local demo data never mixes in

    // ===== Storage Keys =====
    const KEYS = {
        THEME: 'reloop_theme',
        USERS: 'reloop_users_v1' + SFX,
        CURRENT_USER: 'reloop_current_user_v1' + SFX,
        PRODUCTS: 'reloop_products_v1' + SFX,
        BOOKINGS: 'reloop_bookings_v1' + SFX,
        WAITLIST: 'reloop_waitlist_v1',
        CONTACTS: 'reloop_contacts_v1',
        PROBES: 'reloop_storage_probes_v1',
        SESSION: 'reloop_sb_session',
        WL_COUNT: 'reloop_wl_count'
    };

    // ===== Default Seed Data (Aligned with ReLoop Strategy & Pricing Docs) =====
    const DEFAULT_USERS = [
        {
            id: 'usr-riya',
            name: 'Riya Sharma',
            email: 'riya@campus.edu',
            password: 'password123',
            role: 'both',
            college: 'IIT Delhi',
            plan: 'Free',
            earnings: 2430,
            joinedAt: '2026-03-10'
        },
        {
            id: 'usr-arjun',
            name: 'Arjun Kapoor',
            email: 'arjun@campus.edu',
            password: 'password123',
            role: 'both',
            college: 'Delhi University',
            plan: 'Premium Seller',
            earnings: 4120,
            joinedAt: '2026-04-02'
        },
        // Owners of the other seeded listings (so their earnings can be credited)
        { id: 'usr-kabir', name: 'Kabir Mehta', email: 'kabir@campus.edu', password: 'password123', role: 'both', college: 'Delhi University', plan: 'Free', earnings: 0, joinedAt: '2026-05-01' },
        { id: 'usr-ananya', name: 'Ananya Patel', email: 'ananya@campus.edu', password: 'password123', role: 'both', college: 'Delhi University', plan: 'Free', earnings: 0, joinedAt: '2026-06-01' },
        { id: 'usr-vikram', name: 'Vikram Desai', email: 'vikram@campus.edu', password: 'password123', role: 'both', college: 'IIT Delhi', plan: 'Free', earnings: 0, joinedAt: '2026-07-01' },
        { id: 'usr-sneha', name: 'Sneha Rao', email: 'sneha@campus.edu', password: 'password123', role: 'both', college: 'IIT Delhi', plan: 'Free', earnings: 0, joinedAt: '2026-09-01' }
    ];

    const DEFAULT_PRODUCTS = [
        {
            id: 'prd-1',
            passportId: 'RL-2026-CAM-00847',
            name: 'Canon EOS M50 Mark II',
            category: 'Cameras',
            emoji: '📷',
            rentPrice: 300,
            rentUnit: 'day',
            resalePrice: 34000,
            deposit: 1500,
            ownerId: 'usr-riya',
            ownerName: 'Riya S.',
            rating: 4.9,
            reviewsCount: 12,
            rentalsCount: 12,
            condition: 'Excellent',
            listedSince: 'March 2026',
            lastService: 'Oct 2026 — Sensor cleaned',
            verified: true,
            featured: true,
            mode: 'both',
            description: 'Mirrorless 4K camera with 15-45mm kit lens. Ideal for college events, short films, and weekend shoots.',
            reviews: [
                { user: 'Kabir M.', rating: 5, text: 'Clean lens and battery lasted all day for our fest shoot!', date: 'Oct 2026' },
                { user: 'Ananya P.', rating: 5, text: 'Super smooth pickup and quick deposit refund.', date: 'Sep 2026' }
            ]
        },
        {
            id: 'prd-2',
            passportId: 'RL-2026-LAP-01293',
            name: 'MacBook Air M2 (16GB)',
            category: 'Laptops',
            emoji: '💻',
            rentPrice: 500,
            rentUnit: 'week',
            resalePrice: 68000,
            deposit: 3000,
            ownerId: 'usr-arjun',
            ownerName: 'Arjun K.',
            rating: 4.7,
            reviewsCount: 8,
            rentalsCount: 8,
            condition: 'Excellent',
            listedSince: 'April 2026',
            lastService: 'Sep 2026 — Battery health 94%',
            verified: true,
            featured: false,
            mode: 'both',
            description: 'Fast M2 chip with 16GB RAM, great for exam projects, coding hackathons, and design sprints.',
            reviews: [
                { user: 'Vikram D.', rating: 5, text: 'Saved me during my internship when my laptop went for repair.', date: 'Oct 2026' }
            ]
        },
        {
            id: 'prd-3',
            passportId: 'RL-2026-BIK-00419',
            name: 'Firefox Road Runner Pro',
            category: 'Bicycles',
            emoji: '🚲',
            rentPrice: 600,
            rentUnit: 'month',
            resalePrice: 8500,
            deposit: 1000,
            ownerId: 'usr-kabir',
            ownerName: 'Kabir M.',
            rating: 4.8,
            reviewsCount: 6,
            rentalsCount: 6,
            condition: 'Good',
            listedSince: 'May 2026',
            lastService: 'Oct 2026 — Brake & chain tune-up',
            verified: true,
            featured: false,
            mode: 'both',
            description: 'Lightweight campus commuter bike with lock and helmet included. Great for daily lectures.',
            reviews: [
                { user: 'Sneha R.', rating: 5, text: 'Rides smoothly across campus, great monthly value.', date: 'Oct 2026' }
            ]
        },
        {
            id: 'prd-4',
            passportId: 'RL-2026-ACC-00612',
            name: 'Sony WH-1000XM5 Headphones',
            category: 'Accessories',
            emoji: '🎧',
            rentPrice: 150,
            rentUnit: 'day',
            resalePrice: 17500,
            deposit: 800,
            ownerId: 'usr-ananya',
            ownerName: 'Ananya P.',
            rating: 4.9,
            reviewsCount: 9,
            rentalsCount: 9,
            condition: 'Like New',
            listedSince: 'June 2026',
            lastService: 'Oct 2026 — Ear pads sanitized',
            verified: true,
            featured: true,
            mode: 'both',
            description: 'Active noise cancelling headphones for quiet library study sessions and focus sprints.',
            reviews: [
                { user: 'Rohan V.', rating: 5, text: 'Noise cancellation is amazing during exam prep.', date: 'Nov 2026' }
            ]
        },
        {
            id: 'prd-5',
            passportId: 'RL-2026-ACC-00305',
            name: 'TI-84 Plus Graphing Calculator',
            category: 'Accessories',
            emoji: '🧮',
            rentPrice: 80,
            rentUnit: 'day',
            resalePrice: 5200,
            deposit: 400,
            ownerId: 'usr-riya',
            ownerName: 'Riya S.',
            rating: 4.6,
            reviewsCount: 15,
            rentalsCount: 15,
            condition: 'Good',
            listedSince: 'February 2026',
            lastService: 'Aug 2026 — Fresh AAA cells',
            verified: true,
            featured: false,
            mode: 'both',
            description: 'Exam-approved graphing calculator for engineering, statistics, and economics finals.',
            reviews: [
                { user: 'Meera T.', rating: 5, text: 'Essential for my econometrics exam, super affordable.', date: 'Oct 2026' }
            ]
        },
        {
            id: 'prd-6',
            passportId: 'RL-2026-LAP-00984',
            name: 'Dell XPS 13 (512GB SSD)',
            category: 'Laptops',
            emoji: '💻',
            rentPrice: 550,
            rentUnit: 'week',
            resalePrice: 54000,
            deposit: 2500,
            ownerId: 'usr-vikram',
            ownerName: 'Vikram D.',
            rating: 4.8,
            reviewsCount: 5,
            rentalsCount: 5,
            condition: 'Excellent',
            listedSince: 'July 2026',
            lastService: 'Oct 2026 — Thermal paste & clean',
            verified: false,
            featured: true,
            mode: 'both',
            description: 'Ultra-portable Windows ultrabook for presentations, MATLAB, and software development.',
            reviews: []
        },
        {
            id: 'prd-7',
            passportId: 'RL-2026-CAM-01102',
            name: 'GoPro HERO12 Black Kit',
            category: 'Cameras',
            emoji: '🎥',
            rentPrice: 350,
            rentUnit: 'day',
            resalePrice: 26000,
            deposit: 1500,
            ownerId: 'usr-arjun',
            ownerName: 'Arjun K.',
            rating: 4.9,
            reviewsCount: 7,
            rentalsCount: 7,
            condition: 'Like New',
            listedSince: 'August 2026',
            lastService: 'Nov 2026 — Waterproof seal tested',
            verified: true,
            featured: false,
            mode: 'rent',
            description: 'Includes tripod grip and 128GB SD card. Great for college trips, sports, and vlogs.',
            reviews: []
        },
        {
            id: 'prd-8',
            passportId: 'RL-2026-BIK-00521',
            name: 'Hero Sprint Pro 21-Speed',
            category: 'Bicycles',
            emoji: '🚲',
            rentPrice: 550,
            rentUnit: 'month',
            resalePrice: 7200,
            deposit: 900,
            ownerId: 'usr-sneha',
            ownerName: 'Sneha R.',
            rating: 4.5,
            reviewsCount: 4,
            rentalsCount: 4,
            condition: 'Good',
            listedSince: 'September 2026',
            lastService: 'Oct 2026 — Gear tuning complete',
            verified: false,
            featured: false,
            mode: 'both',
            description: '21-speed geared bike ready for hostel-to-department rides and weekend trails.',
            reviews: []
        }
    ];

    // ===== Safe Storage Helpers =====
    // localStorage can be blocked (site-data/cookie settings, some private modes, sandboxed frames)
    // or full. That must never crash the page: values then live in memory for this page view only,
    // and the visitor is told that login/listings won't carry over to other pages.
    const memoryStore = Object.create(null);
    const storageState = { available: true, warned: false };

    function notifyStorageProblem() {
        if (storageState.warned) return;
        storageState.warned = true;
        const msg = '⚠️ Your browser is blocking site storage, so login and listings will not carry over between pages. Allow site data for this site, or open ReLoop through http://localhost.';
        const show = () => showToast(msg, 12000);
        if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
    }

    function lsGet(key) {
        if (key in memoryStore) return memoryStore[key];
        try {
            return localStorage.getItem(key);
        } catch {
            storageState.available = false;
            return null;
        }
    }

    function lsSet(key, value) {
        try {
            localStorage.setItem(key, value);
            delete memoryStore[key];
            return true;
        } catch {
            storageState.available = false;
            memoryStore[key] = value;
            return false;
        }
    }

    function lsRemove(key) {
        delete memoryStore[key];
        try { localStorage.removeItem(key); } catch { storageState.available = false; }
    }

    function readJSON(key, fallback) {
        try {
            const raw = lsGet(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function readList(key, fallback) {
        const v = readJSON(key, fallback);
        return Array.isArray(v) ? v : fallback;
    }

    function writeJSON(key, value) {
        if (!lsSet(key, JSON.stringify(value))) notifyStorageProblem();
    }

    function escapeHTML(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatINR(num) {
        return '₹' + Number(num || 0).toLocaleString('en-IN');
    }

    // ===== Store Initialization =====
    // The session stores ONLY the user's id. The user record is looked up in the accounts list on
    // every read, so it is never stale and the password is never copied into the session.
    const SEED_USERS = BACKEND ? [] : DEFAULT_USERS;
    const SEED_PRODUCTS = BACKEND ? [] : DEFAULT_PRODUCTS;

    const Store = {
        init() {
            const ensureList = (key, defaults) => {
                let ok = false;
                const raw = lsGet(key);
                if (raw) { try { ok = Array.isArray(JSON.parse(raw)); } catch { ok = false; } }
                if (!ok) writeJSON(key, defaults);
            };
            ensureList(KEYS.USERS, SEED_USERS);
            ensureList(KEYS.PRODUCTS, SEED_PRODUCTS);
            ensureList(KEYS.BOOKINGS, []);
            ensureList(KEYS.WAITLIST, []);
            ensureList(KEYS.CONTACTS, []);

            // Older installs lack newer built-in accounts (listing owners). Add them without
            // touching existing accounts or creating duplicate emails.
            const users = this.getUsers();
            const missing = SEED_USERS.filter(d => !users.some(u => u.id === d.id || String(u.email).toLowerCase() === d.email));
            if (missing.length) this.saveUsers(users.concat(missing));

            // Upgrade a legacy session (a full copy of the user, including the password) to id-only.
            const sess = readJSON(KEYS.CURRENT_USER, null);
            if (sess && typeof sess === 'object') {
                if (sess.id) writeJSON(KEYS.CURRENT_USER, sess.id); else lsRemove(KEYS.CURRENT_USER);
            }
        },
        getUsers() { return readList(KEYS.USERS, SEED_USERS); },
        saveUsers(u) { writeJSON(KEYS.USERS, u); },
        getCurrentUser() {
            const raw = readJSON(KEYS.CURRENT_USER, null);
            const id = typeof raw === 'string' ? raw : (raw && typeof raw === 'object' ? raw.id : null);
            if (!id) return null;
            return this.getUsers().find(u => u.id === id) || null;
        },
        setCurrentUser(user) {
            if (user && user.id) writeJSON(KEYS.CURRENT_USER, user.id);
            else lsRemove(KEYS.CURRENT_USER);
        },
        getProducts() { return readList(KEYS.PRODUCTS, SEED_PRODUCTS); },
        saveProducts(p) {
            const prev = BACKEND ? this.getProducts() : null;
            writeJSON(KEYS.PRODUCTS, p);
            if (BACKEND) Backend.syncProducts(prev, p);   // new/removed own listings -> server
        },
        getBookings() { return readList(KEYS.BOOKINGS, []); },
        saveBookings(b) { writeJSON(KEYS.BOOKINGS, b); },
        getWaitlist() { return readList(KEYS.WAITLIST, []); },
        getWaitlistCount() { return BACKEND ? Number(lsGet(KEYS.WL_COUNT) || 0) : this.getWaitlist().length; },
        saveWaitlist(w) { writeJSON(KEYS.WAITLIST, w); },
        getContacts() { return readList(KEYS.CONTACTS, []); },
        saveContacts(c) { writeJSON(KEYS.CONTACTS, c); }
    };

    Store.init();

    // ===== Supabase backend client (plain fetch, no SDK) =====
    // Reads: products, reviews, your profile, your bookings.
    // Writes that touch other people's data (bookings, earnings, ratings, plan, boost,
    // verify) are server-side functions (see sql/schema.sql); the browser can't forge them.
    // localStorage is only a cache so pages paint instantly; the server is the source of truth.
    const Backend = (() => {
        if (!BACKEND) return { enabled: false, signOut() {}, start() {}, syncProducts() {} };

        const base = String(CFG.supabaseUrl).replace(/\/+$/, '');
        const anonKey = String(CFG.anonKey);
        const fail = (message, status, data) => Object.assign(new Error(message), { status: status || 0, data });

        async function request(path, opts = {}) {
            const headers = { apikey: anonKey, Authorization: 'Bearer ' + (opts.token || anonKey) };
            if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
            if (opts.prefer) headers.Prefer = opts.prefer;
            let res;
            try {
                res = await fetch(base + path, {
                    method: opts.method || 'GET',
                    headers,
                    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
                });
            } catch {
                throw fail('Could not reach the server. Check your internet connection and try again.', 0);
            }
            const text = await res.text();
            let data = null;
            if (text) { try { data = JSON.parse(text); } catch { data = text; } }
            if (!res.ok) {
                const msg = data && typeof data === 'object'
                    ? (data.message || data.msg || data.error_description || data.error) : null;
                throw fail(msg || ('Request failed (' + res.status + ')'), res.status, data);
            }
            return data;
        }

        // ----- session (access + refresh token kept in localStorage, like supabase-js) -----
        const readSession = () => {
            const s = readJSON(KEYS.SESSION, null);
            return s && s.access_token && s.refresh_token ? s : null;
        };
        const saveSession = (r) => {
            const s = {
                access_token: r.access_token,
                refresh_token: r.refresh_token,
                expires_at: r.expires_at || (Math.floor(Date.now() / 1000) + (r.expires_in || 3600)),
                user_id: r.user && r.user.id
            };
            writeJSON(KEYS.SESSION, s);
            return s;
        };

        // Returns a valid access token (refreshing it if needed) or null when logged out.
        // Refresh tokens rotate, so concurrent refreshes share one request.
        async function getToken() {
            const s = readSession();
            if (!s) return null;
            if (s.expires_at - 30 > Date.now() / 1000) return s.access_token;
            if (!window.__rlRefresh) {
                window.__rlRefresh = request('/auth/v1/token?grant_type=refresh_token', {
                    method: 'POST', body: { refresh_token: s.refresh_token }
                })
                    .then(r => saveSession({ ...r, user: r.user || { id: s.user_id } }).access_token)
                    .catch(e => {
                        if (e.status >= 400 && e.status < 500) { lsRemove(KEYS.SESSION); lsRemove(KEYS.CURRENT_USER); }
                        return null;
                    })
                    .finally(() => { window.__rlRefresh = null; });
            }
            return window.__rlRefresh;
        }

        async function authed(path, opts = {}) {
            const token = await getToken();
            if (!token) throw fail('Please log in first.', 401);
            return request(path, { ...opts, token });
        }
        const rpc = (name, args) => authed('/rest/v1/rpc/' + name, { method: 'POST', body: args || {} });

        // ----- row <-> app-shape mapping -----
        const monthYear = (iso) => {
            const d = new Date(iso);
            return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        };
        const userFromRow = (r) => ({
            id: r.id, name: r.name, email: r.email, role: r.role, college: r.college,
            plan: r.plan, earnings: Number(r.earnings) || 0, joinedAt: r.joined_at
        });
        const productFromRow = (r, reviews) => ({
            id: r.id, passportId: r.passport_id, name: r.name, category: r.category, emoji: r.emoji,
            rentPrice: r.rent_price, rentUnit: r.rent_unit, resalePrice: r.resale_price, deposit: r.deposit,
            ownerId: r.owner_id, ownerName: r.owner_name,
            rating: Number(r.rating), reviewsCount: r.reviews_count, rentalsCount: r.rentals_count,
            condition: r.condition, listedSince: r.listed_since, lastService: r.last_service,
            verified: !!r.verified, featured: !!r.featured, mode: r.mode, description: r.description,
            reviews: reviews || []
        });
        const bookingFromRow = (r) => ({
            id: r.id, userId: r.user_id, productId: r.product_id, productName: r.product_name,
            type: r.type, duration: r.duration, unit: r.unit, totalPaid: r.total_paid, deposit: r.deposit,
            status: r.status, reviewed: !!r.reviewed, createdAt: String(r.created_at || '').slice(0, 10)
        });
        const productToRow = (p) => ({
            id: p.id, passport_id: p.passportId, name: p.name, category: p.category, emoji: p.emoji,
            rent_price: p.rentPrice, rent_unit: p.rentUnit, resale_price: p.resalePrice, deposit: p.deposit,
            owner_name: p.ownerName, condition: p.condition, listed_since: p.listedSince,
            last_service: p.lastService, mode: p.mode, description: p.description
        });

        // ----- pull fresh data from the server into the local cache -----
        async function hydrate(opts = {}) {
            if (!opts.force && window.__rlHydratedAt && Date.now() - window.__rlHydratedAt < 20000) return;
            window.__rlHydratedAt = Date.now();
            const token = await getToken();
            const safe = (p) => p.catch(e => { console.warn('[ReLoop] sync failed:', e.message); return undefined; });
            const jobs = [
                safe(request('/rest/v1/products?select=*&order=created_at.desc', { token })),
                safe(request('/rest/v1/reviews?select=*&order=created_at.desc&limit=1000', { token })),
                safe(request('/rest/v1/rpc/waitlist_count', { method: 'POST', body: {}, token }))
            ];
            if (token) {
                jobs.push(safe(request('/rest/v1/profiles?select=*', { token })));
                jobs.push(safe(request('/rest/v1/bookings?select=*&order=created_at.desc', { token })));
            }
            const [prods, revs, wl, prof, books] = await Promise.all(jobs);

            if (Array.isArray(prods)) {
                const byProduct = {};
                (Array.isArray(revs) ? revs : []).forEach(r => {
                    (byProduct[r.product_id] = byProduct[r.product_id] || []).push({
                        user: r.user_name, rating: r.rating, text: r.text, date: monthYear(r.created_at)
                    });
                });
                writeJSON(KEYS.PRODUCTS, prods.map(r => productFromRow(r, (byProduct[r.id] || []).slice(0, 20))));
            }
            if (typeof wl === 'number') lsSet(KEYS.WL_COUNT, String(wl));

            if (!token) {
                lsRemove(KEYS.CURRENT_USER);
                writeJSON(KEYS.USERS, []);
                writeJSON(KEYS.BOOKINGS, []);
            } else {
                if (Array.isArray(prof)) {
                    if (prof.length) {
                        const u = userFromRow(prof[0]);
                        writeJSON(KEYS.USERS, [u]);
                        writeJSON(KEYS.CURRENT_USER, u.id);
                    } else {   // account no longer exists
                        lsRemove(KEYS.SESSION); lsRemove(KEYS.CURRENT_USER); writeJSON(KEYS.USERS, []);
                    }
                }
                if (Array.isArray(books)) writeJSON(KEYS.BOOKINGS, books.map(bookingFromRow));
            }
        }

        const refreshed = async (fn) => { const out = await fn(); await hydrate({ force: true }); return out; };

        return {
            enabled: true,

            start(onChange) {
                hydrate().then(onChange).catch(e => console.warn('[ReLoop] hydrate failed:', e.message));
            },

            async signIn(email, password) {
                const r = await request('/auth/v1/token?grant_type=password', {
                    method: 'POST', body: { email, password }
                });
                saveSession(r);
                await hydrate({ force: true });
                return Store.getCurrentUser();
            },

            async signUp({ name, college, email, role, password }) {
                let r;
                try {
                    r = await request('/auth/v1/signup', {
                        method: 'POST', body: { email, password, data: { name, college, role } }
                    });
                } catch (e) {
                    if ((e.data && e.data.error_code === 'user_already_exists') || /already registered/i.test(e.message)) {
                        throw fail('An account with this email already exists. Please Log In instead.', 422);
                    }
                    throw e;
                }
                const identities = r && (r.identities || (r.user && r.user.identities));
                if (Array.isArray(identities) && identities.length === 0) {
                    throw fail('An account with this email already exists. Please Log In instead.', 422);
                }
                if (r && r.access_token) {
                    saveSession(r);
                    await hydrate({ force: true });
                    return { user: Store.getCurrentUser() };
                }
                return { needsConfirmation: true };   // project requires email confirmation
            },

            async signOut() {
                const s = readSession();
                lsRemove(KEYS.SESSION); lsRemove(KEYS.CURRENT_USER);
                writeJSON(KEYS.USERS, []); writeJSON(KEYS.BOOKINGS, []);
                window.__rlHydratedAt = 0;
                if (s) { try { await request('/auth/v1/logout', { method: 'POST', token: s.access_token }); } catch { /* already local-logged-out */ } }
            },

            createBooking: (productId, type, duration, protection) => refreshed(() =>
                rpc('create_booking', { p_product_id: productId, p_type: type, p_duration: duration, p_protection: !!protection })),
            returnBooking: (id) => refreshed(() => rpc('return_booking', { p_booking_id: id })),
            submitReview: (id, rating, text) => refreshed(() =>
                rpc('submit_review', { p_booking_id: id, p_rating: rating, p_text: text })),
            upgradePlan: () => refreshed(() => rpc('upgrade_plan')),
            boost: (id) => refreshed(() => rpc('boost_product', { p_product_id: id })),
            verify: (id) => refreshed(() => rpc('verify_product', { p_product_id: id })),

            // Public forms: anyone may insert, nobody can read them back from the browser.
            async joinWaitlist(entry) {
                try {
                    await request('/rest/v1/waitlist', {
                        method: 'POST', prefer: 'return=minimal',
                        body: { name: entry.name, email: entry.email, campus: entry.campus }
                    });
                    return 'added';
                } catch (e) {
                    if (e.status === 409) return 'exists';
                    if (e.status === 400) throw fail('Please check your name and email and try again.', 400);
                    throw e;
                }
            },
            async sendContact(entry) {
                try {
                    await request('/rest/v1/contacts', {
                        method: 'POST', prefer: 'return=minimal',
                        body: { name: entry.name, email: entry.email, topic: entry.topic, message: entry.message }
                    });
                } catch (e) {
                    if (e.status === 400) throw fail('Please check your details and try again.', 400);
                    throw e;
                }
            },

            // Called by Store.saveProducts: push my newly created / deleted listings to the server.
            // Anything else in the list (ratings, flags, counters) is server-controlled.
            syncProducts(prev, next) {
                const me = Store.getCurrentUser();
                if (!me || !prev) return;
                const prevIds = new Set(prev.map(x => x.id));
                const nextIds = new Set(next.map(x => x.id));
                const added = next.filter(x => !prevIds.has(x.id) && x.ownerId === me.id);
                const removed = prev.filter(x => !nextIds.has(x.id) && x.ownerId === me.id);
                if (!added.length && !removed.length) return;
                (async () => {
                    try {
                        for (const x of added) {
                            await authed('/rest/v1/products', { method: 'POST', body: productToRow(x), prefer: 'return=minimal' });
                        }
                        for (const x of removed) {
                            await authed('/rest/v1/products?id=eq.' + encodeURIComponent(x.id), { method: 'DELETE', prefer: 'return=minimal' });
                        }
                    } catch (e) {
                        showToast('⚠️ ' + e.message, 6000);
                    }
                    try { await hydrate({ force: true }); } catch { /* keep cache */ }
                    if (typeof window._refreshMarketplace === 'function') window._refreshMarketplace();
                    if (typeof window._refreshPhone === 'function') window._refreshPhone();
                    if (typeof window._refreshPassportExplorer === 'function') window._refreshPassportExplorer();
                    if (typeof window._refreshChain === 'function') window._refreshChain();
                })();
            }
        };
    })();

    // Detects browsers that give every page its own storage (e.g. Firefox with double-clicked
    // file:// pages). Each page registers a probe id in storage AND in window.name (which follows
    // the tab). If the next page sees the tab's id but not the stored one, storage is not shared.
    function checkStorageSharedBetweenPages() {
        if (!storageState.available) return;
        try {
            const probes = readList(KEYS.PROBES, []);
            const m = /^reloop-probe:(.+)$/.exec(window.name || '');
            let id = m && m[1];
            if (id && !probes.includes(id)) {
                console.warn('[ReLoop] Saved data from the previous page is not visible here (storage is not shared between pages).');
                showToast('⚠️ Your browser did not share saved data between pages, so you may look logged out. Open ReLoop through a local web server (http://localhost) instead of double-clicking the HTML files.', 12000);
            }
            if (!id || !probes.includes(id)) {
                id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
                window.name = 'reloop-probe:' + id;
                writeJSON(KEYS.PROBES, probes.concat(id).slice(-20));
            }
        } catch { /* never let diagnostics break the page */ }
    }

    // ===== Theme Manager (Light <-> Dark) =====
    const ThemeManager = {
        getTheme() {
            const saved = lsGet(KEYS.THEME);
            return saved === 'dark' ? 'dark' : 'light';
        },
        apply(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            lsSet(KEYS.THEME, theme);
            document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
                const isDark = theme === 'dark';
                btn.setAttribute('aria-pressed', String(isDark));
                btn.setAttribute('title', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
                btn.innerHTML = isDark
                    ? '<span class="theme-toggle-icon">☀️</span><span>Light</span>'
                    : '<span class="theme-toggle-icon">🌙</span><span>Dark</span>';
            });
        },
        toggle() {
            const next = this.getTheme() === 'dark' ? 'light' : 'dark';
            this.apply(next);
            showToast(next === 'dark' ? '🌙 Switched to Dark Mode' : '☀️ Switched to Light Mode');
        },
        init() {
            this.apply(this.getTheme());
            document.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-theme-toggle]');
                if (btn) {
                    e.preventDefault();
                    this.toggle();
                }
            });
        }
    };

    // ===== Toast Notifications =====
    function ensureToastContainer() {
        let el = document.getElementById('reloopToastContainer');
        if (!el) {
            el = document.createElement('div');
            el.id = 'reloopToastContainer';
            el.className = 'toast-container';
            document.body.appendChild(el);
        }
        return el;
    }

    function showToast(message, duration = 3200) {
        const container = ensureToastContainer();
        const toast = document.createElement('div');
        toast.className = 'reloop-toast';
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.25s ease';
            setTimeout(() => toast.remove(), 260);
        }, duration);
    }

    // ===== Deterministic SVG QR Code Generator (for Digital Product Passports) =====
    function generateQRCodeSVG(seedText, size = 64) {
        let hash = 2166136261;
        for (let i = 0; i < seedText.length; i++) {
            hash ^= seedText.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        const cells = 9;
        const cellSize = size / cells;
        let rects = '';
        for (let r = 0; r < cells; r++) {
            for (let c = 0; c < cells; c++) {
                const isFinder = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
                const finderBorder = isFinder && (r === 0 || r === 2 || r === cells - 1 || r === cells - 3 || c === 0 || c === 2 || c === cells - 1 || c === cells - 3);
                const finderCenter = isFinder && ((r === 1 && c === 1) || (r === 1 && c === cells - 2) || (r === cells - 2 && c === 1));
                const bit = ((hash >>> ((r * cells + c) % 24)) & 1) === 1;
                if (finderBorder || finderCenter || (!isFinder && bit)) {
                    rects += `<rect x="${(c * cellSize).toFixed(1)}" y="${(r * cellSize).toFixed(1)}" width="${cellSize.toFixed(1)}" height="${cellSize.toFixed(1)}" fill="#0F172A"/>`;
                }
            }
        }
        return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" aria-label="QR Code for ${escapeHTML(seedText)}"><rect width="${size}" height="${size}" fill="#FFFFFF"/>${rects}</svg>`;
    }

    // ===== Shared Modal Manager =====
    function ensureModalBackdrop() {
        let backdrop = document.getElementById('reloopModalBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'reloopModalBackdrop';
            backdrop.className = 'reloop-modal-backdrop';
            backdrop.innerHTML = `<div class="reloop-modal" id="reloopModalCard" role="dialog" aria-modal="true"></div>`;
            document.body.appendChild(backdrop);

            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) closeModal();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && backdrop.classList.contains('open')) closeModal();
            });
        }
        return backdrop;
    }

    function openModal(html, large = false) {
        const backdrop = ensureModalBackdrop();
        const card = document.getElementById('reloopModalCard');
        card.className = large ? 'reloop-modal modal-lg' : 'reloop-modal';
        card.innerHTML = html;
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';

        const closeBtn = card.querySelector('[data-close-modal]');
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
    }

    function closeModal() {
        const backdrop = document.getElementById('reloopModalBackdrop');
        if (backdrop) {
            backdrop.classList.remove('open');
            document.body.style.overflow = '';
        }
    }

    // ===== Navbar, Mobile Drawer & Auth State Rendering =====
    function syncAuthUI() {
        const user = Store.getCurrentUser();
        const desktopActions = document.getElementById('navActions');
        const mobileDrawerActions = document.getElementById('mobileDrawerActions');

        const buildActionsHTML = (isMobile) => {
            if (user) {
                const initials = user.name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
                const planStar = user.plan === 'Premium Seller' ? ' ⭐' : '';
                return `
                    <button type="button" class="btn btn-primary btn-sm" data-action="open-list-item">+ List Item</button>
                    <button type="button" class="user-pill" data-action="open-dashboard" title="Open My ReLoop Dashboard">
                        <span class="user-avatar">${escapeHTML(initials)}</span>
                        <span>${escapeHTML(user.name.split(' ')[0])}${planStar}</span>
                    </button>
                    ${isMobile ? '<button type="button" class="btn btn-danger-outline btn-sm" data-action="logout">Log Out</button>' : ''}
                `;
            }
            return `
                <button type="button" class="btn btn-outline btn-sm" data-action="open-login">Log In</button>
                <button type="button" class="btn btn-primary btn-sm" data-action="open-signup">Get Started</button>
            `;
        };

        if (desktopActions) desktopActions.innerHTML = buildActionsHTML(false);
        if (mobileDrawerActions) {
            const theme = ThemeManager.getTheme();
            const themeBtn = `<button type="button" class="theme-toggle" data-theme-toggle>${theme === 'dark' ? '<span class="theme-toggle-icon">☀️</span><span>Light</span>' : '<span class="theme-toggle-icon">🌙</span><span>Dark</span>'}</button>`;
            mobileDrawerActions.innerHTML = themeBtn + buildActionsHTML(true);
        }
    }

    function initNavbar() {
        const navbar = document.getElementById('navbar');
        if (navbar) {
            window.addEventListener('scroll', () => {
                navbar.classList.toggle('scrolled', window.scrollY > 20);
            });
        }

        // Build clean mobile drawer dynamically from navLinks
        const navLinks = document.getElementById('navLinks');
        const mobileBtn = document.getElementById('mobileMenuBtn');
        if (navLinks && mobileBtn && !document.getElementById('mobileDrawer')) {
            const drawer = document.createElement('div');
            drawer.id = 'mobileDrawer';
            drawer.className = 'mobile-drawer';
            drawer.innerHTML = navLinks.innerHTML + `<div class="mobile-drawer-actions" id="mobileDrawerActions"></div>`;
            // Convert <li><a>...</a></li> inside drawer to plain links
            const temp = document.createElement('div');
            temp.innerHTML = Array.from(navLinks.querySelectorAll('a')).map(a => a.outerHTML).join('') +
                `<div class="mobile-drawer-actions" id="mobileDrawerActions"></div>`;
            drawer.innerHTML = temp.innerHTML;
            document.body.appendChild(drawer);

            mobileBtn.addEventListener('click', () => {
                const isOpen = drawer.classList.toggle('open');
                mobileBtn.classList.toggle('open', isOpen);
                const spans = mobileBtn.querySelectorAll('span');
                if (isOpen) {
                    spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
                    spans[1].style.opacity = '0';
                    spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
                } else {
                    spans[0].style.transform = '';
                    spans[1].style.opacity = '';
                    spans[2].style.transform = '';
                }
            });

            drawer.addEventListener('click', (e) => {
                if (e.target.closest('a') || e.target.closest('[data-action]')) {
                    drawer.classList.remove('open');
                    mobileBtn.classList.remove('open');
                    const spans = mobileBtn.querySelectorAll('span');
                    spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
                }
            });
        }

        syncAuthUI();
    }

    // ===== Auth Modal (Log In & Get Started / Sign Up) =====
    function openAuthModal(defaultTab = 'login', defaultRole = 'both') {
        openModal(`
            <div class="modal-header">
                <h3>${defaultTab === 'signup' ? '🚀 Get Started on ReLoop' : '👋 Welcome Back to ReLoop'}</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <div class="modal-tabs">
                <button type="button" class="modal-tab ${defaultTab === 'login' ? 'active' : ''}" id="tabBtnLogin">Log In</button>
                <button type="button" class="modal-tab ${defaultTab === 'signup' ? 'active' : ''}" id="tabBtnSignup">Get Started</button>
            </div>

            <div id="authLoginPane" style="display:${defaultTab === 'login' ? 'block' : 'none'}">
                <div class="demo-hint">
                    <span>🎓 Try instant student demo: <strong>riya@campus.edu</strong></span>
                    <button type="button" class="btn btn-primary btn-sm" id="demoLoginBtn">1-Click Demo Login</button>
                </div>
                <form id="loginForm">
                    <div class="form-group">
                        <label for="loginEmail">College Email</label>
                        <input type="email" id="loginEmail" class="form-control" style="width:100%" placeholder="you@campus.edu" required>
                    </div>
                    <div class="form-group">
                        <label for="loginPassword">Password</label>
                        <input type="password" id="loginPassword" class="form-control" style="width:100%" placeholder="Enter password" required>
                    </div>
                    <div class="form-error" id="loginError"></div>
                    <button type="submit" class="btn btn-primary btn-block">Log In to ReLoop</button>
                </form>
            </div>

            <div id="authSignupPane" style="display:${defaultTab === 'signup' ? 'block' : 'none'}">
                <form id="signupForm">
                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="signupName">Full Name</label>
                            <input type="text" id="signupName" class="form-control" style="width:100%" placeholder="e.g. Aarav Mehta" required>
                        </div>
                        <div class="form-group">
                            <label for="signupCollege">College / Campus</label>
                            <input type="text" id="signupCollege" class="form-control" style="width:100%" placeholder="e.g. IIT Bombay" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="signupEmail">College Email</label>
                        <input type="email" id="signupEmail" class="form-control" style="width:100%" placeholder="aarav@college.edu" required>
                    </div>
                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="signupRole">I want to</label>
                            <select id="signupRole" class="form-control" style="width:100%">
                                <option value="both" ${defaultRole === 'both' ? 'selected' : ''}>Rent &amp; List Items</option>
                                <option value="renter" ${defaultRole === 'renter' ? 'selected' : ''}>Rent Products</option>
                                <option value="owner" ${defaultRole === 'owner' ? 'selected' : ''}>List &amp; Earn</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="signupPassword">Password</label>
                            <input type="password" id="signupPassword" class="form-control" style="width:100%" placeholder="Min 6 characters" minlength="6" required>
                        </div>
                    </div>
                    <div class="form-error" id="signupError"></div>
                    <button type="submit" class="btn btn-primary btn-block">Create Free ReLoop Account</button>
                </form>
            </div>
        `);

        const tabLogin = document.getElementById('tabBtnLogin');
        const tabSignup = document.getElementById('tabBtnSignup');
        const paneLogin = document.getElementById('authLoginPane');
        const paneSignup = document.getElementById('authSignupPane');

        tabLogin.addEventListener('click', () => {
            tabLogin.classList.add('active');
            tabSignup.classList.remove('active');
            paneLogin.style.display = 'block';
            paneSignup.style.display = 'none';
        });

        tabSignup.addEventListener('click', () => {
            tabSignup.classList.add('active');
            tabLogin.classList.remove('active');
            paneSignup.style.display = 'block';
            paneLogin.style.display = 'none';
        });

        if (BACKEND) {
            const demoHint = document.querySelector('.demo-hint');   // demo accounts only exist in local mode
            if (demoHint) demoHint.remove();
        } else document.getElementById('demoLoginBtn').addEventListener('click', () => {
            const users = Store.getUsers();
            const demo = users[0];
            Store.setCurrentUser(demo);
            syncAuthUI();
            closeModal();
            showToast(`✅ Logged in as ${demo.name} (${demo.college})`);
            refreshAllDynamicViews();
        });

        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim().toLowerCase();
            const password = document.getElementById('loginPassword').value;
            const err = document.getElementById('loginError');
            if (BACKEND) {
                const btn = e.target.querySelector('button[type="submit"]');
                if (btn) btn.disabled = true;
                Backend.signIn(email, password).then(user => {
                    syncAuthUI();
                    closeModal();
                    showToast(`👋 Welcome back${user ? ', ' + user.name : ''}!`);
                    refreshAllDynamicViews();
                }).catch(ex => {
                    err.textContent = /invalid login|invalid_grant|invalid credentials/i.test(ex.message)
                        ? 'Invalid email or password.' : ex.message;
                    err.classList.add('visible');
                    if (btn) btn.disabled = false;
                });
                return;
            }
            const user = Store.getUsers().find(u => u.email.toLowerCase() === email && u.password === password);
            if (!user) {
                err.textContent = 'Invalid email or password. Try the 1-Click Demo Login or create a new account!';
                err.classList.add('visible');
                return;
            }
            Store.setCurrentUser(user);
            syncAuthUI();
            closeModal();
            showToast(`👋 Welcome back, ${user.name}!`);
            refreshAllDynamicViews();
        });

        document.getElementById('signupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('signupName').value.trim();
            const college = document.getElementById('signupCollege').value.trim();
            const email = document.getElementById('signupEmail').value.trim().toLowerCase();
            const role = document.getElementById('signupRole').value;
            const password = document.getElementById('signupPassword').value;
            const err = document.getElementById('signupError');

            if (BACKEND) {
                const btn = e.target.querySelector('button[type="submit"]');
                if (btn) btn.disabled = true;
                Backend.signUp({ name, college, email, role, password }).then(res => {
                    closeModal();
                    if (res.needsConfirmation) {
                        showToast('📧 Almost there! Check your email to confirm your account, then log in.', 8000);
                        return;
                    }
                    syncAuthUI();
                    showToast(`🎉 Welcome to ReLoop, ${name}! Your free account is ready.`);
                    refreshAllDynamicViews();
                }).catch(ex => {
                    err.textContent = ex.message;
                    err.classList.add('visible');
                    if (btn) btn.disabled = false;
                });
                return;
            }

            const users = Store.getUsers();
            if (users.some(u => u.email.toLowerCase() === email)) {
                err.textContent = 'An account with this email already exists. Please Log In instead.';
                err.classList.add('visible');
                return;
            }

            const newUser = {
                id: 'usr-' + Date.now(),
                name,
                email,
                password,
                role,
                college,
                plan: 'Free',
                earnings: 0,
                joinedAt: new Date().toISOString().slice(0, 10)
            };
            users.push(newUser);
            Store.saveUsers(users);
            Store.setCurrentUser(newUser);
            syncAuthUI();
            closeModal();
            showToast(`🎉 Welcome to ReLoop, ${name}! Your free account is ready.`);
            refreshAllDynamicViews();
        });
    }

    // ===== User Dashboard Modal =====
    function openDashboardModal() {
        const user = Store.getCurrentUser();
        if (!user) {
            openAuthModal('login');
            return;
        }
        const products = Store.getProducts();
        const myProducts = products.filter(p => p.ownerId === user.id);
        const myBookings = Store.getBookings().filter(b => b.userId === user.id);

        const bookingsHTML = myBookings.length
            ? myBookings.map(b => `
                <div class="dash-item">
                    <div>
                        <div class="dash-item-title">${escapeHTML(b.productName)} (${b.type === 'resale' ? 'Purchased' : `${b.duration} ${b.unit}(s)`})</div>
                        <div class="dash-item-sub">Paid: ${formatINR(b.totalPaid)} • Deposit: ${b.deposit > 0 ? (b.status === 'Returned' ? `${formatINR(b.deposit)} Refunded ✓` : `${formatINR(b.deposit)} Held`) : 'N/A'} • Status: <strong>${escapeHTML(b.status)}</strong></div>
                    </div>
                    <div class="dash-actions">
                        ${b.status === 'Active Rental' ? `<button type="button" class="btn btn-primary btn-sm" data-return-booking="${b.id}">Return &amp; Refund</button>` : ''}
                        ${!b.reviewed ? `<button type="button" class="btn btn-outline btn-sm" data-review-booking="${b.id}">⭐ Review</button>` : '<span class="badge-pill badge-verified">Reviewed ✓</span>'}
                    </div>
                </div>
            `).join('')
            : `<p class="dash-item-sub">No rentals or purchases yet. Browse the marketplace to rent your first item!</p>`;

        const listingsHTML = myProducts.length
            ? myProducts.map(p => `
                <div class="dash-item">
                    <div>
                        <div class="dash-item-title">${p.emoji} ${escapeHTML(p.name)} ${p.featured ? '⭐' : ''} ${p.verified ? '🛡️' : ''}</div>
                        <div class="dash-item-sub">${formatINR(p.rentPrice)}/${p.rentUnit} • Passport: ${escapeHTML(p.passportId)}</div>
                    </div>
                    <div class="dash-actions">
                        ${!p.featured ? `<button type="button" class="btn btn-outline btn-sm" data-boost-product="${p.id}">Boost ₹49</button>` : '<span class="badge-pill badge-featured">Featured</span>'}
                        ${!p.verified ? `<button type="button" class="btn btn-outline btn-sm" data-verify-product="${p.id}">Verify ₹99</button>` : '<span class="badge-pill badge-verified">Verified</span>'}
                        <button type="button" class="btn btn-danger-outline btn-sm" data-delete-product="${p.id}">Delete</button>
                    </div>
                </div>
            `).join('')
            : `<p class="dash-item-sub">You haven't listed any products yet. Click "+ List Item" to earn from your unused items!</p>`;

        openModal(`
            <div class="modal-header">
                <div>
                    <h3>🎓 ${escapeHTML(user.name)}</h3>
                    <div class="dash-item-sub">${escapeHTML(user.college)} • Plan: <strong>${escapeHTML(user.plan)}</strong> • Earnings: <strong>${formatINR(user.earnings || 0)}</strong></div>
                </div>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                <button type="button" class="btn btn-primary btn-sm" id="dashListBtn">+ List New Product</button>
                ${user.plan !== 'Premium Seller'
                    ? `<button type="button" class="btn btn-outline btn-sm" id="dashUpgradeBtn">🚀 Upgrade to Premium (₹199/mo)</button>`
                    : `<span class="badge-pill badge-featured">⭐ Premium Seller Active</span>`
                }
                <button type="button" class="btn btn-danger-outline btn-sm" id="dashLogoutBtn" style="margin-left:auto">Log Out</button>
            </div>

            <div class="dashboard-section">
                <h4>🔄 My Rentals &amp; Purchases (${myBookings.length})</h4>
                <div class="dash-list">${bookingsHTML}</div>
            </div>

            <div class="dashboard-section">
                <h4>📦 My Listed Products (${myProducts.length})</h4>
                <div class="dash-list">${listingsHTML}</div>
            </div>
        `, true);

        document.getElementById('dashListBtn').addEventListener('click', () => openListProductModal());
        const upgradeBtn = document.getElementById('dashUpgradeBtn');
        if (upgradeBtn) {
            upgradeBtn.addEventListener('click', () => {
                afterAction(upgradeUserPlan(), openDashboardModal);
            });
        }
        document.getElementById('dashLogoutBtn').addEventListener('click', () => {
            Store.setCurrentUser(null);
            Backend.signOut();
            syncAuthUI();
            closeModal();
            showToast('👋 Logged out of ReLoop.');
            refreshAllDynamicViews();
        });

        // Booking return & review handlers
        document.querySelectorAll('[data-return-booking]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-return-booking');
                const bookings = Store.getBookings();
                const booking = bookings.find(b => b.id === id);
                if (booking && BACKEND) {
                    Backend.returnBooking(id).then(() => {
                        showToast(`✅ Item returned! ${formatINR(booking.deposit)} security deposit refunded.`);
                        openDashboardModal();
                    }).catch(ex => showToast('⚠️ ' + ex.message));
                    return;
                }
                if (booking) {
                    booking.status = 'Returned';
                    Store.saveBookings(bookings);
                    showToast(`✅ Item returned! ${formatINR(booking.deposit)} security deposit refunded.`);
                    openDashboardModal();
                }
            });
        });

        document.querySelectorAll('[data-review-booking]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-review-booking');
                openReviewModal(id);
            });
        });

        document.querySelectorAll('[data-boost-product]').forEach(btn => {
            btn.addEventListener('click', () => {
                afterAction(boostProduct(btn.getAttribute('data-boost-product')), openDashboardModal);
            });
        });

        document.querySelectorAll('[data-verify-product]').forEach(btn => {
            btn.addEventListener('click', () => {
                afterAction(verifyProduct(btn.getAttribute('data-verify-product')), openDashboardModal);
            });
        });

        document.querySelectorAll('[data-delete-product]').forEach(btn => {
            btn.addEventListener('click', () => {
                const pid = btn.getAttribute('data-delete-product');
                const remaining = Store.getProducts().filter(p => p.id !== pid);
                Store.saveProducts(remaining);
                showToast('🗑️ Listing removed.');
                refreshAllDynamicViews();
                openDashboardModal();
            });
        });
    }

    // Runs `then` right away, or after a server action (promise) finishes.
    function afterAction(result, then) {
        if (result && typeof result.then === 'function') result.then(() => then());
        else then();
    }

    function openReviewModal(bookingId) {
        const bookings = Store.getBookings();
        const booking = bookings.find(b => b.id === bookingId);
        if (!booking) return;

        openModal(`
            <div class="modal-header">
                <h3>⭐ Rate &amp; Review ${escapeHTML(booking.productName)}</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <form id="reviewForm">
                <div class="form-group">
                    <label for="revStars">Rating</label>
                    <select id="revStars" class="form-control" style="width:100%">
                        <option value="5">⭐⭐⭐⭐⭐ (5/5 — Excellent)</option>
                        <option value="4">⭐⭐⭐⭐ (4/5 — Great)</option>
                        <option value="3">⭐⭐⭐ (3/5 — Good)</option>
                        <option value="2">⭐⭐ (2/5 — Fair)</option>
                        <option value="1">⭐ (1/5 — Poor)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="revText">Your Review</label>
                    <textarea id="revText" class="form-control" style="width:100%;min-height:90px" placeholder="How was the product condition and owner experience?" required></textarea>
                </div>
                <button type="submit" class="btn btn-primary btn-block">Submit Review to Product Passport</button>
            </form>
        `);

        document.getElementById('reviewForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const stars = Number(document.getElementById('revStars').value);
            const text = document.getElementById('revText').value.trim();
            if (BACKEND) {
                Backend.submitReview(booking.id, stars, text).then(() => {
                    showToast('⭐ Review added to Digital Product Passport!');
                    refreshAllDynamicViews();
                    openDashboardModal();
                }).catch(ex => showToast('⚠️ ' + ex.message));
                return;
            }
            const user = Store.getCurrentUser();
            const products = Store.getProducts();
            const product = products.find(p => p.id === booking.productId);
            if (product) {
                const totalWeight = product.rating * product.reviewsCount + stars;
                product.reviewsCount += 1;
                product.rating = Number((totalWeight / product.reviewsCount).toFixed(1));
                product.reviews.unshift({
                    user: user ? user.name : 'Student',
                    rating: stars,
                    text,
                    date: 'Nov 2026'
                });
                Store.saveProducts(products);
            }
            booking.reviewed = true;
            Store.saveBookings(bookings);
            showToast('⭐ Review added to Digital Product Passport!');
            refreshAllDynamicViews();
            openDashboardModal();
        });
    }

    // ===== List New Product Modal =====
    function openListProductModal() {
        const user = Store.getCurrentUser();
        if (!user) {
            showToast('🔒 Please log in or create a free account to list your item.');
            openAuthModal('signup', 'owner');
            return;
        }

        openModal(`
            <div class="modal-header">
                <h3>📦 List a Product on ReLoop</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <form id="listProductForm">
                <div class="form-row-2">
                    <div class="form-group">
                        <label for="lpName">Product Name</label>
                        <input type="text" id="lpName" class="form-control" style="width:100%" placeholder="e.g. Sony Alpha A6400" required>
                    </div>
                    <div class="form-group">
                        <label for="lpCategory">Category</label>
                        <select id="lpCategory" class="form-control" style="width:100%">
                            <option value="Cameras">📷 Cameras</option>
                            <option value="Laptops">💻 Laptops</option>
                            <option value="Bicycles">🚲 Bicycles</option>
                            <option value="Accessories">🎧 Accessories</option>
                        </select>
                    </div>
                </div>
                <div class="form-row-2">
                    <div class="form-group">
                        <label for="lpRentPrice">Rental Price (₹)</label>
                        <input type="number" id="lpRentPrice" class="form-control" style="width:100%" min="20" value="250" required>
                    </div>
                    <div class="form-group">
                        <label for="lpRentUnit">Per Duration</label>
                        <select id="lpRentUnit" class="form-control" style="width:100%">
                            <option value="day">Per Day</option>
                            <option value="week">Per Week</option>
                            <option value="month">Per Month</option>
                        </select>
                    </div>
                </div>
                <div class="form-row-2">
                    <div class="form-group">
                        <label for="lpResalePrice">Resale Price (₹, optional)</label>
                        <input type="number" id="lpResalePrice" class="form-control" style="width:100%" min="0" value="18000">
                    </div>
                    <div class="form-group">
                        <label for="lpDeposit">Refundable Deposit (₹)</label>
                        <input type="number" id="lpDeposit" class="form-control" style="width:100%" min="0" value="1000" required>
                    </div>
                </div>
                <div class="form-row-2">
                    <div class="form-group">
                        <label for="lpCondition">Condition</label>
                        <select id="lpCondition" class="form-control" style="width:100%">
                            <option value="Like New">Like New</option>
                            <option value="Excellent" selected>Excellent</option>
                            <option value="Good">Good</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="lpMode">Transaction Mode</label>
                        <select id="lpMode" class="form-control" style="width:100%">
                            <option value="both">Rent &amp; Resale</option>
                            <option value="rent">Rent Only</option>
                            <option value="resale">Resale Only</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label for="lpDesc">Description</label>
                    <textarea id="lpDesc" class="form-control" style="width:100%;min-height:72px" placeholder="Condition details, included accessories, campus pickup spot..." required></textarea>
                </div>
                <label class="addon-toggle" style="margin-bottom:16px">
                    <span><input type="checkbox" id="lpPassportCreate" checked> Generate QR Digital Product Passport (₹20–₹50, Free for MVP)</span>
                    <strong>Included</strong>
                </label>
                <div class="form-error" id="listError"></div>
                <button type="submit" class="btn btn-primary btn-block">Publish Listing &amp; Create Passport</button>
            </form>
        `);

        document.getElementById('listProductForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const category = document.getElementById('lpCategory').value;
            const emojiMap = { Cameras: '📷', Laptops: '💻', Bicycles: '🚲', Accessories: '🎧' };
            const codeMap = { Cameras: 'CAM', Laptops: 'LAP', Bicycles: 'BIK', Accessories: 'ACC' };
            const resaleVal = Number(document.getElementById('lpResalePrice').value) || 0;
            const name = document.getElementById('lpName').value.trim();
            const desc = document.getElementById('lpDesc').value.trim();
            const mode = document.getElementById('lpMode').value;
            const rentPrice = Number(document.getElementById('lpRentPrice').value);
            const deposit = Number(document.getElementById('lpDeposit').value);
            const listErr = document.getElementById('listError');
            const fail = (msg) => { listErr.textContent = msg; listErr.classList.add('visible'); };
            if (!name) return fail('Please enter a product name.');
            if (!desc) return fail('Please add a short description.');
            if (mode !== 'resale' && !(rentPrice >= 20)) return fail('Rental price must be at least ₹20.');
            if (mode === 'resale' && !(resaleVal > 0)) return fail('Resale-only listings need a resale price above ₹0.');
            if (!(deposit >= 0)) return fail('Deposit cannot be negative.');

            const existing = Store.getProducts();
            const usedIds = new Set(existing.map(p => p.passportId));
            let num = Math.floor(10000 + Math.random() * 90000);
            while (usedIds.has(`RL-2026-${codeMap[category]}-${num}`)) num = num >= 99999 ? 10000 : num + 1;

            const newProduct = {
                id: 'prd-' + Date.now() + Math.random().toString(36).slice(2, 7),
                passportId: `RL-2026-${codeMap[category]}-${num}`,
                name,
                category,
                emoji: emojiMap[category] || '📦',
                rentPrice,
                rentUnit: document.getElementById('lpRentUnit').value,
                resalePrice: resaleVal,
                deposit,
                ownerId: user.id,
                ownerName: user.name,
                rating: 5.0,
                reviewsCount: 0,
                rentalsCount: 0,
                condition: document.getElementById('lpCondition').value,
                listedSince: 'Nov 2026',
                lastService: 'Nov 2026 — Initial listing check',
                verified: user.plan === 'Premium Seller',
                featured: user.plan === 'Premium Seller',
                mode,
                description: desc,
                reviews: []
            };

            const products = existing;
            products.unshift(newProduct);
            Store.saveProducts(products);
            closeModal();
            showToast(`🎉 "${newProduct.name}" is live with Passport ${newProduct.passportId}!`);
            refreshAllDynamicViews();
        });
    }

    // ===== Product Checkout / Booking Modal =====
    function openProductModal(productId, initialMode = 'rent') {
        const product = Store.getProducts().find(p => p.id === productId);
        if (!product) return;

        const canRent = product.mode !== 'resale';
        const canBuy = product.mode !== 'rent' && product.resalePrice > 0;
        const startMode = (initialMode === 'resale' && canBuy) || !canRent ? 'resale' : 'rent';
        const currentUser = Store.getCurrentUser();
        const isOwnListing = Boolean(currentUser && currentUser.id === product.ownerId);

        openModal(`
            <div class="modal-header">
                <div style="display:flex;align-items:center;gap:12px;">
                    <span style="font-size:2rem">${product.emoji}</span>
                    <div>
                        <h3>${escapeHTML(product.name)}</h3>
                        <div class="dash-item-sub">Owner: ${escapeHTML(product.ownerName)} • ⭐ ${product.rating} (${product.reviewsCount}) • ${product.verified ? '🛡️ Verified' : 'Standard'}</div>
                    </div>
                </div>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>

            <p class="mp-desc" style="margin-bottom:16px">${escapeHTML(product.description)}</p>

            ${isOwnListing ? `
                <div class="demo-hint" style="margin-bottom:14px">
                    <span>📦 <strong>You own this listing.</strong> Manage boosts, verification, or remove it from your Dashboard.</span>
                </div>
            ` : ''}

            ${canRent && canBuy ? `
                <div class="modal-tabs">
                    <button type="button" class="modal-tab ${startMode === 'rent' ? 'active' : ''}" id="bookModeRent">🔄 Rent (${formatINR(product.rentPrice)}/${product.rentUnit})</button>
                    <button type="button" class="modal-tab ${startMode === 'resale' ? 'active' : ''}" id="bookModeResale">🏷️ Buy Resale (${formatINR(product.resalePrice)})</button>
                </div>
            ` : ''}

            <div id="bookRentControls" style="display:${startMode === 'rent' ? 'block' : 'none'}">
                <div class="form-group">
                    <label for="bookDuration">Rental Duration (<span id="bookDurLabel">3</span> ${product.rentUnit}(s))</label>
                    <input type="range" id="bookDuration" min="1" max="14" value="3" style="width:100%;accent-color:var(--primary)">
                </div>
            </div>

            <label class="addon-toggle" style="margin-bottom:14px">
                <span><input type="checkbox" id="bookProtection"> Add Optional Protection Service (+5%)</span>
                <strong id="bookProtectionFee">₹0</strong>
            </label>

            <div class="tx-breakdown" style="padding:18px 20px;margin-bottom:18px" id="bookSummaryBox"></div>

            <div style="display:flex;gap:10px;flex-wrap:wrap">
                <button type="button" class="btn btn-outline" id="bookPassportBtn">📱 View Passport</button>
                ${isOwnListing
                    ? `<button type="button" class="btn btn-primary" style="flex:1" id="manageOwnListingBtn">Manage in Dashboard</button>`
                    : `<button type="button" class="btn btn-primary" style="flex:1" id="confirmBookingBtn">Confirm &amp; Pay</button>`
                }
            </div>
        `);

        let currentMode = startMode;
        const durSlider = document.getElementById('bookDuration');
        const durLabel = document.getElementById('bookDurLabel');
        const protCheck = document.getElementById('bookProtection');

        function renderBookingTotals() {
            const dur = Number(durSlider ? durSlider.value : 1);
            if (durLabel) durLabel.textContent = dur;
            const base = currentMode === 'rent' ? product.rentPrice * dur : product.resalePrice;
            const protFee = protCheck.checked ? Math.round(base * 0.05) : 0;
            const commission = Math.round(base * 0.10);
            const ownerReceives = base - commission;
            const deposit = currentMode === 'rent' ? product.deposit : 0;
            const totalPayable = base + protFee + deposit;

            document.getElementById('bookProtectionFee').textContent = protCheck.checked ? formatINR(protFee) : formatINR(Math.round(base * 0.05));
            document.getElementById('bookSummaryBox').innerHTML = `
                <div class="tx-item"><span class="tx-key">${currentMode === 'rent' ? `Rental (${dur} × ${formatINR(product.rentPrice)})` : 'Resale Price'}</span><span class="tx-value">${formatINR(base)}</span></div>
                <div class="tx-item"><span class="tx-key">ReLoop Commission (10%)</span><span class="tx-value">${formatINR(commission)}</span></div>
                <div class="tx-item"><span class="tx-key">Owner Receives</span><span class="tx-value highlight-value">${formatINR(ownerReceives)}</span></div>
                ${protCheck.checked ? `<div class="tx-item"><span class="tx-key">Protection Service</span><span class="tx-value">${formatINR(protFee)}</span></div>` : ''}
                ${deposit > 0 ? `<div class="tx-item"><span class="tx-key">Refundable Security Deposit</span><span class="tx-value">${formatINR(deposit)}</span></div>` : ''}
                <div class="tx-item"><span class="tx-key"><strong>Total Due Today</strong></span><span class="tx-value highlight-value"><strong>${formatINR(totalPayable)}</strong></span></div>
            `;
            return { dur, base, protFee, commission, ownerReceives, deposit, totalPayable };
        }

        renderBookingTotals();
        if (durSlider) durSlider.addEventListener('input', renderBookingTotals);
        protCheck.addEventListener('change', renderBookingTotals);

        const rentTab = document.getElementById('bookModeRent');
        const resaleTab = document.getElementById('bookModeResale');
        if (rentTab && resaleTab) {
            rentTab.addEventListener('click', () => {
                currentMode = 'rent';
                rentTab.classList.add('active');
                resaleTab.classList.remove('active');
                document.getElementById('bookRentControls').style.display = 'block';
                renderBookingTotals();
            });
            resaleTab.addEventListener('click', () => {
                currentMode = 'resale';
                resaleTab.classList.add('active');
                rentTab.classList.remove('active');
                document.getElementById('bookRentControls').style.display = 'none';
                renderBookingTotals();
            });
        }

        document.getElementById('bookPassportBtn').addEventListener('click', () => {
            openPassportModal(product.id);
        });

        const manageOwnBtn = document.getElementById('manageOwnListingBtn');
        if (manageOwnBtn) {
            manageOwnBtn.addEventListener('click', () => openDashboardModal());
        }

        const confirmBtn = document.getElementById('confirmBookingBtn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                const user = Store.getCurrentUser();
                if (!user) {
                    showToast('🔒 Please log in or sign up to complete your booking.');
                    openAuthModal('login');
                    return;
                }
                if (user.id === product.ownerId) {
                    showToast('📦 You own this listing — manage it in your Dashboard.');
                    openDashboardModal();
                    return;
                }
                const totals = renderBookingTotals();
                if (BACKEND) {   // the server recomputes the price; the browser only sends the choices
                    confirmBtn.disabled = true;
                    Backend.createBooking(product.id, currentMode, totals.dur, protCheck.checked).then(() => {
                        closeModal();
                        showToast(`✅ ${currentMode === 'rent' ? 'Rental booked' : 'Resale purchased'} for ${product.name}! View in your Dashboard.`);
                        refreshAllDynamicViews();
                    }).catch(ex => {
                        confirmBtn.disabled = false;
                        showToast('⚠️ ' + ex.message);
                    });
                    return;
                }
                const bookings = Store.getBookings();
                bookings.unshift({
                    id: 'bk-' + Date.now(),
                    userId: user.id,
                    productId: product.id,
                    productName: product.name,
                    type: currentMode,
                    duration: totals.dur,
                    unit: product.rentUnit,
                    totalPaid: totals.totalPayable,
                    deposit: totals.deposit,
                    status: currentMode === 'rent' ? 'Active Rental' : 'Purchased',
                    reviewed: false,
                    createdAt: new Date().toISOString().slice(0, 10)
                });
                Store.saveBookings(bookings);

                // Credit owner earnings
                const users = Store.getUsers();
                const ownerUser = users.find(u => u.id === product.ownerId);
                if (ownerUser) {
                    ownerUser.earnings = (ownerUser.earnings || 0) + totals.ownerReceives;
                    Store.saveUsers(users);
                }

                // Increment rental counter in product passport
                if (currentMode === 'rent') {
                    const all = Store.getProducts();
                    const target = all.find(p => p.id === product.id);
                    if (target) {
                        target.rentalsCount += 1;
                        Store.saveProducts(all);
                    }
                }

                closeModal();
                showToast(`✅ ${currentMode === 'rent' ? 'Rental booked' : 'Resale purchased'} for ${product.name}! View in your Dashboard.`);
                refreshAllDynamicViews();
            });
        }
    }

    // ===== Digital Product Passport Modal =====
    // ===== Blockchain trust layer: hash-chained passport ledger =====
    // Each passport's history becomes a list of blocks. A block's hash covers its own content AND
    // the previous block's hash, so editing any past record breaks every block after it.
    // Hashing is real SHA-256 (synchronous, no network). Head hashes are what a public-chain
    // registry contract would store (see /blockchain).
    function sha256Hex(input) {
        const K = new Uint32Array([
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ]);
        const data = new TextEncoder().encode(String(input));
        const len = data.length;
        const total = ((len + 9 + 63) >> 6) << 6;
        const buf = new Uint8Array(total);
        buf.set(data);
        buf[len] = 0x80;
        const dv = new DataView(buf.buffer);
        dv.setUint32(total - 8, Math.floor(len / 0x20000000));
        dv.setUint32(total - 4, (len << 3) >>> 0);
        const rotr = (x, n) => (x >>> n) | (x << (32 - n));
        let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a,
            h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
        const w = new Uint32Array(64);
        for (let off = 0; off < total; off += 64) {
            for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
                const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
            }
            let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
            for (let i = 0; i < 64; i++) {
                const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
                const ch = (e & f) ^ (~e & g);
                const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
                const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const t2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + t1) >>> 0;
                d = c; c = b; b = a; a = (t1 + t2) >>> 0;
            }
            h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
            h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
        }
        return [h0, h1, h2, h3, h4, h5, h6, h7].map(x => x.toString(16).padStart(8, '0')).join('');
    }

    const Chain = (() => {
        const ZERO = '0'.repeat(64);
        // Stable JSON (sorted keys) so the same data always hashes the same.
        const canon = (v) => Array.isArray(v)
            ? '[' + v.map(canon).join(',') + ']'
            : (v && typeof v === 'object')
                ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
                : JSON.stringify(v);
        const hashBlock = (b, prev) => sha256Hex([b.index, b.type, b.date, canon(b.data), prev].join('|'));
        const short = (h) => '0x' + h.slice(0, 6) + '\u2026' + h.slice(-4);

        function build(product) {
            const events = [{
                type: 'PASSPORT_CREATED', date: product.listedSince || '\u2014',
                data: {
                    passportId: product.passportId, name: product.name, category: product.category,
                    owner: product.ownerName, condition: product.condition
                }
            }];
            if (product.lastService) events.push({ type: 'SERVICE_RECORDED', date: '\u2014', data: { note: product.lastService } });
            if (product.verified) events.push({ type: 'VERIFIED', date: '\u2014', data: { status: 'Enhanced verification passed' } });
            if (Number(product.rentalsCount) > 0) events.push({ type: 'RENTALS_COMPLETED', date: '\u2014', data: { completedRentals: Number(product.rentalsCount) } });
            // reviews are stored newest-first; the ledger is oldest-first
            (product.reviews || []).slice().reverse().forEach(r => events.push({
                type: 'REVIEW_ADDED', date: r.date || '\u2014', data: { reviewer: r.user, rating: Number(r.rating), comment: r.text }
            }));
            let prev = ZERO;
            const blocks = events.map((e, i) => {
                const b = { index: i, type: e.type, date: e.date, data: e.data, prevHash: prev };
                b.hash = hashBlock(b, prev);
                prev = b.hash;
                return b;
            });
            return { blocks, head: prev, count: blocks.length };
        }

        function badge(product) {
            const l = build(product);
            return `\u2713 ${l.count} blocks \u00B7 ${short(l.head)} ` +
                `<a class="chain-link" href="blockchain.html?passport=${encodeURIComponent(product.passportId)}">View ledger</a>`;
        }
        return { ZERO, canon, hashBlock, build, badge, short };
    })();
    window.ReLoopChain = { sha256Hex, build: Chain.build, canon: Chain.canon };   // handy for developers and tests

    // ===== On-chain anchoring: wallet + public chain (ReLoopPassportRegistry) =====
    // Configured by the host (window.RELOOP_CONFIG.chain). Without it the site stays off-chain.
    // No SDK: plain EIP-1193 wallet requests + JSON-RPC. The wallet signs; this page never sees keys.
    const CHAIN_CFG = (() => {
        const c = window.RELOOP_CONFIG && window.RELOOP_CONFIG.chain;
        if (!c || !/^0x[0-9a-fA-F]{40}$/.test(String(c.contractAddress || ''))) return null;
        const id = Number(c.chainId);
        if (!Number.isInteger(id) || id <= 0) return null;
        return {
            chainId: id, name: String(c.name || ('Chain ' + id)), contractAddress: String(c.contractAddress),
            rpcUrl: /^https:\/\//.test(String(c.rpcUrl || '')) || /^http:\/\/(localhost|127\.0\.0\.1)/.test(String(c.rpcUrl || '')) ? String(c.rpcUrl) : '',
            explorerUrl: /^https:\/\//.test(String(c.explorerUrl || '')) ? String(c.explorerUrl).replace(/\/+$/, '') : '',
            currency: c.currency && c.currency.symbol ? c.currency : { name: 'Ether', symbol: 'ETH', decimals: 18 }
        };
    })();

    const Onchain = (() => {
        // 4-byte selectors = first 4 bytes of keccak256(signature); generated and verified offline.
        const SEL = { anchor: 'b9f72e4e', verify: '62e9aeba', latest: '95305680' };
        const ERR_TEXT = {
            'd46c4215': 'This wallet is not authorized to anchor hashes. Only the registry owner (or addresses it approves) can.',
            '30cd7471': 'Only the registry owner can do that.',
            'b75d60ed': 'That Passport ID is not valid for the registry.',
            '0af806e0': 'The head hash is not valid.',
            '1e8b6f5e': 'This passport already has an equal or newer anchor on-chain.'
        };
        const word = (n) => BigInt(n).toString(16).padStart(64, '0');
        const toHex = (str) => Array.from(new TextEncoder().encode(str)).map(b => b.toString(16).padStart(2, '0')).join('');
        const dyn = (str) => {   // ABI dynamic bytes/string tail: length word + data right-padded to 32 bytes
            const h = toHex(str);
            return word(h.length / 2) + h.padEnd(Math.ceil(h.length / 64) * 64, '0');
        };
        const head32 = (h) => {
            if (!/^[0-9a-fA-F]{64}$/.test(String(h))) throw new Error('Head hash must be 32 bytes of hex.');
            return String(h).toLowerCase();
        };
        const encodeAnchor = (id, head, count) => '0x' + SEL.anchor + word(96) + head32(head) + word(count) + dyn(id);
        const encodeVerify = (id, head) => '0x' + SEL.verify + word(64) + head32(head) + dyn(id);
        const encodeLatest = (id) => '0x' + SEL.latest + word(32) + dyn(id);
        const decodeBool = (r) => !!r && BigInt(r) !== 0n;
        function decodeLatest(r) {
            const h = String(r || '0x').slice(2);
            if (h.length < 256) throw new Error('Unexpected response from the contract. Is the contract address correct for this network?');
            const w = (i) => h.slice(i * 64, i * 64 + 64);
            return {
                headHash: w(0), blockCount: Number(BigInt('0x' + w(1))),
                timestamp: Number(BigInt('0x' + w(2))), anchoredBy: '0x' + w(3).slice(24)
            };
        }

        const wallet = () => {
            try { return window.ethereum || (window.parent && window.parent !== window ? window.parent.ethereum : null) || null; }
            catch { return null; }
        };
        const chainHex = () => CHAIN_CFG ? '0x' + CHAIN_CFG.chainId.toString(16) : '0x0';
        const sleep = (ms) => new Promise(r => setTimeout(r, ms));

        async function jsonRpc(url, method, params) {
            let res;
            try {
                res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }) });
            } catch { throw new Error('Could not reach the blockchain RPC. Check your connection.'); }
            const j = await res.json();
            if (j.error) throw Object.assign(new Error(j.error.message || 'RPC error'), { code: j.error.code, data: j.error.data });
            return j.result;
        }

        async function ensureChain(w) {
            const cur = await w.request({ method: 'eth_chainId' });
            if (parseInt(cur, 16) === CHAIN_CFG.chainId) return;
            try {
                await w.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainHex() }] });
            } catch (e) {
                const unknown = e && (e.code === 4902 || /unrecognized chain|not been added|unknown chain/i.test(String(e.message || '')));
                if (!unknown) throw e;
                if (!CHAIN_CFG.rpcUrl) throw new Error('Your wallet does not have ' + CHAIN_CFG.name + ' and no RPC URL is configured to add it.');
                await w.request({ method: 'wallet_addEthereumChain', params: [{
                    chainId: chainHex(), chainName: CHAIN_CFG.name, nativeCurrency: CHAIN_CFG.currency,
                    rpcUrls: [CHAIN_CFG.rpcUrl], blockExplorerUrls: CHAIN_CFG.explorerUrl ? [CHAIN_CFG.explorerUrl] : undefined
                }] });
            }
            const after = await w.request({ method: 'eth_chainId' });
            if (parseInt(after, 16) !== CHAIN_CFG.chainId) throw new Error('Please switch your wallet to ' + CHAIN_CFG.name + '.');
        }

        // Reads go to the public RPC when configured (works without a wallet), else through the wallet.
        async function read(method, params) {
            if (CHAIN_CFG.rpcUrl) return jsonRpc(CHAIN_CFG.rpcUrl, method, params);
            const w = wallet();
            if (!w) throw new Error('No RPC URL is configured and no wallet was found, so the chain cannot be read.');
            await ensureChain(w);
            return w.request({ method, params });
        }
        const call = (data) => read('eth_call', [{ to: CHAIN_CFG.contractAddress, data }, 'latest']);

        function bindWalletEvents(w) {
            if (window.__rlWalletBound || !w || typeof w.on !== 'function') return;
            window.__rlWalletBound = true;
            const ping = () => { if (typeof window.__rlWalletPing === 'function') window.__rlWalletPing(); };
            w.on('accountsChanged', (a) => { window.__rlAccount = a && a[0] ? a[0] : null; ping(); });
            w.on('chainChanged', ping);
        }

        async function connect() {
            const w = wallet();
            if (!w) throw new Error('No wallet found. Install MetaMask (or another browser wallet) and reload this page.');
            const accounts = await w.request({ method: 'eth_requestAccounts' });
            if (!accounts || !accounts.length) throw new Error('No wallet account was selected.');
            window.__rlAccount = accounts[0];
            await ensureChain(w);
            bindWalletEvents(w);
            return accounts[0];
        }

        async function anchor(passportId, headHash, blockCount) {
            const w = wallet();
            if (!w || !window.__rlAccount) throw new Error('Connect your wallet first.');
            await ensureChain(w);
            return w.request({ method: 'eth_sendTransaction', params: [{
                from: window.__rlAccount, to: CHAIN_CFG.contractAddress, data: encodeAnchor(passportId, headHash, blockCount)
            }] });
        }

        async function waitReceipt(txHash) {
            for (let i = 0; i < 90; i++) {
                const r = await read('eth_getTransactionReceipt', [txHash]);
                if (r) return r;
                await sleep(2000);
            }
            throw new Error('Timed out waiting for confirmation. Check the transaction on the block explorer.');
        }

        async function check(passportId, headHash) {
            const [v, l] = await Promise.all([call(encodeVerify(passportId, headHash)), call(encodeLatest(passportId))]);
            const latest = decodeLatest(l);
            return { anchored: decodeBool(v), latest: /[1-9a-f]/i.test(latest.headHash) ? latest : null };
        }

        function friendly(e) {
            let raw = '';
            try { raw = JSON.stringify(e, Object.getOwnPropertyNames(e || {})).toLowerCase(); } catch { raw = String(e).toLowerCase(); }
            if (e && (e.code === 4001 || e.code === 'ACTION_REJECTED' || /user rejected|user denied|rejected the request/.test(raw))) {
                return 'You rejected the request in your wallet.';
            }
            for (const sel of Object.keys(ERR_TEXT)) if (raw.includes(sel)) return ERR_TEXT[sel];
            return (e && e.message) ? e.message : 'Something went wrong.';
        }

        const txUrl = (h) => CHAIN_CFG && CHAIN_CFG.explorerUrl ? CHAIN_CFG.explorerUrl + '/tx/' + h : '';
        const addrUrl = (a) => CHAIN_CFG && CHAIN_CFG.explorerUrl ? CHAIN_CFG.explorerUrl + '/address/' + a : '';
        return { enabled: !!CHAIN_CFG, cfg: CHAIN_CFG, wallet, connect, anchor, waitReceipt, check, friendly, txUrl, addrUrl,
                 abi: { encodeAnchor, encodeVerify, encodeLatest, decodeLatest, decodeBool } };
    })();
    window.ReLoopChain.onchain = Onchain;

    function openPassportModal(productId) {
        const product = Store.getProducts().find(p => p.id === productId);
        if (!product) return;

        const reviewsHTML = product.reviews && product.reviews.length
            ? product.reviews.map(r => `
                <div class="dash-item" style="margin-bottom:8px">
                    <div>
                        <div class="dash-item-title">${'⭐'.repeat(r.rating)} by ${escapeHTML(r.user)} <small style="color:var(--text-light)">(${escapeHTML(r.date)})</small></div>
                        <div class="dash-item-sub">${escapeHTML(r.text)}</div>
                    </div>
                </div>
            `).join('')
            : `<p class="dash-item-sub">No reviews recorded yet on this passport.</p>`;

        openModal(`
            <div class="modal-header">
                <h3>📱 Digital Product Passport</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <div class="passport-card" style="box-shadow:none;padding:22px;margin-bottom:18px">
                <div class="passport-header">
                    <div class="passport-qr-box">${generateQRCodeSVG(product.passportId, 62)}</div>
                    <div>
                        <h3>${product.emoji} ${escapeHTML(product.name)}</h3>
                        <span class="passport-id">${escapeHTML(product.passportId)}</span>
                    </div>
                </div>
                <div class="passport-details">
                    <div class="passport-row"><span class="passport-label">📋 Current Owner</span><span class="passport-value">${escapeHTML(product.ownerName)} ⭐ ${product.rating}</span></div>
                    <div class="passport-row"><span class="passport-label">📅 Listed Since</span><span class="passport-value">${escapeHTML(product.listedSince)}</span></div>
                    <div class="passport-row"><span class="passport-label">🔄 Completed Rentals</span><span class="passport-value">${product.rentalsCount} rentals</span></div>
                    <div class="passport-row"><span class="passport-label">🛠️ Maintenance Log</span><span class="passport-value">${escapeHTML(product.lastService)}</span></div>
                    <div class="passport-row"><span class="passport-label">📊 Condition</span><span class="passport-value condition-good">${escapeHTML(product.condition)}</span></div>
                    <div class="passport-row"><span class="passport-label">🛡️ Passport Status</span><span class="passport-value condition-good">${product.verified ? '✓ Verified Authentic' : 'Standard Passport'}</span></div>
                    <div class="passport-row"><span class="passport-label">⛓️ Blockchain Ledger</span><span class="passport-value condition-good">${Chain.badge(product)}</span></div>
                </div>
            </div>
            <h4 style="margin-bottom:10px">⭐ Verified Renter Reviews (${product.reviewsCount})</h4>
            ${reviewsHTML}
            <div style="margin-top:16px;display:flex;gap:10px">
                <button type="button" class="btn btn-primary btn-block" id="ppRentNowBtn">Rent or Buy This Product</button>
            </div>
        `);

        document.getElementById('ppRentNowBtn').addEventListener('click', () => openProductModal(product.id));
    }

    // ===== Feature Boost / Verify / Plan Actions =====
    function upgradeUserPlan() {
        const user = Store.getCurrentUser();
        if (!user) {
            showToast('🔒 Log in or sign up first to activate Premium Seller.');
            openAuthModal('signup', 'owner');
            return;
        }
        if (user.plan === 'Premium Seller') {
            showToast('⭐ You are already a Premium Seller.');
            return;
        }
        if (BACKEND) {
            return Backend.upgradePlan().then(() => {
                syncAuthUI();
                refreshAllDynamicViews();
                showToast('⭐ Premium Seller plan activated (₹199–₹499/mo)! All your listings are boosted.');
            }).catch(ex => showToast('⚠️ ' + ex.message));
        }
        const users = Store.getUsers();
        const idx = users.findIndex(u => u.id === user.id);
        if (idx !== -1) {
            users[idx].plan = 'Premium Seller';
            Store.saveUsers(users);
        }
        // Premium boosts every listing the owner already has
        const products = Store.getProducts();
        let boosted = 0;
        products.forEach(p => { if (p.ownerId === user.id && !p.featured) { p.featured = true; boosted++; } });
        if (boosted) Store.saveProducts(products);
        syncAuthUI();
        refreshAllDynamicViews();
        showToast('⭐ Premium Seller plan activated (₹199–₹499/mo)! All your listings are boosted.');
    }

    function boostProduct(productId) {
        const user = Store.getCurrentUser();
        const products = Store.getProducts();
        const item = products.find(p => p.id === productId);
        if (!user || !item || item.ownerId !== user.id) {
            showToast('🔒 You can only boost your own listings.');
            return;
        }
        if (BACKEND) {
            return Backend.boost(productId).then(() => {
                showToast(`📌 "${item.name}" boosted as Featured Listing (₹49)!`);
                refreshAllDynamicViews();
            }).catch(ex => showToast('⚠️ ' + ex.message));
        }
        item.featured = true;
        Store.saveProducts(products);
        showToast(`📌 "${item.name}" boosted as Featured Listing (₹49)!`);
        refreshAllDynamicViews();
    }

    function verifyProduct(productId) {
        const user = Store.getCurrentUser();
        const products = Store.getProducts();
        const item = products.find(p => p.id === productId);
        if (!user || !item || item.ownerId !== user.id) {
            showToast('🔒 You can only verify your own listings.');
            return;
        }
        if (BACKEND) {
            return Backend.verify(productId).then(() => {
                showToast(`🛡️ "${item.name}" is now Enhanced Verified (₹99)!`);
                refreshAllDynamicViews();
            }).catch(ex => showToast('⚠️ ' + ex.message));
        }
        item.verified = true;
        Store.saveProducts(products);
        showToast(`🛡️ "${item.name}" is now Enhanced Verified (₹99)!`);
        refreshAllDynamicViews();
    }

    function openActionPickerModal(type) {
        const user = Store.getCurrentUser();
        if (!user) {
            showToast('🔒 Please log in or create a free account first.');
            openAuthModal('login');
            return;
        }
        const mine = Store.getProducts().filter(p => p.ownerId === user.id);
        const candidates = type === 'boost' ? mine.filter(p => !p.featured) : mine.filter(p => !p.verified);
        const title = type === 'boost' ? '📌 Boost a Listing (₹49–₹99)' : '🛡️ Enhanced Verification (₹49–₹149)';
        const listHTML = candidates.length
            ? candidates.map(p => `
                <div class="dash-item">
                    <div>
                        <div class="dash-item-title">${p.emoji} ${escapeHTML(p.name)}</div>
                        <div class="dash-item-sub">Owner: ${escapeHTML(p.ownerName)} • ${formatINR(p.rentPrice)}/${p.rentUnit}</div>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" data-pick-id="${p.id}">
                        ${type === 'boost' ? 'Boost Now (₹49)' : 'Verify Now (₹99)'}
                    </button>
                </div>
            `).join('')
            : (mine.length
                ? `<p class="dash-item-sub">All your listings are already ${type === 'boost' ? 'featured' : 'verified'}!</p>`
                : `<p class="dash-item-sub">You haven't listed any products yet. Click "+ List Item" first.</p>`);

        openModal(`
            <div class="modal-header">
                <h3>${title}</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <p class="mp-desc" style="margin-bottom:14px">Select one of your listings below to apply ${type === 'boost' ? 'Featured Listing priority placement' : 'Enhanced Verification & condition badge'}.</p>
            <div class="dash-list">${listHTML}</div>
        `);

        document.querySelectorAll('[data-pick-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-pick-id');
                if (type === 'boost') boostProduct(id);
                else verifyProduct(id);   // (server-backed versions return a promise; UI refreshes themselves)
                closeModal();
            });
        });
    }

    // ===== Waitlist, Contact & Support Modals =====
    function openWaitlistModal() {
        const count = 420 + Store.getWaitlistCount();
        openModal(`
            <div class="modal-header">
                <h3>🌱 Join the ReLoop Campus Waitlist</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <p class="mp-desc" style="margin-bottom:16px"><strong>${count} students</strong> have already joined for early campus access, zero-fee first rentals, and free Digital Product Passports.</p>
            <form id="waitlistForm">
                <div class="form-group">
                    <label for="wlName">Full Name</label>
                    <input type="text" id="wlName" class="form-control" style="width:100%" placeholder="Your name" required>
                </div>
                <div class="form-group">
                    <label for="wlEmail">College Email</label>
                    <input type="email" id="wlEmail" class="form-control" style="width:100%" placeholder="you@college.edu" required>
                </div>
                <div class="form-group">
                    <label for="wlCampus">Campus / City</label>
                    <input type="text" id="wlCampus" class="form-control" style="width:100%" placeholder="e.g. Delhi University" required>
                </div>
                <button type="submit" class="btn btn-primary btn-block">Reserve Early Access Spot</button>
            </form>
        `);

        document.getElementById('waitlistForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const list = Store.getWaitlist();
            const wlEmail = document.getElementById('wlEmail').value.trim();
            if (BACKEND) {
                Backend.joinWaitlist({
                    name: document.getElementById('wlName').value.trim(),
                    email: wlEmail,
                    campus: document.getElementById('wlCampus').value.trim()
                }).then(result => {
                    closeModal();
                    showToast(result === 'exists'
                        ? '✅ You are already on the ReLoop Campus Waitlist.'
                        : '🎉 Spot reserved! You are on the ReLoop Campus Waitlist.');
                    if (result === 'added') lsSet(KEYS.WL_COUNT, String(Store.getWaitlistCount() + 1));
                }).catch(ex => showToast('⚠️ ' + ex.message));
                return;
            }
            if (list.some(w => String(w.email).toLowerCase() === wlEmail.toLowerCase())) {
                closeModal();
                showToast('✅ You are already on the ReLoop Campus Waitlist.');
                return;
            }
            list.push({
                name: document.getElementById('wlName').value.trim(),
                email: wlEmail,
                campus: document.getElementById('wlCampus').value.trim(),
                date: new Date().toISOString()
            });
            Store.saveWaitlist(list);
            closeModal();
            showToast('🎉 Spot reserved! You are on the ReLoop Campus Waitlist.');
        });
    }

    function openContactModal() {
        openModal(`
            <div class="modal-header">
                <h3>✉️ Get in Touch with ReLoop</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <form id="contactForm">
                <div class="form-row-2">
                    <div class="form-group">
                        <label for="ctName">Name</label>
                        <input type="text" id="ctName" class="form-control" style="width:100%" placeholder="Your name" required>
                    </div>
                    <div class="form-group">
                        <label for="ctEmail">Email</label>
                        <input type="email" id="ctEmail" class="form-control" style="width:100%" placeholder="you@example.com" required>
                    </div>
                </div>
                <div class="form-group">
                    <label for="ctTopic">Topic</label>
                    <select id="ctTopic" class="form-control" style="width:100%">
                        <option>Campus Partnership</option>
                        <option>Repair / Recycling Partner</option>
                        <option>Developer / Contributor</option>
                        <option>General Feedback</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="ctMsg">Message</label>
                    <textarea id="ctMsg" class="form-control" style="width:100%;min-height:90px" placeholder="Tell us how you'd like to collaborate..." required></textarea>
                </div>
                <button type="submit" class="btn btn-primary btn-block">Send Message</button>
            </form>
        `);

        document.getElementById('contactForm').addEventListener('submit', (e) => {
            e.preventDefault();
            if (BACKEND) {
                Backend.sendContact({
                    name: document.getElementById('ctName').value.trim(),
                    email: document.getElementById('ctEmail').value.trim(),
                    topic: document.getElementById('ctTopic').value,
                    message: document.getElementById('ctMsg').value.trim()
                }).then(() => {
                    closeModal();
                    showToast('📩 Message sent! The ReLoop team will respond shortly.');
                }).catch(ex => showToast('⚠️ ' + ex.message));
                return;
            }
            const contacts = Store.getContacts();
            contacts.push({
                name: document.getElementById('ctName').value.trim(),
                email: document.getElementById('ctEmail').value.trim(),
                topic: document.getElementById('ctTopic').value,
                message: document.getElementById('ctMsg').value.trim(),
                date: new Date().toISOString()
            });
            Store.saveContacts(contacts);
            closeModal();
            showToast('📩 Message sent! The ReLoop team will respond shortly.');
        });
    }

    function openInfoModal(kind) {
        const docs = {
            help: {
                title: '❓ ReLoop Help Center',
                body: `
                    <p style="margin-bottom:12px"><strong>How does rental pricing work?</strong><br>ReLoop uses usage-based pricing (per day, week, or month) set by product owners. A 10% platform commission applies only on completed transactions.</p>
                    <p style="margin-bottom:12px"><strong>When is my security deposit refunded?</strong><br>Security deposits are held separately from rental fees and refunded immediately once the owner confirms the item is returned in agreed condition.</p>
                    <p><strong>What is a Digital Product Passport?</strong><br>Every listed item gets a QR-based digital identity tracking ownership, condition, rental count, maintenance logs, and reviews.</p>
                `
            },
            safety: {
                title: '🛡️ Safety & Trust Guidelines',
                body: `
                    <p style="margin-bottom:12px">1. <strong>Campus Verification:</strong> Student signups verify college email domains for safer campus handoffs.</p>
                    <p style="margin-bottom:12px">2. <strong>Separate Security Deposits:</strong> Deposits remain protected and separate from owner payouts until return confirmation.</p>
                    <p>3. <strong>Passport Condition Checks:</strong> Always scan or review the Digital Product Passport before and after each rental.</p>
                `
            },
            terms: {
                title: '📄 Terms of Service (Project Summary)',
                body: `
                    <p style="margin-bottom:12px">ReLoop operates as a peer-to-peer circular rental and resale marketplace. Core browsing and listing are free; optional features and a 10% transaction commission support platform operations.</p>
                    <p>Note: Pricing and cost figures shown across the platform represent proposed project estimates for the Digital Economy Project MVP.</p>
                `
            },
            privacy: {
                title: '🔒 Privacy Policy',
                body: `
                    <p style="margin-bottom:12px">In this interactive web prototype, your account details, listings, bookings, and theme preference are stored locally in your browser via <code>localStorage</code> and never sent to external servers.</p>
                    <p>You can log out or delete your listings anytime from your ReLoop Dashboard.</p>
                `
            }
        };
        const info = docs[kind] || docs.help;
        openModal(`
            <div class="modal-header">
                <h3>${info.title}</h3>
                <button type="button" class="modal-close" data-close-modal aria-label="Close">&times;</button>
            </div>
            <div class="mp-desc" style="font-size:0.95rem;line-height:1.7">${info.body}</div>
        `);
    }

    // ===== Marketplace Renderer (Used on both index.html and marketplace.html) =====
    function renderProductCardHTML(p) {
        const modeLabel = p.mode === 'resale'
            ? `Resale: ${formatINR(p.resalePrice)}`
            : (p.resalePrice > 0 && p.mode === 'both' ? `Buy: ${formatINR(p.resalePrice)}` : `Deposit: ${formatINR(p.deposit)}`);

        const priceHTML = p.mode === 'resale'
            ? `<div class="mp-rent-price">${formatINR(p.resalePrice)} <span>resale</span></div>`
            : `<div class="mp-rent-price">${formatINR(p.rentPrice)}<span>/${p.rentUnit}</span></div>`;

        return `
            <article class="mp-card ${p.featured ? 'is-featured' : ''}">
                <div class="mp-card-top">
                    <div class="mp-emoji-box">${p.emoji}</div>
                    <div class="mp-badges">
                        ${p.featured ? '<span class="badge-pill badge-featured">⭐ Featured</span>' : ''}
                        ${p.verified ? '<span class="badge-pill badge-verified">🛡️ Verified</span>' : ''}
                        <span class="badge-pill badge-category">${escapeHTML(p.category)}</span>
                    </div>
                </div>
                <div>
                    <h3>${escapeHTML(p.name)}</h3>
                    <p class="mp-desc">${escapeHTML(p.description)}</p>
                </div>
                <div class="mp-price-row">
                    ${priceHTML}
                    <span class="mp-resale-price">${modeLabel}</span>
                </div>
                <div class="mp-meta-row">
                    <span>👤 ${escapeHTML(p.ownerName)}</span>
                    <span>⭐ ${p.rating} (${p.reviewsCount}) • ${p.rentalsCount} rentals</span>
                </div>
                <div class="mp-card-actions">
                    <button type="button" class="btn btn-primary btn-sm" data-open-product="${p.id}">
                        ${p.mode === 'resale' ? 'Buy Now' : 'Rent / Buy'}
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" data-open-passport="${p.id}" title="View Digital Product Passport">
                        📱 Passport
                    </button>
                </div>
            </article>
        `;
    }

    function initMarketplaceSection() {
        const grid = document.getElementById('marketplaceGrid');
        if (!grid) return;

        const searchInput = document.getElementById('mpSearchInput');
        const modeSelect = document.getElementById('mpModeSelect');
        const sortSelect = document.getElementById('mpSortSelect');
        const verifiedCheck = document.getElementById('mpVerifiedOnly');
        const categoryChips = document.querySelectorAll('[data-mp-category]');
        const resultsCount = document.getElementById('mpResultsCount');

        // Read ?category= query parameter if present
        const urlParams = new URLSearchParams(typeof window.__RL_QS === 'string' ? window.__RL_QS : window.location.search);
        const validCategories = Array.from(categoryChips).map(c => c.getAttribute('data-mp-category'));
        const requested = urlParams.get('category');
        let activeCategory = validCategories.includes(requested) ? requested : 'All';
        categoryChips.forEach(chip => {
            chip.classList.toggle('active', chip.getAttribute('data-mp-category') === activeCategory);
        });

        function render() {
            let items = [...Store.getProducts()];
            const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
            const mode = modeSelect ? modeSelect.value : 'all';
            const sort = sortSelect ? sortSelect.value : 'featured';
            const verifiedOnly = verifiedCheck ? verifiedCheck.checked : false;

            if (activeCategory !== 'All') {
                items = items.filter(p => p.category === activeCategory);
            }
            if (mode === 'rent') {
                items = items.filter(p => p.mode !== 'resale');
            } else if (mode === 'resale') {
                items = items.filter(p => p.mode === 'resale' || (p.mode === 'both' && p.resalePrice > 0));
            }
            if (verifiedOnly) {
                items = items.filter(p => p.verified);
            }
            if (query) {
                items = items.filter(p =>
                    p.name.toLowerCase().includes(query) ||
                    p.category.toLowerCase().includes(query) ||
                    p.description.toLowerCase().includes(query) ||
                    p.passportId.toLowerCase().includes(query)
                );
            }

            if (sort === 'featured') {
                items.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
            } else if (sort === 'price-asc') {
                // Compare like with like: price per day (a ₹600/month bike is cheaper than ₹80/day).
                // Resale-only listings have no rent price, so they go last, ordered by resale price.
                const perDay = (p) => p.rentPrice / ({ day: 1, week: 7, month: 30 }[p.rentUnit] || 1);
                items.sort((a, b) => {
                    const ra = a.mode === 'resale', rb = b.mode === 'resale';
                    if (ra !== rb) return ra ? 1 : -1;
                    return ra ? a.resalePrice - b.resalePrice : perDay(a) - perDay(b);
                });
            } else if (sort === 'rating') {
                items.sort((a, b) => b.rating - a.rating);
            }

            const isHomePreview = grid.hasAttribute('data-preview-limit');
            const limit = isHomePreview ? Number(grid.getAttribute('data-preview-limit')) : items.length;
            const visibleItems = items.slice(0, limit);

            if (resultsCount) {
                resultsCount.textContent = `Showing ${visibleItems.length} of ${items.length} listings`;
            }

            if (visibleItems.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <h3>No matching listings found</h3>
                        <p>Try clearing your search filter or list your own product for students to rent!</p>
                        <button type="button" class="btn btn-primary btn-sm" data-action="open-list-item">+ List an Item</button>
                    </div>
                `;
            } else {
                grid.innerHTML = visibleItems.map(renderProductCardHTML).join('');
            }

            // Update marketplace stats bar if on marketplace.html
            const all = Store.getProducts();
            const statTotal = document.getElementById('statTotalListings');
            const statVerified = document.getElementById('statVerifiedPassports');
            const statRentals = document.getElementById('statCompletedRentals');
            const statAvg = document.getElementById('statAvgRating');
            if (statTotal) statTotal.textContent = all.length;
            if (statVerified) statVerified.textContent = all.filter(p => p.verified).length;
            if (statRentals) statRentals.textContent = all.reduce((s, p) => s + p.rentalsCount, 0);
            if (statAvg && all.length) {
                const avg = all.reduce((s, p) => s + p.rating, 0) / all.length;
                statAvg.textContent = avg.toFixed(1) + ' ★';
            }
        }

        categoryChips.forEach(chip => {
            chip.addEventListener('click', () => {
                activeCategory = chip.getAttribute('data-mp-category');
                categoryChips.forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                render();
            });
        });

        if (searchInput) searchInput.addEventListener('input', render);
        if (modeSelect) modeSelect.addEventListener('change', render);
        if (sortSelect) sortSelect.addEventListener('change', render);
        if (verifiedCheck) verifiedCheck.addEventListener('change', render);

        grid.dataset.bound = '1';
        window._refreshMarketplace = render;
        render();
    }

    // ===== Interactive Hero Phone Mockup (index.html) =====
    function initPhoneMockup() {
        const listEl = document.getElementById('phoneMockupList');
        if (!listEl) return;

        const searchEl = document.getElementById('phoneSearchInput');
        const catBtns = document.querySelectorAll('[data-phone-cat]');
        const notifBtn = document.getElementById('phoneNotifBtn');
        let activeCat = 'All';

        function renderPhone() {
            const q = searchEl ? searchEl.value.trim().toLowerCase() : '';
            let items = Store.getProducts();
            if (activeCat !== 'All') items = items.filter(p => p.category === activeCat);
            if (q) items = items.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
            items = items.slice(0, 3);

            if (!items.length) {
                listEl.innerHTML = `<p style="font-size:0.8rem;color:var(--text-light);text-align:center;padding:24px 8px">No matching items in preview.</p>`;
                return;
            }

            listEl.innerHTML = items.map(p => `
                <button type="button" class="product-card-mock" data-open-product="${p.id}">
                    <div class="product-img-mock">${p.emoji}</div>
                    <div class="product-info-mock">
                        <span class="product-name">${escapeHTML(p.name)}</span>
                        <span class="product-price">${formatINR(p.rentPrice)}/${p.rentUnit}</span>
                        <div class="product-rating">⭐ ${p.rating} (${p.reviewsCount})</div>
                        <span class="product-badge">${p.verified ? '🛡️ Verified Passport' : '📱 QR Passport'}</span>
                    </div>
                </button>
            `).join('');
        }

        catBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                activeCat = btn.getAttribute('data-phone-cat');
                catBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderPhone();
            });
        });

        if (searchEl) searchEl.addEventListener('input', renderPhone);
        if (notifBtn) {
            notifBtn.addEventListener('click', () => {
                showToast('🔔 Canon EOS M50 & MacBook Air M2 are available on campus today!');
            });
        }

        window._refreshPhone = renderPhone;
        renderPhone();
    }

    // ===== Interactive Transaction Simulator (index.html) =====
    function initTransactionSimulator() {
        const presetSelect = document.getElementById('simProductPreset');
        const durationInput = document.getElementById('simDuration');
        if (!presetSelect || !durationInput) return;

        const presets = {
            camera: { label: 'Camera (Canon EOS M50)', rate: 300, unit: 'day', deposit: 1500, emoji: '📷' },
            laptop: { label: 'Laptop (MacBook Air M2)', rate: 500, unit: 'week', deposit: 3000, emoji: '💻' },
            bicycle: { label: 'Bicycle (Firefox Road Runner)', rate: 600, unit: 'month', deposit: 1000, emoji: '🚲' }
        };

        function updateSim() {
            const p = presets[presetSelect.value] || presets.camera;
            const dur = Number(durationInput.value);
            const total = p.rate * dur;
            const comm = Math.round(total * 0.10);
            const owner = total - comm;

            document.getElementById('simDurationBadge').textContent = `${dur} ${p.unit}${dur > 1 ? 's' : ''}`;
            document.getElementById('simFlowPay').textContent = `Pays ${formatINR(total)} + deposit`;
            document.getElementById('simFlowOwner').textContent = `Sends ${formatINR(owner)} to owner`;
            document.getElementById('simOwnerEmoji').textContent = p.emoji;

            document.getElementById('simValProduct').textContent = p.label;
            document.getElementById('simValRate').textContent = `${formatINR(p.rate)}/${p.unit}`;
            document.getElementById('simValDuration').textContent = `${dur} ${p.unit}${dur > 1 ? 's' : ''}`;
            document.getElementById('simValTotal').textContent = formatINR(total);
            document.getElementById('simValCommission').textContent = formatINR(comm);
            document.getElementById('simValOwner').textContent = formatINR(owner);
            document.getElementById('simValDeposit').textContent = `${formatINR(p.deposit)} (Refundable)`;
        }

        presetSelect.addEventListener('change', updateSim);
        durationInput.addEventListener('input', updateSim);
        updateSim();
    }

    // ===== How It Works: Role Filter & Live Passport Explorer =====
    function initHowItWorksPage() {
        const roleBtns = document.querySelectorAll('[data-role-filter]');
        const rentersSec = document.getElementById('rentersSection');
        const ownersSec = document.getElementById('ownersSection');
        if (roleBtns.length && rentersSec && ownersSec) {
            roleBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const role = btn.getAttribute('data-role-filter');
                    roleBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    rentersSec.style.display = (role === 'all' || role === 'renters') ? 'block' : 'none';
                    ownersSec.style.display = (role === 'all' || role === 'owners') ? 'block' : 'none';
                });
            });
        }

        const selectEl = document.getElementById('passportExplorerSelect');
        const searchEl = document.getElementById('passportSearchInput');
        const cardEl = document.getElementById('passportExplorerCard');
        const scanBtn = document.getElementById('simulateQrScanBtn');
        if (!selectEl || !cardEl) return;

        function populateSelect() {
            const products = Store.getProducts();
            const current = selectEl.value;
            selectEl.innerHTML = products.map(p => `<option value="${p.id}">${p.emoji} ${escapeHTML(p.name)} (${escapeHTML(p.passportId)})</option>`).join('');
            if (current && products.some(p => p.id === current)) selectEl.value = current;
        }

        function renderExplorer() {
            const products = Store.getProducts();
            const p = products.find(item => item.id === selectEl.value) || products[0];
            if (!p) return;

            cardEl.innerHTML = `
                <div class="passport-header">
                    <div class="passport-qr-box">${generateQRCodeSVG(p.passportId, 64)}</div>
                    <div>
                        <h3>${p.emoji} ${escapeHTML(p.name)}</h3>
                        <span class="passport-id">${escapeHTML(p.passportId)}</span>
                    </div>
                </div>
                <div class="passport-details">
                    <div class="passport-row"><span class="passport-label">📋 Current Owner</span><span class="passport-value">${escapeHTML(p.ownerName)} ⭐ ${p.rating}</span></div>
                    <div class="passport-row"><span class="passport-label">📅 Listed Since</span><span class="passport-value">${escapeHTML(p.listedSince)}</span></div>
                    <div class="passport-row"><span class="passport-label">🔄 Times Rented</span><span class="passport-value">${p.rentalsCount} rentals</span></div>
                    <div class="passport-row"><span class="passport-label">🛠️ Last Service</span><span class="passport-value">${escapeHTML(p.lastService)}</span></div>
                    <div class="passport-row"><span class="passport-label">📊 Condition</span><span class="passport-value condition-good">${escapeHTML(p.condition)}</span></div>
                    <div class="passport-row"><span class="passport-label">🛡️ Verified</span><span class="passport-value condition-good">${p.verified ? '✓ Verified Product' : 'Standard Passport'}</span></div>
                    <div class="passport-row"><span class="passport-label">⛓️ Blockchain Ledger</span><span class="passport-value condition-good">${Chain.badge(p)}</span></div>
                </div>
                <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
                    <button type="button" class="btn btn-primary btn-sm" data-open-product="${p.id}">Book / Buy Item</button>
                    <button type="button" class="btn btn-outline btn-sm" data-open-passport="${p.id}">View Reviews (${p.reviewsCount})</button>
                </div>
            `;
        }

        populateSelect();
        renderExplorer();

        selectEl.addEventListener('change', renderExplorer);
        if (searchEl) {
            searchEl.addEventListener('input', () => {
                const q = searchEl.value.trim().toLowerCase();
                if (!q) return;
                const match = Store.getProducts().find(p =>
                    p.passportId.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
                );
                if (match) {
                    selectEl.value = match.id;
                    renderExplorer();
                }
            });
        }
        if (scanBtn) {
            scanBtn.addEventListener('click', () => {
                const p = Store.getProducts().find(item => item.id === selectEl.value);
                if (p) {
                    showToast(`📱 QR Scanned: ${p.passportId} verified (${p.condition}, ${p.rentalsCount} rentals).`);
                }
            });
        }
        window._refreshPassportExplorer = () => { populateSelect(); renderExplorer(); };
    }

    // ===== Blockchain page: hash playground + ledger explorer =====
    function initBlockchainPage() {
        const hashIn = document.getElementById('hashInput');
        const hashOut = document.getElementById('hashOutput');
        if (hashIn && hashOut) {
            const update = () => { hashOut.textContent = sha256Hex(hashIn.value); };
            hashIn.addEventListener('input', update);
            update();
        }

        const selectEl = document.getElementById('chainSelect');
        const listEl = document.getElementById('chainBlocks');
        const sumEl = document.getElementById('chainSummary');
        const statusEl = document.getElementById('chainStatus');
        const verifyBtn = document.getElementById('chainVerifyBtn');
        const resetBtn = document.getElementById('chainResetBtn');
        const tamperBtn = document.getElementById('chainTamperBtn');
        const tamperSel = document.getElementById('chainTamperIndex');
        if (!selectEl || !listEl || !sumEl || !statusEl) return;

        let stored = null, working = null, results = [], edited = null, busy = false;
        const oc = {
            panel: document.getElementById('chainOnchain'), pill: document.getElementById('ocPill'),
            info: document.getElementById('ocInfo'), result: document.getElementById('ocResult'),
            connect: document.getElementById('ocConnectBtn'), anchor: document.getElementById('ocAnchorBtn'),
            check: document.getElementById('ocCheckBtn')
        };
        let ocBusy = false;
        const sleep = (ms) => new Promise(r => setTimeout(r, ms));
        const params = new URLSearchParams(typeof window.__RL_QS === 'string' ? window.__RL_QS : window.location.search);

        function setStatus(kind, text) {
            statusEl.className = 'chain-status chain-status-' + kind;
            statusEl.textContent = text;
        }
        function setBusy(v) {
            busy = v;
            [verifyBtn, resetBtn, tamperBtn, selectEl, tamperSel].forEach(el => { if (el) el.disabled = v; });
        }
        function currentProduct() {
            const products = Store.getProducts();
            return products.find(x => x.id === selectEl.value) || products[0];
        }
        function populate(wantedId) {
            const products = Store.getProducts();
            const keep = wantedId || selectEl.value;
            selectEl.innerHTML = products.map(x => `<option value="${escapeHTML(x.id)}">${x.emoji} ${escapeHTML(x.name)} (${escapeHTML(x.passportId)})</option>`).join('');
            if (keep && products.some(x => x.id === keep)) selectEl.value = keep;
        }

        function render() {
            if (!stored) { sumEl.innerHTML = ''; listEl.innerHTML = '<p class="dash-item-sub">No passports available yet.</p>'; return; }
            const prod = currentProduct();
            sumEl.innerHTML = `
                <div class="chain-stat"><span>Passport</span><strong>${prod.emoji} ${escapeHTML(prod.name)}</strong><br><code>${escapeHTML(prod.passportId)}</code></div>
                <div class="chain-stat"><span>Blocks</span><strong>${stored.count}</strong></div>
                <div class="chain-stat"><span>Head hash (anchor payload)</span><code id="chainHead">${stored.head}</code></div>
                <div class="chain-stat"><span>Network</span>${Onchain.enabled
                    ? `<strong>${escapeHTML(Onchain.cfg.name)}</strong> <span class="chain-pill chain-pill-live">anchoring enabled</span>`
                    : `<strong>ReLoop prototype ledger</strong> <span class="chain-pill">off-chain</span>`}</div>`;
            listEl.innerHTML = working.map((b, i) => {
                const r = results[i];
                const state = r ? (r.ok ? 'ok' : 'bad') : 'idle';
                const mark = r ? (r.ok ? '\u2713 Verified' : '\u2717 Hash mismatch') : 'Not verified yet';
                const rows = Object.keys(b.data).map(k => {
                    const isEdited = edited && edited.index === i && edited.key === k;
                    return `<div><b>${escapeHTML(k)}</b><span class="${isEdited ? 'chain-edited' : ''}">${escapeHTML(String(b.data[k]))}</span></div>`;
                }).join('');
                const recomputed = r && !r.ok
                    ? `<div><label>Recomputed</label><code class="chain-bad-hash">${r.recomputed}</code></div>` : '';
                return `
                <article class="chain-block" data-state="${state}" data-index="${i}">
                    <div class="chain-block-head">
                        <span class="chain-idx">#${b.index}</span>
                        <span class="chain-type">${escapeHTML(b.type)}</span>
                        <span class="chain-date">${escapeHTML(b.date)}</span>
                        <span class="chain-state">${mark}</span>
                    </div>
                    <div class="chain-data">${rows}</div>
                    <div class="chain-hashes">
                        <div><label>Prev hash</label><code>${stored.blocks[i].prevHash}</code></div>
                        <div><label>Block hash</label><code>${stored.blocks[i].hash}</code></div>
                        ${recomputed}
                    </div>
                </article>`;
            }).join('');
            tamperSel.innerHTML = working.map((b, i) => `<option value="${i}">Block #${i} \u00B7 ${escapeHTML(b.type)}</option>`).join('');
            if (edited) tamperSel.value = String(edited.index);
        }

        function load() {
            const prod = currentProduct();
            if (!prod) { stored = null; working = null; render(); setStatus('info', 'No passports available yet.'); return; }
            stored = Chain.build(prod);
            working = stored.blocks.map(b => ({ ...b, data: { ...b.data } }));
            results = []; edited = null;
            render();
            if (oc.result) oc.result.hidden = true;
            ocRender();
            setStatus('info', `Ledger built from ${prod.name}'s passport: ${stored.count} blocks. Click "Verify chain" to check every hash.`);
        }

        async function verify() {
            if (busy || !stored) return;
            setBusy(true);
            results = [];
            let prev = Chain.ZERO, firstBad = -1;
            setStatus('info', 'Verifying\u2026 recomputing each block from its content and the previous hash.');
            for (let i = 0; i < working.length; i++) {
                const h = Chain.hashBlock(working[i], prev);
                const ok = h === stored.blocks[i].hash;
                results[i] = { ok, recomputed: h };
                if (!ok && firstBad < 0) firstBad = i;
                prev = h;
                render();
                await sleep(120);
            }
            setBusy(false);
            render();
            if (firstBad < 0) {
                setStatus('ok', `\u2705 Chain intact: all ${working.length} blocks verified. The head hash matches the anchored value.`);
            } else {
                const broken = working.length - firstBad;
                setStatus('bad', `\u274C Tampering detected at block #${firstBad}. ${broken} block${broken > 1 ? 's' : ''} no longer match their hashes (the change cascades forward).`);
                const badEl = listEl.querySelector('.chain-block[data-state="bad"]');
                if (badEl && badEl.scrollIntoView) badEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        function tamper() {
            if (busy || !working) return;
            const i = Number(tamperSel.value) || 0;
            const b = working[i];
            if (!b) return;
            const key = Object.keys(b.data)[0];
            const from = b.data[key];
            let to;
            if (key === 'rating') to = Number(from) >= 3 ? 1 : 5;
            else if (typeof from === 'number') to = from + 10;
            else to = 'EDITED';
            b.data[key] = to;
            edited = { index: i, key, from, to };
            results = [];
            render();
            setStatus('info', `Block #${i}: "${key}" changed from ${JSON.stringify(from)} to ${JSON.stringify(to)}. Now click "Verify chain".`);
        }


        // ----- on-chain panel -----
        function ocShow(kind, html) {
            if (!oc.result) return;
            oc.result.hidden = false;
            oc.result.className = 'chain-status chain-status-' + kind;
            oc.result.innerHTML = html;
        }
        const shortAddr = (a) => a ? a.slice(0, 6) + '\u2026' + a.slice(-4) : '';
        const link = (url, text) => url
            ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(text)}</a>` : escapeHTML(text);
        function ocRender() {
            if (!oc.panel) return;
            if (!Onchain.enabled) {
                oc.pill.textContent = 'Not configured';
                oc.info.innerHTML = 'On-chain anchoring is not switched on for this site yet. Deploy the registry contract, then add its address and network to the site settings (see <code>blockchain/README.md</code>). Until then the ledger above runs off-chain as a demonstration.';
                [oc.connect, oc.anchor, oc.check].forEach(b => { if (b) b.hidden = true; });
                return;
            }
            const cfg = Onchain.cfg, acct = window.__rlAccount;
            oc.pill.textContent = cfg.name;
            oc.pill.className = 'chain-pill chain-pill-live';
            oc.info.innerHTML = `Registry contract: ${link(Onchain.addrUrl(cfg.contractAddress), shortAddr(cfg.contractAddress))} on ${escapeHTML(cfg.name)} (chain ${cfg.chainId}). ` +
                `Wallet: ${acct ? '<strong>' + escapeHTML(shortAddr(acct)) + '</strong> connected' : 'not connected'}. ` +
                `Anyone can check without a wallet; anchoring needs a wallet the registry owner has approved.`;
            oc.connect.textContent = acct ? '\u2713 Wallet connected' : '\uD83E\uDD8A Connect wallet';
            oc.connect.disabled = ocBusy || !!acct;
            oc.anchor.disabled = ocBusy || !stored;
            oc.check.disabled = ocBusy || !stored;
        }
        function ocBusySet(v) { ocBusy = v; ocRender(); }
        function ocIds() { const prod = currentProduct(); return { id: prod.passportId, head: stored.head, count: stored.count }; }

        async function ocCheck(quiet) {
            const { id, head } = ocIds();
            const r = await Onchain.check(id, head);
            if (r.anchored && r.latest && r.latest.headHash === head) {
                ocShow('ok', `\u2705 Anchored on-chain. This exact head hash was recorded on ${new Date(r.latest.timestamp * 1000).toLocaleString()} (${r.latest.blockCount} blocks) by ${escapeHTML(shortAddr(r.latest.anchoredBy))}.`);
            } else if (r.anchored) {
                ocShow('ok', `\u2705 This head hash is anchored on-chain (an earlier anchor). A newer anchor exists.`);
            } else if (r.latest) {
                ocShow('bad', `\u26A0\uFE0F The ledger has changed since it was last anchored. On-chain: ${Chain.short(r.latest.headHash)} (${r.latest.blockCount} blocks). Now: ${Chain.short(head)} (${stored.count} blocks). Anchor again to record the new state.`);
            } else if (!quiet) {
                ocShow('info', '\u2139\uFE0F Not anchored yet. Nothing has been recorded on-chain for this passport.');
            }
            return r;
        }

        async function onOcCheck() {
            if (ocBusy || !stored) return;
            ocBusySet(true);
            ocShow('info', 'Reading the blockchain\u2026');
            try { await ocCheck(false); } catch (e) { ocShow('bad', '\u274C ' + escapeHTML(Onchain.friendly(e))); }
            ocBusySet(false);
        }
        async function onOcConnect() {
            if (ocBusy) return;
            ocBusySet(true);
            try { await Onchain.connect(); ocShow('ok', '\u2705 Wallet connected on ' + escapeHTML(Onchain.cfg.name) + '.'); }
            catch (e) { ocShow('bad', '\u274C ' + escapeHTML(Onchain.friendly(e))); }
            ocBusySet(false);
        }
        async function onOcAnchor() {
            if (ocBusy || !stored) return;
            ocBusySet(true);
            try {
                const { id, head, count } = ocIds();
                ocShow('info', 'Checking what is already on-chain\u2026');
                const cur = await Onchain.check(id, head);
                if (cur.anchored && cur.latest && cur.latest.headHash === head) {
                    await ocCheck(false);
                    ocShow('ok', '\u2705 Already anchored: this exact head hash is already recorded on-chain. Nothing to send.');
                    return;
                }
                if (!window.__rlAccount) await Onchain.connect();
                ocRender();
                ocShow('info', '\uD83E\uDD8A Confirm the transaction in your wallet\u2026');
                const tx = await Onchain.anchor(id, head, count);
                ocShow('info', `Transaction sent: ${link(Onchain.txUrl(tx), shortAddr(tx))}. Waiting for confirmation\u2026`);
                const receipt = await Onchain.waitReceipt(tx);
                if (receipt.status === '0x1' || receipt.status === 1) {
                    await ocCheck(true);
                    ocShow('ok', `\u2705 Confirmed. ${link(Onchain.txUrl(tx), 'View transaction')}. The head hash is now recorded on ${escapeHTML(Onchain.cfg.name)}.`);
                } else {
                    ocShow('bad', `\u274C The transaction failed on-chain. ${link(Onchain.txUrl(tx), 'View transaction')}`);
                }
            } catch (e) {
                ocShow('bad', '\u274C ' + escapeHTML(Onchain.friendly(e)));
            }
            ocBusySet(false);
        }
        if (oc.panel) {
            if (oc.connect) oc.connect.addEventListener('click', onOcConnect);
            if (oc.anchor) oc.anchor.addEventListener('click', onOcAnchor);
            if (oc.check) oc.check.addEventListener('click', onOcCheck);
            window.__rlWalletPing = ocRender;
        }

        populate(params.get('passport') ? (Store.getProducts().find(x => x.passportId === params.get('passport')) || {}).id : null);
        load();
        selectEl.addEventListener('change', load);
        verifyBtn.addEventListener('click', verify);
        resetBtn.addEventListener('click', load);
        tamperBtn.addEventListener('click', tamper);
        window._refreshChain = () => { if (busy) return; populate(); load(); };
    }

    // ===== Pricing Page: Interactive Calculator & Tier Actions =====
    function initPricingPage() {
        const itemSelect = document.getElementById('calcItemSelect');
        const durInput = document.getElementById('calcDuration');
        const summaryEl = document.getElementById('calcSummary');
        if (!itemSelect || !durInput || !summaryEl) return;

        const optPassport = document.getElementById('calcOptPassport');
        const optVerify = document.getElementById('calcOptVerify');
        const optProtect = document.getElementById('calcOptProtect');

        const items = {
            camera: { name: 'Camera', rate: 300, unit: 'day', deposit: 1500 },
            laptop: { name: 'Laptop', rate: 500, unit: 'week', deposit: 3000 },
            bicycle: { name: 'Bicycle', rate: 600, unit: 'month', deposit: 1000 }
        };

        function updateCalc() {
            const item = items[itemSelect.value] || items.camera;
            const dur = Number(durInput.value);
            document.getElementById('calcDurationBadge').textContent = `${dur} ${item.unit}${dur > 1 ? 's' : ''}`;

            const rental = item.rate * dur;
            const comm = Math.round(rental * 0.10);
            const owner = rental - comm;
            const passportFee = optPassport.checked ? 35 : 0;
            const verifyFee = optVerify.checked ? 99 : 0;
            const protectFee = optProtect.checked ? Math.round(rental * 0.05) : 0;
            const total = rental + passportFee + verifyFee + protectFee + item.deposit;

            summaryEl.innerHTML = `
                <div class="tx-item"><span class="tx-key">Rental (${dur} ${item.unit}${dur > 1 ? 's' : ''} × ${formatINR(item.rate)})</span><span class="tx-value">${formatINR(rental)}</span></div>
                <div class="tx-item"><span class="tx-key">ReLoop Commission (10%)</span><span class="tx-value">${formatINR(comm)}</span></div>
                <div class="tx-item"><span class="tx-key">Owner Net Payout</span><span class="tx-value highlight-value">${formatINR(owner)}</span></div>
                ${passportFee ? `<div class="tx-item"><span class="tx-key">Digital Product Passport</span><span class="tx-value">${formatINR(passportFee)}</span></div>` : ''}
                ${verifyFee ? `<div class="tx-item"><span class="tx-key">Enhanced Verification</span><span class="tx-value">${formatINR(verifyFee)}</span></div>` : ''}
                ${protectFee ? `<div class="tx-item"><span class="tx-key">Optional Protection (5%)</span><span class="tx-value">${formatINR(protectFee)}</span></div>` : ''}
                <div class="tx-item"><span class="tx-key">Refundable Security Deposit</span><span class="tx-value">${formatINR(item.deposit)}</span></div>
                <div class="tx-item"><span class="tx-key"><strong>Total Payable Today</strong></span><span class="tx-value highlight-value"><strong>${formatINR(total)}</strong></span></div>
            `;
        }

        document.querySelectorAll('[data-pricing-preset]').forEach(card => {
            card.addEventListener('click', () => {
                itemSelect.value = card.getAttribute('data-pricing-preset');
                updateCalc();
                document.getElementById('pricingCalculatorSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });

        itemSelect.addEventListener('change', updateCalc);
        durInput.addEventListener('input', updateCalc);
        optPassport.addEventListener('change', updateCalc);
        optVerify.addEventListener('change', updateCalc);
        optProtect.addEventListener('change', updateCalc);
        updateCalc();
    }

    // ===== Roadmap Page: Year Filter & Expandable Milestones =====
    function initRoadmapPage() {
        const filterBtns = document.querySelectorAll('[data-roadmap-year]');
        const items = document.querySelectorAll('.timeline-item[data-year]');
        if (filterBtns.length && items.length) {
            filterBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const yr = btn.getAttribute('data-roadmap-year');
                    filterBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    items.forEach(item => {
                        item.style.display = (yr === 'all' || item.getAttribute('data-year') === yr) ? 'block' : 'none';
                    });
                });
            });
        }

        document.querySelectorAll('.goal-item').forEach(goal => {
            goal.addEventListener('click', () => {
                goal.classList.toggle('expanded');
            });
        });
    }

    // ===== About Page: Interactive MVP Cost Estimator =====
    function initAboutCostEstimator() {
        const tbody = document.getElementById('mvpCostBody');
        const totalEl = document.getElementById('mvpCostTotal');
        const modeBtns = document.querySelectorAll('[data-cost-mode]');
        if (!tbody || !totalEl || !modeBtns.length) return;

        const baseRows = [
            { id: 'ui', label: '🎨 UI/UX Design', min: 15000, max: 30000, purpose: 'App/web screens and user experience', optional: false },
            { id: 'dev', label: '💻 App/Web Development', min: 80000, max: 150000, purpose: 'Frontend and core platform development', optional: false },
            { id: 'back', label: '⚙️ Backend & Database', min: 30000, max: 60000, purpose: 'User, product, and transaction data', optional: false },
            { id: 'chain', label: '🔗 Blockchain & Smart Contracts', min: 30000, max: 70000, purpose: 'Ownership records and deposit logic', optional: true },
            { id: 'dpp', label: '📱 Digital Product Passport / QR', min: 15000, max: 30000, purpose: 'Product identity and verification', optional: false },
            { id: 'pay', label: '💳 Payment Integration', min: 5000, max: 15000, purpose: 'Rental payments and deposits', optional: false },
            { id: 'cloud', label: '☁️ Cloud/Server Setup', min: 5000, max: 15000, purpose: 'Hosting and infrastructure', optional: false },
            { id: 'test', label: '🧪 Testing & Security', min: 15000, max: 30000, purpose: 'Testing, security checks, and bug fixing', optional: false },
            { id: 'mkt', label: '📢 Initial Marketing', min: 20000, max: 40000, purpose: 'Campus promotion and launch activities', optional: true }
        ];

        const multipliers = {
            baseline: { factor: 1.0, label: 'Document Baseline' },
            student: { factor: 0.45, label: 'Student-Built MVP' },
            freelancer: { factor: 0.75, label: 'Freelancer Team' },
            agency: { factor: 1.15, label: 'Full Agency Build' }
        };

        let activeMode = 'baseline';
        const enabled = new Set(baseRows.map(r => r.id));

        function renderTable() {
            const mult = multipliers[activeMode].factor;
            let totalMin = 0;
            let totalMax = 0;

            tbody.innerHTML = baseRows.map(r => {
                const isOn = enabled.has(r.id);
                const rMin = Math.round((r.min * mult) / 1000) * 1000;
                const rMax = Math.round((r.max * mult) / 1000) * 1000;
                if (isOn) {
                    totalMin += rMin;
                    totalMax += rMax;
                }
                return `
                    <tr style="${isOn ? '' : 'opacity:0.45;text-decoration:line-through'}">
                        <td>
                            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                                <input type="checkbox" data-cost-toggle="${r.id}" ${isOn ? 'checked' : ''} style="accent-color:var(--primary)">
                                <span>${r.label}</span>
                            </label>
                        </td>
                        <td>${formatINR(rMin)}–${formatINR(rMax)}</td>
                        <td>${r.purpose}</td>
                    </tr>
                `;
            }).join('');

            totalEl.innerHTML = `<strong>${formatINR(totalMin)} – ${formatINR(totalMax)}</strong> <small style="font-weight:500">(${multipliers[activeMode].label})</small>`;

            tbody.querySelectorAll('[data-cost-toggle]').forEach(cb => {
                cb.addEventListener('change', () => {
                    const id = cb.getAttribute('data-cost-toggle');
                    if (cb.checked) enabled.add(id);
                    else enabled.delete(id);
                    renderTable();
                });
            });
        }

        modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                activeMode = btn.getAttribute('data-cost-mode');
                modeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderTable();
            });
        });

        renderTable();
    }

    // ===== Global Click Delegation for Dynamic Actions =====
    function initGlobalActions() {
        document.addEventListener('click', (e) => {
            const actionEl = e.target.closest('[data-action]');
            if (actionEl) {
                e.preventDefault();
                const action = actionEl.getAttribute('data-action');
                const loggedIn = Store.getCurrentUser();
                if (loggedIn && ['open-login', 'open-signup', 'open-signup-renter'].includes(action)) {
                    showToast(`✅ You're already logged in as ${loggedIn.name}.`);
                    openDashboardModal();
                    return;
                }
                if (action === 'open-login') openAuthModal('login');
                else if (action === 'open-signup') openAuthModal('signup');
                else if (action === 'open-signup-renter') openAuthModal('signup', 'renter');
                else if (action === 'open-dashboard') openDashboardModal();
                else if (action === 'open-list-item') openListProductModal();
                else if (action === 'open-waitlist') openWaitlistModal();
                else if (action === 'open-contact') openContactModal();
                else if (action === 'open-boost') openActionPickerModal('boost');
                else if (action === 'open-verify') openActionPickerModal('verify');
                else if (action === 'upgrade-premium') upgradeUserPlan();
                else if (action === 'logout') {
                    Store.setCurrentUser(null);
                    Backend.signOut();
                    syncAuthUI();
                    showToast('👋 Logged out of ReLoop.');
                    refreshAllDynamicViews();
                }
                return;
            }

            const prodBtn = e.target.closest('[data-open-product]');
            if (prodBtn) {
                e.preventDefault();
                openProductModal(prodBtn.getAttribute('data-open-product'));
                return;
            }

            const ppBtn = e.target.closest('[data-open-passport]');
            if (ppBtn) {
                e.preventDefault();
                openPassportModal(ppBtn.getAttribute('data-open-passport'));
                return;
            }

            const infoBtn = e.target.closest('[data-info-modal]');
            if (infoBtn) {
                e.preventDefault();
                openInfoModal(infoBtn.getAttribute('data-info-modal'));
            }
        });
    }

    // ===== Scroll Reveal Animation =====
    function initScrollReveal() {
        const animateElements = document.querySelectorAll(
            '.feature-card, .step-card, .price-example-card, .fp-card, .revenue-card, .timeline-item, .goal-item, .detail-step, .value-card, .ps-card, .service-item'
        );
        if (!animateElements.length) return;

        animateElements.forEach((el) => {
            const rect = el.getBoundingClientRect();
            // Do not hide elements already near/above viewport on load
            if (rect.top < window.innerHeight * 0.95) {
                el.style.opacity = '1';
                el.style.transform = 'translateY(0)';
                return;
            }
            el.style.opacity = '0';
            el.style.transform = 'translateY(20px)';
            el.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
        });

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.04 });

        animateElements.forEach(el => observer.observe(el));

        setTimeout(() => {
            animateElements.forEach(el => {
                el.style.opacity = '1';
                el.style.transform = 'translateY(0)';
            });
        }, 1200);
    }

    function refreshAllDynamicViews() {
        if (typeof window._refreshMarketplace === 'function') window._refreshMarketplace();
        if (typeof window._refreshPhone === 'function') window._refreshPhone();
        if (typeof window._refreshPassportExplorer === 'function') window._refreshPassportExplorer();
        if (typeof window._refreshChain === 'function') window._refreshChain();
    }

    // ===== Boot =====
    document.addEventListener('DOMContentLoaded', () => {
        ThemeManager.init();
        initNavbar();
        initGlobalActions();
        initPhoneMockup();
        initMarketplaceSection();
        initTransactionSimulator();
        initHowItWorksPage();
        initBlockchainPage();
        initPricingPage();
        initRoadmapPage();
        initAboutCostEstimator();
        initScrollReveal();
        if (BACKEND) Backend.start(() => { syncAuthUI(); refreshAllDynamicViews(); });
        if (!storageState.available) notifyStorageProblem();
        checkStorageSharedBetweenPages();
    });

    // Keep every open tab, and pages restored from the back/forward cache, in sync with storage.
    window.addEventListener('storage', (e) => {
        if (e.key === null || e.key === KEYS.THEME) ThemeManager.apply(ThemeManager.getTheme());
        if (e.key === null || [KEYS.CURRENT_USER, KEYS.USERS, KEYS.PRODUCTS, KEYS.BOOKINGS].includes(e.key)) {
            syncAuthUI();
            refreshAllDynamicViews();
        }
    });
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
            ThemeManager.apply(ThemeManager.getTheme());
            syncAuthUI();
            refreshAllDynamicViews();
        }
    });
})();
