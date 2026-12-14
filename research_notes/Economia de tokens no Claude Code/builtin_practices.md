# Claude Code built-in features and official guidance for reducing token / usage-limit consumption (2025-2026)

Note: docs fetched 2026-12-14 (Claude Code v2.1.3xx era; models Opus 5.5 / Sonnet 5.5 / Haiku 5.5 / Fable). Official = code.claude.com / support.claude.com. Community measurements are flagged UNVERIFIED.

## What does Anthropic officially recommend (costs / manage costs / best practices)?

### Takeaway
Official "Reduce token usage" page: /clear between tasks, /compact with focus (or "Compact instructions" in CLAUDE.md), right model per task, disable unused MCP, keep CLAUDE.md <200 lines and move workflows to skills, lower effort/thinking, delegate verbose work to subagents (smaller model), trim tool output with hooks, specific prompts, plan mode, /rewind early. The most important habit is keeping context small because the full history is re-sent every request.

### Cited Findings
- Core mechanism: Claude Code sends the full conversation with every request; with caching it is re-read at the cached rate, "so a one-line question in a session that has been open all day still draws usage for the whole conversation" — [Manage costs](https://code.claude.com/docs/en/costs)
- /clear between unrelated tasks ("stale context wastes tokens on every subsequent message"); /rename before clearing, /resume to return — [Manage costs](https://code.claude.com/docs/en/costs)
- Custom compaction: `/compact Focus on code samples and API usage`; or a "# Compact instructions" section in CLAUDE.md ("When you are using compact, please focus on test output and code changes") — [Manage costs](https://code.claude.com/docs/en/costs)
- Other compaction levers: `/rewind` -> "Summarize from here / up to here"; `/autocompact 500k`; /clear costs nothing while /compact is itself a large request — [Context window](https://code.claude.com/docs/en/context-window), [Manage costs](https://code.claude.com/docs/en/costs)
- /context shows what consumes space; /usage (replaces/extends /cost) shows session tokens and, on Pro/Max, a plan-usage breakdown attributing usage to skills, subagents, plugins, individual MCP servers, plus recommendations (e.g. "Trim CLAUDE.md", "Switch from max to high effort", "Compact before you step away"); press `f` to apply fixes (v2.1.305+). Figures computed locally from this machine only — [Manage costs](https://code.claude.com/docs/en/costs)
- The /usage "Session cost" figure is API-oriented; subscribers should read the plan usage bars instead — [Manage costs](https://code.claude.com/docs/en/costs)
- Model: "Start with Opus for most coding... switch to Sonnet for lighter, well-scoped tasks"; for simple subagent tasks use `model: haiku` — [Manage costs](https://code.claude.com/docs/en/costs). Help-center version: Opus "costs several times more per turn than Sonnet"; using it for routine work is "the fastest way to exhaust a daily limit"; `/model opusplan` plans with Opus and executes with Sonnet — [Models, usage and limits in Claude Code](https://support.claude.com/en/articles/14552983-models-usage-and-limits-in-claude-code) (page is Enterprise-seat oriented)
- Prefer CLI tools (gh, aws, gcloud) over MCP servers ("don't add any per-tool listing"); disable unused servers via /mcp; MCP tool definitions are deferred by default so only names enter context — [Manage costs](https://code.claude.com/docs/en/costs)
- Hooks: PreToolUse hook that rewrites test commands to `| tail -n 100`; "reduce context from tens of thousands of tokens to hundreds" — [Manage costs](https://code.claude.com/docs/en/costs)
- Skills load on demand; move workflow instructions out of CLAUDE.md into skills; "Aim to keep CLAUDE.md under 200 lines" — [Manage costs](https://code.claude.com/docs/en/costs)
- Thinking: billed as output tokens; lower via /effort or /config; on Opus 5.5 / Sonnet 5.5 / Haiku 5.5 / Fable thinking cannot be turned off (alwaysThinkingEnabled=false and MAX_THINKING_TOKENS=0 have no effect), so use effort levels. MAX_THINKING_TOKENS only matters on models with fixed budget (Opus/Sonnet 4.6 with CLAUDE_CODE_DISABLE_ADAPTIVE_THINKING=1) — [Manage costs](https://code.claude.com/docs/en/costs), [Model config](https://code.claude.com/docs/en/model-config)
- Effort default is `medium` on Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5; levels low/medium/high/xhigh/max; "Opus 5.5 at medium matches or exceeds Opus 5 at high"; `max` is session-only; `ultrathink` in a prompt raises one turn; env CLAUDE_CODE_EFFORT_LEVEL has top precedence — [Model config](https://code.claude.com/docs/en/model-config)
- Workflow habits: plan mode (Shift+Tab), Esc early + /rewind, give verification targets, specific prompts ("add input validation to login in auth.ts" vs "improve this codebase") — [Manage costs](https://code.claude.com/docs/en/costs)
- Background token use that happens while idle: session recap, idle compaction (`idleCompaction:false`, v2.1.290+), prompt suggestions (mostly cache reads; turn off via CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false / promptSuggestionEnabled), session-scoped /loop tasks, background-command check-ins, cross-session messages, goal check-ins (CLAUDE_CODE_GOAL_CHECKIN_MINUTES=0) — [Manage costs](https://code.claude.com/docs/en/costs), [env vars](https://code.claude.com/docs/en/env-vars)
- Support-center generic tips (chat-oriented): batch related requests, be specific, use Projects (cached content "counts less against your limits when reused"), caches expire after inactivity and the first message after a long break counts content in full — [Usage limit best practices](https://support.claude.com/en/articles/9797557-usage-limit-best-practices)
- Official advice on diagnosing: `/usage` recommends a change for behaviors behind >=10% of recent usage — [Manage costs](https://code.claude.com/docs/en/costs)

### Inferences
- For a Windows/claude.ai-subscription user, `/usage` (plan breakdown + `f` fix) is the first-line tool; "/cost" is mainly for API users.
- Since thinking cannot be disabled on the 5.5 models, effort level (default medium) is the only supported thinking-cost knob; MAX_THINKING_TOKENS is largely obsolete on current models.

### Gaps
- Could not find an official page giving a formula for Pro/Max limits (see Q3). The "Usage limit best practices" article has no Claude Code specifics.
- Official skills metadata budget (how many tokens skill descriptions take at startup) was not verified; a docs search result for this was saved but not read. Docs only confirm skills "load on-demand only when invoked" and that subagent descriptions warn above 15,000 tokens.

## Which settings keys / env vars matter?

### Takeaway
Key knobs: autoCompactEnabled / DISABLE_AUTO_COMPACT, autoCompactWindow / CLAUDE_CODE_AUTO_COMPACT_WINDOW / /autocompact / CLAUDE_AUTOCOMPACT_PCT_OVERRIDE, CLAUDE_CODE_EFFORT_LEVEL, ENABLE_TOOL_SEARCH, ENABLE_CLAUDEAI_MCP_SERVERS=false / disableClaudeAiConnectors, disabledMcpServers (via /mcp), CLAUDE_CODE_SUBAGENT_MODEL (+_FORCE), MAX_MCP_OUTPUT_TOKENS, BASH_MAX_OUTPUT_LENGTH, CLAUDE_CODE_DISABLE_1M_CONTEXT, prompt-cache TTL vars, auto memory off.

### Cited Findings
- Auto-compact: `autoCompactEnabled` (default true; /config "Auto-compact"); `DISABLE_AUTO_COMPACT` turns it off per session; manual /compact still works; turning it off also turns off idle compaction — [Settings reference](https://code.claude.com/docs/en/settings-reference#autocompactenabled)
- Window: `/autocompact 500k` (saved per model under modelSettings), `autoCompactWindow` setting (>=100000), `claude --autocompact 500k`, env `CLAUDE_CODE_AUTO_COMPACT_WINDOW` (>=100000; highest precedence); capped at model window — [Model config: set the auto-compact window](https://code.claude.com/docs/en/model-config#set-the-auto-compact-window)
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` (1-100): % of window at which compaction triggers; lower = earlier; applies to main conversation and subagents — [Env vars](https://code.claude.com/docs/en/env-vars)
- 1M-context models: terminal sessions logged in with /login compact by default near 400K tokens on current models (earlier versions: ~967K); `CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000` or `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` hold sessions to 200K — [Gateway config note](https://code.claude.com/docs/en/claude-apps-gateway-config#context-window-in-terminal-sessions), [Env vars](https://code.claude.com/docs/en/env-vars)
- Per-subagent `autoCompactWindow` frontmatter (>=100000, v2.1.296+) — [Subagents](https://code.claude.com/docs/en/sub-agents#subagent-auto-compact-window)
- Tool search: on by default, all MCP tools deferred. `ENABLE_TOOL_SEARCH`: unset/true = defer all; `auto` = load upfront while definitions <10% of context, else defer; `auto:N` custom %; `false` = load everything upfront. `permissions.deny: ["ToolSearch"]` loads upfront. `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS` keeps it off — [MCP docs](https://code.claude.com/docs/en/mcp#configure-tool-search); `auto:N` added in v2.1.9 (Jan 2026) — [Changelog](https://code.claude.com/docs/en/changelog#2-1-9)
- Disable MCP servers without deleting: toggle in /mcp; stored per project in ~/.claude.json as `disabledMcpServers` (also covers claude.ai connectors, named e.g. "claude.ai Slack") — [MCP docs](https://code.claude.com/docs/en/mcp)
- claude.ai connectors (Gmail, Calendar, Drive, etc.) are fetched automatically for claude.ai-authenticated users; disable all with `disableClaudeAiConnectors: true` (any scope) or `ENABLE_CLAUDEAI_MCP_SERVERS=false`; block individual ones with `deniedMcpServers` — [MCP docs](https://code.claude.com/docs/en/mcp#disable-claude-ai-connectors), [Settings reference](https://code.claude.com/docs/en/settings-reference#disableclaudeaiconnectors), [Network config](https://code.claude.com/docs/en/network-config)
- `MAX_MCP_OUTPUT_TOKENS`: default 25,000; fixed 10,000-token warning; text results >50,000 chars are saved to a file instead — [MCP docs](https://code.claude.com/docs/en/mcp#mcp-output-limits-and-warnings)
- `BASH_MAX_OUTPUT_LENGTH`: default 30,000 chars, max 150,000 (overridden by `bashOutputMaxChars` setting) — [Env vars](https://code.claude.com/docs/en/env-vars)
- Subagent model precedence: per-call `model` param > definition `model` field > `CLAUDE_CODE_SUBAGENT_MODEL` > parent model. Force all: `CLAUDE_CODE_SUBAGENT_MODEL=haiku` + `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` (v2.1.257+). Env var alone does NOT change Explore/Plan; override Explore with a user subagent named `Explore` with `model: haiku`. Built-in claude-code-guide runs Haiku, statusline-setup Sonnet. Explore/Plan start without CLAUDE.md — [Subagents](https://code.claude.com/docs/en/sub-agents)
- `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` / `autoMemoryEnabled:false` disables auto memory; `CLAUDE_CODE_DISABLE_CLAUDE_MDS=1` blocks all CLAUDE.md loading — [Env vars](https://code.claude.com/docs/en/env-vars)
- CLAUDE.md: files >200 lines "consume more context and may reduce adherence"; startup warning from 40,000 chars per file on 200K window; `@path` imports "help organization but don't reduce context, since imported files load with the CLAUDE.md importing them"; path-scoped rules load only when matching files are touched; /doctor proposes trims — [Memory docs](https://code.claude.com/docs/en/memory#my-claude-md-is-too-large)
- Thinking: `alwaysThinkingEnabled`, Alt+T toggle, `showThinkingSummaries`; "You are charged for all thinking tokens... even when collapsed or redacted" — [Model config](https://code.claude.com/docs/en/model-config)
- Cache TTL controls: `promptCacheTtl` / `CLAUDE_CODE_PROMPT_CACHE_TTL`, `subagentPromptCacheTtl` / `CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL` (5m|1h, v2.1.242+); `FORCE_PROMPT_CACHING_5M`, `ENABLE_PROMPT_CACHING_1H`; `DISABLE_PROMPT_CACHING*` only for debugging ("leave caching enabled") — [Prompt caching](https://code.claude.com/docs/en/prompt-caching)
- Output trimming: PreToolUse hook returning `updatedInput` (example from official docs); RTK-like tools do the same (user-side, not official) — [Manage costs](https://code.claude.com/docs/en/costs)
- `disabledMcpServers` and `MAX_THINKING_TOKENS` verified as above; `DISABLE_NON_ESSENTIAL_MODEL_CALLS` and `DISABLE_COMPACT` were not found in the portion of docs read (not verified).

### Inferences
- User already uses claude.ai connectors (Gmail, Calendar, Drive, Docs, Sheets, Slides, Canva, Spotify in the tool list); with tool search deferring them the context cost is mostly names only, but `ENABLE_CLAUDEAI_MCP_SERVERS=false` removes them entirely and avoids any listing overhead and cache-prefix changes.
- On 1M-context models the default 400K auto-compact window means a session can balloon far before compacting; a lower `autoCompactWindow` (e.g. 150-200K) trades earlier compaction for lower per-request reread cost. (Reasoned from docs; effect on subscription limit not measured officially.)

### Gaps
- `DISABLE_NON_ESSENTIAL_MODEL_CALLS`, `DISABLE_COMPACT`: not confirmed in current docs (env-vars page truncated).
- Windows-specific differences: none found; settings live in %USERPROFILE%\.claude (documented in settings page).

## How do cache reads / long sessions affect subscription limits, and how are 5-hour/weekly limits computed?

### Takeaway
Official: Pro/Max have a 5-hour session limit and weekly limit shared across claude.ai, Claude Code and IDE use; cached tokens count less than uncached, but no ratio is published. Official docs confirm long sessions draw usage for the whole conversation each turn and cache misses (idle > TTL, model switch, etc.) reprocess everything. Community measurement on Max 20x suggests cache reads weigh ~0.025x input, output 5x, model weights differ (UNVERIFIED, unstable).

### Cited Findings
- Limits: five-hour session limit and weekly limit; Max/Ultra also have a separate weekly limit for Fable; all "shared across Claude and Claude Code"; IDE use counts; small "wrapping up" allowance when hitting 5h limit mid-response (counts toward weekly) — [Using Claude Code with Pro or Max](https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan)
- If ANTHROPIC_API_KEY env var is set, Claude Code bills API instead of subscription; check with /status — same source
- "Session limit"/"weekly limit" are shared across all models so switching with /model does not restore access; Opus-only or Sonnet-only limit messages can be dodged by switching family — [Manage costs](https://code.claude.com/docs/en/costs)
- Factors that move consumption (message length, files, conversation length, tools, model, effort) — formula NOT published — [Usage limit best practices](https://support.claude.com/en/articles/9797557-usage-limit-best-practices)
- Official: cached portions "cost less than new content", "caches expire after a period of inactivity... first message counts content in full again" — same source; Claude Code re-reads history "at the cached token rate" — [Manage costs](https://code.claude.com/docs/en/costs)
- Cache TTL on subscription: main conversation gets 1 hour within plan usage (5 min once on usage credits); everything else (subagents, compaction, workflows, teammates) gets 5 min unless set — [Prompt caching](https://code.claude.com/docs/en/prompt-caching)
- Cache invalidators (each makes next turn a full-price reread): switching model (each model has its own cache; opusplan plan-mode toggles are model switches), changing effort on most models (not Opus 5.5/Sonnet 5.5/Haiku 5.5/Fable 5.1+ on subscription), fast mode toggle, MCP connect/remove when tool search not active, plugins with MCP servers, denying whole tool when tool search is off, compaction, many images, upgrading Claude Code; resuming old session after TTL = full reprocess (and /compact then costs most) — [Prompt caching](https://code.claude.com/docs/en/prompt-caching)
- Cache-safe actions: editing files/CLAUDE.md mid-session, permission mode change, output style, skills/commands, /recap, /rewind, spawning a subagent (parent cache untouched) — same source
- Docs tip: pick model and effort at session start, use /compact at natural breaks — same source
- `/usage` shows `Prompt cache (main)` line (hit %, misses, warm/cold, likely cause; v2.1.251/260+) — [Manage costs](https://code.claude.com/docs/en/costs)
- UNVERIFIED community measurement (Zenn, Max 20x only, Sept 2026, proxy + utilization headers): weights relative to input=1: cache write 1.25 (same for 1h TTL), output 5 (includes thinking), cache read 0.025; model weights Haiku 4.5 =1, Sonnet 5/5.5 =1.5, Opus 5.5 =2.2, Opus 5 =2.75, Fable 5.1 =10; headless usage multiplied (x2, x2.86 at weekday peak for 5h; x1.25 weekly); coefficients changed unannounced several times in Sept — [Zenn](https://zenn.dev/tksfjt1024/articles/25c0ab111c277c?locale=en)
- UNVERIFIED community measurement (DEV, one account/plan, ~2 days, 61 observations): ~166k new tokens or ~11M cached tokens per 1% of 5h limit (cached ~1/67 of new); new tokens were 2.5% of volume but ~63% of limit; subagents were 33% of tokens but ~42% of limit — [DEV](https://dev.to/samstull9007/how-many-tokens-is-1-of-your-claude-code-limit-232n)
- Older GitHub issue claimed cache reads consume quota almost fully (#24147); newer measurements contradict — [GitHub issue](https://github.com/anthropics/claude-code/issues/24147) (not read in full; referenced via search summary)

### Inferences
- Official + community agree on direction: cache reads count but are heavily discounted; the expensive events are cache writes (misses) and output/thinking tokens. So avoiding cache invalidation (no mid-task model/effort switches, don't leave huge sessions idle then resume) matters more than shaving a few thousand tokens of CLAUDE.md (DEV author estimated 4k tokens saved ~0.3% of a window over 1,100 calls).
- Opus costs more of the quota than Sonnet by roughly 1.5x in the one measurement (2.2 vs 1.5), less than API price ratio (UNVERIFIED).

### Gaps
- No official formula or numeric weights for cache reads/output/model on Pro/Max. Pro and Max 5x not measured in cited community data.
- Exact start of 5-hour window (rolling from first message vs fixed) not stated in the pages fetched.

## Measured impact of subagents and parallel agents on usage

### Takeaway
Official: subagent requests count toward the same limits and are on top of the main conversation; they save main-context size but not tokens overall. Agent teams ~7x tokens in plan mode. Use Haiku/Sonnet for subagents.

### Cited Findings
- Subagents "send their own requests, which count toward the same usage limits"; use smaller model per subagent or force one model — [Manage costs](https://code.claude.com/docs/en/costs), [Subagents](https://code.claude.com/docs/en/sub-agents)
- "Agent teams use approximately 7x more tokens than standard sessions when teammates run in plan mode"; each teammate has own context; keep teams small, use Sonnet, shut down idle teammates; teams are off by default (CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1) — [Manage costs](https://code.claude.com/docs/en/costs)
- Dynamic workflows/subagents show up as a separate share in /usage attribution — [Manage costs](https://code.claude.com/docs/en/costs)
- Subagents do not read parent cache (own prefix) and only get 5-min TTL on subscription (can set `subagentPromptCacheTtl`/`experimental.cacheTtl`); forks inherit parent prefix and read parent cache — [Prompt caching](https://code.claude.com/docs/en/prompt-caching)
- Each non-fork subagent loads CLAUDE.md (except Explore/Plan/web-fetch or `omitClaudeMd`), git status, preloaded skills; subagent descriptions warn above 15,000 tokens total; parallel subagents returning long results bloat main context; concurrency default >=20 (CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS), nesting depth 3 — [Subagents](https://code.claude.com/docs/en/sub-agents)
- Community (UNVERIFIED, single user): subagents ~33% of tokens, ~42% of 5h limit — [DEV](https://dev.to/samstull9007/how-many-tokens-is-1-of-your-claude-code-limit-232n)

### Inferences
- Delegating to a subagent is a context-hygiene tool, not a token saver; it only pays off when output is large and a cheap model is used (set `CLAUDE_CODE_SUBAGENT_MODEL=haiku` or an Explore override). Parallel agents multiply consumption roughly linearly.

### Gaps
- No official or reproducible measurement of subagent overhead beyond the 7x teams figure and one user's anecdote.
- Reddit/HN threads were not searched (time budget); no forum tips beyond the above sources.
