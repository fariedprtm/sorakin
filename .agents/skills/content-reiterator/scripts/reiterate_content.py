"""
SorakIN. Relentless Content Reiterator Workflow (Code-Enforced Iterative Engine)
Never stops at 'good enough' — forces >= min_rounds (default 5) of escalating
adversarial 3-critic teardowns, divergent angle tournaments, compression surgery,
and blind champion-vs-challenger battles until quality clears target_score.
"""
import json
import os
import random
import re

BANNED_CLICHES = [
    "izin berbagi",
    "izin sharing",
    "alat bantu sederhana",
    "alat bantu kecil",
    "semoga bermanfaat",
    "barangkali besok",
    "barangkali terpakai",
    "di sorakin. kami",
    "kami merapikan alat",
    "meringankan persiapan",
    "semuanya langsung jalan di browser",
]

CRITIC_SCHEMA = {
    "type": "object",
    "properties": {
        "score": {"type": "number"},
        "fatal_flaws": {"type": "array", "items": {"type": "string"}},
        "cliches_or_ai_smell": {"type": "array", "items": {"type": "string"}},
        "exact_lines_to_kill": {"type": "array", "items": {"type": "string"}},
        "strongest_line": {"type": "string"},
        "concrete_upgrade_directive": {"type": "string"},
    },
    "required": [
        "score",
        "fatal_flaws",
        "cliches_or_ai_smell",
        "exact_lines_to_kill",
        "strongest_line",
        "concrete_upgrade_directive",
    ],
}

DRAFT_SCHEMA = {
    "type": "object",
    "properties": {
        "angle_name": {"type": "string"},
        "main_copy": {"type": "string"},
        "first_comment": {"type": "string"},
        "video_beat_sheet": {"type": "string"},
        "what_changed_and_why": {"type": "string"},
    },
    "required": [
        "angle_name",
        "main_copy",
        "first_comment",
        "video_beat_sheet",
        "what_changed_and_why",
    ],
}

JUDGE_SCHEMA = {
    "type": "object",
    "properties": {
        "winner": {"type": "string", "enum": ["A", "B"]},
        "margin": {"type": "string", "enum": ["narrow", "clear", "decisive"]},
        "why_winner_beats_loser": {"type": "string"},
        "what_to_steal_from_loser": {"type": "string"},
    },
    "required": ["winner", "margin", "why_winner_beats_loser", "what_to_steal_from_loser"],
}

CRITIC_PERSONAS = [
    (
        "Guru Asli Critic",
        "Kamu adalah Guru SD/SMP negeri usia 34 tahun di Indonesia yang sedang capek di jam 13.15 WIB sambil scroll HP di ruang guru. "
        "Kamu MUAK dengan postingan bau promosi, bau ChatGPT/AI, basa-basi kaku ('Izin berbagi', 'Semoga bermanfaat'), atau narasi palsu. "
        "Kamu hanya berhenti scroll kalau kalimat pertama terasa 'anjir ini beneran kejadian di kelas gue'. "
        "Skor ketat: teks biasa = 5.5, cukup bagus = 7.2, benar-benar bikin kamu save/komentar/kirim ke grup WA sekolah = 9.0+.",
    ),
    (
        "Bernays Copy Chief",
        "Kamu adalah Edward Bernays + Direct-Response Copy Chief kelas dunia untuk pasar Indonesia. "
        "Tugasmu membongkar kelemahan psikologis: apakah hook menciptakan tegangan emosional nyata? Apakah terlalu cepat jualan? "
        "Apakah ada trigger identitas & social-sharing (tanpa terasa menyuruh orang promosi)? "
        "Hukum keras skor <= 5.0 jika masih ada bahasa korporat, klaim generik tanpa detail konkret, atau URL bocor di badan post utama.",
    ),
    (
        "Viral Retention Director",
        "Kamu adalah editor retensi Reels/TikTok/Threads yang terobsesi dengan 1.5 detik pertama dan zero dead air. "
        "Audit ritme kalimat, kepadatan visual, panjang paragraf (anti tembok teks!), ketajaman ending, dan apakah beat video benar-benar kinetik (BUKAN slideshow statis 4 detik/slide!). "
        "Kalau ada 1 kalimat basa-basi atau 1 beat video membosankan, potong skornya dengan kejam.",
    ),
]

