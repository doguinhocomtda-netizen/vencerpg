# Community workflows for saving tokens in Claude Code (2025-2026)

Method note: 8 web searches; findings come from search-result summaries, not full-page fetches. No real Reddit threads surfaced (search returned blogs/HN). Most numbers are single-author tests (anecdotal) unless marked measured. Dates in sources are relative ("~8 months ago") and model names vary across sources.

## 1. What heavy users report actually works (top tips, session splitting, CLAUDE.md, handoff)

### Takeaway
Recurring advice: short sessions, /clear between unrelated tasks, lean CLAUDE.md (<200 lines), point to exact files/lines, cheaper models for routine work, CLI over MCP. Compact vs handoff-file results conflict between tests.

### Cited Findings
- Tips list: fresh sessions often, /compact, lean CLAUDE.md, limit output length, name exact file+line ranges, subagents, design in regular chat first, CLI instead of MCP, track usage with `npx ccusage@latest` (anecdotal guides) — [MindStudio](https://www.mindstudio.ai/blog/claude-code-token-management-hacks), [Substack 10 tips](https://scrollinondubs.substack.com/p/10-power-tips-for-claude-code-users), [DEV](https://dev.to/siddhantkcode/claude-code-is-costly-unless-you-do-this-484o)
- CLAUDE.md cost (measured by author with /context): a 302-line CLAUDE.md = 12.3k tokens every session; docs advise <200 lines and moving workflow-specific instructions into skills — [Claude Code context posts via search](https://capiva.tech/en/blog/save-tokens-claude-code)
- Another walkthrough: 1,800-token CLAUDE.md = ~8% of a session; Firecrawl claims trimming to <500 tokens gave 91.9% context reduction (author claim) — [Backgrind](https://backgrind.com/blog/claude-code-context-window-management/), [Firecrawl](https://www.firecrawl.dev/blog/claude-code-token-efficiency)
- A fresh session already holds ~10.7k tokens (system prompt, tools, skills) — [brainy.ink](https://brainy.ink/paper/claude-code-context-management)
- HN: "Claude Code sends 33k tokens before reading the prompt; OpenCode sends 7k" (systima.ai, harness overhead) — [HN](https://news.ycombinator.com/item?id=48883275)
- Handoff file: Claude writes `.claude/HANDOFF.md`, then /clear, new session starts at baseline + ~1k tokens vs ~106k carried after auto-compact (author's data) — [DEV](https://dev.to/md_ayanbag_03a42545b17ac/claude-code-compact-vs-clear-when-to-use-each-with-my-numbers-38ln), [bswen](https://docs.bswen.com/blog/2026-06-29-claude-handoff-file-vs-compact/)
- Contradicting test (Claude Code 2.1.289, Opus 5.5): handoff runs cost MORE than compacting at every size; /compact of a 136k session ~$0.06 warm cache, ~9x cold; /clear sends zero requests — [rulestack DEV](https://dev.to/rulestack/claude-codes-compact-cost-006-at-136k-tokens-with-a-warm-cache-9x-that-cold-and-clear-sent-85f)
- Rule of thumb: unrelated new task -> /clear; same task, long history -> /compact. Quality degrades noticeably after ~120k tokens (Firecrawl claim). /compact re-injects CLAUDE.md, up to 5 recent files (>5k tokens come back as path only), skills capped 5k each/25k total — [Firecrawl](https://www.firecrawl.dev/blog/claude-code-token-efficiency), [condense.chat](https://condense.chat/blog/claude-code-compact-vs-clear/)
- Cache/limits (HN, Boris from Claude Code team): cache misses with 1M context are expensive; returning to a stale session after cache expiry re-sends full context as a cache write (1.25x input cost). Commenters dispute whether TTL is 1h or 5min (GitHub issue 46829 says 5 min since March); later comment: subscription main agent 1h, subagents 5 min, configurable in settings — [HN 47740541](https://news.ycombinator.com/item?id=47740541), [HN 47739260](https://news.ycombinator.com/item?id=47739260), [HN 50719487](https://news.ycombinator.com/item?id=50719487)
- 1M context became default (Mar 2026); users suggest `CLAUDE_CODE_DISABLE_1M_CONTEXT=1`; sessions at 500-900k per prompt hit limits fast; auto-compact on 1M models only above ~400k (HN comment) — [HN 47586176](https://news.ycombinator.com/item?id=47586176)
- Reddit-sourced complaints (Jan 2026): sudden usage consumption; Anthropic said it found no token-usage flaw — [The Register](https://www.theregister.com/2026/01/05/claude_devs_usage_limits/)

### Inferences
- For a non-programmer: /clear + a tiny handoff note is cheapest when a task is truly done; /compact when mid-task. Avoid returning to idle sessions after >1h (cold cache).
- Measured handoff-vs-compact results conflict, so don't over-engineer; keep handoff <1-2k tokens.

### Gaps
- No actual r/ClaudeAI / r/ClaudeCode thread content retrieved; "top-voted" status unverifiable.

## 2. Skills/plugins for token efficiency; skills vs MCP

### Takeaway
Skills are far cheaper idle than MCP (metadata only); MCP cost is mitigated by default tool search. Prefer CLI tools and skills for procedures, MCP only for live data.

### Cited Findings
- Skills: ~50-100 tokens idle metadata each (50 skills ~2,500 tokens); body loads on use; manual-only skills cost zero idle — [whizme](https://www.whizme.ai/blogs/skills-vs-mcp-servers/), [DEV](https://dev.to/stevengonsalvez/claude-code-skills-just-made-half-your-mcp-servers-redundant-41d5)
- MCP: tool schemas ~250-350 tokens each; 5 servers ~55k tokens; 7 servers ~67k (~33.7% of window) (estimates). Tool search on by default reduces this; tool outputs capped 25k (`MAX_MCP_OUTPUT_TOKENS`) — [heyuan110](https://www.heyuan110.com/posts/ai/2026-04-02-mcp-vs-skills-claude-code/), [carlosaragon](https://www.carlosaragon.online/blog/claude-skills-vs-mcp)
- Skills served over MCP: same result but +1 request and +22% input tokens in one test — [agentsroom](https://agentsroom.dev/blog/skills-over-mcp-claude-code-tested)
- GitHub CLI more token-efficient than GitHub MCP — [Substack](https://scrollinondubs.substack.com/p/10-power-tips-for-claude-code-users)
- MindStudio "5 skills cut token costs up to 70%" benchmark (vendor blog, unverified) — [MindStudio](https://www.mindstudio.ai/blog/5-claude-code-skills-cut-token-costs-70-percent-benchmarked)
- RTK/headroom-style proxies: ai-context-stack claims 80-90% cut via proxy needing separate API key (self-claim, caution) — [GitHub](https://github.com/aandersen2323/ai-context-stack)
- Audit: `/context` to measure; `/usage` (press w) shows weekly share from subagents/skills/MCP — [autorouter](https://autorouter.com/blog/claude-code-usage-limits)

### Inferences
- User's setup (RTK, Headroom, skills) matches community pattern; main remaining lever is auditing /context for idle MCP/plugins.

### Gaps
- No independent measurement of "token-saving skills" found beyond vendor blogs.

## 3. Superpowers overhead and graphify / knowledge graphs

### Takeaway
Superpowers' always-on cost is small (~0.8-1k tokens) but its workflow can raise per-task tokens; evidence conflicts. Graphify claims 40-70% real savings (headline 71x is vs dumping raw files).

### Cited Findings
- Superpowers always-on ~838 tokens (15 skills; only using-superpowers loaded) vs Claude Code base 31,480 in one benchmark — [AgentConn](https://agentconn.com/blog/claude-code-plugins-costing-money/), [MindStudio](https://www.mindstudio.ai/blog/what-is-superpowers-plugin-claude-code)
- One dev: ~950 tokens/turn, keeps it mostly off, enabling only for builds needing interactive planning — [windowsforum](https://windowsforum.com/news/7-claude-code-plugins-one-developer-kept-token-costs-privacy-and-setup-trade-offs.456738/)
- MindStudio 12-session test (small, vendor): Superpowers 9% cheaper, 14% fewer tokens (less rework). Contrast: independent 500-task benchmark on Codex (not Claude Code): accuracy 45.6%->47.8% (within noise), tokens +40% (1.56M->2.18M), +74s/task — [MindStudio](https://www.mindstudio.ai/blog/5-claude-code-skills-cut-token-costs-70-percent-benchmarked), [Apixo](https://apixoai.online/blog/evaluating-superpowers-does-the-coding-agent-checklist-justify-the-token-cost)
- Anecdotal: up to ~20k tokens at startup in some user reports — same Apixo source
- Graphify (safishamsi/graphify; Tree-sitter+NetworkX, local; `graphify claude install` adds PreToolUse hook + GRAPH_REPORT.md): headline 71.5x vs raw files; 79x on MemMachine corpus; AI Fire: ~200k -> ~80k tokens (~60%); Rukmal Dias: expect 40-70% per task; clskillshub 6.8x on code review — [Medium](https://medium.com/@manavghosh/graphify-claude-code-how-i-cut-token-usage-by-71x-on-a-50k-line-codebase-74868ac67fd1), [Scargall](https://stevescargall.com/blog/2026/05/graphify--memmachine-79-token-reduction-zero-vector-database/), [AI Fire](https://www.aifire.co/p/graphify-claude-code-fix-repo-memory-and-cut-token-cost), [Rukmal Dias](https://rukmaldias.github.io/2026/07/14/token-efficient-claude-code.html)
- Caveats: graph drift/staleness; semantic pass runs as subagents billed to subscription — [MindStudio graphify](https://www.mindstudio.ai/blog/graphify-claude-code-knowledge-graph-large-codebase-70x)

### Inferences
- Graphify pays off on large repos (500+ files); small apps/vault gain little and the extraction pass itself spends subscription tokens.
- Superpowers: toggle on only for complex builds.

### Gaps
- No independent Claude-Code-specific Superpowers benchmark; all graphify numbers are author-reported.

## 4. Anti-patterns and recommended workflow for a non-programmer (apps + Obsidian)

### Takeaway
Biggest burners: subagents/parallel agents inheriting Opus, long/idle sessions with huge context, MCP bloat, reading whole files. Use Sonnet default, Opus to plan, Haiku for reads, small routing notes for the vault.

### Cited Findings
- Subagents run on the main model by default and count toward limits; set `model: haiku|sonnet` in agent frontmatter or `CLAUDE_CODE_SUBAGENT_MODEL` — [Build with AI newsletter](https://buildwithainewsletter.beehiiv.com/p/stop-paying-opus-to-do-intern-work), [autorouter](https://autorouter.com/blog/claude-code-usage-limits)
- `/model opusplan` (Opus plans, Sonnet builds); toggling plan mode starts fresh cache; default Sonnet, `/effort low` for simple tasks; Haiku workers get small focused bites — same sources
- XDA: Opus as orchestrator only with Sonnet/Haiku workers stretched weekly limit (anecdotal) — [XDA](https://www.xda-developers.com/extend-clause-usage-with-opus-sub-agents/)
- Weekly/5h limits are shared across models, claude.ai and Claude Code; switching model families only stretches the pool — [agentshortlist](https://agentshortlist.com/articles/how-to-avoid-claude-usage-limits)
- Obsidian: launch Claude in the vault so only relevant notes open; ~400-token routing SKILL.md pointing to 1-2 notes keeps sessions ~2-4k tokens; CLAUDE.md <500 lines (ideally far less); flat folders; Obsidian CLI most token-efficient; QMD semantic search claimed 60%+ reduction vs grep; Claude's outputs kept out of knowledge folders — [starmorph](https://blog.starmorph.com/blog/obsidian-claude-code-integration-guide), [daily.dev](https://daily.dev/posts/i-stopped-hitting-claude-s-rate-limits-after-turning-my-obsidian-vault-into-its-cache-wvolwtfxa), [Medium](https://medium.com/@507lucash/how-i-use-obsidian-with-claude-code-and-cut-my-token-usage-in-half-1f7c185c9658)
- lucasrosati repo claims 71.5x with Obsidian+Graphify (unverified); a secondhand "7 million tokens per MCP vault search" claim is implausible — [GitHub](https://github.com/lucasrosati/claude-code-memory-setup)

### Inferences
- Suggested non-programmer recipe: Sonnet default; opusplan only for design; Explore/digest subagents on Haiku; /clear between tasks; handoff note <1k tokens; grep/offset reads of vault notes via a map note (user already does this); audit /context monthly; avoid parallel Opus agents.

### Gaps
- No quantified data on parallel-Opus-agent burn; no non-programmer-specific measured study.
