// Oliver Lebaigue — offline support

const CACHE_NAME = "oliver-v11";

const CORE_ASSETS = [
    "./",
    "./index.html",
    "./cv.html",
    "./404.html",
    "./offline.html",
    "./style.css",
    "./script.js",
    "./favicon/site.webmanifest",
    "./favicon/favicon.svg",
    "./favicon/favicon.ico",
    "./favicon/favicon-32x32.png",
    "./favicon/favicon-16x16.png",
    "./favicon/apple-touch-icon.png",
    "./favicon/android-chrome-192x192.png",
    "./favicon/android-chrome-512x512.png",
    "./assets/Ndot57-Regular.otf",
    "./assets/NType82-Regular.otf",
    "./assets/oliver.webp",
    "./assets/oliver-og.jpg",
    "./assets/oliver-lebaigue-cv.pdf",
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(CORE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key.startsWith("oliver-") && key !== CACHE_NAME)
                        .map((key) => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const { request } = event;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                    return response;
                })
                .catch(async () => {
                    return (
                        (await caches.match(request)) ||
                        (await caches.match("./index.html")) ||
                        (await caches.match("./offline.html"))
                    );
                })
        );
        return;
    }

    event.respondWith(
        caches.match(request).then((cached) => {
            const network = fetch(request)
                .then((response) => {
                    if (!response || !response.ok || response.type !== "basic") return response;

                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                    return response;
                })
                .catch(() => cached || caches.match("./offline.html"));

            return cached || network;
        })
    );
});
