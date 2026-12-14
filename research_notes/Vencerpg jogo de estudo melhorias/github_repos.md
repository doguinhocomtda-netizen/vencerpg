# Open-source GitHub repos useful for Vencerpg (offline vanilla JS Canvas RPG → Android APK)

The stars, licenses and last-push dates come from the GitHub API (`gh api repos/...`) on 2026-12-13. "Push" is the date of the last push.

## FSRS spaced repetition in JS/TS

### Takeaway
Use **ts-fsrs** (MIT, active). It ships a UMD build, so it works in vanilla JS with no bundler. fsrs.js is stale. fsrs-browser adds an optimizer through WASM, which is heavier.

### Cited Findings
- open-spaced-repetition/ts-fsrs: MIT, 919 stars, push 2026-12-10. It is TypeScript and supports ES modules, CommonJS and UMD. You can vendor `dist/index.umd.js` into the APK and use `createEmptyCard()` and `fsrs().repeat(card, now)` / `next(card, now, Rating.Good)`. — [repo](https://github.com/open-spaced-repetition/ts-fsrs)
- open-spaced-repetition/fsrs.js: MIT, 180 stars, last push 2024-04-10. It looks superseded by ts-fsrs. — [repo](https://github.com/open-spaced-repetition/fsrs.js)
- open-spaced-repetition/fsrs-browser: BSD-3-Clause, 60 stars. It is "FSRS for the browser, including Optimizer and Scheduler" (Rust compiled to WASM). Useful later to fit weights to the user's own review history, offline. — [repo](https://github.com/open-spaced-repetition/fsrs-browser)
- open-spaced-repetition/awesome-fsrs: CC0, 795 stars. A curated list of implementations. — [repo](https://github.com/open-spaced-repetition/awesome-fsrs)
- ankitects/anki: 33.5k stars, license NOASSERTION (AGPL-3.0, per its repo). Use it only as a reference for deck and review behaviour. Do not copy code into a permissive project. — [repo](https://github.com/ankitects/anki)
- manderwall/aplusstudyapp: MIT, 2 stars. An "offline-first, spaced-repetition study PWA to help you ace any certification exam. Vanilla…". Its stack is very close to Vencerpg's, so it is worth reading. — [repo](https://github.com/manderwall/aplusstudyapp)

### Inferences
- How to map Cebraspe Certo/Errado to FSRS ratings: a wrong answer → Again; right but unsure → Hard; right → Good; right and fast → Easy.

### Gaps
- I did not measure the minified size of ts-fsrs.

## Memory palace, Major system, PAO and memory-sport trainers

### Takeaway
This space is small and mostly hobby projects. There is no mature permissive library. Treat these repos as references for UX and data, and build your own Portuguese Major-system tables.

### Cited Findings
- gabe565/mnemonic-ninja: GPL-3.0, 19 stars, active (2026-12-13). Converts numbers to words with the Major system (English). Copyleft, so use it only as a reference. — [repo](https://github.com/gabe565/mnemonic-ninja)
- VinceFior/major-system: no license, 17 stars. Research on generating memorable encodings of numbers. — [repo](https://github.com/VinceFior/major-system)
- moorada/lelouch: no license. Major-system trainer in Italian, which shows how to adapt the system to a non-English language (as Portuguese would need). — [repo](https://github.com/moorada/lelouch)
- pingadom/cachet-memory-trainer: MIT, 1 star (2026-11). "Learn memory techniques from scratch (memory palace, Major system, PAO) and train…". The closest permissive match. — [repo](https://github.com/pingadom/cachet-memory-trainer)
- cschweda/pao-deck-trainer: no license. A web app for memorizing a card deck with PAO. eknud/PAOtrainer: no license. An offline web app for creating and training a PAO system. — [pao-deck-trainer](https://github.com/cschweda/pao-deck-trainer), [PAOtrainer](https://github.com/eknud/PAOtrainer)
- andersonmemory/Magil: GPL-3.0. A competition and training tool for memory sports. — [repo](https://github.com/andersonmemory/Magil)
- SvenFlorian/Digital-Memory-League-Metronome: MIT. A pacing metronome for Memory League training. adrik0622/MnemonicAid-cli: a CLI version of the Memory League exercises. — [metronome](https://github.com/SvenFlorian/Digital-Memory-League-Metronome), [MnemonicAid](https://github.com/adrik0622/MnemonicAid-cli)
- suka233/kmind-palace: MPL-2.0. Walk-in 3D memory palaces for SiYuan and Obsidian notes (method of loci plus spaced repetition). hoffimar/android-memorytrainer: GPL-3.0, from 2011. A loci-method trainer for Android. — [kmind-palace](https://github.com/suka233/kmind-palace), [android-memorytrainer](https://github.com/hoffimar/android-memorytrainer)
- Searching "memory palace" on GitHub now returns mostly AI-agent memory projects (codesstar/loci and others), which are not relevant. — [search](https://github.com/search?q=memory+palace)

### Inferences
- Game idea: the dungeon rooms are the user's loci. Each room holds a mnemonic image for one card, and FSRS schedules when the player has to walk back through the palace.

### Gaps
- I found no open-source Portuguese Major-system word list on GitHub.

## Gamified study and habit apps

### Takeaway
Habitica's code is GPL-3.0 and its art is CC-BY-NC-SA, so copy its mechanics, not its code or art. Its mechanics are not copyrightable.

### Cited Findings
- HabitRPG/habitica: 14.4k stars, active. The LICENSE says code is GPL v3, BrowserQuest assets are CC-BY-SA 3.0, and Habitica assets are CC-BY-NC-SA 3.0. — [repo](https://github.com/HabitRPG/habitica)
- Habitica mechanics you could reimplement: XP and gold per task; HP loss for missed Dailies; quest bosses that the party damages by completing tasks and that hit back for missed Dailies; streaks. — [repo](https://github.com/HabitRPG/habitica) (from the project's documented gameplay; I did not check the code)
- lifeos-app/lifeos: MIT, 28 stars. "Your life as an RPG" with goals, habits and AI companions. — [repo](https://github.com/lifeos-app/lifeos)
- Small MIT projects: Hadjer-ksm/HabitQuest (privacy-first gamified habit tracker), dpastoetter/OpenAscend (Android personal RPG), tahatabassum/studydungeon (gamified learning RPG). — [HabitQuest](https://github.com/Hadjer-ksm/HabitQuest), [OpenAscend](https://github.com/dpastoetter/OpenAscend), [studydungeon](https://github.com/tahatabassum/studydungeon)
- codecombat/codecombat: MIT, 8.6k stars. The strongest mature open-source educational RPG; a reference for learning-as-levels design. — [repo](https://github.com/codecombat/codecombat)

### Gaps
- I did not verify the exact damage formulas in the Habitica code.

## Canvas roguelike and dungeon libraries, sprites

### Takeaway
**rot.js** (BSD-3) covers dungeon generation, field of view and fog of war, A* pathfinding, RNG and a scheduler in plain JS. It fits a vanilla Canvas game directly.

### Cited Findings
- ondras/rot.js: BSD-3-Clause, 2.7k stars, push 2024-11. "ROguelike Toolkit in JavaScript". Includes map generators (Digger, Uniform, Cellular, Maze), FOV, path finding and seeded RNG. — [repo](https://github.com/ondras/rot.js)
- stefanweck/dungeongeneration: MIT, 201 stars. A JS roguelike with a dungeon generator. domasx2/dungeon-generator: no license, so avoid it. — [dungeongeneration](https://github.com/stefanweck/dungeongeneration), [dungeon-generator](https://github.com/domasx2/dungeon-generator)
- Maze generators: codebox/mazes (MIT, 136 stars, many algorithms), angeluriot/Maze_solver (MIT), yantra-core/Labyrinthos.js (no license). — [mazes](https://github.com/codebox/mazes), [Maze_solver](https://github.com/angeluriot/Maze_solver), [Labyrinthos.js](https://github.com/yantra-core/Labyrinthos.js)
- Fog of war examples: romanfabio/ascii-dungeon (MIT, 100 procedural floors with fog of war), Mrwoady-hub/breach-loop (MIT, vanilla JS with Canvas). — [ascii-dungeon](https://github.com/romanfabio/ascii-dungeon), [breach-loop](https://github.com/Mrwoady-hub/breach-loop)
- LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator: generator code is GPL-3.0, 2.3k stars, active. The LPC art itself is CC-BY-SA / GPL / OGA-BY and needs per-asset credits. — [repo](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator)
- If you outgrow vanilla JS: phaserjs/phaser (MIT, 41k stars). bmarkjan-stack/p11-educational-quiz-RPG (MIT) is a quiz RPG built on Phaser. — [phaser](https://github.com/phaserjs/phaser), [quiz-RPG](https://github.com/bmarkjan-stack/p11-educational-quiz-RPG)

### Inferences
- You can export LPC sprites as PNG sheets and ship them inside the APK, but the game needs a credits screen.

## Offline handling of imported media (PDF, storage, question extraction)

### Takeaway
A fully client-side stack is: pdf.js for reading PDFs, Dexie or idb for storing Blobs in IndexedDB, tesseract.js for OCR on scanned PDFs, and compromise for simple text heuristics. transformers.js or web-llm could generate questions on the device, but they are heavy.

### Cited Findings
- mozilla/pdf.js: Apache-2.0, 54k stars, active. `getTextContent()` extracts text from each page in the browser. — [repo](https://github.com/mozilla/pdf.js)
- jakearchibald/idb: ISC, 7.5k stars. A tiny promise wrapper around IndexedDB. — [repo](https://github.com/jakearchibald/idb)
- dexie/Dexie.js: Apache-2.0, 14.7k stars, active. Adds schemas, indexes and queries; good for card and review tables plus Blobs. — [repo](https://github.com/dexie/Dexie.js)
- localForage/localForage: Apache-2.0, 25.8k stars, last push 2024-07. A simple key/value store, but not maintained recently. — [repo](https://github.com/localForage/localForage)
- naptha/tesseract.js: Apache-2.0, 38.9k stars. OCR in pure JS/WASM, including Portuguese. The language data has to be bundled for offline use. — [repo](https://github.com/naptha/tesseract.js)
- spencermountain/compromise: MIT, 12k stars. Lightweight NLP, but English only. — [repo](https://github.com/spencermountain/compromise)
- huggingface/transformers.js (Apache-2.0, 16.5k stars) and mlc-ai/web-llm (Apache-2.0, 19.5k stars) run models in the browser. web-llm needs WebGPU, which is not available on many Android WebViews. — [transformers.js](https://github.com/huggingface/transformers.js), [web-llm](https://github.com/mlc-ai/web-llm)
- mozilla/readability: Apache-2.0. Cleans the main text out of imported HTML. — [repo](https://github.com/mozilla/readability)
- Packaging as an APK: ionic-team/capacitor (MIT, 17k stars) or apache/cordova-android (Apache-2.0). — [capacitor](https://github.com/ionic-team/capacitor), [cordova-android](https://github.com/apache/cordova-android)

### Inferences
- A cheap way to make Certo/Errado items offline without AI: take sentences from the PDF and create "Errado" variants by negating them or swapping numbers and key terms (for example, "pode" ↔ "deve"). The original sentence is the "Certo" item.

### Gaps
- I did not test whether WebGPU or WASM-SIMD performance is good enough on the target Android WebView.

## Open-source Cebraspe / concurso question apps

### Takeaway
There is no mature open-source offline app for Cebraspe Certo/Errado practice. The few repos that exist are crawlers, bots or APIs with no license.

### Cited Findings
- rodrigoborgesmachado/questoes-aqui: no license, 34 stars, active. An online platform for practising vestibular and concurso questions. — [repo](https://github.com/rodrigoborgesmachado/questoes-aqui)
- gontijogabriel/Quest-API: no license, 12 stars. A REST API over "more than 1,000,000" concurso questions (I did not verify the data source or its legality). — [repo](https://github.com/gontijogabriel/Quest-API)
- GabrielRF/QuestoesDeConcursoBot: GPL-3.0. A Telegram bot. — [repo](https://github.com/GabrielRF/QuestoesDeConcursoBot)
- genilson-m-dev/App-Prova: an app for Certo/Errado questions (1 star, no license). — [repo](https://github.com/genilson-m-dev/App-Prova)
- gilsonnogueira/notebooklm-para-concursos: MIT, 77 stars. A study workflow for concursos using NotebookLM and Gemini (not an app). — [repo](https://github.com/gilsonnogueira/notebooklm-para-concursos)
- Cebraspe crawlers (hannanhunny01/CebraspeCrawlerX-Backend, crotman/cebraspe) have no license. — [CebraspeCrawlerX](https://github.com/hannanhunny01/CebraspeCrawlerX-Backend)

### Inferences
- Question content has to come from the user's own imports or from public exam PDFs (provas and gabaritos published by Cebraspe). Do not reuse scraped question banks.

### Gaps
- I did not check the licensing or terms of use of the Quest-API question data.
