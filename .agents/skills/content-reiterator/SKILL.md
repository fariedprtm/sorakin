---
name: content-reiterator
description: >-
  Relentless multi-round adversarial content & video-script reiteration engine
  for SorakIN. Activate whenever creating, rewriting, upgrading, or reviewing
  social media posts, teacher group seeding copy, Threads, Reels/TikTok video
  scripts, ad hooks, or landing copy — forces at least 5 escalating critique,
  divergent-angle, compression, and blind champion-vs-challenger rounds even
  when a draft already seems good.
---

# Relentless Content Reiterator (`content-reiterator`)

Reiteration is the mechanism of quality. Good drafts are the enemy of great
content: stopping at "good enough" produces polite, forgettable AI slop that
Indonesian teachers scroll past in 0.4 seconds.

## When to Use

Activate this skill for **every** marketing or creative deliverable:
- Facebook Page & Teacher Group posts
- Threads & Instagram captions
- Short-form Reels / TikTok / Shorts video scripts & shot-by-shot pacing plans
- Meta Ads hooks, primary text, and retargeting angles
- Landing page headlines and viral WhatsApp share copy

## Core Operating Law

0. **Mandatory Step 0 — Daily Cultural & Internet Momentum Radar (BEFORE Round 1):**
   Never draft in a vacuum. Always inspect today's live date, Indonesian school calendar, holidays/festivals (Natal & Libur Nataru, Tahun Baru, Hari Pertama Semester Genap, Ramadan/Lebaran, UTS/UAS, Hari Guru), and live TikTok/Threads/FB culture first. Deliberately ride today's wave across **Hook/Context**, **Audio/Music mood** (e.g., Xmas sleigh-bell holiday groove during Natal/Nataru), **Visual Art Style & Nuance** (e.g., festive crimson–pine–gold, soft snow bokeh, gift-tag framing), and **Universal Indonesian Teacher Relevance**. Any draft that ignores an active major holiday or cultural wave gets penalized by the Retention Director & Bernays Copy Chief!

1. **Hard Minimum: 5 Full Reiteration Rounds (`MIN_ROUNDS = 5`, `MAX_ROUNDS = 8`).**
   Even if Round 2 or Round 3 looks solid, **do not stop**. Each round enforces
   a *different* radical transformation — never superficial synonym swaps:
   - **Round 1 — Scorched-Earth Anti-AI Demolition:** Strip every corporate/AI
     cliché and rebuild from a visceral, hyper-specific Indonesian classroom
     moment (sensory detail, exact hour, exact friction).
   - **Round 2 — Divergent Angle Tournament (2 Challengers + Blind Judge):**
     Generate 2 structurally different psychological angles (e.g., *Confessional
     Ruang Guru* vs *Uncomfortable Classroom Truth* vs *Before/After Relief*),
     then pick the winner via a blind A/B judge.
   - **Round 3 — Ruthless Compression & Spoken Rhythm Surgery:** Cut 25–35% of
     the words while doubling tension, concrete imagery, and oral cadence so it
     reads like a real Indonesian teacher talking over iced tea at istirahat.
   - **Round 4 — Bernays Viral Gravity & Objection Inoculation:** Engineer the
     peer-share trigger (*why a teacher screenshots or forwards this to Grup WA
     Sekolah without feeling like they're sharing an ad*) and sharpen the First
     Comment / CTA bridge.
   - **Round 5+ — Blind Champion-vs-Challenger Final Boss Loop:** Spawn a
     Challenger tasked specifically to beat the current Champion on the lowest
     critic dimension, judged blind in randomized order. Loop automatically up
     to Round 8 if ANY critic scores below `9.0/10`.

2. **3 Independent Brutal Critics Every Round (Anti-Inflation Rubric):**
   - **Guru Asli Critic:** 34-year-old Indonesian public school teacher at 13:15
     WIB; instantly flags anything stiff, preachy, or promo-smelling.
   - **Bernays Copy Chief:** Behavioral strategist & direct-response editor;
     auto-fails banned clichés and weak hooks.
   - **Retention Director:** Short-form attention & pacing surgeon; kills dead
     openings, filler transitions, and static visuals.

3. **Instant Auto-Fail Kill List (`0/10` if detected):**
   - `"Izin berbagi"`, `"Izin sharing"`, `"alat bantu sederhana"`, `"alat bantu kecil"`,
     `"Semoga bermanfaat"`, `"barangkali besok terpakai"`, `"Di SorakIN. kami"`,
     `"berbasis browser tanpa install"` as the hook, or any URL inside the main
     post body.

## How to Run

### Option A (Always Available — Native Multi-Agent Adversarial Loop + Node Linter)
1. Validate every round deterministically with the bundled Node.js linter (zero Python required):
   ```powershell
   node .agents/skills/content-reiterator/scripts/lint_copy.mjs <draft.json>
   ```
   Any non-zero exit (banned AI cliché, URL leak in `main_copy`, or lowercase sentence start) is an **automatic `0/10` rejection**.
2. Run a **2-agent adversarial ping-pong (`reiterator` ↔ `brutal-critic`)** via `/swarm` (or `content-reiterator` subagent) enforcing **at least 5 mandatory rounds (`R1 → R2 → R3 → R4 → R5+`)**:
   - Rounds 1–4: `brutal-critic` **MUST REJECT** even if a draft scores `8.5+`, returning exact line kills + the next round's radical escalation mandate.
   - Round 5+: Only approve when `lint_copy.mjs` exits `0`, ALL 3 critic personas score `>= 9.0/10`, AND the Challenger beats the previous Champion in a blind side-by-side comparison.

### Option B (When Python 3.8+ Is Installed): Code-Enforced `run_workflow` Engine
Execute [reiterate_content.py](./scripts/reiterate_content.py) using `run_workflow`:

```json
{
  "ScriptPath": "c:\\Users\\User\\.gemini\\antigravity\\scratch\\sorakin\\.agents\\skills\\content-reiterator\\scripts\\reiterate_content.py",
  "Description": "Run 5+ round relentless content reiteration loop",
  "Args": {
    "content_type": "facebook_group_post",
    "platform": "Facebook Group (KOMUNITAS GURU TK/SD - 422K members)",
    "goal": "High-comment, high-share peer post driving organic clicks to SorakIN. via First Comment UTM",
    "utm_url": "https://sorakin-2xu.pages.dev/?utm_source=facebook_group&utm_medium=organic&utm_campaign=komunitas_guru_tksd",
    "seed_draft": "<existing draft or raw brief>",
    "min_rounds": 5,
    "max_rounds": 7,
    "target_score": 9.0,
    "output_path": "<absolute path to markdown evolution log>"
  }
}
```

### Option B: Direct Subagent Invocation
If Python `run_workflow` is unavailable, invoke the `content-reiterator` subagent
explicitly enforcing all 5 rounds, showing every round's score table, ruthless
critiques, discarded lines, and final blind Champion-vs-Challenger verdict.