ROUND_MANDATES = {
    1: (
        "ROUND 1 — SCORCHED-EARTH ANTI-AI DEMOLITION: "
        "Hancurkan total nada kaku/brosur dari draft awal. DILARANG memakai 'Izin berbagi', 'Semoga bermanfaat', 'alat bantu sederhana', atau pembukaan produk. "
        "Mulai langsung dari satu momen kelas Indonesia yang sangat spesifik, agak perih/lucu, dan terasa 100% manusia asli. "
        "Untuk video_beat_sheet, buang konsep slideshow statis — rancang adegan gerak cepat 1.0–1.8 detik per beat dengan aksi live di layar."
    ),
    2: (
        "ROUND 2 — DIVERGENT ANGLE TOURNAMENT: "
        "Jangan sekadar memoles Round 1! Bangun sudut pandang psikologis baru yang lebih berani dan jauh lebih tajam, lalu biarkan Blind Judge memilih tulang punggung terbaik."
    ),
    3: (
        "ROUND 3 — RUTHLESS COMPRESSION & SPOKEN RHYTHM SURGERY: "
        "Pangkas 25–35% kata yang tidak bekerja keras sambil MENGGANDAKAN pukulan visual & emosi. "
        "Ubah semua kalimat panjang menjadi ritme obrolan guru Indonesia yang hidup, tajam, dan enak dibaca di layar HP dalam 12 detik. "
        "Pastikan setiap paragraf pendek (1–2 kalimat) dan memancing klik 'See more' / komentar organik."
    ),
    4: (
        "ROUND 4 — BERNAYS SHARE-GRAVITY & CONVERSION BRIDGE: "
        "Suntikkan pemicu psikologis yang membuat guru secara naluriah ingin mengirim ini ke Grup WA Ruang Guru atau membalas dengan cerita kelas mereka sendiri — TANPA nada memaksa. "
        "Poles First Comment agar transisi ke tautan UTM terasa seperti pertolongan tulus (termasuk transparan gratis tanpa daftar & info Pro/WhatsApp tanpa hard-sell)."
    ),
    5: (
        "ROUND 5+ — FINAL BOSS CHAMPION-VS-CHALLENGER ESCALATION: "
        "Versi sekarang mungkin sudah terasa bagus — ANGGAP MASIH KURANG TAJAM! "
        "Tulis Challenger baru yang secara khusus menghantam dimensi dengan skor terendah dari para kritikus, naikkan kualitas hook 0.8 detik pertama dan kejujuran emosionalnya agar menang telak di uji buta (Blind A/B)."
    ),
}


def deterministic_lint(draft):
    issues = []
    main = draft.get("main_copy", "") or ""
    lower_main = main.lower()
    for phrase in BANNED_CLICHES:
        if phrase in lower_main:
            issues.append(f"BANNED_CLICHE: '{phrase}'")
    if re.search(r"https?://|pages\.dev|wa\.me", lower_main):
        issues.append("URL_LEAK_IN_MAIN_COPY: URL must ONLY live in first_comment, never main_copy")
    # Check normal Indonesian capitalization on non-empty lines (ignoring bullets/numbers/hashtags)
    for line in main.splitlines():
        s = line.strip()
        if not s:
            continue
        cleaned = re.sub(r"^[-•*0-9.)\s]+", "", s)
        if cleaned and cleaned[0].islower() and not cleaned.startswith("#"):
            issues.append(f"LOWERCASE_LINE_START: '{s[:48]}'")
    return issues


