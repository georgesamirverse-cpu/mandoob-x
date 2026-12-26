/* نسخة الكاش — بتتغير مع كل إصدار */
const SW_VERSION = 'v26-2026-12-26';
const CACHE = 'aman-' + SW_VERSION;
const BASE = '/mandoob-x/';
const SHELL = [BASE, BASE + 'index.html', BASE + 'manifest.json', BASE + 'icons/icon-192.png', BASE + 'icons/apple-touch-icon-180.png', BASE + 'icons/favicon-32.png', BASE + 'fonts/IBMPlexSansArabic-Regular.ttf', BASE + 'fonts/IBMPlexSansArabic-Bold.ttf'];

self.addEventListener('install', function (e) {
    self.skipWaiting();
    e.waitUntil((async function () {
        try {
            const c = await caches.open(CACHE);
            await c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
        } catch (err) {}
    })());
});

self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
        try {
            const keys = await caches.keys();
            await Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
        } catch (err) {}
        await self.clients.claim();
    })());
});

function timeout(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

self.addEventListener('fetch', function (e) {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = req.url;
    if (url.indexOf('/version.json') >= 0) {
        e.respondWith(fetch(req, { cache: 'no-store' }).catch(function () { return new Response('{}', { headers: { 'content-type': 'application/json' } }); }));
        return;
    }
    const isHtml = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;
    if (isHtml) {
        e.respondWith((async function () {
            const cache = await caches.open(CACHE);
            const cached = await cache.match(BASE + 'index.html');
            const net = fetch(req, { cache: 'no-store' }).then(function (r) {
                if (r && r.ok) cache.put(BASE + 'index.html', r.clone());
                return r;
            }).catch(function () { return null; });
            /* أوفلاين-فيرست: افتح من الكاش على طول، وحدّث الكاش في الخلفية */
            if (cached) { net.catch(function () {}); return cached; }
            const r2 = await net;
            return r2 || new Response('<!doctype html><html dir="rtl"><body style="font-family:sans-serif;padding:24px">مفيش نت ومفيش نسخة محفوظة. افتح التطبيق مرة والنت شغال.</body></html>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
        })());
        return;
    }
    const sameOrigin = url.indexOf(self.location.origin) === 0;
    const isFont = url.indexOf('fonts.googleapis.com') >= 0 || url.indexOf('fonts.gstatic.com') >= 0;
    if (sameOrigin || isFont) {
        e.respondWith((async function () {
            const cache = await caches.open(CACHE);
            const hit = await cache.match(req);
            if (hit) {
                fetch(req).then(function (r) { if (r && r.ok) cache.put(req, r.clone()); }).catch(function () {});
                return hit;
            }
            try {
                const r = await fetch(req);
                if (r && r.ok) cache.put(req, r.clone());
                return r;
            } catch (err) {
                return hit || Response.error();
            }
        })());
    }
});
