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

Keys: `R` review, `V` vocab, `G` grammar, `T` mock tests, `S` speaking, `N` new card; in review `Space` flip, `1`–`4` rate, `A` audio.

Review mixes five exercises once a word has been seen: flashcard, der/die/das, listening, sentence building and gap fill. Import accepts a backup file or a pasted JSON list of words.

The desk builds a daily mix: every due review plus unseen words up to a goal of 10, 20 or 30. Extra Random Drill draws another batch any time.