async def critique_draft(draft, round_num, cfg):
    lint_issues = deterministic_lint(draft)
    lint_note = (
        "PELANGGARAN OTOMATIS TERDETEKSI (WAJIB TURUNKAN SKOR <= 5.5): " + "; ".join(lint_issues)
        if lint_issues
        else "Lint otomatis bersih (0 cliché terlarang, 0 URL bocor di main_copy)."
    )

    def make_critic(persona):
        name, bio = persona
        prompt = (
            f"Evaluasi ketat konten SorakIN. — Round {round_num}.\n"
            f"PERANMU: {bio}\n\n"
            f"KONTEKS PLATFORM: {cfg['platform']} ({cfg['content_type']})\n"
            f"TUJUAN: {cfg['goal']}\n"
            f"{lint_note}\n\n"
            f"=== DRAFT UNTUK DIKRITIK ===\n"
            f"Angle: {draft['angle_name']}\n\n"
            f"[MAIN COPY]\n{draft['main_copy']}\n\n"
            f"[FIRST COMMENT]\n{draft['first_comment']}\n\n"
            f"[VIDEO BEAT SHEET]\n{draft['video_beat_sheet']}\n"
            f"=== AKHIR DRAFT ===\n\n"
            "Jangan memuji berlebihan! Cari kelemahan tersembunyi bahkan jika draft sudah terasa bagus. "
            "Sebutkan kalimat persis yang lemah dan berikan arahan perbaikan paling tajam."
        )
        return agent(prompt, schema=CRITIC_SCHEMA, role=f"R{round_num} {name}", model="flash")

    results = await parallel(CRITIC_PERSONAS, make_critic)
    scores = [float(r["score"]) for r in results]
    # Hard penalty if deterministic lint caught banned clichés or URL leak
    if lint_issues:
        scores = [min(s, 5.5) for s in scores]
        for r in results:
            r["score"] = min(float(r["score"]), 5.5)
            r["fatal_flaws"] = list(lint_issues) + list(r.get("fatal_flaws", []))
    return {
        "critics": [
            {"persona": CRITIC_PERSONAS[i][0], **results[i]} for i in range(len(CRITIC_PERSONAS))
        ],
        "lint_issues": lint_issues,
        "min_score": round(min(scores), 2),
        "avg_score": round(sum(scores) / len(scores), 2),
    }


def format_critiques_for_writer(eval_result):
    blocks = []
    for c in eval_result["critics"]:
        blocks.append(
            f"- **{c['persona']} ({c['score']}/10)**:\n"
            f"  Fatal flaws: {c['fatal_flaws']}\n"
            f"  AI smell / clichés: {c['cliches_or_ai_smell']}\n"
            f"  Kill lines: {c['exact_lines_to_kill']}\n"
            f"  Keep/leverage: {c['strongest_line']}\n"
            f"  Directive: {c['concrete_upgrade_directive']}"
        )
    return "\n".join(blocks)


async def blind_compare(champion, challenger, round_num, cfg):
    # Randomize A/B order to eliminate position bias
    champ_is_a = random.choice([True, False])
    a_draft, b_draft = (champion, challenger) if champ_is_a else (challenger, champion)

    prompt = (
        f"Kamu adalah Blind Executive Creative Director (Round {round_num}) untuk pasar Guru Indonesia.\n"
        f"Bandingkan KANDIDAT A vs KANDIDAT B secara objektif untuk platform {cfg['platform']}.\n"
        "Pilih mana yang LEBIH MEMATIKAN dalam 0.8 detik pertama, paling terasa manusia asli (NOL bau AI/jualan kaku), "
        "paling tinggi peluang dishare ke Grup WA Ruang Guru, dan paling tajam ritme videonya.\n\n"
        f"--- KANDIDAT A ---\n[MAIN COPY]\n{a_draft['main_copy']}\n\n[FIRST COMMENT]\n{a_draft['first_comment']}\n\n[VIDEO BEATS]\n{a_draft['video_beat_sheet']}\n\n"
        f"--- KANDIDAT B ---\n[MAIN COPY]\n{b_draft['main_copy']}\n\n[FIRST COMMENT]\n{b_draft['first_comment']}\n\n[VIDEO BEATS]\n{b_draft['video_beat_sheet']}\n\n"
        "Wajib pilih 'A' atau 'B' (tidak boleh seri) dan jelaskan elemen terbaik dari yang kalah untuk dicuri di iterasi berikutnya."
    )
    verdict = await agent(prompt, schema=JUDGE_SCHEMA, role=f"R{round_num} Blind Judge", model="inherit")
    challenger_won = (verdict["winner"] == "B" and champ_is_a) or (verdict["winner"] == "A" and not champ_is_a)
    return {
        "challenger_won": challenger_won,
        "margin": verdict["margin"],
        "reason": verdict["why_winner_beats_loser"],
        "steal_note": verdict["what_to_steal_from_loser"],
    }


