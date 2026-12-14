# Game design for ADHD study/productivity games (Vencerpg: labyrinth, study-lit map, deadline villains, Reflexo)

## Q1. Evidence on gamification for ADHD: what works, what backfires

### Takeaway
There is strong evidence that game-based *attention training* works in kids (EndeavorRx). For adult ADHD *study* gamification, the evidence is thin and mostly anecdotal. The best-supported failure modes are punishment systems that hit users on bad days (Habitica), loss-aversion mechanics that lose their pull after a few weeks (Forest, streaks), and expected tangible rewards that undermine intrinsic motivation.

### Cited Findings
- **EndeavorRx STARS-ADHD (Kollins et al., Lancet Digital Health 2020).** 348 children were randomized 1:1 to the game or a digital control (a word game), played about 25 min/day, 5 days/week, for 4 weeks. The primary endpoint, the TOVA attention index, improved significantly. 73% of children vs 50% of controls reported better attention. Secondary and real-life measures were "muddier", and there was no benefit on hyperactivity. FDA De Novo clearance came in June 2020 (ages 8–12, later 8–17). The lead author later became the company's CMO, which is a conflict of interest. — [FDA De Novo](https://www.accessdata.fda.gov/cdrh_docs/reviews/DEN200026.pdf); [Medscape](https://www.medscape.com/viewarticle/969684); [EndeavorRx research](https://www.endeavorrx.com/the-research/)
- **EndeavorRx adult trial (2023).** The company press release reports that adults improved in attention, symptoms and quality of life, with an effect "~7x" larger than the pivotal trial. This is not peer-reviewed at the source. — [BusinessWire](https://www.businesswire.com/news/home/20230503005295/en/Adults-with-ADHD-See-Significant-Improvements-in-Attention-ADHD-Symptoms-and-Quality-of-Life-in-Clinical-Trial-of-Akili%E2%80%99s-EndeavorRx%C2%AE-Video-Game-Based-Therapeutic)
- **Lumsden et al. 2016 review of gamified cognitive tasks.** A gamified task ("Retirement Party") failed to detect the commission errors in adults with ADHD that the CPT-II detected. Gamification can change what a task actually measures or trains. — [JMIR Serious Games](https://games.jmir.org/2016/2/e11/)
- **Meta-analysis of gamified cognitive training.** 49 studies, 9 RCTs in the meta-analysis. 67% targeted at-risk groups, including ADHD. — [JMIR Serious Games 2020](https://games.jmir.org/2020/3/e18644)
- **Frontiers editorial on a gamified attention task.** People with ADHD symptoms and higher reward responsiveness benefited most. — [Frontiers editorial, PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11529324/)
- **Habitica (Int. J. Human-Computer Studies, vol. 127).** All of the 45 field-study users experienced counterproductive effects. The most common was being punished during especially productive periods, because they did not check tasks off in time. How inappropriate users felt the reward system was predicted their motivation change over time. — [ScienceDirect](https://www.sciencedirect.com/science/article/abs/pii/S1071581918305135)
- **Habitica and ADHD, anecdotal.** One slip leads to full abandonment, explained by the "abstinence violation effect" (Marlatt & Gordon). — [Medium](https://medium.com/@wardtylerd/i-tested-10-habit-trackers-in-30-days-8-broke-me-the-same-way-9803ea20b228). A competitor blog (biased source) claims novelty wears off after 2–4 weeks and describes the chain: missed entry → broken streak → shame → quit. — [Soothfy](https://soothfy.com/blog-post/we-tested-habitica-streaks-finch-and-5-other-habit-apps-for-adhd-in-2026-here-are-the-results)
- **Forest.** Leaving the app kills the tree, which stays in your forest permanently. This is loss aversion, and the company claims ADHD users say it "stuck". No peer-reviewed test exists. One review says loss aversion does most of the work in week 1 and single-mechanism tools then fade. — [Forest](http://www.forestapp.cc/llms-full.txt); [Headway review](https://makeheadway.com/blog/forest-app-review/)
- **Gamification misuse (Duolingo).** Users game the points system instead of learning, and this can lead to churn. — [arXiv 2203.16175](https://arxiv.org/pdf/2203.16175)
- **Overjustification (Deci, Koestner & Ryan 1999).** 128 experiments. Expected tangible rewards for doing, completing or performing a task reduce free-choice intrinsic motivation (reported d ≈ −0.24 overall, −0.40 for engagement-contingent rewards). Verbal or informational feedback increases it (≈ +0.33). Unexpected rewards do no harm, and rewards for a boring task do little damage. Cameron & Pierce dispute how large the effect is. These d values come from secondary sources. — [Cognitive evaluation theory (Wikipedia)](https://en.wikipedia.org/wiki/Cognitive_evaluation_theory); [summary](https://atticusli.com/replication-crisis/overjustification-effect/)
- **Streaks (Silverman & Barasch, JCR 2023).** Seeing an intact streak increases repetition, and 3 repetitions already counts as a streak. The drop after a break is worse when people blame themselves and smaller when the streak is "repairable". — [Yu-kai Chou on streak design](https://yukaichou.com/gamification-analysis/streak-design-gamification-motivation-burnout/); [Trophy](https://trophy.so/blog/duolingo-gamification-case-study)
- **Duolingo A/B tests (company data, not peer-reviewed).** Doubling streak freezes gave +0.38% daily active learners. In June 2026 Duolingo added a one-time "Streak Revival": complete 3 lessons to restore your best streak. The "streak anxiety" critique rests on qualitative evidence only. — [Trophy](https://trophy.so/blog/duolingo-gamification-case-study); [Yu-kai Chou](https://yukaichou.com/gamification-study/master-the-art-of-streak-design-for-short-term-engagement-and-long-term-success/); [datafield case study](https://datafield.dev/algorithmic-addiction/part-03/chapter-16/case-study-01.html)

### Inferences
- The reward should *be* the record of studying, informational feedback such as light on the map, rather than a tangible currency that is expected and spendable. Keep surprise rewards unexpected.
- Avoid punishment that fires during busy or bad days, which is exactly what went wrong in Habitica. No dead trees or permanent scars on the map.
- Expect novelty to decay after 2–4 weeks. Plan rotating content and new zones instead of escalating loss pressure.
- Avoid the "game time replaces study time" risk: any interactive game layer must be short (<1–2 min) and only unlocked *after* a study block.

### Gaps
- No peer-reviewed RCT found on gamified *studying* (rather than cognitive training) for adults with ADHD.
- Finch and Focus Friend: no research found, only marketing.
- No study measuring "streak anxiety" directly.

## Q2. Design principles: intrinsic integration, SDT, implementation intentions, task initiation, body doubling, variable rewards

### Takeaway
The best-supported principle is that the learning action should be the core mechanic, not a quiz bolted on. If-then plans have experimental support in ADHD, and body doubling has promising early HCI evidence.

### Cited Findings
- **Habgood & Ainsworth 2011 (Zombie Division).** In the intrinsic version you fight by dividing. In the extrinsic version the same math appears as a quiz between levels. The intrinsic version produced more learning than the extrinsic and control versions. In free choice, children played the intrinsic version about 7x longer (75.7 vs 10.3 min; figures from a secondary source). — [paper PDF](https://shura.shu.ac.uk/3556/1/Habgood_Ainsworth_final.pdf); [Yu-kai Chou](https://yukaichou.com/gamification-examples/top-ten-learning-games-kids/)
- **Failed replication.** A later CogSci paper reports results "not aligned" with Habgood & Ainsworth. — [eScholarship](https://escholarship.org/content/qt8453p0gf/qt8453p0gf_noSplash_cc16d5b037d4cfd009cf437abf837797.pdf?t=sgiu9f)
- **Gawrilow & Gollwitzer 2008.** Adding if-then plans brought ADHD children's Go/No-Go inhibition up to the level of non-ADHD children. Combined with stimulants, the effect was largest. — [Springer](https://link.springer.com/article/10.1007/s10608-007-9150-1)
- **MCII.** Mental contrasting plus implementation intentions improved goal self-regulation in schoolchildren at risk for ADHD (Gawrilow et al. 2013). — [Springer](https://link.springer.com/article/10.1007/s11031-012-9288-3)
- **Body doubling in VR.** In a VR study with 12 adults with ADHD, both human and AI body doubles helped productivity, though the effect depended on comfort with social presence. — [arXiv 2509.12153](https://arxiv.org/abs/2509.12153)
- **Body doubling and EEG.** Unmedicated ADHD participants had the biggest drop in completion time, but n=8 and the result was not significant (p≈0.18). — [ACM](https://dl.acm.org/doi/10.1145/3663547.3759743)
- **r/adhd work-from-home analysis (CHIWORK 2026).** Body doubling was the most cited technique, and 59 of 64 mentions were app-mediated (e.g., Focusmate). — [body doubling overview](https://en.wikipedia.org/wiki/Body_doubling)
- **Survey.** 186 of 220 neurodivergent respondents said they finish tasks more often with someone present (Eagle et al.). Rigorous productivity research is still lacking. — [Wikipedia](https://en.wikipedia.org/wiki/Body_doubling)
- **SDT/CET.** Informational, autonomy-supporting feedback raises intrinsic motivation, while controlling or contingent rewards lower it. — [Cognitive evaluation theory (Wikipedia)](https://en.wikipedia.org/wiki/Cognitive_evaluation_theory)

### Inferences
- **"The game IS the study action."** A tile lights up only through a logged study unit: a Pomodoro, a block of Anki reviews, or a question set. Fighting a villain means answering that subject's questions or completing its blocks. A separate game screen to grind does not count.
- **If-then at start of session.** Before entering a corridor, the user picks a trigger and an action, e.g. "SE terminar o almoço, ENTÃO abro Penal Militar Q1–10" ("IF I finish lunch, THEN I open Penal Militar Q1–10"). Store it and display it as the corridor's inscription.
- **"5-minute torch".** The minimum unit is 5 minutes, which lights 1 tile. Continuing is optional and rewarded with a little more light, never demanded.
- **Body double.** A companion NPC or the Reflexo sits "studying" visibly during timers. An optional real-world body double (a Focusmate link) is also a good fit.
- **Variable rewards, ethically.** Surprise finds (lore fragments, cosmetic items) are fine because they are not contingent. Never use loot boxes, paid streak protection, or infinite scroll.

### Gaps
- No ADHD study tests "just start 5 minutes" directly; it is a clinical heuristic (no source found).
- I did not locate CodeCombat or DragonBox outcome data.

## Q3. Learning games and RPGs that map learning to gameplay well

### Takeaway
The verified evidence is Zombie Division (intrinsic integration) and Duolingo's streak and repair data. I did not verify sources for DragonBox, Pokemanki, Mathbreakers, CodeCombat or Slay-the-Spire-style learning games, so they appear here only as design analogies.

### Cited Findings
- **Intrinsic vs extrinsic quiz.** Zombie Division shows the core-loop mapping matters. — [Habgood & Ainsworth](https://shura.shu.ac.uk/3556/1/Habgood_Ainsworth_final.pdf)
- **Duolingo streaks.** The streak plus repair/freeze approach raises retention modestly, and repairability reduces the motivation collapse after a break. — [Trophy](https://trophy.so/blog/duolingo-gamification-case-study)

### Inferences
- **Anki-style mapping.** Due cards = monsters in a room, a cleared review queue = a room cleared. This mirrors what Pokemanki is reported to do. It is unverified, but low risk.
- **Deck-builder mapping.** Each mastered topic becomes a "card" or ability, and the boss (an exam) needs the deck of subjects. This gives the subject list itself strategic meaning.

### Gaps
- No sources were fetched for DragonBox, CodeCombat, Pokemanki, Mathbreakers, or GDC talks. These need a follow-up search if the report needs them.

## Q4. Fail states, forgiveness, session length, notifications for ADHD

### Takeaway
Design for "never miss twice" rather than perfection. Repairable progress, no decay of earned light, self-compassionate framing, short sessions, and few, user-controlled notifications.

### Cited Findings
- **Broken streaks.** Self-blame worsens the drop after a broken streak, and repairability reduces it. — [Yu-kai Chou](https://yukaichou.com/gamification-analysis/streak-design-gamification-motivation-burnout/)
- **Habitica.** Its punishments during productive-but-untracked periods were the most common harm. — [ScienceDirect](https://www.sciencedirect.com/science/article/abs/pii/S1071581918305135)
- **Abstinence violation effect.** A single slip leads to quitting. — [Medium](https://medium.com/@wardtylerd/i-tested-10-habit-trackers-in-30-days-8-broke-me-the-same-way-9803ea20b228)
- **Celeste's approach.** Celeste's assist mode follows the principle of "show the same kindness to the player that we want to show ourselves". — [Kotaku](https://kotaku.com/celeste-taught-fans-and-its-own-creator-to-take-better-1825305692)
- **Session dose.** EndeavorRx's effective dose was about 25 min/day, 5 days/week. — [Medscape](https://www.medscape.com/viewarticle/969684)

### Inferences (Vencerpg mechanics)
- **Light never goes out.** Lit tiles are permanent, so there is nothing to lose. Missed days only let "fog" (névoa) creep into *unlit* areas, and fog clears instantly with 1 torch (5 min).
- **Deadline villains.** A villain's HP is the subject's workload. As the deadline nears, the villain "advances" one corridor, which is visual pressure with no damage to the player. If the deadline passes, the villain does not win. It becomes a "Rival" with a renegotiated date, and the Reflexo comments kindly.
- **Return bonus.** After an absence, the first session gives a "Retorno" welcome (an extra-bright torch). Never show an "you lost X days" screen.
- **Weekly instead of daily goal.** Use a weekly goal (e.g., 5 of 7 days) with 2 automatic "descanso" (rest) days. Rest days are needed for regular sleep.
- **Sessions.** Default to 25 minutes, minimum 5, with a hard nudge to stop at 90 minutes. The game screen between blocks is capped at about 1 minute.
- **Notifications.** At most 1 per day, at a time the user chooses, with an "if-then" text. No guilt copy ("a coruja está triste" / "the owl is sad").

### Gaps
- No controlled studies on optimal session length for adult ADHD studying were found.

## Q5. Self-compassion and shadow-work narrative (Celeste's Badeline) for the "Reflexo"

### Takeaway
Badeline is the canonical model. The shadow starts as an antagonist voicing self-doubt, and the climax is acceptance and integration, not defeat. Its designers explicitly tied that narrative to forgiving mechanics.

### Cited Findings
- **Who Badeline is.** Badeline ("Part of Me") personifies Madeline's anxiety and depression and comes from Maddy Thorson's own experience. She first tries to stop Madeline, then helps her reach the summit. — [Wikipedia: Madeline](https://en.wikipedia.org/wiki/Madeline_(Celeste)); [Celeste](https://en.wikipedia.org/wiki/Celeste_(video_game))
- **Acceptance.** Thorson: "acceptance was the only way forward". The breathing mechanic came from Thorson's lived anxiety coping, and no clinicians were consulted. — [Vice](https://www.vice.com/en_us/article/pa5937/my-biggest-revelations-of-2018-came-from-an-indie-video-game)
- **Celeste 64.** Madeline tells Badeline she is allowed to be afraid and invites her back. — [Wikipedia](https://en.wikipedia.org/wiki/Celeste_64:_Fragments_of_the_Mountain)
- **Misty Forest VR.** It turned ADHD traits (fluctuating attention, time blindness) into complementary roles that are strengths, which increased self-acceptance among ADHD youth. — [arXiv 2602.20350](https://arxiv.org/html/2602.20350)

### Inferences (Reflexo design)
- **Arc.** The Reflexo voices the user's real procrastination thoughts ("depois eu faço" / "I'll do it later", "você nunca termina nada" / "you never finish anything"). The user enters these thoughts in onboarding as "falas da sombra" ("shadow lines").
- **Confrontation.** The confrontation happens by *doing* a study block, not through dialogue choices. Each block shifts the Reflexo from mocking to neutral to companion.
- **No defeat or kill.** The end of an arc is "integração": the Reflexo becomes the body-double companion who walks with the user and lights tiles.
- **Strengths from ADHD traits.** Turn ADHD traits into abilities, e.g. "Hiperfoco" (a bonus-light run while the user is already flowing). This echoes Misty Forest.
- **Avoid moral shaming.** The Reflexo never says the user is lazy after a lapse. After a lapse it should say something like "Eu também tava cansado. 5 minutos?" ("I was tired too. 5 minutes?").

### Gaps
- No empirical study found on shadow or self-compassion narratives improving real-world task adherence. The evidence is critical and anecdotal (Kotaku, Vice).
