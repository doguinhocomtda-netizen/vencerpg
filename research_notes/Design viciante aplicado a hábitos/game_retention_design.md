# Game retention design (compulsion loops, core loop, live ops) for an ethical habit/study RPG

Evidence legend: [A] peer-reviewed meta-analysis/RCT · [B] peer-reviewed study/survey · [C] practitioner talk/analysis (GDC, DoF) · [D] blog or secondary claim, unverified · [K] background knowledge, source given but not re-fetched this session.

## 1. Loops: compulsion loop, core loop, meta loop; appointment mechanics, daily login, battle pass, live ops

### Takeaway
The industry separates the *core loop* (what the player does over and over) from the *compulsion loop* (a designed action, reward, anticipation chain built on Skinner-style reward schedules to form a habit). Live ops layers time-boxed structures on top (dailies, seasons, battle passes, events), mainly to drive retention rather than revenue. For a habit RPG, the core loop should be the real task. Timers and seasons should give rhythm, not create fear of missing out (FOMO).

### Cited Findings
- Joseph Kim, "The Compulsion Loop Explained" (Gamasutra, 23/03/2014): compulsion loop = "a habitual, designed chain of activities that will be repeated to gain a neurochemical reward: a feeling of pleasure and/or a relief from pain". Core loop = "the chain of activities associated with the primary user flow". Rooted in Skinner's ratio (how much reward per action) and interval (how long between rewards) schedules [C] — [GameAnalytics repost](https://www.gameanalytics.com/blog/the-compulsion-loop-explained); [GameMakers repost](https://www.gamemakers.com/p/the-compulsion-loop-explained)
- Common 3-stage formulation: action → reward → anticipation [C/D] — [Wikipedia: Compulsion loop](https://en.wikipedia.org/wiki/Compulsion_loop)
- Critique: whether the distinction between core loop and compulsion loop really holds is disputed ("I don't think Kim has yet satisfactorily made it") [D] — [Dan Webster, Medium](https://medium.com/@DanlWebster/whats-the-difference-between-a-core-loop-and-a-compulsion-loop-f02d20479cc7)
- Battle pass (Deconstructor of Fun, Javier Barnes, 2022): "for most players (including payers) the Pass is primarily retention and an engagement mechanism". The free track pushes everyone to play regularly so they don't lose rewards. The standard mobile season is ~1 month. Halo Infinite passes don't expire, which removes frustration for payers who can't play much. Passes can cannibalize other revenue [C] — [DoF Battle Passes](https://www.deconstructoroffun.com/blog/2022/6/4/battle-passes-analysis?amp%3Bformat=amp)
- DoF on Fortnite (2018): the battle pass is "first and foremost for retention and player experience". Players who buy it are more engaged that season [C] — [DoF Fortnite](https://www.deconstructoroffun.com/blog/2018/4/21/aegai526kyjvsn69xm6uc2x02we48x)
- Clash Royale: revenue fell after the pass launched, plausibly because the pass gave away upgrade materials players used to buy. This is a correlation only [D] — [Zebonastic Substack summarizing DoF](https://zebonastic.substack.com/p/battle-passes-explained)
- No public hard numbers (D1/D7/D30 lift) from adding a battle pass were found [gap].

### Inferences
- Meta loop (my framing, no source found): core loop = minutes (fight one task), meta loop = days/weeks (character build, collection, season), with a narrative layer above both. Map this as: task session = combat; weekly boss/season = meta; story arc = long hook.
- Appointment mechanics (FarmVille crops, Clash of Clans build timers) make the player come back at a set time. In a habit app the "appointment" should be the user's real schedule (study block 13:30, flashcards 17:30), not an artificial timer.
- A battle pass with a non-expiring track (the Halo model) keeps the season structure without punishing missed days. This matters for users with health constraints.

### Gaps
- No primary source for FarmVille/Clash of Clans appointment design was fetched. These are known cases [K], but no metrics were collected.
- No source found defining "meta loop" formally.

## 2. Variable rewards: gacha, loot boxes and gambling

### Takeaway
Loot box spending is reliably linked to problem gambling (small-to-moderate effect, replicated). The direction of causality is unknown. Variable rewards are powerful but are the ethical red line when tied to money or to compulsion.

### Cited Findings
- Zendle & Cairns (2018), PLoS ONE 13(11): e0206767. Survey of n≈7,400 gamers [K for n]: loot box spending was related to problem gambling with η²=0.054. That is much stronger than for other in-game spending (η²=0.004), suggesting the gambling-like features are the specific cause. Subgroup differences d=0.277–0.368. Causal direction unclear (gateway vs. problem gamblers being drawn to loot boxes) [B] — [PLoS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0206767)
- Replication (Zendle & Cairns 2019, PLoS ONE 14(3): e0213194): η²=0.051 [B] — [PLoS ONE replication](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0213194)

### Inferences
- Ethical use: make rewards random in *content* only (which cosmetic, which lore card), never in whether the effort pays off. Every completed task should give a guaranteed base reward plus an optional random bonus. Never use paid randomness.

### Gaps
- Later meta-analyses on loot boxes (e.g., Spicer et al. 2022) were not fetched in this session.

## 3. Streaks, daily login, Duolingo (streak freeze, leagues)

### Takeaway
Streaks work: an intact, visible streak raises the chance of repeating the behavior. A broken streak demotivates, sometimes to the point of quitting. Letting people "repair" the streak softens that damage. The popular figure "streak freeze cut churn by 21%" has no primary source.

### Cited Findings
- Silverman & Barasch (2023), J. Consumer Research 49(6): 1095–1117. 7 studies: highlighting an intact streak increases later engagement compared with highlighting a broken streak, even when actual past behavior is identical. Exercise study: ~66% vs ~58% did another exercise. The effect is mediated by treating the streak as a goal in itself and by sense of accomplishment. It is *amplified* when people blame the break on themselves and *attenuated when the broken streak can be repaired*. Real case: Duolingo users switched to a new language after a broken streak rather than rebuilding [B] — [Semantic Scholar](https://www.semanticscholar.org/paper/On-or-Off-Track:-How-(Broken)-Streaks-Affect-Silverman-Barasch/edfc39fd411eec3313d9a70bdf87acbd88d67bfc); [CU Boulder news](https://www.colorado.edu/business/news/2023/04/20/research-streaks-marketing-tech-barasch)
- Silverman, Barasch & Small (2023), OBHDP 179: 104281. 9 preregistered studies: people predict that someone on a streak will keep going [B] — [UDSpace](https://udspace.udel.edu/items/de65c215-ab3c-4b40-a041-97eec051503e/full)
- Duolingo official: the growth model tracks "at-risk" weekly active users, and "this is why we have the Streak Freeze". No churn figure is given [C] — [Duolingo blog, Meaningful metrics](https://blog.duolingo.com/growth-model-duolingo/)
- "Streak Freeze reduced churn by 21%": repeated widely but never traced to Duolingo. One write-up explicitly could not confirm it [D] — [Orizon](https://www.orizon.co/blog/duolingos-gamification-secrets); [kilowatto analysis](https://math.kilowatto.com/en/research/mc-16-duolingo-gamification/)
- Reported Duolingo A/B results (secondary, attributed to Duolingo's blog): +0.38% daily active learners from doubling streak freezes; +1.7% D7 retention from streak animations; streak redesign +1% DAL and +3.3% D14 [D] — [hosdocumentary](https://hosdocumentary.com/articles/duolingo-streak)

### Inferences
- Build streak *repair* (a quest to earn the streak back) plus a few pre-earned freezes and scheduled rest days. For a user with epilepsy, sleep must win over the streak: a "rest" counts as a valid action.
- Show a weekly consistency rate (e.g., 5/7) alongside the streak, so one miss doesn't erase everything.

### Gaps
- Duolingo leagues: no primary data was collected.

## 4. Motivation frameworks: SDT/PENS, flow, Octalysis, Bartle

### Takeaway
SDT/PENS has the strongest evidence. Games pull people in when they satisfy competence, autonomy and relatedness, and the Nemesis system was explicitly designed around it. Flow fits difficulty to skill. Octalysis and Bartle are practitioner taxonomies with weak empirical validation.

### Cited Findings
- Ryan, Rigby & Przybylski (2006), Motivation and Emotion 30(4): 347–363. 4 studies. PENS subscales: competence, autonomy, relatedness, presence, intuitive controls. Need satisfaction predicts enjoyment and future play, and competence satisfaction raised vitality and self-esteem [B] — [SDT PDF](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf); [PENS page](https://selfdeterminationtheory.org/player-experience-of-needs-satisfaction-pens/)
- PENS was further validated by CFA on ~2,000 players (Przybylski, Ryan & Rigby 2009) [B] — [PDF](https://selfdeterminationtheory.org/SDT/documents/2009_PrzbylskiRyanRigby_PSPB.pdf)
- Flow (Csikszentmihalyi): clear goals, immediate feedback, challenge balanced with skill [K] — [Wikipedia: Flow](https://en.wikipedia.org/wiki/Flow_(psychology))
- Octalysis (Yu-kai Chou): 8 core drives (Epic Meaning, Accomplishment, Empowerment of Creativity, Ownership, Social Influence, Scarcity, Unpredictability, Loss & Avoidance). "White hat" drives (the top ones) feel good, "black hat" drives (scarcity, unpredictability, loss) create urgency but leave users feeling worse [K, practitioner, little peer-reviewed validation] — [Octalysis framework](https://yukaichou.com/gamification-examples/octalysis-complete-gamification-framework/)
- Bartle (1996): Achievers, Explorers, Socializers, Killers, from MUD players. Descriptive, not validated psychometrically [K] — [Bartle 1996](https://mud.co.uk/richard/hcds.htm)

### Inferences
- Design checklist: competence (adaptive difficulty, visible mastery such as memory-palace records), autonomy (the user picks which "enemy" to fight, with no forced quests), relatedness (NPC companions, optional sharing).
- Use mostly "white hat" drives, and "black hat" drives (loss, scarcity) only lightly, since they feed anxiety.

### Gaps
- No peer-reviewed validation of Octalysis was found. Its status as a practitioner tool is stated from background knowledge only.

## 5. Narrative hooks: Nemesis system, rivals, cliffhangers

### Takeaway
The Nemesis system turns failure into a personal story. Enemies remember you, get promoted when they beat you, and come back for revenge. It was designed explicitly on SDT/PENS. This is the most directly transferable mechanic for "tasks as enemies".

### Cited Findings
- Michael de Plater (DICE 2015): the core question was "How can we make narrative out of the gameplay?" The design built on SDT (competence, autonomy, relatedness) and PENS, and treated player death as a chance for revenge rather than an end state [C] — [Game Developer: Designing the Nemesis system](https://www.gamedeveloper.com/design/designing-i-shadow-of-mordor-i-s-nemesis-system)
- Chris Hoge, GDC 2018, "Helping Players Hate (or Love) Their Nemesis": aim to maximize positive and negative emotion, make orcs memorable, design exceptional moments, sustain player–orc relationships [C] — [GDC Vault](https://www.gdcvault.com/play/1025150/Helping-Players-Hate-(or-Love))
- Ethan Walker, GDC 2015: weaving static and dynamic story threads [C] — [GDC Vault](https://www.gdcvault.com/play/1021955/Embracing-your-Narrative-Nemesis-Cinematic)

### Inferences
- A skipped task (e.g., "Penal Militar") becomes a named nemesis that levels up, taunts the user, and remembers past defeats. Beating it after losing gives a bigger revenge reward. This reframes failure as story (avoiding the broken-streak collapse described by Silverman & Barasch).
- Cliffhangers (Zeigarnik-style unfinished arcs): end each session with the next fight teased [D: no primary data collected].

### Gaps
- No primary data on cliffhanger retention effects was collected.

## 6. Collection, achievements, prestige, roguelike "one more run"

### Takeaway
These are well established in design practice (Pokémon completion, idle-game prestige, Hades/Slay the Spire meta-progression), but no empirical retention data was collected this session.

### Cited Findings
- No sources fetched [gap]. Known designs [K]: Hades keeps permanent upgrades and story progress after each death, so failing still moves things forward. Idle-game prestige resets progress in exchange for a permanent multiplier. Pokémon uses a visible completion goal ("Gotta catch 'em all").

### Inferences
- Roguelike model for study: each day is a "run". Failure still gives meta-currency and story. Prestige = start a new subject cycle with a permanent bonus.

### Gaps
- Look for GDC talks by Supergiant (Hades) and Mega Crit, and Kongregate's idle-game talks (Anthony Pecorella), for primary data.

## 7. Does gamification create lasting behavior change outside games?

### Takeaway
Effects are positive but small, and they fade. Cognitive learning gains are the most robust. Motivational and behavioral effects are less stable in rigorous studies. For physical activity, the effect drops from g≈0.42 to ≈0.15 (or to non-significant) after the intervention ends. Social interaction and game fiction moderate results.

### Cited Findings
- Sailer & Homner (2020), Educ. Psychol. Rev. 32: 77–112. Effect sizes: cognitive g=.49 [.30,.69] k=19; motivational g=.36 [.18,.54] k=16; behavioral g=.25 [.04,.46] k=9. Only the cognitive effect held up under high rigor. Game fiction was a significant moderator (Q=5.45), and social interaction moderated behavioral outcomes (Q=6.87) [A] — [Open-access PDF](https://d-nb.info/1309619018/34)
- Koivisto & Hamari (2019), IJIM 45: 191–210. Review of 819 studies; results are mostly positive but depend on context and users; 15-item research agenda [A-review] — [Semantic Scholar](https://www.semanticscholar.org/paper/The-rise-of-motivational-information-systems:-A-of-Koivisto-Hamari/4fe996c924516e8fdbb3ab3e212206e676b4a535)
- Hamari, Koivisto & Sarsa (2014), HICSS: early review; effects mostly positive, context-dependent [B] — [Aalto portal](https://research.aalto.fi/en/publications/does-gamification-work-a-literature-review-of-empirical-studies-o/)
- Mazeas et al. (2022), JMIR 24(1): e26779. 16 RCTs, n≈2,407 (secondary count). Physical activity g=0.42 during the intervention, g=0.15 [0.07–0.23] at ~14-week follow-up. But total PA at 12–24 weeks follow-up was g=0.09 (not significant). Effects were larger than other behavioral interventions [A] — [PubMed](https://pubmed.ncbi.nlm.nih.gov/34982715/); [JMIR PDF](https://www.jmir.org/2022/1/e26779/PDF)
- Caution: on GitHub, removing streak counters changed developer behavior, showing that the gamified metric itself drives behavior and can distort it [B] — [arXiv 2006.02371](https://arxiv.org/pdf/2006.02371)

### Inferences
- Expect novelty to fade. The RPG must move users from external reward toward identity and mastery (SDT internalization), and use story plus social interaction, the two moderators with support.
- Measure the real-world outcome (hours studied, mock exam scores), not in-app points, to avoid metric gaming.

### Gaps
- No meta-analysis specifically on gamified habit apps with long (>6 month) follow-up was found.
