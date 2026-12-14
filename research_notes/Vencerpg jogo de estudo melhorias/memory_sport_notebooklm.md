# Memory-sport training design + NotebookLM export (for Vencerpg)

## A) How do memory athletes train, and how does that turn into game mechanics?

### Takeaway
Competitions (IAM/WMSC) use ~10 standardized timed disciplines with strict row/column scoring; top athletes (e.g., Alex Mullen) train mostly in 1-minute Memory League events using pre-built image systems (Major/PAO, 000–999) and many prepared palaces (~3,000 loci, ~5 per room). Text is handled with one verse/keyword per locus. All of this maps cleanly onto timed arena drills, a palace builder, and an academy.

### Cited Findings
- WMSC and IAM both run ten disciplines, including 15-min random words (recall in order) and an images event; in 2017 IAM replaced 15-min abstract images with 5-min concrete (random) images — [Art of Memory wiki](https://artofmemory.com/wiki/World_Memory_Championships/); [Wikipedia: IAM](https://en.wikipedia.org/wiki/International_Association_of_Memory)
- IAM Words: 20 words per column, 5 columns per page; list is 80% concrete nouns, 10% abstract nouns, 10% infinitive verbs; no hyphenated/multi-word entries; scoring per column 20 / 10 / 0; plural, synonym or gap counts as a mistake — [IAM Rulebook Nov 2019](https://www.iam-memory.org/wp-content/uploads/2019/11/IAM_Rulebook_Nov2019.pdf)
- IAM Images: 5 pictures per row, 10 rows per page; +5 per correct row, −1 for a row with an error. WMSC abstract images = random black-and-white spots, same +5/−1/0 row scoring — [IAM Rulebook](https://www.iam-memory.org/wp-content/uploads/2019/11/IAM_Rulebook_Nov2019.pdf); [Arbiter's Handbook (Phil Chambers)](https://www.worldmemorychampionships.com/wp-content/uploads/2022/09/Arbiters-Handbook-3rd-Edition-1.pdf)
- IAM ranks by the three most recent competitions, not the best one; discipline standards posted on iam-stats.org — [Art of Memory wiki](https://artofmemory.com/wiki/World_Memory_Championships/)
- Memory League (IAM partner) disciplines: 1-minute names, words, images, numbers, cards — [Wikipedia: IAM](https://en.wikipedia.org/wiki/International_Association_of_Memory)
- Alex Mullen (3x world champion; Memory League World Champion 2022/2023) trains cards, numbers, names, words, images mainly on Memory League; uses a 3-digit Major System (000–999), two images per locus, ~3,000 loci across ~80 palaces, usually 5 loci per room — [mullenmemory.com](https://mullenmemory.com/alex-mullen-memory-sports); [Wikipedia](https://en.wikipedia.org/wiki/Alex_Mullen_(memory_athlete))
- Verbatim text practice (Art of Memory forum): 1 verse per locus, 5 loci per room so verse N is findable by number; when a verse spills over several loci, tag its start with the Major-system image of its number (verse 4 → image for 004) — [Art of Memory forum](https://forum.artofmemory.com/t/the-art-of-memorizing-text-verbatim/66267)
- Poems: one stanza per room, one keyword per line is usually enough (24-line poem → 24 keywords) — [Master of Memory](https://masterofmemory.com/poetry/)

### Inferences (game-mechanic ideas)
- **Arena (Memory League clone):** 1-min rounds for numbers / words / images / names / cards; IAM-style scoring (row +5/−1; column 20/10/0) as damage; rank = average of last 3 runs (mirrors IAM ranking, rewards consistency).
- **Floresta das Palavras:** word lists generated in IAM proportions (80/10/10) from concurso vocabulary (Penal Militar terms, Português); plural/synonym = miss, teaching exactness.
- **Construtor de Palácios:** player defines rooms × 5 loci (Mullen standard); progression goal from 1 palace → dozens; locus capacity 1–2 images; number-tag every 5th locus.
- **Academia (lessons):** progression Major system 00–99 → 000–999 or PAO → speed drills (time per image) → full palace runs. PAO: each 2-digit number gets Person+Action+Object; a 6-digit chunk = P of 1st + A of 2nd + O of 3rd in one scene (standard practice; see gap).
- **Artigos de lei / textos:** 1 article (or inciso) per locus, start of article tagged by Major image of its number (Art. 4 → 004 image); keyword-per-line drill; first-letter prompt mode (show only initials, user types full text) for verbatim recall.
- **Diretor de Cena:** prompt the user to make the image absurd/vivid/moving/multi-sensory; self-rating + timed recall confirms the image worked.

### Gaps
- artofmemory.com wiki PAO page returned 403; PAO construction details and Dominic O'Brien's Dominic System (letter-pair → person) are from general knowledge, not cited here.
- No source found directly tying the "first-letter method" to a named athlete; it is a common verbatim technique but uncited.
- Training progressions in hours/targets (e.g., numbers per minute benchmarks) not collected; iam-stats.org standards not fetched.

## B) NotebookLM (now "Gemini Notebook") exports and API, late 2026

### Takeaway
Most Studio outputs download natively: Audio Overview (file, likely .m4a; sources disagree), Video Overview (MP4), Slide Decks (PDF or PPTX, slides as images), Infographics (PNG), Mind maps (image), Flashcards (CSV). Quizzes have no native export. The only official API is NotebookLM Enterprise (Google Cloud, paid, Preview), which can create audio overviews but reportedly not download them; consumer accounts have no API. An offline APK should therefore rely on manual file import.

### Cited Findings
- Slide decks: ⋮ menu → "Download PDF Document (.pdf)" or "Download PowerPoint (.pptx)" — [Google Help: Slide Decks](https://support.google.com/notebooklm/answer/16757456?hl=en). PPTX slides arrive largely as images (text not editable) — [exploreaitogether](https://exploreaitogether.com/export-download-notebooklm-guide/); [notebooklm-to-pdf](https://notebooklm-to-pdf.com/tr/blog/export-notebooklm-slides)
- Product reportedly renamed "Gemini Notebook" (July 2026); PPTX export arrived early 2026 — [exploreaitogether](https://exploreaitogether.com/export-download-notebooklm-guide/) (third-party; Google docs pages also use "Gemini Notebook" naming: [Google Cloud docs](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-audio-overview))
- Video Overview downloads as MP4 (web: Download; mobile: More → Download); Short format added Oct 2026 — [exploreaitogether](https://exploreaitogether.com/export-download-notebooklm-guide/); [nlmtools](https://www.nlmtools.com/blog/notebooklm-download-audio-video)
- Infographic: ⋮ → Download → PNG — [exploreaitogether](https://exploreaitogether.com/export-download-notebooklm-guide/)
- Audio Overview: Download available; Google doesn't name format; some guides say MP3, while tools that fetch the file save .m4a — [nlmtools](https://www.nlmtools.com/blog/notebooklm-download-audio-video); [notebooklm-py](https://github.com/teng-lin/notebooklm-py)
- Flashcards: native Download → CSV; Quizzes: no native download; Mind map: Download from top-right menu (image, web only) — [sourclip](https://www.sourclip.com/guides/notebooklm-export-guide); [nlmtools PDF guide](https://www.nlmtools.com/blog/notebooklm-export-to-pdf)
- Downloads may be blocked for notebooks containing Play Books ebook sources — [exploreaitogether](https://exploreaitogether.com/export-download-notebooklm-guide/)
- Unofficial tools: notebooklm-py exports quiz (markdown/json), flashcards (json), mind map (JSON) — [notebooklm-py](https://github.com/teng-lin/notebooklm-py); Chrome "Studio Batch Downloader" exports quiz/flashcards as .md/.json/.html and Anki-ready CSV — [Chrome Web Store](https://chromewebstore.google.com/detail/notebooklm-studio-batch-d/bhhdibedbhdnoaagcodfiobpobjbnebh)
- Enterprise API: `notebooks.audioOverviews.create` (one per notebook, params incl. source IDs and episode focus; returns IN_PROGRESS) — [Google Cloud docs](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-audio-overview). Third-party claims: no download method, no video/slides/infographic endpoints, Preview, ~$9/user/month min 15 — [autocontentapi](https://autocontentapi.com/blog/does-notebooklm-have-an-api)
- Standalone Podcast API (Discovery Engine, role podcastApiUser): input text/images/audio/video < 100k tokens, output MP3 downloadable from operation URL — [Google Cloud docs](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/podcast-api); a Nov 2026 third-party post says it's deprecated (unconfirmed by Google) — [autocontentapi](https://autocontentapi.com/blog/does-notebooklm-have-an-api)

### Inferences (offline import design)
- Use `<input type="file">` / Android file picker (Capacitor/WebView) to import: CSV flashcards → parse directly into SRS deck (best native source); quiz → via unofficial JSON/MD exporters or user pastes chat-generated text; PDF slides → render with bundled pdf.js and turn each page into a "review card" (image front, user-written prompt back); PNG infographic/mind map → image occlusion cards; audio m4a/mp3 and video mp4 → play via HTML5 media with timestamp bookmarks that become cards.
- No server: generate review prompts with local templates (cloze from CSV text, "what is on slide N?", "explain this branch of the mind map") plus user tagging; store in IndexedDB. Avoid depending on the Enterprise API (paid, cloud, no download).
- Recommended workflow for the user: in NotebookLM ask for flashcards → Download CSV → import; ask chat for a quiz in a fixed JSON/CSV format → copy/paste into the app.

### Gaps
- Exact audio container (m4a vs mp3) not confirmed by Google help.
- Comics output: no source found for a NotebookLM comic format.
- Reports/briefing docs: no dedicated file download found; they are notes (copy text / export to Docs presumably) — not verified.
- Whether flashcard CSV column layout is stable not verified; official Help page for flashcards not fetched.
