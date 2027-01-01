import json
import os
import sys

# The canonical catalog is derived from GAME_NEW_SYSTEM_ROADMAP.md
# and docs/WORLD_CONTENT_EXPANSION_PLAN.md.
# Scope counts moved when Puzzles was replaced by its six forward Scopes
# (roadmap §23.11, 2026-10-09): the legacy nine-Scope Puzzles taxonomy is gone.

CANONICAL_WORLDS = {
    # Animals: six Scopes approved by name (owner, 2026-12-11,
    # docs/content/scopes/animals/WORLD_PLAN.md). The owner replaced savanna
    # with the wider «حيوانات البر» (wild) the same day. marine «البحر», birds
    # «الطيور» and desert (shown as «البادية») passed Gate 1 on 2026-12-12.
    # jungle and venomous join when their Gate 1 passes.
    "animals": ["wild", "marine", "birds", "desert"],
    "anime": ["attack-on-titan", "bleach", "naruto", "one-piece", "demon-slayer", "dragon-ball", "jujutsu-kaisen"],
    "cars": ["american-cars", "chinese-cars", "german-cars", "japanese-cars", "korean-cars", "sports-cars"],
    "celebrities": ["arab-acting-stars", "non-arab-acting-stars", "arab-music-stars", "non-arab-music-stars", "arab-sports-stars", "non-arab-sports-stars", "arab-content-creators", "non-arab-content-creators", "arab-media-stars", "non-arab-media-stars"],
    # Food: six Scopes for the beta (owner, 2026-12-10). PROVISIONAL keys until
    # the Families role lands docs/content/scopes/food/ANGLES.md; a rename also
    # moves the folders under skills/worlds/food/scopes/ and the alias blocks in
    # authoring-target-aliases.ts and promote_approved_content.py (checklist in
    # docs/content/scopes/food/ENGINE_WIRING.md).
    "food": ["saudi-gulf-dishes", "restaurants-fast-food", "world-dishes", "sweets-coffee", "arab-cuisine", "snacks-baqala"],
    "football": ["champions-league", "premier-league", "saudi-league", "world-cup", "football-legends", "la-liga", "serie-a", "uefa-super-cup", "saudi-national-team"],
    "general-knowledge": ["history", "human-body-nature", "inventions-discoveries", "science"],
    # «كشكول»: fun topics too small for a World of their own (owner, 2026-12-27).
    # Its Signature «رسمسح» has no mechanic key until it is built.
    "kashkool": ["brands", "tech", "inventions", "aviation", "space-nature", "trends", "ramadan"],
    "movies": ["disney-pixar", "fantasy", "movies-mix", "superheroes"],
    "music": ["egyptian-music", "gulf-music", "international-music", "iraqi-music", "levantine-music", "maghreb-music", "saudi-music", "sheilat", "spacetoon", "zaman-al-tayyibin"],
    # Puzzles: the six forward Scopes (roadmap §23.11, slugs approved 2026-10-09).
    # The earlier nine-Scope set is SUPERSEDED and removed; there is no second
    # Puzzles taxonomy.
    "puzzles": ["observation-illusions", "wordplay-letters", "numbers-estimation", "assembly-rotation", "paths-motion", "spot-the-error"],
    "saudi-arabia": ["cities-landmarks", "culture-heritage", "saudi-history", "saudi-today"],
    "series": ["breaking-bad", "from", "game-of-thrones", "series-mix"],
    "sports": ["formula-1", "nba", "ufc", "wwe"],
    "video-games": ["call-of-duty", "fifa", "god-of-war", "gta", "marvel-rivals", "minecraft", "overwatch", "resident-evil", "valorant"],
    # عالم الدول: eight regional Scopes (owner, 2026-12-22, roadmap §16.12); they
    # replace the four thematic ones. Keys are the maps' own (travel-call-maps.ts).
    "world": ["arab-countries", "western-europe", "eastern-europe", "east-asia", "central-south-asia", "africa", "north-america", "south-america"]
}

