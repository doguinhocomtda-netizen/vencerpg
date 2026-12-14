# Third-party tools that reduce token use in Claude Code (2025-2026), Windows, claude.ai subscription

Note: ~14 searches/fetches. Star counts and "savings" come from secondary guides dated Jul-Dec 2026. Several guides flag possibly inflated star counts. Almost no independent benchmarks exist; the single most-cited one is one run, one small TS repo, Ubuntu.

## Code-retrieval MCPs (Serena, token-savior, claude-context, graphify, code-review-graph): real savings vs reading files?

### Takeaway
Independent evidence is thin. The only third-party head-to-head (one run, one 52-file repo) gave token-savior -43%, code-review-graph -5%; Serena and claude-context were not measured independently (claude-context only has a vendor eval of ~39%). Savings grow with repo size; on small repos tool manifests and query overhead can cancel the gain.

### Cited Findings
- Benchmark: baseline 284,473 tokens (Sonnet 4.5, sindresorhus/ky, 52 files, 17k LOC, one run each, Ubuntu, Apr 2026). token-savior -43% (only tool with public harness, tsbench); token-optimizer-mcp -23%; alexgreensh/token-optimizer -18%; code-review-graph -5%. claude-context and context-mode were not benchmarked (paid deps / install-only) — [ComputingForGeeks](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- token-savior: 90+ symbol-nav tools, `full` profile = 106 tools ~11K tokens manifest, use `core` profile; weaker on untyped JS/duck-typed Python — [ComputingForGeeks](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- Serena: LSP-based symbol lookup/rename; MIT, ~24.2k stars, v1.3.0; no public benchmark; first-run onboarding token-heavy; Claude may stop using it after auto-compaction; weak on untyped code — [jaan.to survey, Jul 2026](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- Serena tool definitions ~17.6k tokens when used (GitHub issue); serena-slim (third party) says original loads 29 tools ~23.9k tokens — [search summary citing issue #802 / serena-slim](https://github.com/oraios/serena/issues/802), [serena-slim](https://github.com/mcpslim/serena-slim). Blogger claim of ~70% savings is anecdotal — [md.eknath.dev](https://md.eknath.dev/posts/ai-ml/serena-claude-code-setup/)
- claude-context (Zilliz): hybrid BM25+vector over AST chunks in Milvus; vendor eval 39.4% fewer tokens / 36.1% fewer tool calls; MIT ~11.8k stars; needs embedding API (OpenAI key) + Zilliz Cloud/Milvus, sends code to embedding API; had a reindex-loop bug; overkill under ~10K LOC — [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/), [ComputingForGeeks](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- Graphify (user already uses): tree-sitter knowledge graph; claims up to 70x; blog tests show 5-10x; increases tokens on repos under ~30 files; MIT ~75k stars v0.9.4; AST-only mode fully local, semantic mode needs API key; misses dynamic dispatch — [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- code-review-graph: 49x headline from a 27,732-file Next.js monorepo; 0.7x on Express (net overhead); -5% in the independent test — [ComputingForGeeks](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- repowise: AGPL-3.0, first init ~25 min, 9 MCP tools — [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- Survey's realistic combined ceiling: ~2-3x fewer tokens end to end, not 10-70x; add tools one at a time and measure with ccusage — [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- Install snippets: `claude mcp add token-savior --scope user -e WORKSPACE_ROOTS=... -e TOKEN_SAVIOR_PROFILE=core -- <venv>/token-savior` (pip `token-savior-recall[mcp]`); `uv tool install code-review-graph`; `claude mcp add claude-context -e OPENAI_API_KEY=... -e MILVUS_TOKEN=... -- npx @zilliz/claude-context-mcp@latest` — [ComputingForGeeks](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)

### Inferences
- For one personal project (vencerpg-sized, likely small), a code graph/symbol MCP is probably net-neutral; graphify should be kept only if repos are large or the vault/doc graph is the use case. Windows: surveys list Serena/graphify/claude-context as Windows-capable but the CfG benchmark never tested Windows, so treat install scripts (bash) as unverified.

### Gaps
- No independent Serena or claude-context benchmark found. No Windows-specific test data for any retrieval MCP.

## Output compressors/proxies (RTK, Headroom, context-mode, caveman) and memory MCPs

### Takeaway
RTK is mature, native on Windows (hook since v0.37.2) and only helps when Bash output is large; Headroom's savings for coding agents is only ~20% (own claim) and its proxy mode has documented side-effects (tool search disabled, cache misses, stale ANTHROPIC_BASE_URL). context-mode real dollar savings ~25-38% vs 98% headline.

### Cited Findings
- RTK: Rust binary, hook rewrites Bash commands, 100+ commands; claims 60-90% on dev commands; Apache-2.0 (older sources say MIT), ~70.9k-89.8k stars (varies by source, star count flagged as possibly inflated), v0.43.0, 242 releases; intercepts only Bash (Read/Grep/Glob bypass it); lossy; name clash with Rust Type Kit crate — [rtk-ai/rtk](https://github.com/rtk-ai/rtk), [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- RTK measured ~0% in the CfG test (small outputs, "theater" for ls/cat); one user reported 74.6% on a .NET build; jaan.to still puts it in the recommended core stack, but advises turning it off when debugging as Claude may need full logs — [ComputingForGeeks](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/), [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- RTK token estimate is bytes/4 (ratios reliable, absolute counts approximate) — [rtk-ai search summary](https://github.com/rtk-ai/rtk)
- Headroom: Apache-2.0; library/proxy/MCP; README claims "20% fewer tokens for coding agents, 60-95% for JSON"; `headroom wrap claude`; v0.44.0 (2026-11-09), later issues cite 0.45.0 — [headroom repo](https://github.com/chopratejas/headroom), [releases](https://github.com/chopratejas/headroom/releases). Not covered at all by the jaan.to survey (no independent benchmark found).
- Headroom issues: (a) `headroom wrap claude` writes ANTHROPIC_BASE_URL into ~/.claude/settings.json; if proxy dies every session fails with ConnectionRefused, and `headroom` was not on PATH in fresh Git Bash (#2221); (b) daemon child sessions bypass proxy (#951); (c) deferred ToolSearch load causes cache misses 21.9% vs 0.4% (#4203); (d) cron attribution rewrites prompt cache (#5130); (e) low effective savings with OAuth + prompt caching, maintainers document that Claude Code disables tool search, 1M context, Remote Control behind a custom host (#5092); (f) 401 with Pro/Max subscriptions (#3998, workaround: run `headroom proxy --port 8787` separately and export the URL) — [#2221](https://github.com/headroomlabs-ai/headroom/issues/2221), [#951](https://github.com/headroomlabs-ai/headroom/issues/951), [#4203](https://github.com/headroomlabs-ai/headroom/issues/4203), [#5130](https://github.com/headroomlabs-ai/headroom/issues/5130), [#5092](https://github.com/headroomlabs-ai/headroom/issues/5092), [pitfalls blog](https://yaohehe.github.io/2026-06-06-headroom-ai-configuration-pitfalls-5-real-traps-wi-en.html)
- Claude Code turns tool search off by default when ANTHROPIC_BASE_URL is non-first-party; force with ENABLE_TOOL_SEARCH — [MCP.Directory / ClaudeKit summaries](https://mcp.directory/blog/mcp-context-bloat-fix-2026-tool-search-code-mode-progressive-disclosure), [Headroom #5092](https://github.com/headroomlabs-ai/headroom/issues/5092)
- context-mode (mksglu): sandboxes large tool output into local SQLite/FTS5; README 98% (315KB to 5.4KB); ~35-36k stars, 1.1M npm downloads; independent review of v2.2.12: 24.5% real dollar savings on 6 short tasks (176 sessions), 37.6% on long sessions but measured with paid hosted Gateway; savings scoped to built-in tools/CLI wrappers; Elastic License v2; install `/plugin marketplace add mksglu/context-mode` — [DEV review](https://dev.to/tomtoptomtop/inside-36k-star-context-mode-881-files-994-byte-claim-vs-25-38-real-dollar-savings-5dba), [HN](https://news.ycombinator.com/item?id=47193064), [CfG](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- caveman (output prose compression): -37/-38% in CfG test, claims 65% of output tokens; adds ~1-1.5k input tokens/turn; affects only prose (~1-10% of a heavy agentic turn); MIT — [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/)
- drona23/claude-token-efficient (619-byte CLAUDE.md of behavior rules): -40%, lowest cost ($0.1886 vs $0.2666 baseline); may lose on one-shot prompts — [CfG](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- claude-mem (cross-session memory): ~87k stars (flagged), author claims ~10x; a "recursive memory looping" failure reportedly turned a $2 session into $25; install via plugin, not npm -g — [jaan.to](https://docs.jaan.to/docs/research/token-optimization-free-local-open-source-tools/), [CfG](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- token-optimizer-mcp (Brotli/SQLite cache): -23%, 95% only on cache hits, manifest 4-6K tokens; alexgreensh/token-optimizer: -18%, PolyForm Noncommercial; nadimtuhin/claude-token-optimizer: unmaintained, "do not install" — [CfG](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- claude-code-router (musistudio, 32k stars): local proxy routing turns to cheaper models/providers, claimed 3-5x cheaper on routed turns, not benchmarked; it's cost not tokens, and for a subscription user it means using API/other providers — [CfG](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)

### Inferences
- Running Headroom (ANTHROPIC_BASE_URL proxy) together with RTK overlaps partly (both shrink tool output) and the guides warn two compression layers of the same kind mostly overlap. With Headroom claiming only ~20% on coding agents and known side-effects (tool search disabled by default behind a proxy, cache-miss bugs, stale base URL on crash, OAuth 401 reports), it is the weakest keep-candidate; RTK is the strongest.
- Plausible leanest stack for a subscription user: RTK + ccusage/statusline + native controls + trimmed MCPs; optional context-mode only if heavy MCP/Playwright use.

### Gaps
- No independent benchmark of Headroom with Claude Code found. No sourced Windows-specific test of context-mode/caveman beyond survey "yes" entries. No data on whether 5-hour subscription limits are consumed proportionally to tokens saved (caching complicates this).

## Monitoring tools

### Takeaway
ccusage (reports; statusline beta) plus Claude-Code-Usage-Monitor (live 5-hour window forecast) cover it; a hand-written statusLine script can show real quota at zero token cost.

### Cited Findings
- ccusage: ~14-20k stars (sources differ), 20-ish agents supported, daily/weekly/monthly/session and 5-hour block reports, `npx ccusage@latest`; `ccusage statusline` is Beta and shows spend only, not quota (quota is not in the JSONL); `blocks --live` removed in v18, use `blocks --active`; anonymous daily telemetry (disable with `DO_NOT_TRACK=1`); Windows not documented on repo page but surveys say yes — [ccusage repo](https://github.com/ryoppippi/ccusage), [Continuum comparison](https://continuumcode.ai/guides/best-claude-usage-trackers/)
- Claude-Code-Usage-Monitor: Python TUI, `uv tool install claude-monitor`; v4 can read Claude Code statusline rate_limits payload (`--statusline`) or experimental OAuth usage API (`--api`); continuous polling; ~8k stars — [Continuum](https://continuumcode.ai/guides/claude-code-usage-monitor/), [caprock](https://caprock.dev/guides/claude-code-usage-monitors/)
- Claude Code pipes rate_limits.five_hour and seven_day to a statusLine command on stdin, so a custom script shows live quota and costs no API tokens; ccstatusline and claude-hud are other statusline plugins — [Continuum](https://continuumcode.ai/guides/best-claude-usage-trackers/), [search summary](https://buildtolaunch.substack.com/p/claude-code-token-optimization)

### Inferences
- Best for this user: keep ccusage (baseline measurement before/after each tool), add a statusline showing five_hour quota; claude-monitor optional.

### Gaps
- Windows behavior of claude-monitor/ccstatusline not verified; claude-hud not researched in detail.

## Plugins/marketplace aimed at token economy and Superpowers

### Takeaway
Most "token-saver" plugins are context-mode, caveman, token-optimizer variants, claude-mem; Superpowers has small fixed cost but its subagent workflow can raise per-task tokens ~40%+, which matters on 5-hour limits.

### Cited Findings
- Superpowers always-on cost ~688-950 tokens/session (check with `claude plugin details superpowers`); skills cost more when run (brainstorming ~3.6k) — [ranjankumar.in](https://ranjankumar.in/superpowers-plugin-claude-code-setup-and-cost), [agentspulse](https://agentspulse.github.io/tutorials/superpowers-claude-code/), [DEV](https://dev.to/max_quimby/your-claude-code-plugins-are-probably-costing-you-money-29ig)
- One evaluation: tokens per task 1.56M to 2.18M (~+40%); Randal Olson benchmark: median cost per issue up on all models ($0.75 to $2.19 on one), lower solve rates (via TechBytes, secondary); a Pro user hit the session limit, rerun skipping brainstorming spec review used ~half; maintainers (v6.4.1) suggest running the SDD controller as nested subagent on a mid-tier model for ~half the cost — [almog.io](https://almog.io/writing/superpowers-claude-code-token-cost), [techbytes](https://techbytes.app/posts/the-superpowers-plugin-is-probably-making-your-ai-coding-agent/), [DEV](https://dev.to/max_quimby/your-claude-code-plugins-are-probably-costing-you-money-29ig)
- Built-in levers: /clear between tasks, /compact with instructions, CLAUDE.md under ~200 lines, cheaper model/Haiku subagents, `MAX_THINKING_TOKENS=8000`, permission deny rules (a `.claudeignore` reportedly does nothing) — [buildtolaunch](https://buildtolaunch.substack.com/p/claude-code-token-optimization), [CfG](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)

### Inferences
- Superpowers: keep but disable/skip for small tasks; avoid its subagent-driven flow on limited plans. Obsidian skills: only descriptions load at start (small); not specifically measured in any source found.

### Gaps
- No independent benchmark of Obsidian skills; Superpowers numbers are partly secondary and conflicting on magnitude.

## MCPs/plugins known to waste tokens

### Takeaway
Tool-schema bloat was the main waste (tens of thousands of tokens per turn) but Claude Code's MCP Tool Search (v2.1.7+, default on for first-party host) largely fixes it; it is disabled behind custom ANTHROPIC_BASE_URL proxies such as Headroom unless forced.

### Cited Findings
- Issue #11364: seven MCP servers = 67,300 tokens (33.7% of 200k) before first prompt; another measurement: 5 servers/193 tools = ~99,331 tokens/turn, cut to 387 by a 2-tool proxy (mcp-diet / hardfence) — [layered.dev](https://layered.dev/mcp-tool-schema-bloat-the-hidden-token-tax-and-how-to-fix-it/), [DEV](https://dev.to/mikao_zhao_8253a39fc2a76c/how-to-reduce-mcp-tool-token-usage-in-claude-code-measured-99331-387-tokensturn-2d31)
- Tool Search loads only tool names + server instructions; Anthropic reports ~85% reduction; verify with `/context`; not applied for alwaysLoad servers, older models, or non-first-party base URL; descriptions truncated at 2KB — [21ai.in](https://21ai.in/posts/claude-code-mcp-tool-search), [MCP.Directory](https://mcp.directory/blog/mcp-context-bloat-fix-2026-tool-search-code-mode-progressive-disclosure)
- Named heavy manifests: token-savior full profile ~11K, Serena ~17-24K, token-optimizer-mcp 4-6K — see above. Schemas are not the biggest cost: file reads and conversation replay usually dominate — [MCP.Directory](https://mcp.directory/blog/mcp-context-bloat-fix-2026-tool-search-code-mode-progressive-disclosure)

### Inferences
- Action for user: run `/context`; disable unused MCP servers; if Headroom is kept, set ENABLE_TOOL_SEARCH so deferred loading still works (verify).

### Gaps
- No sourced per-server list of verbose MCP outputs (e.g. Playwright, GitHub) beyond context-mode's own examples (Playwright snapshot 56 KB, 20 GitHub issues 59 KB — [context-mode README via search](https://github.com/mksglu/context-mode/tree/main)).

## Keep/remove verdict for the user's current stack (inferences)
- RTK: keep (native Windows hook, mature, strongest evidence; disable when debugging).
- ccusage: keep (measurement; add quota statusline).
- Headroom: weakest case; claimed 20% for coding agents, many proxy/cache/auth issues; test with ccusage before/after; consider removing or running only as manual `headroom proxy`.
- Superpowers: keep selectively; costly subagent flow.
- graphify: keep only for large/doc graphs; negative on tiny repos.
- Obsidian skills: low fixed cost, no data.
