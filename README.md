# Werkbuch — German A1 → C1

Offline-first notebook. All data stays in this browser (IndexedDB); export a JSON backup now and then.

```sh
npm install
npm run dev       # http://localhost:5173
npm test
npm run check
npm run build     # static files in build/; serve with any static host that falls back to index.html
npm run preview   # the service worker (offline) only runs on a production build
```

Keys: `R` review, `V` vocab, `G` grammar, `T` mock tests, `N` new card; in review `Space` flip, `1`–`4` rate, `A` audio.