async def run_engine(scope):
    cfg = {
        "content_type": args.get("content_type", "facebook_group_post_and_reels"),
        "platform": args.get("platform", "Facebook Group Guru + Instagram/FB Reels"),
        "goal": args.get("goal", "Organic viral engagement & teacher trial clicks via First Comment UTM"),
        "utm_url": args.get("utm_url", "https://sorakin-2xu.pages.dev/?utm_source=facebook_group&utm_medium=organic&utm_campaign=reiterate_v5"),
        "product_facts": args.get(
            "product_facts",
            "SorakIN. (sorakin-2xu.pages.dev): aplikasi browser gratis tanpa daftar & tanpa install untuk guru TK-SMA Indonesia. "
            "Dari 1 paket soal Kurikulum Merdeka (5-30 soal + pembahasan HOTS), guru bisa: "
            "(1) Cetak PDF rapi tanpa kunci jawaban + 1 klik Acak Urutan Paket A/B + unduh Word .doc; "
            "(2) Main 9 gim proyektor kelas cukup 1 laptop guru tanpa HP murid (Tarik Tambang Tim Merah vs Biru, Kotak Misteri, Ular Tangga, Cerdas Cermat); "
            "(3) Mode Arena HP murid lewat kode 6 digit kalau jam praktik boleh pakai HP. "
            "Gratis s/d 10 soal & 3 gim proyektor; Silver Rp 14.999/bln, Gold 1 Semester Rp 59.999, Diamond 30 akun Ruang Guru + Kuitansi SPJ Rp 199.999.",
        ),
        "seed_draft": args.get("seed_draft", ""),
        "min_rounds": max(5, int(args.get("min_rounds", 5))),
        "max_rounds": max(5, min(8, int(args.get("max_rounds", 7)))),
        "target_score": float(args.get("target_score", 9.0)),
        "output_path": args.get("output_path", ""),
    }

    history = []

    phase("Round 0 — Baseline Audit")
    current = {
        "angle_name": "Baseline Seed Draft (v0)",
        "main_copy": cfg["seed_draft"] or "Izin berbagi alat bantu sederhana untuk Bapak/Ibu Guru membuat soal dan gim kelas.",
        "first_comment": f"Tautan langsung untuk mencoba gratis:\n{cfg['utm_url']}",
        "video_beat_sheet": "Slideshow 6 screenshot statis @ 3.8 detik per slide.",
        "what_changed_and_why": "Original baseline input before reiteration.",
    }
    current_eval = await critique_draft(current, 0, cfg)
    log(f"v0 Baseline -> min={current_eval['min_score']} avg={current_eval['avg_score']} lint={current_eval['lint_issues']}")
    history.append({"round": 0, "draft": current, "eval": current_eval, "judge": None})

    base_rules = (
        "ATURAN WAJIB SEMUA ITERASI:\n"
        "1. Kapitalisasi normal bahasa Indonesia (setiap awal kalimat WAJIB huruf kapital).\n"
        "2. NOL URL/domain di main_copy! Tautan UTM HANYA di first_comment.\n"
        "3. DILARANG KERAS memakai frasa basi/AI: 'Izin berbagi', 'Izin sharing', 'alat bantu sederhana/kecil', 'Semoga bermanfaat', 'barangkali terpakai', 'Di SorakIN. kami'.\n"
        "4. Bahasa manusia Indonesia asli yang hangat, tajam, spesifik situasi kelas nyata (bukan brosur, bukan press release, bukan terjemahan kaku).\n"
        f"5. Fakta produk akurat (jangan mengarang fitur palsu): {cfg['product_facts']}\n"
        f"6. Tautan UTM wajib di first_comment: {cfg['utm_url']}\n"
    )

    for r in range(1, cfg["max_rounds"] + 1):
        phase(f"Round {r} — Forced Escalation & Critique")
        mandate = ROUND_MANDATES.get(r, ROUND_MANDATES[5])
        crit_text = format_critiques_for_writer(current_eval)

        if r == 2:
            # Divergent 2-Angle Tournament!
            angles = [
                ("Confessional Ruang Guru (Curhat Jujur Sesama Guru)", "Gunakan gaya cerita orang pertama yang jujur, spesifik, agak nyelekit tapi bikin guru lain mengangguk keras 'ini beneran kejadian di sekolahku'."),
                ("Unpopular Classroom Truth (Fakta Kontras yang Bikin Berhenti Scroll)", "Buka dengan fakta kontras tajam tentang realitas kelas siang/ulangan harian yang jarang diucapkan terang-terangan, lalu balikkan jadi momen lega yang bisa langsung dipraktikkan besok pagi."),
            ]

            def make_challenger(spec):
                ang_name, ang_dir = spec
                p = (
                    f"{base_rules}\n"
                    f"MANDAT: {mandate}\n"
                    f"SUDUT PANDANG WAJIB: {ang_name} — {ang_dir}\n\n"
                    f"=== CHAMPION SAAT INI (avg {current_eval['avg_score']}/10) ===\n"
                    f"{current['main_copy']}\n\n[FIRST COMMENT]\n{current['first_comment']}\n\n[VIDEO BEATS]\n{current['video_beat_sheet']}\n\n"
                    f"=== KRITIK BRUTAL YANG WAJIB DIHANCURKAN ===\n{crit_text}\n\n"
                    "Tulis ulang secara radikal dari sudut pandang baru ini agar JAUH melampaui Champion saat ini!"
                )
                return agent(p, schema=DRAFT_SCHEMA, role=f"R2 Writer: {ang_name[:22]}", model="inherit")

            c1, c2 = await parallel(angles, make_challenger)
            semi_verdict = await blind_compare(c1, c2, r, cfg)
            challenger = c2 if semi_verdict["challenger_won"] else c1
            log(f"R2 Tournament Winner: {challenger['angle_name']} ({semi_verdict['margin']})")
        else:
            lowest_critic = min(current_eval["critics"], key=lambda x: float(x["score"]))
            p = (
                f"{base_rules}\n"
                f"MANDAT ROUND {r}: {mandate}\n"
                f"TARGET UTAMA UNTUK DINAIKKAN: {lowest_critic['persona']} (skor terendah: {lowest_critic['score']}/10 -> '{lowest_critic['concrete_upgrade_directive']}').\n\n"
                f"=== CHAMPION SAAT INI (min {current_eval['min_score']}, avg {current_eval['avg_score']}) ===\n"
                f"Angle: {current['angle_name']}\n\n[MAIN COPY]\n{current['main_copy']}\n\n"
                f"[FIRST COMMENT]\n{current['first_comment']}\n\n[VIDEO BEATS]\n{current['video_beat_sheet']}\n\n"
                f"=== KRITIK BRUTAL ROUND {r - 1} ===\n{crit_text}\n\n"
                "Reiterasi secara agresif. Jangan puas hanya karena versi sebelumnya sudah bagus — bikin versi ini terasa 2x lebih hidup, lebih tajam, lebih manusiawi, dan lebih sulit diabaikan!"
            )
            challenger = await agent(p, schema=DRAFT_SCHEMA, role=f"R{r} Reiterator", model="inherit")

        challenger_eval = await critique_draft(challenger, r, cfg)

        # Round 1 always replaces garbage baseline if clean; Rounds 2+ face Blind Judge!
        if r == 1 and (not challenger_eval["lint_issues"] or challenger_eval["avg_score"] > current_eval["avg_score"]):
            judge = {"challenger_won": True, "margin": "decisive", "reason": "Round 1 baseline demolition replaced v0 seed.", "steal_note": ""}
            current, current_eval = challenger, challenger_eval
        else:
            judge = await blind_compare(current, challenger, r, cfg)
            # Accept Challenger if it wins Blind Judge AND has zero lint violations (or strictly beats min_score)
            if judge["challenger_won"] and (not challenger_eval["lint_issues"]):
                current, current_eval = challenger, challenger_eval
                log(f"R{r} CHALLENGER WON ({judge['margin']}) -> NEW CHAMPION! min={current_eval['min_score']} avg={current_eval['avg_score']}")
            else:
                log(f"R{r} CHAMPION DEFENDED ({judge['margin']}) -> keeping champion (min={current_eval['min_score']} avg={current_eval['avg_score']}); challenger was min={challenger_eval['min_score']} avg={challenger_eval['avg_score']}")

        history.append({"round": r, "draft": challenger, "eval": challenger_eval, "judge": judge, "is_champion_now": current is challenger})

        # NEVER exit before min_rounds, even if already >= target_score!
        if r >= cfg["min_rounds"] and current_eval["min_score"] >= cfg["target_score"] and not current_eval["lint_issues"]:
            log(f"Quality gate cleared at Round {r} (>= min_rounds={cfg['min_rounds']}, min_score={current_eval['min_score']} >= {cfg['target_score']}).")
            break

    phase("Finalize Evolution Log")
    md_lines = [
        f"# Relentless Content Reiteration Log — {cfg['platform']}",
        "",
        f"- **Content Type:** `{cfg['content_type']}`",
        f"- **Min Forced Rounds:** `{cfg['min_rounds']}` · **Rounds Executed:** `{len(history) - 1}` · **Target Min Score:** `{cfg['target_score']}/10`",
        f"- **Baseline (v0) Score:** `min {history[0]['eval']['min_score']} / avg {history[0]['eval']['avg_score']}`",
        f"- **Final Champion Score:** `min {current_eval['min_score']} / avg {current_eval['avg_score']}`",
        "",
        "---",
        "",
        "## Final Champion (Post-Reiteration)",
        "",
        f"**Angle:** {current['angle_name']}",
        "",
        "### Main Copy (Zero URL · Auto-Capitalized)",
        "```text",
        current["main_copy"],
        "```",
        "",
        "### First Comment (UTM Bridge)",
        "```text",
        current["first_comment"],
        "```",
        "",
        "### Kinetic Video Beat Sheet (Real Live Motion · Zero Static Slideshow)",
        "```text",
        current["video_beat_sheet"],
        "```",
        "",
        "---",
        "",
        "## Score Progression & Brutal Critique Trail",
        "",
        "| Round | Angle | Min Score | Avg Score | Lint | Blind Judge Verdict |",
        "| :--- | :--- | :---: | :---: | :--- | :--- |",
    ]
    for h in history:
        rn = h["round"]
        ev = h["eval"]
        jg = h["judge"]
        j_str = "Baseline" if jg is None else (f"Challenger WON ({jg['margin']})" if jg["challenger_won"] else f"Champion Kept ({jg['margin']})")
        lint_str = "PASS" if not ev["lint_issues"] else f"FAIL ({len(ev['lint_issues'])})"
        md_lines.append(f"| R{rn} | {h['draft']['angle_name']} | **{ev['min_score']}** | **{ev['avg_score']}** | {lint_str} | {j_str} |")

    md_lines.append("")
    for h in history:
        rn = h["round"]
        md_lines.append(f"### Round {rn}: {h['draft']['angle_name']} (min `{h['eval']['min_score']}`, avg `{h['eval']['avg_score']}`)")
        md_lines.append(f"- **What changed:** {h['draft']['what_changed_and_why']}")
        if h["judge"]:
            md_lines.append(f"- **Blind Judge:** {h['judge']['reason']}")
        for c in h["eval"]["critics"]:
            md_lines.append(f"- **{c['persona']} (`{c['score']}/10`):** Directive: {c['concrete_upgrade_directive']}")
        md_lines.append("")

    report_md = "\n".join(md_lines)
    if cfg["output_path"]:
        os.makedirs(os.path.dirname(os.path.abspath(cfg["output_path"])), exist_ok=True)
        with open(cfg["output_path"], "w", encoding="utf-8") as f:
            f.write(report_md)
        log(f"Saved full evolution log to {cfg['output_path']}")

    usage = tokens_used(scope)
    log(f"Total workflow tokens: {usage['total_tokens']}")
    return {
        "rounds_executed": len(history) - 1,
        "v0_avg": history[0]["eval"]["avg_score"],
        "v0_min": history[0]["eval"]["min_score"],
        "final_avg": current_eval["avg_score"],
        "final_min": current_eval["min_score"],
        "output_path": cfg["output_path"],
        "champion": current,
    }


result = await with_budget(run_engine, max_agents=40, max_seconds=540)
print(json.dumps(result, ensure_ascii=False, indent=2))
