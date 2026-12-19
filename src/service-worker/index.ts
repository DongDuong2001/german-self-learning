import { version } from '$app/env';
import { immutable, assets } from '$app/manifest';
import { self } from '$app/service-worker';

const CACHE = `werkbuch-${version}`;
const FILES = ['/', ...[...immutable, ...assets].map((f) => new URL(f.path, self.registration.scope).pathname)];

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== location.origin) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			// Pages: fresh when online, the cached app shell when not.
			if (request.mode === 'navigate') {
				return fetch(request).catch(async () => (await cache.match('/')) ?? Response.error());
			}
			return (await cache.match(url.pathname)) ?? fetch(request);
		})()
	);
});
