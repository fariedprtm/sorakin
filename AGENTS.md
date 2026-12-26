# SorakIN. Workspace Operating Rules

## 1. Mandatory Relentless Content Reiteration Gate (ZERO First-Draft Slop)
- **Never treat a first, second, or even "good" draft as final.** Reiteration is the core engine of quality.
- Before outputting, scheduling, or publishing **any** SorakIN. marketing content (Facebook posts, Teacher Group posts, Threads, Instagram captions, Reels/video scripts, ad hooks, landing copy, or outreach messages), you **MUST** activate the workspace skill `.agents/skills/content-reiterator/SKILL.md` and run at least **5 escalating adversarial critique-and-reiteration rounds** (even when Round 2 or Round 3 already looks "good") via `.agents/skills/content-reiterator/scripts/reiterate_content.py` (`run_workflow`) or the `content-reiterator` subagent.
- **Instant Auto-Fail AI-Slop Clichés (Score = 0/10 if present in any final draft):**
  - *"Izin berbagi..."*, *"Izin sharing..."*, *"alat bantu sederhana/kecil"*, *"Semoga bermanfaat..."*, *"barangkali besok terpakai"*, *"Di SorakIN. kami menyediakan..."*, *"berbasis browser tanpa install aplikasi"* as an opening hook, or stiff corporate/press-release tone.
- **Video Standard:** Never ship slow static screenshot slideshows (3–4 seconds per frozen image) as final hero Reels. Hero social videos must feel alive: 0–1.5s pattern interrupt, tight 1.2–2.0s kinetic pacing, real live screen motion/interactions, spoken-rhythm captions, and zero AI-content metadata.

## 2. Mandatory Daily Cultural & Internet Momentum Radar (Ride the Wave Every Day)
- **Never publish context-blind evergreen content when the internet is riding a live wave.** Before drafting Round 1 of ANY social post, video script, visual design, or audio bed, you **MUST** read today's exact calendar date, Indonesian school calendar, holidays/festivals, weather/seasonal mood, and active social media trends (TikTok FYP, Threads, IG, FB).
- **Ride the Wave Across All 4 Creative Layers:**
  1. **Hook & Angle:** Anchor the teacher's visceral tension inside what everyone is actually feeling *today* (e.g., Natal & Libur Nataru 25–31 Des, Malam Tahun Baru, Countdown Masuk Sekolah Semester Genap Januari, musim hujan, Ramadan/Idul Fitri, UTS/UAS, Hari Guru, viral POV/meme formats).
  2. **Audio & Sonic Identity:** Match the sonic mood of the cultural moment (e.g., sleigh bells, festive chimes, warm holiday groove during Natal/Nataru; upbeat countdown/celebration pulse for New Year; school-bell interrupt for Back-to-School). Never reuse a sterile generic loop during a cultural peak.
  3. **Visual Art Direction & Nuance:** Infuse tasteful, cohesive seasonal styling (e.g., crimson–pine–gold holiday palette, soft snowfall bokeh, warm festive lights, gift-reveal accents during Xmas/Nataru) while keeping SorakIN.'s live UI sharp and high-contrast.
  4. **Universal Indonesian Teacher Inclusivity:** Celebrate seasonal waves warmly while tying them to universal Indonesian teacher realities so every teacher across Indonesia relates, saves, and forwards to Grup WA Sekolah.

## 3. Writing & Brand Standards
- **Normal Indonesian Capitalization:** Every sentence starts with a capital letter (auto-capitalize default) unless explicitly overridden.
- **Organic Reach Hygiene:** Zero URLs inside main Facebook/Group/Threads post captions — always place UTM-tracked links cleanly in **Komentar Pertama / Reply #1 / Link in Bio**.
- **Anti-Ligature Rule:** Any rendered visual or video containing `sorakin-2xu.pages.dev` must disable OpenType ligatures (`font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0, "dlig" 0`) so `2xu` never renders as `2×u`.

## 4. Privacy, Spend & Recording Boundaries
- **Personal Accounts Strictly Off-Limits:** Never touch, edit, post, like, or follow from personal Instagram `@fariedpratama_` or personal Facebook `Arya Putra`. Act strictly as official brand assets (`Sorakin.`, `@sorakin.id`, Business Portfolio `2556310001317131`).
- **Zero Unauthorized Spend:** Never publish paid Meta Ads or enter payment details without explicit user budget confirmation.
- **Browser Recordings:** Automatically delete `recording*.mp4` / `recording*.webm` after browser sessions unless the user explicitly asks to keep them.
