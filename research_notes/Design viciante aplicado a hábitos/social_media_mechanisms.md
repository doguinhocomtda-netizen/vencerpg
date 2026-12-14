# How social media and consumer apps are engineered to be habit-forming (notes for Vencerpg)

Evidence strength: **A** = meta-analysis or replicated experiments · **B** = solid single studies or field experiments · **C** = theory, book or practitioner model with little direct testing. I checked these links in this session (Dec 2026): Sherman 2016, Lally 2010, Kivetz 2006 and Mathur 2019. The rest are standard DOIs and URLs cited from memory and still need checking.

## 1. Reinforcement core: variable rewards, RPE/dopamine, wanting vs liking

### Takeaway
Behaviour becomes compulsive when rewards are **unpredictable** (variable ratio). Dopamine signals the **surprise** in a reward (prediction error), not the pleasure. It drives "wanting" (incentive salience), which can come apart from "liking". For Vencerpg: put variability in the **bonus**, never in the basic reward for doing the task.

### Cited Findings
- Variable-ratio schedules produce high, steady response rates and the most resistance to extinction (A, a classic, widely replicated finding). Sources: Ferster & Skinner 1957, *Schedules of Reinforcement*; Skinner 1953, *Science and Human Behavior* — [overview](https://en.wikipedia.org/wiki/Reinforcement#Intermittent_reinforcement_schedules)
- Midbrain dopamine neurons fire to unexpected rewards. Once a reward is predicted, they fire to the cue instead, and they dip when an expected reward does not arrive. This is the reward prediction error (A, replicated in primates and in human fMRI). Source: Schultz, Dayan & Montague 1997, *Science* 275:1593 — [doi:10.1126/science.275.5306.1593](https://doi.org/10.1126/science.275.5306.1593)
- Dopamine response is highest when reward probability is 0.5, i.e. at maximum uncertainty (B, single-neuron study). Source: Fiorillo, Tobler & Schultz 2003, *Science* 299:1898 — [doi:10.1126/science.1077349](https://doi.org/10.1126/science.1077349)
- Incentive salience: dopamine mediates "wanting" (craving, the pull of a cue) rather than "liking" (hedonic pleasure, which is opioid-mediated). In addiction, wanting becomes sensitized while liking does not grow (A in animals; human evidence is indirect). Sources: Robinson & Berridge 1993, *Brain Res Rev* 18:247 — [doi:10.1016/0165-0173(93)90013-P](https://doi.org/10.1016/0165-0173(93)90013-P); Berridge & Robinson 2016, *Am Psychol* 71:670 — [doi:10.1037/amp0000059](https://doi.org/10.1037/amp0000059)
- Lembke, *Dopamine Nation* (2021): a pleasure/pain "seesaw" (opponent process), plus a 30-day "dopamine fast" to reset (C: a clinical book, not new evidence). Source: [Dutton](https://www.penguinrandomhouse.com/books/612258/dopamine-nation-by-anna-lembke-md/)

### Inferences
- For ADHD, a reward-deficit/delay-aversion account fits: dopamine signalling to delayed rewards may be weaker, so **immediate and frequent** feedback matters more (Sonuga-Barke's dual pathway, Tripp & Wickens' dopamine transfer deficit; not verified here).
- Safe use of variable reward: a fixed XP per task, plus a chance of loot, crits or rare drops. The task itself is never gambled. Avoid paid loot boxes completely (they are linked to problem gambling; Zendle & Cairns 2018, *PLoS ONE*, [doi:10.1371/journal.pone.0206767](https://doi.org/10.1371/journal.pone.0206767)).
- "Wanting without liking" is the trap: if the reward is pleasant but the task becomes hollow, the cue is driving the behaviour. Include periodic "liking checks", i.e. reflection on whether the task is actually enjoyed or valued.

### Gaps
- There is no direct evidence that dopamine RPE explains habitual phone use in humans. It is an extrapolation from animal and lab work.

## 2. Practitioner models: Hook (Eyal), Fogg B=MAP, Tiny Habits, persuasive technology

### Takeaway
These are useful design checklists, but they are **level C**: little controlled testing of the models as wholes. Their parts (prompts, ability/friction, implementation intentions) do have support.

### Cited Findings
- Hook Model: Trigger (external → internal) → Action → Variable Reward (tribe/hunt/self) → Investment (stored value raises the chance of the next loop) (C). Source: Eyal 2014, *Hooked* — [nirandfar.com](https://www.nirandfar.com/hooked/). Eyal's 2019 *Indistractable* is the "antidote".
- Fogg Behavior Model: B = M·A·P. A behaviour happens when Motivation, Ability and a Prompt converge, and anything above the "action line" fires (C). Sources: Fogg 2009, *Persuasive '09* — [doi:10.1145/1541948.1541999](https://doi.org/10.1145/1541948.1541999); [behaviormodel.org](https://behaviormodel.org)
- Tiny Habits: anchor a tiny behaviour to an existing routine ("After I X, I will Y") and celebrate immediately (C for the book; see the next item for its testable core). Source: Fogg 2019, *Tiny Habits*
- Implementation intentions ("if-then" plans) have a medium-to-large effect on goal attainment, d≈0.65 across 94 studies (A). Source: Gollwitzer & Sheeran 2006, *Adv Exp Soc Psychol* 38:69 — [doi:10.1016/S0065-2601(06)38002-1](https://doi.org/10.1016/S0065-2601(06)38002-1)
- Persuasive technology ("captology") lists 7 tools: reduction, tunneling, tailoring, suggestion, self-monitoring, surveillance, conditioning (C). Source: Fogg 2003, *Persuasive Technology*

### Inferences
- In Vencerpg, design every quest with a prompt (a time or anchor cue), minimal ability (a 2-minute version) and immediate celebration (a sound/XP animation).
- "Investment" maps well to character progression: equipment, a skill tree and journal entries the user built. Stored value raises return rates.

### Gaps
- I found no RCT of the Hook Model as a whole.

## 3. Habit formation science

### Takeaway
Habits are **context→response associations** learned by repetition in a stable context. They take about 2 months (with wide variance), and missing a single day does not reset them. Intention matters less once a behaviour is habitual.

### Cited Findings
- 96 volunteers each tracked one daily behaviour for 12 weeks. Median time to 95% of the automaticity plateau was **66 days**, range 18–254. That figure comes from only the 39 participants whose data fitted the model well, and days beyond 84 are extrapolated. **Missing one opportunity did not materially affect habit formation** (B). Source: Lally et al. 2010, *Eur J Soc Psychol* 40:998 — [doi:10.1002/ejsp.674](https://doi.org/10.1002/ejsp.674) / [PDF](https://transformationweightcontrol.com/wp-content/uploads/2024/12/Lally-2010-How-Habits-are-Formed.pdf)
- A later pooled review (20 studies, about 2,601 participants) reported medians of about 59–66 days, with a range of 4–335 (B; seen only in a secondary summary, not verified). Source: Singh et al. 2024, cited in [summary](https://howtostopprocrastinating.org/research/lally-2010-habit-formation/)
- Habits are cued by context (place, time, preceding action, people). About 43% of daily actions are repeated in the same context (B, diary studies). Sources: Wood & Neal 2007, *Psychol Rev* 114:843 — [doi:10.1037/0033-295X.114.4.843](https://doi.org/10.1037/0033-295X.114.4.843); Wood, Quinn & Kashy 2002, *JPSP* 83:1281; Wood & Rünger 2016, *Annu Rev Psychol* 67:289 — [doi:10.1146/annurev-psych-122414-033417](https://doi.org/10.1146/annurev-psych-122414-033417)
- When contexts change (e.g. moving house), old habits break and new ones can form: the "habit discontinuity hypothesis" (B). Source: Verplanken & Roy 2016, *J Environ Psychol*.

### Inferences
- Streaks should **tolerate misses** (a "freeze" item, or a 2-of-3-day rule), because the evidence says one miss doesn't break the habit. Hard resets punish without benefit.
- Tie each quest to a fixed context (after lunch → 25-min study; after coffee → 10 Anki cards). XP for "same time, same place" could reward consistency of context.
- Expect about 2 months; show a "habit automaticity" meter that fills over about 60 days.

### Gaps
- Most data is on simple health behaviours. It is unclear how complex tasks like studying become automatic.

## 4. Specific engagement mechanisms

### Takeaway
Most of these come from behavioural economics and marketing experiments (B), or are described in design and ethics work (C). Few have been tested *in apps* with independent data, so platform-specific claims (e.g. "infinite scroll raises time by X%") are mostly anecdotal.

### Cited Findings
- **Endowed progress effect:** a car-wash card with 10 stamps and 2 pre-filled gave a 34% completion rate, versus 19% for a blank 8-stamp card, with the same effort required (B). Source: Nunes & Drèze 2006, *J Consumer Research* 32:504 — [doi:10.1086/500480](https://doi.org/10.1086/500480)
- **Goal-gradient effect:** effort accelerates as the reward approaches, measured on cafe reward cards (field data). Illusionary progress (a 12-stamp card with 2 bonus stamps) sped up completion. Acceleration predicted retention, and the purchase rate "resets" after the reward (B). Source: Kivetz, Urminsky & Zheng 2006, *JMR* 43:39 — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2733214)
- **Loss aversion:** losses weigh about 2× as much as equivalent gains (A, but the size is debated; Gal & Rucker 2018 critique). Source: Kahneman & Tversky 1979, *Econometrica* 47:263 — [doi:10.2307/1914185](https://doi.org/10.2307/1914185). Streaks (e.g. Snapchat Snapstreaks) exploit loss aversion: users report anxiety about losing streaks (C/B, qualitative).
- **Streaks/progress tracking:** a meta-analysis of 138 studies found that monitoring goal progress increases goal attainment (d≈0.40), and more so when progress is recorded and made public (A). Source: Harkin et al. 2016, *Psychol Bull* 142:198 — [doi:10.1037/bul0000025](https://doi.org/10.1037/bul0000025)
- **Zeigarnik effect:** the claim that unfinished tasks are remembered better **failed to replicate reliably** (a 2025 meta-analysis found no general memory advantage). There is a weak tendency to *resume* interrupted tasks (the Ovsiankina effect) (C/contested). Source: Ghibellini & Meier 2025, *Humanities & Social Sciences Communications* — [doi:10.1057/s41599-025-05000-w](https://doi.org/10.1057/s41599-025-05000-w) (unverified DOI)
- **Sunk cost:** prior investment increases continued commitment (B). Source: Arkes & Blumer 1985, *OBHDP* 35:124 — [doi:10.1016/0749-5978(85)90049-4](https://doi.org/10.1016/0749-5978(85)90049-4)
- **Reciprocity, scarcity, social proof:** Cialdini, *Influence* (1984/2021) (C/B: a mixture of experiments). Scarcity raises how valuable something seems (Worchel, Lee & Adewole 1975, cookie-jar study, B).
- **Infinite scroll / autoplay:** these remove "stopping cues". In the "bottomless bowl", people eating from self-refilling soup bowls ate 73% more without feeling fuller (B; note Wansink's lab had retractions — this paper was not retracted but treat it with caution). Source: Wansink, Painter & North 2005, *Obesity Research* 13:93 — [doi:10.1038/oby.2005.12](https://doi.org/10.1038/oby.2005.12). Aza Raskin, who designed infinite scroll, has publicly regretted it (C, interview).
- **Pull-to-refresh** is described as slot-machine-like by Tristan Harris (C, essay "How Technology Hijacks People's Minds", 2016 — [Medium](https://medium.com/thrive-global/how-technology-hijacks-peoples-minds-from-a-magician-and-google-s-design-ethicist-56d62ef5edf3)).
- **Notifications:** batching notifications 3×/day improved wellbeing compared with receiving them as they arrive (B, field RCT). Source: Fitz et al. 2019, *Computers in Human Behavior* 101:84 — [doi:10.1016/j.chb.2019.07.016](https://doi.org/10.1016/j.chb.2019.07.016)
- **FOMO:** Przybylski et al. 2013 developed a FoMO scale, and FoMO is linked to more social media engagement and lower need satisfaction (B, correlational). Source: *Computers in Human Behavior* 29:1841 — [doi:10.1016/j.chb.2013.02.014](https://doi.org/10.1016/j.chb.2013.02.014)

### Inferences (repurposing for Vencerpg)
- Endowed progress: start each new "quest chain" with 1–2 steps already filled (e.g. "you already opened the book: 2/10").
- Goal gradient: show "3 cards to level up" near the end, and break long goals into short chains so the gradient restarts often.
- Loss aversion: use it gently. Offer protectable streaks (a shield item) instead of punishing losses, to avoid anxiety (the user has an anxiety disorder).
- Scarcity: a daily "boss" or limited-time event bound to the real schedule (e.g. "Revisão Relâmpago" available only 13:30–14:00).
- Instead of infinite scroll, use **finite sessions with a clear end screen** (a stopping cue). Autoplay could become "next quest auto-queued" for chores only.
- Notifications: a few at fixed times tied to routine anchors, not random pings.

### Gaps
- I found no rigorous peer-reviewed effect sizes for infinite scroll, pull-to-refresh or Snapchat streaks specifically. Claims are mostly from insiders and journalists.

## 5. Neuroscience of likes; smartphone addiction; key books

### Takeaway
Social validation activates reward circuitry (strongest evidence in adolescents). "Smartphone addiction" is a contested construct (not in DSM-5), and effects on wellbeing are small on average.

### Cited Findings
- Sherman et al. 2016: in an fMRI simulation of Instagram (n=32 teens), photos with many likes drew greater nucleus accumbens activity, especially for the teen's **own** photos. Teens were more likely to "like" popular photos, including risky ones, and cognitive-control areas were less active when viewing risky photos (B, small n). Source: *Psychol Sci* 27:1027 — [doi:10.1177/0956797616645673](https://journals.sagepub.com/doi/abs/10.1177/0956797616645673)
- Social media use follows reward-learning dynamics: in an analysis of more than 1 million Instagram posts, people timed their posts according to the reward rate (likes), as predicted by computational reinforcement-learning models (B). Source: Lindström et al. 2021, *Nature Communications* 12:1311 — [doi:10.1038/s41467-020-20776-6](https://doi.org/10.1038/s41467-020-20776-6)
- Montag et al.: smartphone/internet use disorder research. "Addictive" app design features (endless scroll, likes, variable rewards) are linked to the data business model (C/B). Sources: Montag et al. 2019, "Addictive features of social media/messenger platforms and freemium games against the background of psychological and economic theories", *IJERPH* 16:2612 — [doi:10.3390/ijerph16142612](https://doi.org/10.3390/ijerph16142612); Montag & Walla 2016.
- Effects on wellbeing are small: digital technology use explains ≤0.4% of variance in adolescent wellbeing (A/B, specification curve analysis). Source: Orben & Przybylski 2019, *Nat Hum Behav* 3:173 — [doi:10.1038/s41562-018-0506-1](https://doi.org/10.1038/s41562-018-0506-1). This conflicts with Haidt's position (*The Anxious Generation*, 2024), and the debate is ongoing.
- Billieux et al. 2015: warn against "overpathologizing" everyday behaviours as addiction (C, a commentary). Source: *J Behav Addict* 4:119 — [doi:10.1556/2006.4.2015.009](https://doi.org/10.1556/2006.4.2015.009)
- Books (C):
  - Alter 2017, *Irresistible*: six ingredients of behavioural addiction: goals, feedback, progress, escalation, cliffhangers, social interaction.
  - Schüll 2012, *Addiction by Design* (Princeton UP): ethnography of slot machines. The "machine zone" is continuity of play, not winning. Design features: losses disguised as wins, near-misses, frictionless continuation — [PUP](https://press.princeton.edu/books/paperback/9780691160887/addiction-by-design)
  - Lembke 2021, *Dopamine Nation* (see §1).

### Inferences
- Alter's six ingredients are essentially an RPG design brief. Use all six, aimed at real study and exercise.
- "Machine zone" (flow without stopping cues) is harmful in slots, but a **bounded** version (Pomodoro + flow) is desirable for study. The key difference is the built-in stopping point.
- Social validation: if the user is a single player, simulate it with NPC praise, or a share-with-a-friend weekly report (accountability partner).

### Gaps
- There are almost no fMRI studies on adults with ADHD and likes or app rewards.

## 6. Ethics, dark patterns, humane/positive design alternatives

### Takeaway
"Dark patterns" are design choices that subvert user autonomy. The ethical line is **transparency + user-chosen goals + easy exit**. Self-Determination Theory, applied through the "METUX" model and gamification research, gives the positive alternative.

### Cited Findings
- A taxonomy of dark patterns (Brignull 2010, [deceptive.design](https://www.deceptive.design)). Gray et al. 2018, CHI: nagging, obstruction, sneaking, interface interference, forced action — [doi:10.1145/3173574.3174108](https://doi.org/10.1145/3173574.3174108) (C/B)
- Mathur et al. 2019 crawled about 11K shopping sites and found 1,818 dark-pattern instances on about 11% of them, including false urgency/scarcity and social proof enabled by 22 third-party providers (B). Source: *PACM HCI* CSCW — [arXiv 1907.07032](https://arxiv.org/abs/1907.07032)
- Ethical persuasion: Berdichevsky & Neuenschwander 1999, "Toward an ethics of persuasive technology" (*CACM* 42:51): the designer must not persuade toward outcomes they would not consent to themselves (C).
- Self-Determination Theory: autonomy, competence and relatedness. Rewards that feel controlling can undermine intrinsic motivation; a meta-analysis found tangible expected rewards reduced free-choice intrinsic motivation, d≈−0.34 (A, still debated by Cameron & Pierce). Source: Deci, Koestner & Ryan 1999, *Psychol Bull* 125:627 — [doi:10.1037/0033-2909.125.6.627](https://doi.org/10.1037/0033-2909.125.6.627)
- METUX model: design for wellbeing via SDT needs (C/B). Source: Peters, Calvo & Ryan 2018, *Front Psychol* 9:797 — [doi:10.3389/fpsyg.2018.00797](https://doi.org/10.3389/fpsyg.2018.00797)
- Gamification meta-analysis: small-to-medium positive effects on learning — cognitive g≈0.49, motivational g≈0.36, behavioural g≈0.25 (A). Source: Sailer & Homner 2020, *Educ Psychol Rev* 32:77 — [doi:10.1007/s10648-019-09498-w](https://doi.org/10.1007/s10648-019-09498-w)
- Center for Humane Technology (Harris, Raskin): "Time Well Spent" principles (C) — [humanetech.com](https://www.humanetech.com)

### Inferences — ethical checklist for Vencerpg
1. The user picks the targets (autonomy). Mechanics serve the user's own goals, which keeps it "self-persuasion", the ethical use of persuasion.
2. Rewards should be **informational** (competence feedback: "you remembered 40 numbers, +5 from last week") rather than controlling.
3. Every session has an end screen and a daily cap, and there is a rest day with no penalty.
4. Variable rewards apply only to bonuses, never to essential feedback. No real money.
5. Streak protections, since anxiety and epilepsy require regular sleep: never reward late-night grinding, and give a sleep quest XP bonus.
6. Every month, review whether the app is helping (the "liking check").

### Gaps
- I found no study of gamified habit apps specifically for adults with ADHD. Evidence for ADHD gamification is mainly on children (e.g. EndeavorRx/AKL-T01, Kollins et al. 2020, *Lancet Digital Health*, for attention; not verified this session).