manifest = {
    "mechanics": {
        "bomb": {"category": "SHARED", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/bomb/SKILL.md"},
        "marhala": {"category": "SIGNATURE", "boundWorld": "video-games", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/marhala/SKILL.md"},
        "combo": {"category": "SIGNATURE", "boundWorld": "anime", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/combo/SKILL.md"},
        "read-your-opponent": {"category": "SHARED", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/read-your-opponent/SKILL.md", "aliases": ["ryo"]},
        "closest": {"category": "SHARED", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/closest/SKILL.md"},
        
        "top-5": {"category": "SIGNATURE", "boundWorld": "football", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/top-5/SKILL.md"},
        # Retained for historical/runtime compatibility; current authoring is
        # exclusively Moving XO for the forward Puzzles direction.
        "distributed-information": {"category": "SIGNATURE", "boundWorld": "puzzles", "status": "RETAINED_INACTIVE", "profile": "ai/.opencode/skills/challenge-types/distributed-information/SKILL.md", "aliases": ["rakkibha"]},
        # Puzzles Signature (roadmap §23.11). Registering it makes the mechanic
        # AUTHORABLE; source integration alone does not provision or activate a
        # runtime ChallengeType.
        "moving-xo": {"category": "SIGNATURE", "boundWorld": "puzzles", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/moving-xo/SKILL.md"},
        "odd-piece": {"category": "SIGNATURE", "boundWorld": "cars", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/odd-piece/SKILL.md", "aliases": ["intruder-part", "intruder"]},
        "first-note": {"category": "SIGNATURE", "boundWorld": "music", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/first-note/SKILL.md", "aliases": ["first_note"]},
        "ekshifni": {"category": "SIGNATURE", "boundWorld": "celebrities", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/ekshifni/SKILL.md"},
        "laqatha": {"category": "SIGNATURE", "boundWorld": "movies", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/laqatha/SKILL.md"},
        # Food Signature (roadmap §16.10). The Content Engine composes it from
        # verified dish records (content-sources/food/<scope>/dishes.json).
        "la-tahriqha": {"category": "SIGNATURE", "boundWorld": "food", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/la-tahriqha/SKILL.md"},
        # Animals Signature «خمّن المخفي» (D-136). Since D-138 (2026-12-12) each
        # animal is one Content Item the engine proposes and review approves.
        "qassa-athar": {"category": "SIGNATURE", "boundWorld": "animals", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/qassa-athar/SKILL.md"},
        # Countries Signature «رسالة من المسافر» (roadmap §16.12). The engine draws its
        # places from content-sources/world/<scope>/places.json, where a Scope has one.
        "travel-call": {"category": "SIGNATURE", "boundWorld": "world", "status": "AUTHORABLE", "profile": "ai/.opencode/skills/challenge-types/travel-call/SKILL.md"},
        
        "one-clue": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/one-clue/SKILL.md"},
        "guess-your-teammate": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/guess-your-teammate/SKILL.md"},
        "twenty-inquiries": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/twenty-inquiries/SKILL.md"},
        "same-wavelength": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/same-wavelength/SKILL.md"},
        "split": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/split/SKILL.md"},
        "split-clue": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/split-clue/SKILL.md"},
        "who-among-us": {"category": "SHARED", "status": "LEGACY", "profile": "ai/.opencode/skills/challenge-types/who-among-us/SKILL.md"}
    },
    "worlds": {},
    "scopes": {}
}

# 1. Verify and register Canonical Catalog
for w_slug, s_list in CANONICAL_WORLDS.items():
    manifest["worlds"][w_slug] = {
        "profile": f"ai/.opencode/skills/worlds/{w_slug}/WORLD.md",
        "scopes": sorted(s_list)
    }
    for s_slug in s_list:
        scope_path = f"ai/.opencode/skills/worlds/{w_slug}/scopes/{s_slug}/SCOPE.md"
        know_path = f"ai/.opencode/skills/worlds/{w_slug}/scopes/{s_slug}/KNOWLEDGE.md"
        
        if not os.path.exists(scope_path) or not os.path.exists(know_path):
            print(f"FAIL CLOSED: Canonical scope missing files: {w_slug}/{s_slug}", file=sys.stderr)
            sys.exit(1)
            
        manifest["scopes"][f"{w_slug}/{s_slug}"] = {
            "world": w_slug,
            "scopePath": scope_path,
            "knowledgePath": know_path,
            "exemplarsPath": f"ai/.opencode/skills/worlds/{w_slug}/scopes/{s_slug}/EXEMPLARS.md"
        }

# 2. Check for unexpected filesystem directories (Warning only)
worlds_dir = "ai/.opencode/skills/worlds"
if os.path.exists(worlds_dir):
    for fw_slug in os.listdir(worlds_dir):
        w_path = os.path.join(worlds_dir, fw_slug)
        if os.path.isdir(w_path) and fw_slug != ".DS_Store":
            if fw_slug not in CANONICAL_WORLDS:
                print(f"WARNING: UNREGISTERED_WORLD_DIRECTORY found: {fw_slug}")
                continue
            scopes_dir = os.path.join(w_path, "scopes")
            if os.path.exists(scopes_dir):
                for fs_slug in os.listdir(scopes_dir):
                    s_path = os.path.join(scopes_dir, fs_slug)
                    if os.path.isdir(s_path) and fs_slug not in CANONICAL_WORLDS[fw_slug]:
                        print(f"WARNING: UNREGISTERED_SCOPE_DIRECTORY found: {fw_slug}/{fs_slug}")


# 3. Verify Mechanics (Fail-closed)
for m_slug, m_data in manifest["mechanics"].items():
    if not os.path.exists(m_data["profile"]):
        print(f"REQUIRED_MECHANIC_PROFILE_MISSING: {m_slug}", file=sys.stderr)
        sys.exit(1)

with open("ai/.opencode/authoring-manifest.json", "w") as f:
    json.dump(manifest, f, indent=2)
print("Manifest generated successfully from canonical catalog.")
