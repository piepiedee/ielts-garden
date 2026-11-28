#!/usr/bin/env python3
"""
curate_ielts_pack.py (v2) — Academic IELTS 7.5 Gold Word Pack Builder & Auditor
================================================================================
Zero-dependency Python 3 script (pure stdlib: reads .csv, .tsv, .txt, and .xlsx).

Workflow:
  1. Build 1,000-entry Band 7.5 skeleton & audit:
       python curate_ielts_pack.py
     (Add --fetch-ecdict if raw_data/ecdict.csv is not downloaded yet.)

  2. Export blank Example/Paraphrase rows into ready-to-paste chat batches:
       python curate_ielts_pack.py --export-batches

  3. Save completed batch CSVs into data/batches_done/ and merge + validate:
       python curate_ielts_pack.py --merge-batches

Outputs:
  - data/ielts_vocab.csv       (Skill,Unit,Word,IPA,POS,Definition,Paraphrase,Example)
  - data/audit_report.md       (Frequency, Collins-star, unit balance & completeness)
  - data/review_excluded.csv   (Quarantined A1-B1 / STEM / >12K / sibling words)
  - THIRD_PARTY_NOTICES.md     (MIT + CC BY-SA 4.0 attribution for GitHub Pages)
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Set, Tuple

try:
    csv.field_size_limit(min(sys.maxsize, 10_000_000))
except OverflowError:
    csv.field_size_limit(1_000_000)

ECDICT_RAW_URL = (
    "https://raw.githubusercontent.com/skywind3000/ECDICT/master/ecdict.csv"
)

# ---------------------------------------------------------------------------
# 1. CURATED ACADEMIC IELTS 7.5 ANCHORS (100% ORIGINAL, ZERO THIRD-PARTY PROSE)
# ---------------------------------------------------------------------------

# High-ROI IELTS Listening Part 1-4 scenes & notorious spelling traps
LISTENING_SCENE_SEEDS: Dict[str, List[str]] = {
    "Renting & Housing": [
        "accommodation", "deposit", "landlord", "tenant", "lease", "mortgage",
        "suburb", "balcony", "corridor", "courtyard", "basement", "attic",
        "foyer", "garage", "wardrobe", "mattress", "curtain", "radiator",
        "appliance", "ventilation", "insulation", "premises", "residence",
        "neighbourhood", "bungalow", "cottage", "terrace", "drainage",
        "plumber", "maintenance", "renovation", "inventory", "eviction",
        "amenity", "utilities",
    ],
    "Campus & Courses": [
        "curriculum", "syllabus", "orientation", "semester", "tutorial",
        "seminar", "lecture", "faculty", "lecturer", "supervisor",
        "postgraduate", "undergraduate", "diploma", "certificate", "tuition",
        "scholarship", "enrolment", "attendance", "absenteeism", "assessment",
        "assignment", "dissertation", "prospectus", "compulsory", "vocational",
        "intensive", "intermediate", "accreditation", "internship", "alumni",
        "auditorium", "laboratory", "workshop", "timetable", "deadline",
    ],
    "Library & Research": [
        "bibliography", "catalogue", "periodical", "journal", "encyclopaedia",
        "atlas", "manuscript", "archive", "photocopy", "circulation", "overdue",
        "renew", "reserve", "librarian", "questionnaire", "hypothesis",
        "methodology", "respondent", "interview", "transcript", "abstract",
        "appendix", "footnote", "citation", "plagiarism", "statistics",
        "database", "reference", "edition", "publisher", "draft", "outline",
        "concise", "redundant", "outdated",
    ],
    "Travel & Tourism": [
        "itinerary", "excursion", "brochure", "souvenir", "luggage", "baggage",
        "departure", "arrival", "terminal", "customs", "immigration", "passport",
        "embassy", "currency", "ferry", "shuttle", "commuter", "pedestrian",
        "pavement", "roundabout", "intersection", "motorway", "caravan",
        "hostel", "resort", "lodge", "reservation", "cancellation", "voucher",
        "concession", "surcharge", "peninsula", "harbour", "lighthouse",
        "cathedral",
    ],
    "Food & Health": [
        "vegetarian", "allergy", "intolerance", "nutrition", "carbohydrate",
        "protein", "vitamin", "mineral", "calorie", "cholesterol", "fibre",
        "additive", "preservative", "organic", "catering", "cutlery", "utensil",
        "cafeteria", "beverage", "refreshment", "recipe", "ingredient",
        "seasoning", "hygiene", "sanitation", "symptom", "diagnosis",
        "prescription", "pharmacy", "vaccination", "physiotherapy",
        "rehabilitation", "consultant", "surgeon", "insomnia", "fatigue",
    ],
    "Work & Finance": [
        "remuneration", "salary", "commission", "pension", "allowance", "bonus",
        "overtime", "apprentice", "colleague", "personnel", "recruitment",
        "vacancy", "probation", "redundancy", "resignation", "promotion",
        "payroll", "accountant", "auditor", "receipt", "invoice", "quotation",
        "budget", "overdraft", "instalment", "dividend", "expenditure",
        "revenue", "subsidy", "reimbursement", "insurance", "premium",
        "compensation", "cheque", "transaction", "withdrawal",
    ],
    "Nature & Conservation": [
        "conservation", "sanctuary", "wetland", "estuary", "meadow", "orchard",
        "botanical", "greenhouse", "horticulture", "forestry", "wildlife",
        "endangered", "migration", "hibernation", "nocturnal", "predator",
        "prey", "mammal", "amphibian", "reptile", "invertebrate", "pollination",
        "germination", "photosynthesis", "ecosystem", "biodiversity", "habitat",
        "erosion", "drought", "glacier", "volcano", "geology", "archaeology",
        "excavation", "fossil", "artefact",
    ],
    "Events & Venues": [
        "exhibition", "gallery", "museum", "conservatory", "amphitheatre",
        "stadium", "pavilion", "venue", "backstage", "rehearsal", "performance",
        "orchestra", "symphony", "choir", "choreography", "costume", "scenery",
        "acoustics", "microphone", "loudspeaker", "audience", "spectator",
        "participant", "volunteer", "sponsor", "patron", "coordinator",
        "committee", "admission", "membership", "registration", "trophy",
        "anniversary", "festival", "sculpture", "pottery",
    ],
}

SPELLING_TRAP_WHITELIST: Set[str] = {
    "accommodation", "february", "wednesday", "calendar", "library",
    "restaurant", "environment", "government", "necessary", "separate",
    "definitely", "questionnaire", "committee", "receipt", "guarantee",
    "maintenance", "privilege", "schedule", "column", "foreign", "biscuit",
    "caffeine", "vegetarian", "colleague", "brochure", "itinerary",
    "discipline", "equipment", "leisure", "licence", "millennium",
    "miniature", "noticeable", "occurrence", "parliament", "perseverance",
    "personnel", "possession", "pronunciation", "recommend", "reference",
    "rhythm", "secretary", "souvenir", "temperature", "threshold",
    "vacuum", "vehicle", "wheelchair",
}

# Niche STEM / medical textbook jargon from NAWL that wastes Academic IELTS 7.5 slots
STEM_JARGON_BLOCKLIST: Set[str] = {
    "abdominal", "acid", "allele", "amino", "anion", "anode", "aorta",
    "artery", "atrium", "axon", "binomial", "boson", "carboxyl", "cation",
    "cathode", "chromosome", "coenzyme", "cosine", "covalent", "cytoplasm",
    "diode", "dipole", "electron", "enzyme", "epithelium", "femur", "fission",
    "gamete", "genome", "glucose", "helix", "histone", "hydroxide", "integer",
    "ion", "isotope", "kinetic", "ligament", "lipid", "logarithm", "lymph",
    "matrix", "meiosis", "mitosis", "molar", "molecule", "monomer", "myosin",
    "neuron", "neutron", "nitrate", "nucleotide", "nucleus", "osmosis",
    "oxide", "peptide", "photon", "plasma", "plasmid", "polymer", "polynomial",
    "proton", "quark", "reagent", "ribosome", "scalar", "sine", "solute",
    "solvent", "synapse", "tangent", "tendon", "theorem", "thyroid", "torque",
    "valence", "vector", "ventricle", "vertebra", "zygote",
}

# Curated Academic Reading paraphrase anchors (original, exam-aligned)
READING_PARAPHRASE_HINTS: Dict[str, str] = {
    "abundant": "plentiful / ample",
    "accelerate": "speed up / hasten",
    "accessible": "available / reachable",
    "accumulate": "gather / build up",
    "accurate": "precise / exact",
    "acknowledge": "admit / recognise",
    "acquire": "obtain / gain",
    "adapt": "adjust / modify",
    "adequate": "sufficient / enough",
    "adjacent": "next to / neighbouring",
    "adverse": "harmful / unfavourable",
    "advocate": "support / champion",
    "affluent": "wealthy / prosperous",
    "allocate": "distribute / assign",
    "alter": "change / modify",
    "ambiguous": "unclear / vague",
    "amplify": "increase / magnify",
    "analogy": "comparison / parallel",
    "anomaly": "irregularity / exception",
    "anticipate": "expect / foresee",
    "apparent": "obvious / evident",
    "arbitrary": "random / unreasoned",
    "arid": "dry / parched",
    "assert": "claim / state",
    "assess": "evaluate / judge",
    "assimilate": "absorb / integrate",
    "attribute": "ascribe / credit to",
    "authentic": "genuine / real",
    "autonomous": "independent / self-governing",
    "beneficial": "helpful / advantageous",
    "bias": "prejudice / partiality",
    "catastrophe": "disaster / calamity",
    "cease": "stop / halt",
    "chronological": "in time order / sequential",
    "coincide": "happen together / overlap",
    "collaborate": "cooperate / work together",
    "collapse": "break down / fail",
    "commence": "begin / start",
    "compatible": "well-matched / consistent",
    "compelling": "convincing / persuasive",
    "compensate": "make up for / offset",
    "compile": "collect / assemble",
    "comprehensive": "thorough / complete",
    "comprise": "consist of / include",
    "conceal": "hide / mask",
    "conceive": "imagine / devise",
    "concur": "agree / align",
    "confine": "restrict / limit",
    "consecutive": "in a row / successive",
    "consensus": "agreement / harmony",
    "conserve": "preserve / protect",
    "considerable": "significant / substantial",
    "consistent": "steady / uniform",
    "constitute": "make up / form",
    "constraint": "limitation / restriction",
    "contaminate": "pollute / taint",
    "contemporary": "modern / current",
    "contradict": "oppose / conflict with",
    "controversial": "debatable / disputed",
    "conventional": "traditional / standard",
    "convey": "communicate / express",
    "corroborate": "confirm / back up",
    "counteract": "offset / neutralise",
    "crucial": "vital / essential",
    "cultivate": "grow / develop",
    "curb": "restrain / limit",
    "curtail": "cut back / reduce",
    "decipher": "decode / interpret",
    "deduce": "infer / conclude",
    "deficiency": "shortage / lack",
    "degrade": "worsen / break down",
    "deliberate": "intentional / planned",
    "demise": "end / downfall",
    "denote": "indicate / represent",
    "deplete": "exhaust / use up",
    "derive": "obtain / stem from",
    "detect": "discover / spot",
    "deteriorate": "worsen / decline",
    "detrimental": "harmful / damaging",
    "devise": "invent / design",
    "diminish": "reduce / shrink",
    "discard": "throw away / abandon",
    "disclose": "reveal / expose",
    "discrepancy": "mismatch / difference",
    "discrete": "separate / distinct",
    "disperse": "scatter / spread",
    "displace": "replace / force out",
    "disrupt": "interrupt / disturb",
    "distinct": "clear / separate",
    "distort": "twist / misrepresent",
    "diverse": "varied / assorted",
    "dominant": "main / prevailing",
    "dormant": "inactive / sleeping",
    "drastic": "extreme / severe",
    "durable": "long-lasting / sturdy",
    "dwindle": "shrink / decline",
    "eliminate": "remove / eradicate",
    "elusive": "hard to find / evasive",
    "emerge": "appear / arise",
    "emit": "release / discharge",
    "empirical": "evidence-based / observed",
    "endeavour": "attempt / effort",
    "endemic": "native / local to",
    "endorse": "approve / support",
    "endure": "last / withstand",
    "enhance": "improve / boost",
    "eradicate": "wipe out / eliminate",
    "erode": "wear away / undermine",
    "erratic": "unpredictable / uneven",
    "escalate": "intensify / rise sharply",
    "evaluate": "assess / appraise",
    "evident": "obvious / clear",
    "evolve": "develop / adapt",
    "exacerbate": "worsen / aggravate",
    "exceed": "surpass / go beyond",
    "excavate": "dig up / unearth",
    "expedite": "speed up / accelerate",
    "explicit": "clear / direct",
    "exploit": "use / take advantage of",
    "extensive": "wide-ranging / broad",
    "extract": "remove / draw out",
    "facilitate": "make easier / assist",
    "feasible": "practical / viable",
    "fertile": "productive / rich",
    "finite": "limited / bounded",
    "flaw": "defect / weakness",
    "flourish": "thrive / prosper",
    "forage": "search for food / hunt",
    "foster": "encourage / promote",
    "fragile": "delicate / easily broken",
    "fundamental": "basic / core",
    "genuine": "authentic / real",
    "halt": "stop / cease",
    "hamper": "hinder / impede",
    "harness": "utilise / control",
    "hazard": "danger / risk",
    "hereditary": "inherited / genetic",
    "hinder": "obstruct / slow down",
    "homogeneous": "uniform / alike",
    "illuminate": "clarify / light up",
    "immerse": "submerge / absorb",
    "imminent": "about to happen / looming",
    "impede": "block / hinder",
    "imperative": "essential / urgent",
    "implement": "put into action / execute",
    "implicit": "implied / unspoken",
    "incentive": "motivation / reward",
    "incur": "suffer / bring upon",
    "indigenous": "native / original",
    "indispensable": "essential / vital",
    "induce": "cause / trigger",
    "inevitable": "unavoidable / certain",
    "infer": "deduce / conclude",
    "ingenious": "clever / inventive",
    "inhibit": "restrain / suppress",
    "initiate": "start / launch",
    "innovative": "original / creative",
    "insight": "understanding / perception",
    "instigate": "provoke / trigger",
    "intact": "undamaged / whole",
    "integral": "essential / built-in",
    "integrate": "combine / merge",
    "intermittent": "irregular / periodic",
    "intervene": "step in / interfere",
    "intricate": "complex / detailed",
    "intrinsic": "inherent / built-in",
    "invaluable": "priceless / extremely useful",
    "invoke": "call upon / cite",
    "isolated": "remote / cut off",
    "jeopardise": "endanger / threaten",
    "justify": "defend / explain",
    "latent": "hidden / dormant",
    "legitimate": "valid / lawful",
    "lethal": "deadly / fatal",
    "lucrative": "profitable / rewarding",
    "magnitude": "scale / size",
    "mandatory": "compulsory / required",
    "manifest": "show / appear",
    "manipulate": "control / influence",
    "marginal": "slight / minor",
    "mechanism": "process / system",
    "mediate": "intervene / settle",
    "merge": "combine / unite",
    "migrate": "move / relocate",
    "mimic": "imitate / copy",
    "mitigate": "reduce / ease",
    "modify": "alter / adjust",
    "monitor": "track / observe",
    "mortality": "death rate / fatality",
    "mundane": "ordinary / routine",
    "mutual": "shared / reciprocal",
    "neglect": "ignore / overlook",
    "negligible": "tiny / insignificant",
    "notable": "remarkable / prominent",
    "notion": "idea / concept",
    "nurture": "care for / develop",
    "obscure": "unclear / little-known",
    "obsolete": "outdated / superseded",
    "obstacle": "barrier / hurdle",
    "offset": "balance out / counteract",
    "omit": "leave out / exclude",
    "optimal": "best / ideal",
    "originate": "begin / stem from",
    "outweigh": "exceed / matter more than",
    "overlook": "miss / ignore",
    "overwhelming": "huge / overpowering",
    "paradox": "contradiction / puzzle",
    "paramount": "supreme / most important",
    "perceive": "view / notice",
    "perennial": "lasting / recurring",
    "peripheral": "outer / minor",
    "perpetuate": "prolong / sustain",
    "persist": "continue / endure",
    "persuasive": "convincing / compelling",
    "pervasive": "widespread / everywhere",
    "phenomenon": "occurrence / trend",
    "pioneer": "trailblazer / innovate",
    "plausible": "believable / credible",
    "potent": "powerful / strong",
    "pragmatic": "practical / realistic",
    "precarious": "unstable / risky",
    "precede": "come before / predate",
    "precipitate": "trigger / hasten",
    "predominant": "main / prevailing",
    "preliminary": "initial / preparatory",
    "premise": "assumption / basis",
    "preserve": "protect / maintain",
    "prevalent": "common / widespread",
    "primitive": "early / basic",
    "prioritise": "rank first / focus on",
    "profound": "deep / far-reaching",
    "prohibit": "ban / forbid",
    "proliferate": "multiply / spread rapidly",
    "prolific": "highly productive / abundant",
    "prolong": "extend / lengthen",
    "prominent": "well-known / noticeable",
    "prone": "likely to / susceptible",
    "propagate": "spread / reproduce",
    "proportion": "share / ratio",
    "prosper": "thrive / flourish",
    "provoke": "trigger / stir up",
    "proximity": "closeness / nearness",
    "radical": "drastic / far-reaching",
    "ramification": "consequence / outcome",
    "rationale": "reasoning / justification",
    "realm": "area / domain",
    "reconcile": "resolve / harmonise",
    "rectify": "correct / fix",
    "refine": "improve / polish",
    "refrain": "hold back / avoid",
    "refute": "disprove / rebut",
    "regulate": "control / govern",
    "reinforce": "strengthen / back up",
    "reluctant": "unwilling / hesitant",
    "remedy": "cure / solution",
    "remnant": "remains / leftover",
    "renowned": "famous / acclaimed",
    "replenish": "refill / restore",
    "replicate": "copy / reproduce",
    "resilient": "tough / adaptable",
    "restore": "bring back / repair",
    "restrain": "hold back / curb",
    "retain": "keep / preserve",
    "retrieve": "recover / fetch",
    "reverse": "undo / turn back",
    "revise": "amend / review",
    "revive": "bring back / renew",
    "rigid": "strict / inflexible",
    "rigorous": "strict / thorough",
    "robust": "strong / sturdy",
    "rudimentary": "basic / elementary",
    "scarce": "rare / limited",
    "sceptical": "doubtful / questioning",
    "scrutinise": "examine closely / inspect",
    "sedentary": "inactive / desk-bound",
    "severe": "harsh / serious",
    "shrink": "decrease / contract",
    "simultaneous": "at the same time / concurrent",
    "soar": "rise sharply / surge",
    "solely": "only / exclusively",
    "sophisticated": "advanced / complex",
    "sparse": "thinly spread / scarce",
    "speculate": "guess / theorise",
    "sporadic": "occasional / irregular",
    "stagnant": "unchanging / sluggish",
    "stimulate": "encourage / spark",
    "stipulate": "specify / require",
    "stringent": "strict / tough",
    "strive": "try hard / endeavour",
    "subordinate": "lower-ranking / secondary",
    "subsequent": "following / later",
    "subsidise": "fund / support financially",
    "substantial": "large / considerable",
    "substantiate": "prove / verify",
    "substitute": "replace / alternative",
    "subtle": "slight / understated",
    "succumb": "give in / yield",
    "sufficient": "enough / adequate",
    "superficial": "surface-level / shallow",
    "supersede": "replace / take over",
    "supplement": "add to / complement",
    "suppress": "hold down / stifle",
    "surpass": "exceed / outperform",
    "surplus": "excess / extra",
    "susceptible": "vulnerable / prone to",
    "sustain": "maintain / support",
    "symbiosis": "mutual benefit / interdependence",
    "synthesis": "combination / blend",
    "tackle": "address / deal with",
    "tangible": "real / physical",
    "temperate": "mild / moderate",
    "tenacious": "determined / persistent",
    "tentative": "uncertain / provisional",
    "terminate": "end / conclude",
    "terrain": "landscape / ground",
    "terrestrial": "land-based / earthly",
    "thrive": "flourish / prosper",
    "thwart": "prevent / block",
    "toxic": "poisonous / harmful",
    "trait": "characteristic / feature",
    "transcend": "go beyond / surpass",
    "transient": "temporary / short-lived",
    "transition": "shift / changeover",
    "transmit": "send / pass on",
    "transparent": "clear / open",
    "trigger": "cause / set off",
    "trivial": "minor / unimportant",
    "turbulent": "stormy / unstable",
    "ubiquitous": "everywhere / omnipresent",
    "unanimous": "in full agreement / united",
    "undergo": "experience / go through",
    "undermine": "weaken / sabotage",
    "underlying": "basic / hidden",
    "undertake": "take on / carry out",
    "unearth": "dig up / uncover",
    "unprecedented": "never seen before / unmatched",
    "uphold": "maintain / support",
    "utilise": "use / employ",
    "vague": "unclear / ambiguous",
    "vanish": "disappear / fade away",
    "verify": "confirm / check",
    "viable": "feasible / workable",
    "violate": "break / breach",
    "volatile": "unstable / unpredictable",
    "vulnerable": "at risk / exposed",
    "wane": "decline / fade",
    "warrant": "justify / call for",
    "widespread": "common / prevalent",
    "withstand": "resist / endure",
    "yield": "produce / give way",
}

# 182 freshly authored, zero-Chinglish Academic IELTS 7.5 Writing chunks
# Tuple: (Unit, Word, IPA, POS, Definition, Paraphrase, Example)
WRITING_CORE_SEEDS: List[Tuple[str, str, str, str, str, str, str]] = [
    # --- Task 1: Trends & Data (24) ---
    ("Task 1: Trends & Data", "fluctuate", "/ˈflʌktʃueɪt/", "v.", "波动；起伏不定", "vary / rise and fall", "Electricity demand tended to fluctuate sharply between winter and summer."),
    ("Task 1: Trends & Data", "reach a plateau", "/riːtʃ ə ˈplætəʊ/", "phr.", "趋于平稳；进入平台期", "level off / stabilise", "After five years of rapid growth, smartphone sales began to reach a plateau."),
    ("Task 1: Trends & Data", "surge", "/sɜːdʒ/", "v.", "激增；急剧上升", "soar / rise sharply", "Renewable energy investment is projected to surge over the next decade."),
    ("Task 1: Trends & Data", "plummet", "/ˈplʌmɪt/", "v.", "暴跌；骤降", "plunge / drop sharply", "Print newspaper circulation began to plummet after 2008."),
    ("Task 1: Trends & Data", "account for", "/əˈkaʊnt fɔː/", "phr.", "占（……比例）；解释", "make up / represent", "Transport and heating together account for nearly half of urban emissions."),
    ("Task 1: Trends & Data", "overtake", "/ˌəʊvəˈteɪk/", "v.", "超过；赶超", "surpass / outstrip", "Solar power is expected to overtake coal in total capacity by 2030."),
    ("Task 1: Trends & Data", "remain stagnant", "/rɪˈmeɪn ˈstæɡnənt/", "phr.", "停滞不前", "stay flat / remain unchanged", "Real wages in the manufacturing sector remained stagnant throughout the decade."),
    ("Task 1: Trends & Data", "peak at", "/piːk æt/", "phr.", "达到峰值", "reach a high of / top out at", "Visitor numbers peaked at 4.2 million in August before declining steadily."),
    ("Task 1: Trends & Data", "outnumber", "/ˌaʊtˈnʌmbə/", "v.", "在数量上超过", "exceed in number", "Female graduates now outnumber male graduates in several healthcare fields."),
    ("Task 1: Trends & Data", "a marginal increase", "/ə ˈmɑːdʒɪnl ˈɪnkriːs/", "phr.", "小幅增长", "a slight rise / modest growth", "The chart shows only a marginal increase in rail ridership between 2015 and 2020."),
    ("Task 1: Trends & Data", "a substantial proportion", "/ə səbˈstænʃl prəˈpɔːʃn/", "phr.", "相当大的比例", "a large share / significant part", "A substantial proportion of household waste still ends up in landfill sites."),
    ("Task 1: Trends & Data", "a stark contrast", "/ə stɑːk ˈkɒntrɑːst/", "phr.", "鲜明对比", "a sharp difference / clear divide", "There is a stark contrast between rural and metropolitan broadband speeds."),
    ("Task 1: Trends & Data", "mirror the trend", "/ˈmɪrə ðə trend/", "phr.", "呈现相同趋势", "follow a similar pattern", "Spending on online courses closely mirrored the trend in remote employment."),
    ("Task 1: Trends & Data", "decline steadily", "/dɪˈklaɪn ˈstedɪli/", "phr.", "稳步下降", "fall gradually / drop steadily", "Smoking rates among young adults declined steadily over the twenty-year period."),
    ("Task 1: Trends & Data", "exceed expectations", "/ɪkˈsiːd ˌekspekˈteɪʃnz/", "phr.", "超出预期", "surpass forecasts / outperform", "Export volumes exceeded expectations despite higher shipping costs."),
    ("Task 1: Trends & Data", "a twofold rise", "/ə ˈtuːfəʊld raɪz/", "phr.", "两倍增长", "a doubling / 100% increase", "The survey recorded a twofold rise in cycling commuters over ten years."),
    ("Task 1: Trends & Data", "hover around", "/ˈhɒvər əˈraʊnd/", "phr.", "在……上下徘徊", "stay near / fluctuate around", "Unemployment hovered around four per cent for most of the period."),
    ("Task 1: Trends & Data", "level off", "/ˈlevl ɒf/", "phr.", "趋于平稳", "stabilise / plateau", "Population growth in several European cities has begun to level off."),
    ("Task 1: Trends & Data", "dip slightly", "/dɪp ˈslaɪtli/", "phr.", "小幅回落", "drop briefly / fall modestly", "Tourism revenue dipped slightly in 2019 before recovering the next spring."),
    ("Task 1: Trends & Data", "widening gap", "/ˈwaɪdnɪŋ ɡæp/", "phr.", "不断扩大的差距", "growing disparity / rising divide", "The graph highlights a widening gap between top and median household incomes."),
    ("Task 1: Trends & Data", "upward trajectory", "/ˈʌpwəd trəˈdʒektəri/", "phr.", "上升轨迹；上扬趋势", "rising trend / upward path", "Electric vehicle registrations followed a steep upward trajectory after 2020."),
    ("Task 1: Trends & Data", "undergo redevelopment", "/ˌʌndəˈɡəʊ ˌriːdɪˈveləpmənt/", "phr.", "经历改建/重新开发", "be renovated / be transformed", "The old dockland area underwent major redevelopment into pedestrian parks."),
    ("Task 1: Trends & Data", "give way to", "/ɡɪv weɪ tuː/", "phr.", "被……取代；让位于", "be replaced by / make room for", "Farmland along the northern edge gave way to a new residential estate."),
    ("Task 1: Trends & Data", "negligible share", "/ˈneɡlɪdʒəbl ʃeə/", "phr.", "微乎其微的份额", "tiny proportion / minimal part", "Coal represented a negligible share of national electricity generation by 2024."),

    # --- Education (20) ---
    ("Education", "holistic development", "/həʊˈlɪstɪk dɪˈveləpmənt/", "phr.", "全面发展", "well-rounded growth", "Schools should prioritise holistic development rather than test scores alone."),
    ("Education", "critical thinking", "/ˈkrɪtɪkl ˈθɪŋkɪŋ/", "phr.", "批判性思维", "analytical reasoning", "University seminars encourage critical thinking through open debate."),
    ("Education", "vocational training", "/vəʊˈkeɪʃənl ˈtreɪnɪŋ/", "phr.", "职业培训", "practical job training", "Investing in vocational training helps bridge the gap between school and industry."),
    ("Education", "academic attainment", "/ˌækəˈdemɪk əˈteɪnmənt/", "phr.", "学业成绩；学术成就", "educational achievement", "Family reading habits strongly influence early academic attainment."),
    ("Education", "rote learning", "/rəʊt ˈlɜːnɪŋ/", "phr.", "死记硬背", "memorisation by repetition", "Over-reliance on rote learning can stifle curiosity and creativity."),
    ("Education", "bridge the gap", "/brɪdʒ ðə ɡæp/", "phr.", "弥合差距", "narrow the divide / close the gap", "Public scholarships can bridge the gap between affluent and disadvantaged students."),
    ("Education", "nurture creativity", "/ˈnɜːtʃə ˌkriːeɪˈtɪvəti/", "phr.", "培养创造力", "foster imagination / cultivate talent", "Arts programmes play a crucial role in helping schools nurture creativity."),
    ("Education", "equal access to education", "/ˈiːkwəl ˈækses/", "phr.", "平等受教育机会", "fair educational opportunity", "Governments must guarantee equal access to education in remote regions."),
    ("Education", "peer pressure", "/pɪə ˈpreʃə/", "phr.", "同辈压力", "social pressure from peers", "Adolescents are often highly susceptible to peer pressure at school."),
    ("Education", "lifelong learning", "/ˈlaɪflɒŋ ˈlɜːnɪŋ/", "phr.", "终身学习", "continuous education", "Rapid technological change has made lifelong learning indispensable for workers."),
    ("Education", "curriculum reform", "/kəˈrɪkjələm rɪˈfɔːm/", "phr.", "课程改革", "syllabus overhaul", "Curriculum reform should integrate digital literacy alongside core subjects."),
    ("Education", "employable skills", "/ɪmˈplɔɪəbl skɪlz/", "phr.", "就业技能", "job-ready competencies", "Internships equip university students with practical, employable skills."),
    ("Education", "extra-curricular activities", "/ˌekstrə kəˈrɪkjələ/", "phr.", "课外活动", "after-school programmes", "Extra-curricular activities build teamwork and resilience outside the classroom."),
    ("Education", "fulfil one's potential", "/fʊlˈfɪl wʌnz pəˈtenʃl/", "phr.", "发挥潜力", "realise one's capabilities", "Mentoring schemes enable talented youths to fulfil their potential."),
    ("Education", "digital literacy", "/ˈdɪdʒɪtl ˈlɪtərəsi/", "phr.", "数字素养", "technological competence", "Schools need to teach digital literacy so teenagers can spot online falsehoods."),
    ("Education", "tuition fees", "/tjuˈɪʃn fiːz/", "phr.", "学费", "university charges / course costs", "Steep tuition fees can deter low-income applicants from pursuing postgraduate degrees."),
    ("Education", "standardised testing", "/ˈstændədaɪzd ˈtestɪŋ/", "phr.", "标准化考试", "uniform exams", "Critics warn that excessive standardised testing narrows classroom instruction."),
    ("Education", "cultivate curiosity", "/ˈkʌltɪveɪt ˌkjʊəriˈɒsəti/", "phr.", "培养好奇心", "spark inquisitiveness / foster interest", "Project-based lessons help primary teachers cultivate curiosity early on."),
    ("Education", "academic integrity", "/ˌækəˈdemɪk ɪnˈteɡrəti/", "phr.", "学术诚信", "scholarly honesty", "Universities are updating guidelines to uphold academic integrity in the AI era."),
    ("Education", "educational disparity", "/ˌedʒuˈkeɪʃənl dɪˈspærəti/", "phr.", "教育差距", "inequality in schooling", "Targeted funding for rural schools can reduce regional educational disparity."),

    # --- Technology & AI (20) ---
    ("Technology & AI", "cutting-edge", "/ˌkʌtɪŋ ˈedʒ/", "adj.", "前沿的；尖端的", "state-of-the-art / advanced", "Cutting-edge diagnostic software helps clinicians detect illness earlier."),
    ("Technology & AI", "automation", "/ˌɔːtəˈmeɪʃn/", "n.", "自动化", "mechanisation / automated systems", "Widespread automation is reshaping routine administrative and factory roles."),
    ("Technology & AI", "digital divide", "/ˈdɪdʒɪtl dɪˈvaɪd/", "phr.", "数字鸿沟", "technology access gap", "Affordable broadband is essential for narrowing the digital divide."),
    ("Technology & AI", "data privacy", "/ˈdeɪtə ˈprɪvəsi/", "phr.", "数据隐私", "personal information security", "Stricter legislation is required to safeguard citizens' data privacy online."),
    ("Technology & AI", "double-edged sword", "/ˌdʌbl edʒd ˈsɔːd/", "phr.", "双刃剑", "mixed blessing", "Generative artificial intelligence is a double-edged sword for modern journalism."),
    ("Technology & AI", "over-reliance on", "/ˌəʊvə rɪˈlaɪəns ɒn/", "phr.", "过度依赖", "excessive dependence on", "Over-reliance on navigation apps may weaken people's spatial awareness."),
    ("Technology & AI", "streamline processes", "/ˈstriːmlaɪn ˈprəʊsesɪz/", "phr.", "简化流程；提高效率", "simplify workflows / boost efficiency", "Cloud platforms allow small firms to streamline processes and cut overheads."),
    ("Technology & AI", "cybersecurity threat", "/ˌsaɪbəsɪˈkjʊərəti θret/", "phr.", "网络安全威胁", "online security risk", "Hospitals face growing cybersecurity threats as records move online."),
    ("Technology & AI", "render obsolete", "/ˈrendər ˌɒbsəˈliːt/", "phr.", "使……过时淘汰", "make outdated / replace", "Streaming platforms have largely rendered physical media obsolete."),
    ("Technology & AI", "unprecedented pace", "/ʌnˈpresɪdentɪd peɪs/", "phr.", "前所未有的速度", "unmatched speed", "Digital tools are evolving at an unprecedented pace across every industry."),
    ("Technology & AI", "foster innovation", "/ˈfɒstər ˌɪnəˈveɪʃn/", "phr.", "促进创新", "encourage new ideas / drive R&D", "Public research grants help universities foster innovation in clean energy."),
    ("Technology & AI", "algorithmic bias", "/ˌælɡəˈrɪðmɪk ˈbaɪəs/", "phr.", "算法偏见", "automated discrimination", "Regulators are increasingly concerned about algorithmic bias in hiring tools."),
    ("Technology & AI", "technological breakthrough", "/ˌteknəˈlɒdʒɪkl ˈbreɪkθruː/", "phr.", "技术突破", "scientific milestone / major advance", "Battery storage represents a crucial technological breakthrough for clean grids."),
    ("Technology & AI", "displace workers", "/dɪsˈpleɪs ˈwɜːkəz/", "phr.", "取代劳动者（导致失业）", "replace employees / eliminate jobs", "While robotics may displace workers in assembly lines, it also creates technical roles."),
    ("Technology & AI", "instant connectivity", "/ˈɪnstənt ˌkɒnekˈtɪvəti/", "phr.", "即时互联", "immediate online access", "Instant connectivity enables global research teams to share findings in real time."),
    ("Technology & AI", "ethical safeguards", "/ˈeθɪkl ˈseɪfɡɑːdz/", "phr.", "伦理保障措施", "moral guardrails / ethical rules", "Medical AI tools must operate under rigorous ethical safeguards before deployment."),
    ("Technology & AI", "face-to-face interaction", "/ˌfeɪs tə ˈfeɪs ˌɪntərˈækʃn/", "phr.", "面对面交流", "in-person communication", "Messaging platforms are convenient, yet they cannot fully replace face-to-face interaction."),
    ("Technology & AI", "screen dependency", "/skriːn dɪˈpendənsi/", "phr.", "屏幕依赖", "excessive device reliance", "Paediatricians have warned about rising screen dependency among young children."),
    ("Technology & AI", "surveillance technology", "/sɜːˈveɪləns tekˈnɒlədʒi/", "phr.", "监控技术", "monitoring systems", "Cities must balance public safety against the misuse of surveillance technology."),
    ("Technology & AI", "scientific literacy", "/ˌsaɪənˈtɪfɪk ˈlɪtərəsi/", "phr.", "科学素养", "understanding of science", "Higher scientific literacy helps voters assess climate and public health claims."),

    # --- Environment (20) ---
    ("Environment", "carbon footprint", "/ˈkɑːbən ˈfʊtprɪnt/", "phr.", "碳足迹", "greenhouse-gas impact", "Choosing rail travel over short-haul flights sharply reduces one's carbon footprint."),
    ("Environment", "renewable energy", "/rɪˈnjuːəbl ˈenədʒi/", "phr.", "可再生能源", "clean / sustainable power", "Transitioning to renewable energy is crucial for meeting climate targets."),
    ("Environment", "curb emissions", "/kɜːb ɪˈmɪʃnz/", "phr.", "遏制排放", "cut / limit pollution", "Congestion charges have proved effective in helping cities curb emissions."),
    ("Environment", "sustainable development", "/səˈsteɪnəbl dɪˈveləpmənt/", "phr.", "可持续发展", "eco-conscious growth", "True sustainable development balances economic prosperity with ecological limits."),
    ("Environment", "mitigate climate change", "/ˈmɪtɪɡeɪt ˈklaɪmət tʃeɪndʒ/", "phr.", "缓解气候变化", "lessen global warming", "Reforestation projects play a vital role in efforts to mitigate climate change."),
    ("Environment", "irreversible damage", "/ˌɪrɪˈvɜːsəbl ˈdæmɪdʒ/", "phr.", "不可逆转的损害", "permanent harm", "Unchecked ocean warming threatens to inflict irreversible damage on coral reefs."),
    ("Environment", "wreak havoc on", "/riːk ˈhævək ɒn/", "phr.", "对……造成严重破坏", "devastate / severely damage", "Prolonged droughts can wreak havoc on agricultural yields and food security."),
    ("Environment", "deplete natural resources", "/dɪˈpliːt ˈnætʃrəl rɪˈsɔːsɪz/", "phr.", "消耗自然资源", "exhaust finite resources", "Unsustainable consumption continues to deplete natural resources worldwide."),
    ("Environment", "ecological balance", "/ˌiːkəˈlɒdʒɪkl ˈbæləns/", "phr.", "生态平衡", "environmental equilibrium", "Removing an apex predator can quickly disrupt the local ecological balance."),
    ("Environment", "biodegradable packaging", "/ˌbaɪəʊdɪˈɡreɪdəbl ˈpækɪdʒɪŋ/", "phr.", "可生物降解包装", "compostable / eco-friendly wrapping", "Supermarkets are facing pressure to adopt biodegradable packaging."),
    ("Environment", "habitat loss", "/ˈhæbɪtæt lɒs/", "phr.", "栖息地丧失", "destruction of natural homes", "Rapid urban sprawl remains a primary driver of wildlife habitat loss."),
    ("Environment", "pose a threat to", "/pəʊz ə θret tuː/", "phr.", "对……构成威胁", "endanger / jeopardise", "Microplastics pose a serious threat to marine food chains."),
    ("Environment", "fossil fuels", "/ˈfɒsl fjuːəlz/", "phr.", "化石燃料", "coal, oil, and natural gas", "Phasing out subsidies for fossil fuels accelerates investment in wind power."),
    ("Environment", "urban sprawl", "/ˈɜːbən sprɔːl/", "phr.", "城市无序扩张", "uncontrolled city expansion", "Unchecked urban sprawl increases car dependency and encroaches on farmland."),
    ("Environment", "circular economy", "/ˈsɜːkjʊlər ɪˈkɒnəmi/", "phr.", "循环经济", "reuse-and-recycle model", "A circular economy designs electronics to be repaired rather than discarded."),
    ("Environment", "water scarcity", "/ˈwɔːtə ˈskeəsəti/", "phr.", "水资源短缺", "freshwater shortage", "Drip irrigation helps arid regions cope with intensifying water scarcity."),
    ("Environment", "single-use plastics", "/ˌsɪŋɡl juːs ˈplæstɪks/", "phr.", "一次性塑料", "disposable plastic items", "National bans on single-use plastics have cut coastal litter noticeably."),
    ("Environment", "extreme weather events", "/ɪkˈstriːm ˈweðər ɪˈvents/", "phr.", "极端天气事件", "severe storms and heatwaves", "Insuring coastal homes has grown costlier due to extreme weather events."),
    ("Environment", "green infrastructure", "/ɡriːn ˈɪnfrəstrʌktʃə/", "phr.", "绿色基础设施", "eco-friendly urban planning", "Tree-lined avenues and permeable pavements are vital forms of green infrastructure."),
    ("Environment", "deforestation", "/ˌdiːˌfɒrɪˈsteɪʃn/", "n.", "森林砍伐", "forest clearance / logging", "Strict supply-chain rules can slow tropical deforestation linked to ranching."),

    # --- Government & Law (20) ---
    ("Government & Law", "allocate funds", "/ˈæləkeɪt fʌndz/", "phr.", "拨款；分配资金", "assign budget / distribute money", "Authorities should allocate more funds to preventative healthcare."),
    ("Government & Law", "enforce regulations", "/ɪnˈfɔːs ˌreɡjʊˈleɪʃnz/", "phr.", "执行法规", "apply rules / uphold laws", "Passing strict safety standards means little unless inspectors enforce regulations."),
    ("Government & Law", "public expenditure", "/ˈpʌblɪk ɪkˈspendɪtʃə/", "phr.", "公共开支", "government spending", "Ageing demographics will place heavier pressure on public expenditure."),
    ("Government & Law", "enact legislation", "/ɪˈnækt ˌledʒɪsˈleɪʃn/", "phr.", "立法；颁布法律", "pass laws / introduce statutes", "Lawmakers must enact legislation to regulate online disinformation."),
    ("Government & Law", "act as a deterrent", "/ækt æz ə dɪˈterənt/", "phr.", "起到威慑作用", "discourage wrongdoing", "Heavier financial penalties can act as a deterrent against corporate pollution."),
    ("Government & Law", "rehabilitation programme", "/ˌriːəˌbɪlɪˈteɪʃn ˈprəʊɡræm/", "phr.", "改造/康复项目", "reintegration scheme", "Evidence suggests rehabilitation programmes reduce reoffending rates."),
    ("Government & Law", "abide by the law", "/əˈbaɪd baɪ ðə lɔː/", "phr.", "遵守法律", "obey regulations / comply", "A fair justice system encourages citizens to abide by the law."),
    ("Government & Law", "infringe upon rights", "/ɪnˈfrɪndʒ əˈpɒn raɪts/", "phr.", "侵犯权利", "violate / encroach on freedoms", "Mass surveillance cameras risk infringing upon individuals' privacy rights."),
    ("Government & Law", "raise public awareness", "/reɪz ˈpʌblɪk əˈweənəs/", "phr.", "提高公众意识", "educate the public / promote awareness", "Community campaigns can raise public awareness of water conservation."),
    ("Government & Law", "subsidise public transport", "/ˈsʌbsɪdaɪz ˈpʌblɪk ˈtrænspɔːt/", "phr.", "补贴公共交通", "fund mass transit", "Governments can subsidise public transport to ease peak-hour congestion."),
    ("Government & Law", "social cohesion", "/ˈsəʊʃl kəʊˈhiːʒn/", "phr.", "社会凝聚力", "community unity / solidarity", "Accessible public parks and libraries strengthen local social cohesion."),
    ("Government & Law", "accountability", "/əˌkaʊntəˈbɪləti/", "n.", "问责制；责任感", "transparency / responsibility", "Independent audits improve financial accountability in public institutions."),
    ("Government & Law", "financial incentives", "/faɪˈnænʃl ɪnˈsentɪvz/", "phr.", "财政激励措施", "tax breaks / subsidies", "Governments can offer financial incentives for households installing heat pumps."),
    ("Government & Law", "juvenile delinquency", "/ˈdʒuːvənaɪl dɪˈlɪŋkwənsi/", "phr.", "青少年犯罪", "youth offending", "After-school sports clubs help prevent juvenile delinquency in deprived areas."),
    ("Government & Law", "stringent penalties", "/ˈstrɪndʒənt ˈpenəltiz/", "phr.", "严厉处罚", "tough fines / harsh sanctions", "Stringent penalties for drink-driving have lowered road fatalities substantially."),
    ("Government & Law", "public-private partnership", "/ˌpʌblɪk ˈpraɪvət ˈpɑːtnəʃɪp/", "phr.", "公私合作模式", "state-business collaboration", "A public-private partnership can speed up renewable grid construction."),
    ("Government & Law", "taxpayer money", "/ˈtækspeɪə ˈmʌni/", "phr.", "纳税人的钱", "public funds / state revenue", "Critics question whether taxpayer money should subsidise prestige sports stadiums."),
    ("Government & Law", "social safety net", "/ˈsəʊʃl ˈseɪfti net/", "phr.", "社会保障网", "welfare support system", "A robust social safety net cushions households during economic downturns."),
    ("Government & Law", "civic responsibility", "/ˈsɪvɪk rɪˌspɒnsəˈbɪləti/", "phr.", "公民责任", "community duty", "Volunteering teaches young citizens a strong sense of civic responsibility."),
    ("Government & Law", "regulatory oversight", "/ˈreɡjʊlətəri ˈəʊvəsaɪt/", "phr.", "监管审查", "official supervision", "Financial markets require transparent regulatory oversight to protect savers."),

    # --- Economy & Work (20) ---
    ("Economy & Work", "alleviate poverty", "/əˈliːvieɪt ˈpɒvəti/", "phr.", "缓解贫困", "reduce / ease poverty", "Targeted investment in rural infrastructure can help alleviate poverty."),
    ("Economy & Work", "economic disparity", "/ˌiːkəˈnɒmɪk dɪˈspærəti/", "phr.", "经济差距", "wealth gap / income inequality", "Rising housing costs have deepened economic disparity in major capitals."),
    ("Economy & Work", "work-life balance", "/ˌwɜːk laɪf ˈbæləns/", "phr.", "工作与生活平衡", "equilibrium between job and personal life", "Flexible schedules enable parents to maintain a healthier work-life balance."),
    ("Economy & Work", "job satisfaction", "/dʒɒb ˌsætɪsˈfækʃn/", "phr.", "工作满意度", "workplace fulfilment", "Autonomy and recognition often contribute more to job satisfaction than pay alone."),
    ("Economy & Work", "boost productivity", "/buːst ˌprɒdʌkˈtɪvəti/", "phr.", "提高生产力", "increase output / enhance efficiency", "Investing in staff training can significantly boost productivity."),
    ("Economy & Work", "brain drain", "/ˈbreɪn dreɪn/", "phr.", "人才流失", "emigration of skilled workers", "Competitive research funding helps developing nations reverse brain drain."),
    ("Economy & Work", "cut-throat competition", "/ˈkʌt θrəʊt ˌkɒmpəˈtɪʃn/", "phr.", "激烈竞争", "fierce / intense rivalry", "Cut-throat competition in retail has forced many independent shops to close."),
    ("Economy & Work", "disposable income", "/dɪˈspəʊzəbl ˈɪnkʌm/", "phr.", "可支配收入", "spending money after tax", "Higher disposable income often leads to increased demand for leisure travel."),
    ("Economy & Work", "stimulate economic growth", "/ˈstɪmjʊleɪt ˌiːkəˈnɒmɪk ɡrəʊθ/", "phr.", "刺激经济增长", "drive / boost the economy", "Infrastructure investment can create jobs and stimulate economic growth."),
    ("Economy & Work", "cost of living", "/kɒst əv ˈlɪvɪŋ/", "phr.", "生活成本", "everyday living expenses", "Young professionals are leaving capital cities due to the rising cost of living."),
    ("Economy & Work", "career progression", "/kəˈrɪə prəˈɡreʃn/", "phr.", "职业晋升", "professional advancement", "Clear opportunities for career progression improve employee retention."),
    ("Economy & Work", "gig economy", "/ɡɪɡ ɪˈkɒnəmi/", "phr.", "零工经济", "freelance / platform-based work", "The gig economy offers flexibility but often lacks stable sick pay and pensions."),
    ("Economy & Work", "upward mobility", "/ˈʌpwəd məʊˈbɪləti/", "phr.", "阶层向上流动", "socio-economic advancement", "Affordable higher education remains a key driver of upward mobility."),
    ("Economy & Work", "remote working", "/rɪˈməʊt ˈwɜːkɪŋ/", "phr.", "远程办公", "telecommuting / working from home", "Remote working cuts daily commuting hours but can blur personal boundaries."),
    ("Economy & Work", "economic downturn", "/ˌiːkəˈnɒmɪk ˈdaʊntɜːn/", "phr.", "经济低迷/衰退", "recession / economic slowdown", "Small hospitality businesses are especially vulnerable during an economic downturn."),
    ("Economy & Work", "consumer confidence", "/kənˈsjuːmə ˈkɒnfɪdəns/", "phr.", "消费者信心", "buyer optimism", "Persistent inflation tends to erode consumer confidence and household spending."),
    ("Economy & Work", "wage stagnation", "/weɪdʒ stæɡˈneɪʃn/", "phr.", "工资停滞", "flat pay growth", "Prolonged wage stagnation makes saving for a house deposit harder for graduates."),
    ("Economy & Work", "entrepreneurial spirit", "/ˌɒntrəprəˈnɜːriəl ˈspɪrɪt/", "phr.", "创业精神", "business initiative", "Accessible micro-loans encourage entrepreneurial spirit in regional towns."),
    ("Economy & Work", "corporate social responsibility", "/ˈkɔːpərət ˈsəʊʃl/", "phr.", "企业社会责任", "ethical business practice", "Modern consumers increasingly favour brands that take corporate social responsibility seriously."),
    ("Economy & Work", "living standards", "/ˈlɪvɪŋ ˈstændədz/", "phr.", "生活水平", "quality of life / material wellbeing", "Industrialisation lifted living standards across East Asia within two generations."),

    # --- Health & Ageing (18) ---
    ("Health & Ageing", "sedentary lifestyle", "/ˈsedntri ˈlaɪfstaɪl/", "phr.", "久坐不动的生活方式", "physically inactive routine", "Desk jobs and screen entertainment have normalised a sedentary lifestyle."),
    ("Health & Ageing", "ageing population", "/ˈeɪdʒɪŋ ˌpɒpjʊˈleɪʃn/", "phr.", "人口老龄化", "demographic ageing", "An ageing population creates rising demand for geriatric healthcare."),
    ("Health & Ageing", "life expectancy", "/laɪf ɪkˈspektənsi/", "phr.", "预期寿命", "average lifespan", "Advances in sanitation and medicine have dramatically raised life expectancy."),
    ("Health & Ageing", "preventative healthcare", "/prɪˈventətɪv ˈhelθkeə/", "phr.", "预防性医疗保健", "proactive health measures", "Preventative healthcare reduces long-term pressure on public hospitals."),
    ("Health & Ageing", "mental wellbeing", "/ˈmentl ˌwelˈbiːɪŋ/", "phr.", "心理健康", "psychological health", "Regular access to green spaces has measurable benefits for mental wellbeing."),
    ("Health & Ageing", "chronic illness", "/ˈkrɒnɪk ˈɪlnəs/", "phr.", "慢性疾病", "long-term medical condition", "Poor diets contribute heavily to chronic illnesses such as heart disease."),
    ("Health & Ageing", "strain on healthcare", "/streɪn ɒn ˈhelθkeə/", "phr.", "对医疗体系的压力", "burden on medical services", "Rising obesity rates place a considerable strain on healthcare budgets."),
    ("Health & Ageing", "social isolation", "/ˈsəʊʃl ˌaɪsəˈleɪʃn/", "phr.", "社会孤立", "loneliness / disconnection", "Community centres help prevent social isolation among retired residents."),
    ("Health & Ageing", "nutritional value", "/njuːˈtrɪʃənl ˈvæljuː/", "phr.", "营养价值", "health / dietary worth", "Ultra-processed snacks typically offer high calories but low nutritional value."),
    ("Health & Ageing", "relieve financial burden", "/rɪˈliːv faɪˈnænʃl ˈbɜːdn/", "phr.", "减轻经济负担", "ease monetary pressure", "Subsidised childcare can relieve the financial burden on working families."),
    ("Health & Ageing", "public health campaign", "/ˈpʌblɪk helθ kæmˈpeɪn/", "phr.", "公共卫生宣传活动", "health awareness drive", "Clear labelling and public health campaigns have curbed sugary drink sales."),
    ("Health & Ageing", "sleep deprivation", "/sliːp ˌdeprɪˈveɪʃn/", "phr.", "睡眠不足", "chronic lack of sleep", "Prolonged sleep deprivation impairs both memory consolidation and immunity."),
    ("Health & Ageing", "intergenerational gap", "/ˌɪntədʒenəˈreɪʃənl ɡæp/", "phr.", "代际鸿沟", "generation divide", "Shared community gardening schemes help bridge the intergenerational gap."),
    ("Health & Ageing", "assisted living", "/əˈsɪstɪd ˈlɪvɪŋ/", "phr.", "辅助生活养老服务", "supported elderly housing", "Ageing societies need affordable assisted living options near family networks."),
    ("Health & Ageing", "obesity epidemic", "/əʊˈbiːsəti ˌepɪˈdemɪk/", "phr.", "肥胖流行趋势", "widespread weight crisis", "Addressing the obesity epidemic requires urban walkability as well as diet reform."),
    ("Health & Ageing", "workplace burnout", "/ˈwɜːkpleɪs ˈbɜːnaʊt/", "phr.", "职场倦怠", "chronic job exhaustion", "Always-on email culture has sharply increased rates of workplace burnout."),
    ("Health & Ageing", "early intervention", "/ˈɜːli ˌɪntəˈvenʃn/", "phr.", "早期干预", "prompt early support", "Early intervention in adolescent anxiety improves long-term recovery markedly."),
    ("Health & Ageing", "elderly care", "/ˈeldəli keə/", "phr.", "养老照护", "senior support services", "Shrinking family sizes have shifted more elderly care onto state services."),

    # --- Culture & Media (18) ---
    ("Culture & Media", "cultural heritage", "/ˈkʌltʃrəl ˈherɪtɪdʒ/", "phr.", "文化遗产", "historic traditions and sites", "Preserving historic architecture safeguards a city's cultural heritage."),
    ("Culture & Media", "cultural homogenisation", "/ˈkʌltʃrəl həˌmɒdʒənaɪˈzeɪʃn/", "phr.", "文化同质化", "loss of local distinctiveness", "Critics argue that global retail chains accelerate cultural homogenisation."),
    ("Culture & Media", "misinformation", "/ˌmɪsɪnfəˈmeɪʃn/", "n.", "虚假/误导信息", "false information / falsehoods", "Rapid sharing on social platforms amplifies medical misinformation."),
    ("Culture & Media", "sensationalist headlines", "/senˈseɪʃənəlɪst ˈhedlaɪnz/", "phr.", "哗众取宠的标题", "clickbait / exaggerated titles", "Online outlets rely on sensationalist headlines to attract clicks."),
    ("Culture & Media", "broaden one's horizons", "/ˈbrɔːdn wʌnz həˈraɪznz/", "phr.", "开阔眼界", "expand one's worldview", "Studying abroad helps young people broaden their horizons and build empathy."),
    ("Culture & Media", "sense of belonging", "/sens əv bɪˈlɒŋɪŋ/", "phr.", "归属感", "feeling of community / connection", "Local festivals foster a shared sense of belonging among diverse neighbours."),
    ("Culture & Media", "consumerist culture", "/kənˈsjuːmərɪst ˈkʌltʃə/", "phr.", "消费主义文化", "materialistic society", "Aggressive advertising fuels a consumerist culture driven by impulse buying."),
    ("Culture & Media", "erode traditional values", "/ɪˈrəʊd trəˈdɪʃənl ˈvæljuːz/", "phr.", "削弱传统价值观", "weaken cultural customs", "Some elders worry that rapid urbanisation may erode traditional values."),
    ("Culture & Media", "objective reporting", "/əbˈdʒektɪv rɪˈpɔːtɪŋ/", "phr.", "客观报道", "impartial / unbiased journalism", "An informed democracy depends on independent, objective reporting."),
    ("Culture & Media", "mass tourism", "/mæs ˈtʊərɪzəm/", "phr.", "大众旅游", "large-scale tourism", "Unregulated mass tourism can overwhelm fragile historic neighbourhoods."),
    ("Culture & Media", "linguistic diversity", "/lɪŋˈɡwɪstɪk daɪˈvɜːsəti/", "phr.", "语言多样性", "variety of languages", "Recording endangered dialects helps preserve global linguistic diversity."),
    ("Culture & Media", "echo chamber", "/ˈekəʊ ˈtʃeɪmbə/", "phr.", "信息茧房；回音室", "closed opinion bubble", "Recommendation feeds can trap online users inside an ideological echo chamber."),
    ("Culture & Media", "targeted advertising", "/ˈtɑːɡɪtɪd ˈædvətaɪzɪŋ/", "phr.", "精准定向广告", "personalised ads", "Targeted advertising relies heavily on tracking browsing behaviour across apps."),
    ("Culture & Media", "cultural identity", "/ˈkʌltʃrəl aɪˈdentəti/", "phr.", "文化认同", "shared cultural heritage", "Traditional music and cuisine play a vital part in sustaining cultural identity."),
    ("Culture & Media", "editorial independence", "/ˌedɪˈtɔːriəl ˌɪndɪˈpendəns/", "phr.", "编辑独立性", "press autonomy", "Commercial sponsorships should never compromise a newspaper's editorial independence."),
    ("Culture & Media", "celebrity endorsement", "/səˈlebrəti ɪnˈdɔːsmənt/", "phr.", "名人代言", "famous-figure promotion", "Celebrity endorsement can boost brand visibility, though shoppers grow sceptical."),
    ("Culture & Media", "cross-cultural exchange", "/ˌkrɒs ˈkʌltʃrəl ɪksˈtʃeɪndʒ/", "phr.", "跨文化交流", "intercultural dialogue", "International film festivals encourage meaningful cross-cultural exchange."),
    ("Culture & Media", "public funding for arts", "/ˈpʌblɪk ˈfʌndɪŋ/", "phr.", "公共艺术资助", "state arts grants", "Supporters maintain that public funding for arts enriches civic life for everyone."),

    # --- Argument & Hedging (22) ---
    ("Argument & Hedging", "exacerbate the problem", "/ɪɡˈzæsəbeɪt ðə ˈprɒbləm/", "phr.", "使问题恶化", "aggravate / worsen the issue", "Building wider urban roads often exacerbates traffic congestion in the long run."),
    ("Argument & Hedging", "a viable alternative", "/ə ˈvaɪəbl ɔːlˈtɜːnətɪv/", "phr.", "可行的替代方案", "a practical / workable option", "Electric buses now represent a viable alternative to diesel city fleets."),
    ("Argument & Hedging", "outweigh the drawbacks", "/ˌaʊtˈweɪ ðə ˈdrɔːbæks/", "phr.", "利大于弊", "exceed the disadvantages", "For most commuters, the benefits of remote work outweigh the drawbacks."),
    ("Argument & Hedging", "address the root cause", "/əˈdres ðə ruːt kɔːz/", "phr.", "解决根本原因", "tackle the underlying source", "Long-term solutions must address the root cause rather than merely the symptoms."),
    ("Argument & Hedging", "it is widely acknowledged", "/ˈwaɪdli əkˈnɒlɪdʒd/", "phr.", "普遍认为；公认", "generally recognised / accepted", "It is widely acknowledged that early childhood education yields lifelong gains."),
    ("Argument & Hedging", "to a certain extent", "/tuː ə ˈsɜːtn ɪkˈstent/", "phr.", "在某种程度上", "partially / up to a point", "While taxation helps curb waste to a certain extent, education is equally vital."),
    ("Argument & Hedging", "detrimental impact", "/ˌdetrɪˈmentl ˈɪmpækt/", "phr.", "不利影响；有害影响", "harmful / adverse effect", "Chronic sleep deprivation has a detrimental impact on cognitive performance."),
    ("Argument & Hedging", "a compelling argument", "/ə kəmˈpelɪŋ ˈɑːɡjumənt/", "phr.", "有说服力的论点", "a persuasive / convincing case", "There is a compelling argument for making museum entry free to students."),
    ("Argument & Hedging", "short-sighted approach", "/ˌʃɔːt ˈsaɪtɪd əˈprəʊtʃ/", "phr.", "短视的做法", "myopic / narrow strategy", "Cutting preventative maintenance to save money is a short-sighted approach."),
    ("Argument & Hedging", "strike a balance", "/straɪk ə ˈbæləns/", "phr.", "找到平衡点", "find middle ground", "Planners must strike a balance between modern housing needs and heritage conservation."),
    ("Argument & Hedging", "far-reaching consequences", "/ˌfɑː ˈriːtʃɪŋ ˈkɒnsɪkwənsɪz/", "phr.", "深远影响", "wide-ranging / long-term effects", "Underfunding primary schools carries far-reaching consequences for society."),
    ("Argument & Hedging", "indispensable role", "/ˌɪndɪˈspensəbl rəʊl/", "phr.", "不可或缺的作用", "essential / vital part", "Public libraries continue to play an indispensable role in community literacy."),
    ("Argument & Hedging", "counterproductive", "/ˌkaʊntəprəˈdʌktɪv/", "adj.", "适得其反的", "backfiring / self-defeating", "Excessively harsh school punishments often prove counterproductive."),
    ("Argument & Hedging", "inextricably linked", "/ˌɪnɪkˈstrɪkəbli lɪŋkt/", "phr.", "密不可分", "closely connected / intertwined", "Public health and urban air quality are inextricably linked."),
    ("Argument & Hedging", "give rise to", "/ɡɪv raɪz tuː/", "phr.", "引发；导致", "lead to / trigger", "Rapid housing price growth has given rise to wider generational inequality."),
    ("Argument & Hedging", "hinge on", "/hɪndʒ ɒn/", "phr.", "取决于；关键在于", "depend on / rely on", "The success of green transport policies hinges on reliable service frequency."),
    ("Argument & Hedging", "stem from", "/stem frɒm/", "phr.", "源于；由……引起", "arise from / originate in", "Many workplace conflicts stem from unclear communication rather than bad intent."),
    ("Argument & Hedging", "pave the way for", "/peɪv ðə weɪ fɔː/", "phr.", "为……铺平道路", "enable / make possible", "High-speed broadband helped pave the way for cross-border remote collaboration."),
    ("Argument & Hedging", "a pressing concern", "/ə ˈpresɪŋ kənˈsɜːn/", "phr.", "紧迫问题；当务之急", "an urgent issue", "Affordable urban housing has become a pressing concern for young graduates."),
    ("Argument & Hedging", "unintended consequences", "/ˌʌnɪnˈtendɪd ˈkɒnsɪkwənsɪz/", "phr.", "意想不到的后果", "unforeseen side effects", "Blanket bans can produce unintended consequences unless paired with viable options."),
    ("Argument & Hedging", "empirical evidence", "/ɪmˈpɪrɪkl ˈevɪdəns/", "phr.", "实证依据", "data-backed proof", "Policy decisions should rest on robust empirical evidence rather than anecdote."),
    ("Argument & Hedging", "a catalyst for change", "/ə ˈkætəlɪst fə tʃeɪndʒ/", "phr.", "变革的催化剂", "driver of transformation", "Community bike-sharing can serve as a catalyst for change in commuter habits."),
]

# 144 freshly authored natural Band 7.5 IELTS Speaking upgrades, phrasal verbs & idioms
SPEAKING_CORE_SEEDS: List[Tuple[str, str, str, str, str, str, str]] = [
    # --- Hometown & Cities (18) ---
    ("Hometown & Cities", "bustling", "/ˈbʌslɪŋ/", "adj.", "熙熙攘攘的；热闹繁忙的", "lively / busy", "My hometown has a bustling night market that comes alive after sunset."),
    ("Hometown & Cities", "picturesque", "/ˌpɪktʃəˈresk/", "adj.", "风景如画的", "scenic / charming", "There is a picturesque canal running right through the old quarter."),
    ("Hometown & Cities", "a stone's throw away", "/ə stəʊnz θrəʊ əˈweɪ/", "phr.", "近在咫尺；一步之遥", "very close / right nearby", "I'm lucky because there's a lovely park just a stone's throw away from my flat."),
    ("Hometown & Cities", "cosmopolitan", "/ˌkɒzməˈpɒlɪtən/", "adj.", "国际化的；多元文化的", "multicultural / diverse", "London feels wonderfully cosmopolitan—you hear dozens of languages on the tube."),
    ("Hometown & Cities", "vibrant atmosphere", "/ˈvaɪbrənt ˈætməsfɪə/", "phr.", "充满活力的氛围", "lively vibe / energetic mood", "What I love most about the university district is its vibrant atmosphere."),
    ("Hometown & Cities", "congested", "/kənˈdʒestɪd/", "adj.", "拥堵的；挤满的", "crowded / gridlocked", "The ring road gets terribly congested during the morning rush hour."),
    ("Hometown & Cities", "off the beaten track", "/ɒf ðə ˈbiːtn træk/", "phr.", "人迹罕至的；小众的", "secluded / lesser-known", "When I travel, I prefer tiny tea houses that are off the beaten track."),
    ("Hometown & Cities", "well-connected", "/ˌwel kəˈnektɪd/", "adj.", "交通便利的；四通八达的", "accessible / easy to reach", "Although I live in the suburbs, the area is well-connected by metro."),
    ("Hometown & Cities", "tranquil", "/ˈtræŋkwɪl/", "adj.", "宁静的；恬静的", "peaceful / serene", "Early in the morning, the botanical garden is wonderfully tranquil."),
    ("Hometown & Cities", "run-down", "/ˌrʌn ˈdaʊn/", "adj.", "破旧失修的", "shabby / dilapidated", "That once run-down warehouse district has been turned into cosy art studios."),
    ("Hometown & Cities", "spacious", "/ˈspeɪʃəs/", "adj.", "宽敞的", "roomy / airy", "Our new library reading room is much brighter and more spacious than before."),
    ("Hometown & Cities", "homey", "/ˈhəʊmi/", "adj.", "温馨舒适的；像家一样的", "cosy / welcoming", "I always choose small, homey cafés over noisy chain coffee shops."),
    ("Hometown & Cities", "hustle and bustle", "/ˈhʌsl ənd ˈbʌsl/", "phr.", "熙攘喧嚣", "busy city energy", "I enjoy the hustle and bustle of downtown, though I like escaping at weekends."),
    ("Hometown & Cities", "green belt", "/ɡriːn belt/", "phr.", "绿化带；绿地环带", "protected parkland", "Having a leafy green belt around the city makes weekend cycling effortless."),
    ("Hometown & Cities", "fast-paced", "/ˌfɑːst ˈpeɪst/", "adj.", "快节奏的", "hectic / rapid", "Living in a fast-paced metropolis keeps you ambitious, yet it can be tiring."),
    ("Hometown & Cities", "close-knit community", "/ˌkləʊs nɪt kəˈmjuːnəti/", "phr.", "紧密融洽的社区", "supportive neighbourhood", "I grew up in a close-knit community where neighbours still share home-cooked dishes."),
    ("Hometown & Cities", "pedestrianised", "/pəˈdestriənaɪzd/", "adj.", "改建为步行区的", "car-free / foot-traffic only", "The newly pedestrianised high street feels so much safer for strolling."),
    ("Hometown & Cities", "laid-back", "/ˌleɪd ˈbæk/", "adj.", "悠闲惬意的；放松的", "relaxed / unhurried", "Compared with the capital, coastal cities tend to have a much more laid-back vibe."),

    # --- People & Character (18) ---
    ("People & Character", "down-to-earth", "/ˌdaʊn tuː ˈɜːθ/", "adj.", "务实的；接地气的；随和的", "practical / unpretentious", "Despite her impressive career, my aunt is remarkably down-to-earth."),
    ("People & Character", "hit it off", "/hɪt ɪt ɒf/", "phr.", "一见如故；很投缘", "click immediately / get along well", "We met on the first day of orientation and hit it off straight away."),
    ("People & Character", "considerate", "/kənˈsɪdərət/", "adj.", "体贴的；替人着想的", "thoughtful / caring", "She's a really considerate flatmate who always keeps the kitchen spotless."),
    ("People & Character", "outspoken", "/ˌaʊtˈspəʊkən/", "adj.", "直言不讳的；坦率的", "candid / frank", "My older brother is quite outspoken, so you always know where you stand with him."),
    ("People & Character", "easy-going", "/ˌiːzi ˈɡəʊɪŋ/", "adj.", "随和的；好相处的", "relaxed / laid-back", "Travelling with an easy-going friend makes unexpected delays far less stressful."),
    ("People & Character", "hospitable", "/hɒˈspɪtəbl/", "adj.", "热情好客的", "welcoming / warm", "Local people in my hometown are famously hospitable towards visitors."),
    ("People & Character", "meticulous", "/məˈtɪkjʊləs/", "adj.", "一丝不苟的；细致的", "thorough / detail-oriented", "My supervisor is meticulous about citations, which really improved my writing."),
    ("People & Character", "see eye to eye", "/siː aɪ tuː aɪ/", "phr.", "看法一致；意见相合", "agree fully / share views", "My parents and I don't always see eye to eye, though we always respect each other."),
    ("People & Character", "introverted", "/ˈɪntrəvɜːtɪd/", "adj.", "内向的", "reserved / quiet", "I'm fairly introverted, so I recharge best in small groups rather than huge parties."),
    ("People & Character", "dependable", "/dɪˈpendəbl/", "adj.", "可靠的；值得信赖的", "reliable / trustworthy", "What I value most in a friend is someone dependable when things get tough."),
    ("People & Character", "witty", "/ˈwɪti/", "adj.", "机智幽默的", "cleverly funny / sharp", "Our history lecturer was so witty that nobody ever nodded off in class."),
    ("People & Character", "look up to", "/lʊk ʌp tuː/", "phr.", "敬仰；钦佩", "admire / respect", "I've always looked up to my grandmother for her calm resilience."),
    ("People & Character", "thick and thin", "/θɪk ənd θɪn/", "phr.", "同甘共苦；无论顺境逆境", "good times and bad", "True friends stick by you through thick and thin, not just when life is easy."),
    ("People & Character", "good company", "/ɡʊd ˈkʌmpəni/", "phr.", "很好的陪伴；相处愉快的人", "fun to be around", "My cousin is always good company on long train rides because he tells great stories."),
    ("People & Character", "approachable", "/əˈprəʊtʃəbl/", "adj.", "平易近人的；容易相处的", "friendly / welcoming", "Our department tutor is super approachable, so students feel comfortable asking questions."),
    ("People & Character", "resourceful", "/rɪˈsɔːsfl/", "adj.", "足智多谋的；善于解决问题的", "inventive / capable", "She's amazingly resourceful and managed to fix our itinerary within ten minutes."),
    ("People & Character", "open-minded", "/ˌəʊpən ˈmaɪndɪd/", "adj.", "思想开明的；乐于接受新事物的", "receptive / broad-minded", "Living with international students made me much more open-minded."),
    ("People & Character", "drift apart", "/drɪft əˈpɑːt/", "phr.", "渐行渐远；疏远", "grow distant / lose touch", "After graduating and moving to different cities, we naturally began to drift apart."),

    # --- Work & Study (18) ---
    ("Work & Study", "hectic", "/ˈhektɪk/", "adj.", "忙乱的；紧张繁忙的", "frantic / super busy", "My schedule gets pretty hectic right before final project deadlines."),
    ("Work & Study", "rewarding", "/rɪˈwɔːdɪŋ/", "adj.", "有成就感的；值得的", "fulfilling / satisfying", "Volunteering as a tutor is exhausting at times, yet deeply rewarding."),
    ("Work & Study", "burn the midnight oil", "/bɜːn ðə ˈmɪdnaɪt ɔɪl/", "phr.", "熬夜工作/学习", "stay up late studying", "I try to plan ahead so I don't have to burn the midnight oil before exams."),
    ("Work & Study", "steep learning curve", "/stiːp ˈlɜːnɪŋ kɜːv/", "phr.", "陡峭的学习曲线（上手难度大）", "challenging start", "Switching to data analysis involved a steep learning curve at first."),
    ("Work & Study", "juggle responsibilities", "/ˈdʒʌɡl rɪˌspɒnsəˈbɪlətiz/", "phr.", "兼顾多项职责", "balance multiple duties", "Many postgraduate students have to juggle part-time work and research."),
    ("Work & Study", "procrastinate", "/prəˈkræstɪneɪt/", "v.", "拖延", "put off / delay", "I tend to procrastinate when a task feels vague, so breaking it down helps."),
    ("Work & Study", "hands-on experience", "/ˌhændz ˈɒn ɪkˈspɪəriəns/", "phr.", "实践经验", "practical involvement", "Nothing beats hands-on experience when you're learning to build real apps."),
    ("Work & Study", "dead-end job", "/ˌded end ˈdʒɒb/", "phr.", "没有前途的工作", "job with no prospects", "He left what felt like a dead-end job to retrain as a UX designer."),
    ("Work & Study", "knuckle down", "/ˈnʌkl daʊn/", "phr.", "开始埋头苦干", "focus seriously / get to work", "With the exam two months away, it's time to knuckle down and practise daily."),
    ("Work & Study", "brush up on", "/brʌʃ ʌp ɒn/", "phr.", "温习；复习提高", "refresh / review", "I've been listening to BBC podcasts every morning to brush up on my listening."),
    ("Work & Study", "learn the ropes", "/lɜːn ðə rəʊps/", "phr.", "摸清门道；熟悉业务", "master the basics", "It took me about a fortnight to learn the ropes at my new internship."),
    ("Work & Study", "tight deadline", "/taɪt ˈdedlaɪn/", "phr.", "紧张的截止日期", "strict time limit", "Working under a tight deadline actually pushes me to cut out distractions."),
    ("Work & Study", "think outside the box", "/θɪŋk ˌaʊtˈsaɪd ðə bɒks/", "phr.", "跳出思维定式", "be creative / innovate", "Our design coach always encourages us to think outside the box."),
    ("Work & Study", "pull one's weight", "/pʊl wʌnz weɪt/", "phr.", "尽本分；做好自己那份活", "do one's fair share", "Group projects run smoothly as long as everyone pulls their weight."),
    ("Work & Study", "get one's foot in the door", "/ɡet wʌnz fʊt ɪn ðə dɔː/", "phr.", "迈出第一步；获得入行机会", "land an entry opportunity", "A summer placement is a brilliant way to get your foot in the door."),
    ("Work & Study", "call it a day", "/kɔːl ɪt ə deɪ/", "phr.", "今天先到这儿；收工", "stop working for the day", "Once I finish reviewing thirty flashcards, I usually call it a day."),
    ("Work & Study", "broaden one's skill set", "/ˈbrɔːdn wʌnz skɪl set/", "phr.", "拓宽技能面", "expand abilities", "Building this personal web project really helped broaden my skill set."),
    ("Work & Study", "pass with flying colours", "/pɑːs wɪð ˈflaɪɪŋ ˈkʌləz/", "phr.", "以优异成绩通过", "ace / succeed brilliantly", "She practised speaking every day and passed her IELTS with flying colours."),

    # --- Leisure & Travel (18) ---
    ("Leisure & Travel", "unwind", "/ˌʌnˈwaɪnd/", "v.", "放松；舒缓压力", "relax / de-stress", "After a hectic week, I love to unwind with a slow walk and a hot cup of tea."),
    ("Leisure & Travel", "let off steam", "/let ɒf stiːm/", "phr.", "释放压力；发泄情绪", "blow off stress / recharge", "Playing badminton on Friday evenings is my favourite way to let off steam."),
    ("Leisure & Travel", "recharge one's batteries", "/ˌriːˈtʃɑːdʒ wʌnz ˈbætəriz/", "phr.", "充电；恢复精力", "rest and recover", "A quiet weekend by the lake is all I need to recharge my batteries."),
    ("Leisure & Travel", "spontaneous", "/spɒnˈteɪniəs/", "adj.", "即兴的；说走就走的", "unplanned / impulsive", "Some of my best memories come from spontaneous day trips with friends."),
    ("Leisure & Travel", "once in a blue moon", "/wʌns ɪn ə bluː muːn/", "phr.", "千载难逢；极少", "very rarely / hardly ever", "I'm not much of a gamer, so I only pick up a console once in a blue moon."),
    ("Leisure & Travel", "breathtaking", "/ˈbreθteɪkɪŋ/", "adj.", "令人叹为观止的", "stunning / awe-inspiring", "The sunrise view from the mountain ridge was genuinely breathtaking."),
    ("Leisure & Travel", "soak up the atmosphere", "/səʊk ʌp ði ˈætməsfɪə/", "phr.", "沉浸在氛围中", "enjoy the vibe / take it all in", "Instead of rushing between landmarks, I prefer sitting in a square to soak up the atmosphere."),
    ("Leisure & Travel", "travel light", "/ˈtrævl laɪt/", "phr.", "轻装出行", "pack minimally", "I always try to travel light with just a carry-on backpack."),
    ("Leisure & Travel", "avid reader", "/ˈævɪd ˈriːdə/", "phr.", "热衷阅读的人；书迷", "keen / enthusiastic reader", "I've been an avid reader of detective fiction ever since secondary school."),
    ("Leisure & Travel", "engrossing", "/ɪnˈɡrəʊsɪŋ/", "adj.", "引人入胜的；让人着迷的", "captivating / absorbing", "That documentary was so engrossing that I watched all three episodes in one sitting."),
    ("Leisure & Travel", "wander around", "/ˈwɒndər əˈraʊnd/", "phr.", "漫步闲逛", "stroll aimlessly / explore", "My favourite part of visiting a new town is just wandering around local bookshops."),
    ("Leisure & Travel", "on a shoestring budget", "/ɒn ə ˈʃuːstrɪŋ ˈbʌdʒɪt/", "phr.", "预算极紧；穷游", "very cheaply / low-cost", "Backpacking on a shoestring budget taught me how to plan smartly."),
    ("Leisure & Travel", "tourist trap", "/ˈtʊərɪst træp/", "phr.", "专坑游客的地方", "overpriced hotspot", "We skipped the crowded tourist traps and asked a café owner for local tips."),
    ("Leisure & Travel", "scenic route", "/ˈsiːnɪk ruːt/", "phr.", "风景优美的路线", "picturesque path", "Whenever we aren't in a rush, we take the coastal scenic route."),
    ("Leisure & Travel", "get away from it all", "/ɡet əˈweɪ frɒm ɪt ɔːl/", "phr.", "暂时逃离喧嚣", "escape daily routine", "Camping in the hills is the best way to get away from it all for two days."),
    ("Leisure & Travel", "pick up a hobby", "/pɪk ʌp ə ˈhɒbi/", "phr.", "培养一项新爱好", "take up a pastime", "I decided to pick up urban sketching as a creative hobby last autumn."),
    ("Leisure & Travel", "lost track of time", "/lɒst træk əv taɪm/", "phr.", "忘记了时间", "got completely absorbed", "The pottery class was so relaxing that I completely lost track of time."),
    ("Leisure & Travel", "well worth a visit", "/wel wɜːθ ə ˈvɪzɪt/", "phr.", "非常值得一去", "definitely worth seeing", "Even if you only have one afternoon, the botanical conservatory is well worth a visit."),

    # --- Food & Lifestyle (18) ---
    ("Food & Lifestyle", "mouth-watering", "/ˈmaʊθ wɔːtərɪŋ/", "adj.", "令人垂涎欲滴的", "appetising / delicious", "You can smell the mouth-watering pastries from half a street away."),
    ("Food & Lifestyle", "savoury", "/ˈseɪvəri/", "adj.", "咸香可口的（非甜的）", "flavourful / salted", "I'm not big on sweet desserts—I almost always prefer savoury snacks."),
    ("Food & Lifestyle", "a sweet tooth", "/ə swiːt tuːθ/", "phr.", "爱吃甜食", "love of sugary food", "I have a terrible sweet tooth, especially for dark chocolate and matcha cake."),
    ("Food & Lifestyle", "pricey", "/ˈpraɪsi/", "adj.", "昂贵的；有点贵的", "expensive / costly", "The seafood restaurant by the pier is wonderful, though a bit pricey for students."),
    ("Food & Lifestyle", "value for money", "/ˈvæljuː fə ˈmʌni/", "phr.", "物有所值；性价比高", "worth the price / good deal", "Family-run noodle shops usually offer incredible value for money."),
    ("Food & Lifestyle", "grab a bite", "/ɡræb ə baɪt/", "phr.", "随便吃点东西", "get a quick meal", "Let's grab a quick bite near the station before our train leaves."),
    ("Food & Lifestyle", "whip up a meal", "/wɪp ʌp ə miːl/", "phr.", "快速做顿饭", "cook quickly", "Even when I'm tired, I can whip up a healthy stir-fry in fifteen minutes."),
    ("Food & Lifestyle", "comfort food", "/ˈkʌmfət fuːd/", "phr.", "治愈系美食；家常暖心食物", "hearty / soothing dish", "On a rainy winter night, hot tomato and egg noodle soup is my ultimate comfort food."),
    ("Food & Lifestyle", "keep in shape", "/kiːp ɪn ʃeɪp/", "phr.", "保持身材/健康", "stay fit / stay healthy", "Cycling to work three times a week helps me keep in shape without a gym."),
    ("Food & Lifestyle", "fragrant", "/ˈfreɪɡrənt/", "adj.", "芳香四溢的", "aromatic / sweet-smelling", "Freshly brewed jasmine tea is light, soothing, and wonderfully fragrant."),
    ("Food & Lifestyle", "cut down on", "/kʌt daʊn ɒn/", "phr.", "减少摄入/消耗", "reduce / scale back", "I'm trying to cut down on late-night coffee so I sleep more deeply."),
    ("Food & Lifestyle", "eat out", "/iːt aʊt/", "phr.", "在外就餐", "dine at restaurants", "I cook at home on weekdays and only eat out with friends on Saturdays."),
    ("Food & Lifestyle", "fussy eater", "/ˈfʌsi ˈiːtə/", "phr.", "挑食的人", "picky diner", "I used to be a fussy eater as a child, but now I'll try almost any regional dish."),
    ("Food & Lifestyle", "acquired taste", "/əˈkwaɪəd teɪst/", "phr.", "慢慢习惯才会喜欢上的味道", "taste you grow to like", "Black espresso is definitely an acquired taste, though I love it now."),
    ("Food & Lifestyle", "early bird", "/ˈɜːli bɜːd/", "phr.", "早起的人", "morning person", "I'm naturally an early bird, so I get my sharpest study done before nine."),
    ("Food & Lifestyle", "night owl", "/naɪt aʊl/", "phr.", "夜猫子", "late-night person", "My flatmate is a total night owl who starts baking at eleven p.m."),
    ("Food & Lifestyle", "balanced diet", "/ˈbælənst ˈdaɪət/", "phr.", "均衡饮食", "nutritious eating habits", "Meal-prepping on Sundays makes sticking to a balanced diet far easier."),
    ("Food & Lifestyle", "hit the spot", "/hɪt ðə spɒt/", "phr.", "正合心意；解馋解乏", "be exactly what's needed", "After walking in the drizzle, a steaming bowl of soup really hit the spot."),

    # --- Media & Tech (18) ---
    ("Media & Tech", "binge-watch", "/ˈbɪndʒ wɒtʃ/", "v.", "一口气刷完（剧集）", "watch back-to-back", "I rarely binge-watch dramas on weekdays, or I'd never get enough sleep."),
    ("Media & Tech", "user-friendly", "/ˌjuːzə ˈfrendli/", "adj.", "用户友好的；易上手的", "intuitive / easy to use", "A study app needs a clean, user-friendly layout so you actually open it daily."),
    ("Media & Tech", "keep up to date with", "/kiːp ʌp tə deɪt wɪð/", "phr.", "跟上最新动态", "stay informed about", "I listen to a ten-minute news briefing to keep up to date with world events."),
    ("Media & Tech", "tech-savvy", "/ˌtek ˈsævi/", "adj.", "精通科技的", "digitally skilled", "Even my grandparents have become surprisingly tech-savvy with video calls."),
    ("Media & Tech", "glued to the screen", "/ɡluːd tə ðə skriːn/", "phr.", "紧盯屏幕；沉迷看手机", "hooked on devices", "On the subway, almost everyone is glued to their screen for the entire ride."),
    ("Media & Tech", "digital detox", "/ˈdɪdʒɪtl ˈdiːtɒks/", "phr.", "数字排毒（暂时远离电子设备）", "screen break", "Turning off notifications on Sunday gives me a much-needed digital detox."),
    ("Media & Tech", "thought-provoking", "/ˈθɔːt prəˈvəʊkɪŋ/", "adj.", "发人深省的", "stimulating / insightful", "It was a thought-provoking podcast about how cities adapt to warmer summers."),
    ("Media & Tech", "word of mouth", "/wɜːd əv maʊθ/", "phr.", "口碑相传", "personal recommendation", "Most of the hidden cafés I love I discovered purely through word of mouth."),
    ("Media & Tech", "stay in the loop", "/steɪ ɪn ðə luːp/", "phr.", "保持消息灵通；不脱节", "keep informed / stay updated", "Following two good science newsletters helps me stay in the loop without doomscrolling."),
    ("Media & Tech", "on the go", "/ɒn ðə ɡəʊ/", "phr.", "在路上；随时随地", "while commuting / mobile", "Audio flashcards are ideal because I can practise listening on the go."),
    ("Media & Tech", "take with a pinch of salt", "/teɪk wɪð ə pɪntʃ əv sɔːlt/", "phr.", "持保留态度；半信半疑", "be sceptical of", "I always take viral health advice on social media with a pinch of salt."),
    ("Media & Tech", "go viral", "/ɡəʊ ˈvaɪrəl/", "phr.", "在网上传疯；爆火", "spread rapidly online", "A thirty-second clip of a street pianist went viral overnight."),
    ("Media & Tech", "cliffhanger", "/ˈklɪfhæŋə/", "n.", "悬念结尾", "suspenseful ending", "Every episode ended on such a cliffhanger that I had to watch the next one."),
    ("Media & Tech", "page-turner", "/ˈpeɪdʒ tɜːnə/", "n.", "引人入胜、让人欲罢不能的书", "gripping book", "That mystery novel was a genuine page-turner from the very first chapter."),
    ("Media & Tech", "glitch", "/ɡlɪtʃ/", "n.", "小故障；程序小毛病", "minor technical bug", "We hit a brief audio glitch at the start of the webinar, then it ran fine."),
    ("Media & Tech", "scroll mindlessly", "/skrəʊl ˈmaɪndləsli/", "phr.", "无意识地刷手机", "browse aimlessly", "Leaving my phone in another room stops me from scrolling mindlessly at night."),
    ("Media & Tech", "handy", "/ˈhændi/", "adj.", "方便实用的；顺手的", "convenient / useful", "Having an offline dictionary on my phone is super handy when travelling."),
    ("Media & Tech", "information overload", "/ˌɪnfəˈmeɪʃn ˈəʊvələʊd/", "phr.", "信息过载", "too much incoming news", "Checking headlines ten times a day just leads to information overload."),

    # --- Culture & Arts (18) ---
    ("Culture & Arts", "time-honoured", "/ˈtaɪm ɒnəd/", "adj.", "历史悠久的；世代相传的", "long-standing / traditional", "Making dumplings together on New Year's Eve is a time-honoured family ritual."),
    ("Culture & Arts", "exquisite", "/ɪkˈskwɪzɪt/", "adj.", "精致的；巧夺天工的", "delicate / finely crafted", "The museum displayed exquisite silk embroidery from the Ming period."),
    ("Culture & Arts", "nostalgic", "/nɒˈstældʒɪk/", "adj.", "怀旧的", "sentimental / wistful", "Hearing that old piano tune always makes me feel slightly nostalgic."),
    ("Culture & Arts", "melodious", "/məˈləʊdiəs/", "adj.", "旋律优美的；悦耳的", "tuneful / harmonious", "I prefer soft, melodious acoustic music in the background while studying."),
    ("Culture & Arts", "masterpiece", "/ˈmɑːstəpiːs/", "n.", "杰作；代表作", "classic work / triumph", "Standing in front of a painted masterpiece feels completely different from seeing it online."),
    ("Culture & Arts", "steeped in history", "/stiːpt ɪn ˈhɪstri/", "phr.", "充满历史底蕴的", "rich in heritage", "Walking down those cobbled alleys, you feel like the whole town is steeped in history."),
    ("Culture & Arts", "stand the test of time", "/stænd ðə test əv taɪm/", "phr.", "经得起时间考验", "endure / remain classic", "Great folk songs stand the test of time because their emotions are universal."),
    ("Culture & Arts", "catchy", "/ˈkætʃi/", "adj.", "朗朗上口的；洗脑好听的", "memorable / infectious", "The melody is so catchy that I kept humming it on my way home."),
    ("Culture & Arts", "pass down", "/pɑːs daʊn/", "phr.", "代代相传", "hand down / inherit", "Her grandmother's tea-roasting craft has been passed down for three generations."),
    ("Culture & Arts", "cup of tea", "/kʌp əv tiː/", "phr.", "心头好；合口味的事物", "personal preference", "Heavy metal isn't really my cup of tea—I'm much more into indie jazz."),
    ("Culture & Arts", "strike a chord", "/straɪk ə kɔːd/", "phr.", "引起共鸣；触动心弦", "resonate emotionally", "The film's story about moving away from home really struck a chord with me."),
    ("Culture & Arts", "eye-opening", "/ˈaɪ ˌəʊpənɪŋ/", "adj.", "大开眼界的；发人深省的", "enlightening / revealing", "Visiting an ethnographic museum abroad was a genuinely eye-opening experience."),
    ("Culture & Arts", "one-of-a-kind", "/ˌwʌn əv ə ˈkaɪnd/", "adj.", "独一无二的", "unique / unmatched", "Every handmade ceramic mug at the weekend craft market is one-of-a-kind."),
    ("Culture & Arts", "live performance", "/laɪv pəˈfɔːməns/", "phr.", "现场演出", "in-person show / concert", "Nothing matches the electric energy of a live performance in a small hall."),
    ("Culture & Arts", "keep a tradition alive", "/kiːp ə trəˈdɪʃn əˈlaɪv/", "phr.", "延续传统", "preserve a custom", "Young designers are blending modern prints with embroidery to keep the tradition alive."),
    ("Culture & Arts", "sense of aesthetics", "/sens əv iːsˈθetɪks/", "phr.", "审美感", "artistic taste", "Traditional courtyard gardens reflect a calm, understated sense of aesthetics."),
    ("Culture & Arts", "upbeat", "/ˈʌpbiːt/", "adj.", "欢快的；乐观振奋的", "cheerful / lively", "I put on an upbeat playlist whenever I'm tidying my flat on Sunday morning."),
    ("Culture & Arts", "moving", "/ˈmuːvɪŋ/", "adj.", "感人的；动人的", "touching / heartfelt", "The closing scene of the documentary was unexpectedly moving."),

    # --- Natural Idioms & Discourse (18) ---
    ("Natural Idioms", "a blessing in disguise", "/ə ˈblesɪŋ ɪn dɪsˈɡaɪz/", "phr.", "塞翁失马；因祸得福", "hidden silver lining", "Missing that flight turned out to be a blessing in disguise because we explored a lovely town."),
    ("Natural Idioms", "on the fence", "/ɒn ðə fens/", "phr.", "犹豫不决；持观望态度", "undecided / torn", "To be honest, I'm still on the fence about whether AI tutors can replace human teachers."),
    ("Natural Idioms", "in the long run", "/ɪn ðə lɒŋ rʌn/", "phr.", "从长远来看", "eventually / over time", "Buying a sturdier pair of shoes costs more upfront but saves money in the long run."),
    ("Natural Idioms", "second nature", "/ˌsekənd ˈneɪtʃə/", "phr.", "习以为常；第二天性", "automatic habit / effortless", "After a month of daily shadowing, speaking aloud starts to feel like second nature."),
    ("Natural Idioms", "out of the blue", "/aʊt əv ðə bluː/", "phr.", "出乎意料地；突然地", "unexpectedly / suddenly", "An old university classmate texted me completely out of the blue last weekend."),
    ("Natural Idioms", "play it by ear", "/pleɪ ɪt baɪ ɪə/", "phr.", "见机行事；随性安排", "improvise / decide as we go", "We haven't booked every meal—we'll just play it by ear depending on the weather."),
    ("Natural Idioms", "cost an arm and a leg", "/kɒst ən ɑːm ənd ə leɡ/", "phr.", "极其昂贵；花大价钱", "cost a fortune / super pricey", "Renting a flat near the city centre can cost an arm and a leg nowadays."),
    ("Natural Idioms", "it boils down to", "/ɪt bɔɪlz daʊn tuː/", "phr.", "归根结底在于", "essentially comes down to", "When choosing a neighbourhood, it really boils down to quietness versus convenience."),
    ("Natural Idioms", "far and away", "/fɑːr ənd əˈweɪ/", "phr.", "远远（最……）；毫无疑问", "by far / easily", "Autumn is far and away my favourite season because the air is crisp and clear."),
    ("Natural Idioms", "go the extra mile", "/ɡəʊ ði ˈekstrə maɪl/", "phr.", "加倍努力；多付出一步", "make an extra effort", "Good hosts always go the extra mile to make overseas guests feel welcome."),
    ("Natural Idioms", "take something for granted", "/teɪk fə ˈɡrɑːntɪd/", "phr.", "认为……理所当然", "underappreciate", "You often take reliable public transport for granted until you visit somewhere without it."),
    ("Natural Idioms", "get the hang of", "/ɡet ðə hæŋ ɒv/", "phr.", "掌握窍门；上手", "master / get used to", "Pronouncing British vowels felt awkward at first, but I soon got the hang of it."),
    ("Natural Idioms", "silver lining", "/ˈsɪlvə ˈlaɪnɪŋ/", "phr.", "一线希望；不幸中的慰藉", "bright side / upside", "The silver lining of staying indoors during the storm was finally finishing my book."),
    ("Natural Idioms", "piece of cake", "/piːs əv keɪk/", "phr.", "小菜一碟；轻而易举", "effortless / super easy", "Once you learn the keyboard shortcuts, editing spreadsheets is a piece of cake."),
    ("Natural Idioms", "break the ice", "/breɪk ði aɪs/", "phr.", "打破僵局；破冰", "ease initial awkwardness", "Asking about favourite local food is always an easy way to break the ice."),
    ("Natural Idioms", "mixed feelings", "/mɪkst ˈfiːlɪŋz/", "phr.", "五味杂陈；喜忧参半", "ambivalent emotions", "I have mixed feelings about moving abroad—excited for growth, yet sad to leave family."),
    ("Natural Idioms", "easier said than done", "/ˈiːziə sed ðən dʌn/", "phr.", "说起来容易做起来难", "harder in practice", "Cutting screen time in half is definitely easier said than done."),
    ("Natural Idioms", "by and large", "/baɪ ənd lɑːdʒ/", "phr.", "总体而言；大体上", "on the whole / generally", "By and large, public parks in my city are clean, safe, and well looked after."),
]

# Balanced descriptive boosters to top up Speaking from 144 -> 200 (7 per unit)
SPEAKING_BOOST_WORDS: List[Tuple[str, str]] = [
    ("Hometown & Cities", "scenic"), ("Hometown & Cities", "suburban"),
    ("Hometown & Cities", "landmark"), ("Hometown & Cities", "skyline"),
    ("Hometown & Cities", "boulevard"), ("Hometown & Cities", "outskirts"),
    ("Hometown & Cities", "metropolis"), ("Hometown & Cities", "commute"),
    ("People & Character", "charismatic"), ("People & Character", "generous"),
    ("People & Character", "modest"), ("People & Character", "ambitious"),
    ("People & Character", "sincere"), ("People & Character", "optimistic"),
    ("People & Character", "stubborn"), ("People & Character", "articulate"),
    ("Work & Study", "fulfilling"), ("Work & Study", "demanding"),
    ("Work & Study", "monotonous"), ("Work & Study", "collaborative"),
    ("Work & Study", "entrepreneur"), ("Work & Study", "workload"),
    ("Work & Study", "proficient"), ("Work & Study", "punctual"),
    ("Leisure & Travel", "sightseeing"), ("Leisure & Travel", "memorable"),
    ("Leisure & Travel", "exhilarating"), ("Leisure & Travel", "refreshing"),
    ("Leisure & Travel", "soothing"), ("Leisure & Travel", "therapeutic"),
    ("Leisure & Travel", "adventurous"), ("Leisure & Travel", "pastime"),
    ("Food & Lifestyle", "nutritious"), ("Food & Lifestyle", "wholesome"),
    ("Food & Lifestyle", "crispy"), ("Food & Lifestyle", "greasy"),
    ("Food & Lifestyle", "bland"), ("Food & Lifestyle", "cuisine"),
    ("Food & Lifestyle", "delicacy"), ("Food & Lifestyle", "affordable"),
    ("Media & Tech", "addictive"), ("Media & Tech", "portable"),
    ("Media & Tech", "intuitive"), ("Media & Tech", "distracting"),
    ("Media & Tech", "intrusive"), ("Media & Tech", "documentary"),
    ("Media & Tech", "blockbuster"), ("Media & Tech", "soundtrack"),
    ("Culture & Arts", "aesthetic"), ("Culture & Arts", "iconic"),
    ("Culture & Arts", "symbolic"), ("Culture & Arts", "vivid"),
    ("Culture & Arts", "harmonious"), ("Culture & Arts", "calligraphy"),
    ("Culture & Arts", "folklore"), ("Culture & Arts", "commemorate"),
    ("Natural Idioms", "spontaneously"), ("Natural Idioms", "frankly"),
    ("Natural Idioms", "genuinely"), ("Natural Idioms", "ironically"),
    ("Natural Idioms", "fundamentally"), ("Natural Idioms", "essentially"),
    ("Natural Idioms", "ultimately"), ("Natural Idioms", "remarkably"),
]

# Expanded Reading domain classifier (avoids giant "Academic Verbs" dump!)
READING_DOMAIN_RULES: List[Tuple[str, Sequence[str]]] = [
    ("Environment & Climate", (
        "climate", "weather", "rain", "drought", "flood", "wind", "storm", "glacier",
        "ozone", "carbon", "pollut", "emission", "toxic", "sewage", "waste", "erosion",
        "desert", "coastal", "tide", "ocean", "marine", "volcan", "seismic", "quake",
        "geolog", "sediment", "terrain", "humid", "arid", "arctic", "solar", "renewable",
        "temperate", "atmospher", "deforest", "contaminat", "deplet", "scarce", "finite",
        "hazard", "catastroph", "turbulent", "terrestrial", "replenish", "conserve",
        "气候", "环境", "污染", "生态", "干旱", "冰川", "地震", "火山", "降雨", "侵蚀",
        "海洋", "地理", "稀缺", "耗尽", "有毒", "灾害", "热带", "温带", "气象", "森林",
    )),
    ("Biology & Ecology", (
        "species", "animal", "plant", "cell", "gene", "genetic", "heredit", "evolve",
        "evolution", "habitat", "ecosystem", "predator", "prey", "mammal", "insect",
        "bird", "breed", "reproduc", "migrat", "hibernat", "nocturnal", "botan",
        "pollen", "seed", "photosynth", "nutrient", "bacteria", "virus", "microb",
        "metabol", "hormone", "organ", "immune", "disease", "medical", "diagnos",
        "therapy", "chronic", "clinical", "symptom", "mortalit", "lethal", "symbios",
        "forage", "fertile", "dormant", "prolific", "propagat", "endemic", "thrive",
        "flourish", "resilient", "susceptible", "nurture", "trait", "sedentary",
        "物种", "生物", "动物", "植物", "基因", "遗传", "进化", "繁殖", "细菌", "病毒",
        "医学", "治疗", "生态", "觅食", "休眠", "致命", "死亡率", "肥沃", "共生", "迁徙",
    )),
    ("Society & Psychology", (
        "cognit", "psycholog", "mental", "behav", "emotion", "perceiv", "percept",
        "memory", "conscious", "trauma", "bias", "prejudice", "stereotyp", "social",
        "societ", "communit", "demograph", "ethnic", "cultur", "ritual", "moral",
        "ethic", "crime", "legal", "law", "court", "legislat", "policy", "politic",
        "democra", "citizen", "welfare", "educat", "pedagog", "literacy", "linguist",
        "consensus", "mandatory", "prohibit", "violate", "legitimate", "autonomous",
        "indigenous", "assimilat", "advocate", "endorse", "intervene", "mediate",
        "reconcile", "reluctant", "sceptical", "unanimous", "uphold", "stipulate",
        "心理", "认知", "行为", "社会", "文化", "法律", "政治", "道德", "教育", "语言",
        "群体", "偏见", "强制", "禁止", "违反", "合法", "自治", "土著", "共识", "倡导",
    )),
    ("History & Archaeology", (
        "ancient", "archaeolog", "excavat", "fossil", "artefact", "artifact", "relic",
        "ruin", "dynasty", "empire", "medieval", "colonial", "century", "era", "epoch",
        "chronolog", "heritage", "monument", "tomb", "manuscript", "inscript", "myth",
        "legend", "civilisation", "civilization", "primitive", "ancestor", "antiquit",
        "remnant", "unearth", "decipher", "precede", "originate", "demise", "renowned",
        "conventional", "contemporary", "preserve", "restore", "revive", "intact",
        "obsolete", "rudimentary", "authentic", "perennial",
        "考古", "古代", "化石", "遗迹", "文物", "历史", "文明", "朝代", "帝国", "中世纪",
        "祖先", "发掘", "破译", "原始", "遗留", "年代", "古老", "传统", "复兴", "修复",
    )),
    ("Science & Tech", (
        "physics", "chemic", "atom", "energy", "thermal", "optic", "laser", "magnet",
        "electric", "quantum", "gravity", "velocity", "friction", "astron", "planet",
        "galaxy", "orbit", "cosmic", "telescope", "algorithm", "digital", "comput",
        "software", "network", "silicon", "robot", "automat", "engineer", "mechan",
        "patent", "invent", "experiment", "laborator", "empirical", "mechanism",
        "synthesis", "transmit", "detect", "extract", "replicate", "devise", "harness",
        "innovative", "sophisticated", "ingenious", "precision", "accurate", "volatile",
        "optimal", "calibrate", "prototype", "spectrum",
        "物理", "化学", "能源", "天文", "行星", "航天", "实验", "算法", "工程", "机械",
        "发明", "机制", "合成", "传输", "探测", "提取", "复制", "精密", "专利", "技术",
    )),
    ("Economy & Urban", (
        "econom", "financ", "market", "trade", "commerce", "fiscal", "monetar",
        "inflat", "recess", "deficit", "surplus", "tariff", "subsid", "invest",
        "capital", "asset", "debt", "mortgage", "bankrupt", "monopol", "enterprise",
        "corporat", "manufactur", "industri", "urban", "metropol", "infrastruct",
        "architect", "transit", "commut", "housing", "zoning", "agricult", "harvest",
        "affluent", "lucrative", "prosper", "allocate", "incentive", "compensate",
        "yield", "incur", "soar", "shrink", "dwindle", "stagnant", "curtail", "expand",
        "经济", "金融", "贸易", "市场", "通货", "通胀", "赤字", "资本", "企业", "城市",
        "建筑", "农业", "富裕", "盈利", "补贴", "分配", "激励", "繁荣", "过剩", "萎缩",
    )),
]

CANONICAL_PLURALS: Set[str] = {
    "economics", "statistics", "linguistics", "physics", "mathematics", "ethics",
    "genetics", "acoustics", "logistics", "dynamics", "aesthetics", "demographics",
    "premises", "amenities", "belongings", "savings", "customs", "credentials",
    "earnings", "proceeds", "outskirts", "surroundings", "headquarters", "means",
    "species", "series", "facilities", "utilities", "furnishings", "arrears",
    "goods", "resources", "emissions", "remains", "tropics", "archives",
}

BAD_GLOSS_SUBSTRINGS: Tuple[str, ...] = (
    "迷幻药", "俚", "讳", "粗", "人名", "地名", "网络", "计算机",
)


# ---------------------------------------------------------------------------
# 2. RESUMABLE DOWNLOADER FOR ECDICT
# ---------------------------------------------------------------------------

def fetch_ecdict(dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 40_000_000:
        mb = dest.stat().st_size / (1024 * 1024)
        print(f"[OK] {dest} already exists ({mb:.1f} MB). Skipping download.")
        return

    part = dest.with_suffix(".csv.part")
    existing = part.stat().st_size if part.exists() else 0
    headers = {"User-Agent": "IELTS-Curator/2.0 (+https://github.com)"}
    if existing > 0:
        headers["Range"] = f"bytes={existing}-"
        print(f"[INFO] Resuming ecdict.csv from {existing / (1024 * 1024):.1f} MB...")
    else:
        print("[INFO] Downloading ecdict.csv (~63 MB) from GitHub raw...")

    req = urllib.request.Request(ECDICT_RAW_URL, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            status = getattr(resp, "status", 200)
            mode = "ab" if (existing > 0 and status == 206) else "wb"
            if mode == "wb":
                existing = 0
            content_len = resp.headers.get("Content-Length")
            total = (int(content_len) + existing) if content_len else 0
            downloaded = existing
            with open(part, mode) as out:
                while True:
                    chunk = resp.read(256 * 1024)
                    if not chunk:
                        break
                    out.write(chunk)
                    downloaded += len(chunk)
                    if total > 0:
                        pct = downloaded * 100.0 / total
                        sys.stdout.write(
                            f"\r  -> {downloaded / (1024 * 1024):5.1f} / "
                            f"{total / (1024 * 1024):5.1f} MB ({pct:5.1f}%)"
                        )
                    else:
                        sys.stdout.write(f"\r  -> {downloaded / (1024 * 1024):5.1f} MB")
                    sys.stdout.flush()
            print()
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"\n[ERROR] Download failed: {exc}")
        print(f"Manual fallback: curl.exe -L -C - -o {dest} {ECDICT_RAW_URL}")
        sys.exit(1)

    if part.stat().st_size < 40_000_000:
        print(f"[ERROR] Downloaded file too small ({part.stat().st_size} bytes).")
        sys.exit(1)

    part.replace(dest)
    print(f"[OK] Saved {dest} ({dest.stat().st_size / (1024 * 1024):.1f} MB)")


# ---------------------------------------------------------------------------
# 3. ZERO-DEPENDENCY FILE READERS (.csv / .tsv / .txt / .xlsx)
# ---------------------------------------------------------------------------

def read_text_with_fallback(path: Path) -> str:
    for enc in ("utf-8-sig", "utf-8", "gb18030", "cp1252", "latin-1"):
        try:
            return path.read_text(encoding=enc)
        except UnicodeDecodeError:
            continue
    return path.read_text(encoding="utf-8", errors="replace")


def _col_letters_to_idx(ref: str) -> int:
    letters = "".join(ch for ch in ref if ch.isalpha()).upper()
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return max(0, idx - 1)


def read_xlsx_rows(path: Path) -> List[List[str]]:
    rows: List[List[str]] = []
    with zipfile.ZipFile(path, "r") as zf:
        shared: List[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in root.iter():
                if si.tag.endswith("}si") or si.tag == "si":
                    parts = [
                        t.text or ""
                        for t in si.iter()
                        if t.tag.endswith("}t") or t.tag == "t"
                    ]
                    shared.append("".join(parts))

        sheet_names = sorted(
            n for n in zf.namelist()
            if n.startswith("xl/worksheets/sheet") and n.endswith(".xml")
        )
        if not sheet_names:
            return rows

        sheet_root = ET.fromstring(zf.read(sheet_names[0]))
        for row_el in sheet_root.iter():
            if not (row_el.tag.endswith("}row") or row_el.tag == "row"):
                continue
            row_map: Dict[int, str] = {}
            max_col = -1
            for cell in row_el:
                if not (cell.tag.endswith("}c") or cell.tag == "c"):
                    continue
                ref = cell.attrib.get("r", "")
                cidx = _col_letters_to_idx(ref) if ref else (max_col + 1)
                ctype = cell.attrib.get("t", "")
                val = ""
                if ctype == "inlineStr":
                    val = "".join(
                        t.text or ""
                        for t in cell.iter()
                        if t.tag.endswith("}t") or t.tag == "t"
                    )
                else:
                    v_el = next(
                        (ch for ch in cell if ch.tag.endswith("}v") or ch.tag == "v"),
                        None,
                    )
                    if v_el is not None and v_el.text is not None:
                        raw = v_el.text.strip()
                        if ctype == "s":
                            try:
                                val = shared[int(raw)]
                            except (ValueError, IndexError):
                                val = raw
                        else:
                            val = raw
                row_map[cidx] = val.strip()
                if cidx > max_col:
                    max_col = cidx
            if max_col >= 0:
                rows.append([row_map.get(i, "") for i in range(max_col + 1)])
    return rows


def read_tabular_rows(path: Path) -> List[List[str]]:
    if path.suffix.lower() == ".xlsx":
        return read_xlsx_rows(path)
    text = read_text_with_fallback(path)
    lines = [ln for ln in text.splitlines() if ln.strip()]
    if not lines:
        return []
    sample = "\n".join(lines[:10])
    delim = ","
    for cand in ("\t", ",", ";"):
        if sample.count(cand) > sample.count(delim):
            delim = cand
    reader = csv.reader(lines, delimiter=delim)
    return [[c.strip() for c in r] for r in reader if any(c.strip() for c in r)]


def extract_wordlist_column(path: Path, allow_phrases: bool = False) -> List[str]:
    rows = read_tabular_rows(path)
    if not rows:
        return []
    word_col, start_row = 0, 0
    header_keywords = (
        "lemma", "word", "headword", "collocation", "phrase", "item", "term", "entry"
    )
    first = [c.lower() for c in rows[0]]
    matched_header = False
    for idx, col in enumerate(first):
        if any(k in col for k in header_keywords):
            word_col = idx
            matched_header = True
            break
    if matched_header:
        start_row = 1
    elif any(k in " ".join(first) for k in ("rank", "freq", "sfi", "sf", "sublist")):
        start_row = 1
        if len(rows) > 1:
            for idx, val in enumerate(rows[1]):
                if re.match(r"^[A-Za-z][A-Za-z\s'-]{1,40}$", val):
                    word_col = idx
                    break

    out: List[str] = []
    seen: Set[str] = set()
    pattern = (
        r"^[A-Za-z][A-Za-z\s'-]{1,60}$"
        if allow_phrases
        else r"^[A-Za-z][A-Za-z'-]{1,35}$"
    )
    for row in rows[start_row:]:
        if word_col >= len(row):
            continue
        raw = row[word_col].strip()
        if (
            allow_phrases
            and len(row) > word_col + 1
            and " " not in raw
            and re.match(r"^[A-Za-z][A-Za-z'-]{1,25}$", row[word_col + 1].strip())
            and not re.match(r"^(n|v|adj|adv|prep|det)\.?$", row[word_col + 1].strip().lower())
        ):
            raw = f"{raw} {row[word_col + 1].strip()}"
        cleaned = re.sub(r"\s+", " ", raw).strip(" .,:;")
        if not cleaned or not re.match(pattern, cleaned):
            continue
        key = cleaned.lower()
        if key in ("lemma", "word", "headword", "collocation", "rank"):
            continue
        if key not in seen:
            seen.add(key)
            out.append(cleaned)
    return out


# ---------------------------------------------------------------------------
# 4. ECDICT LOADING, HYGIENE & MORPHOLOGICAL SIBLING DEDUP
# ---------------------------------------------------------------------------

def normalize_uk_us(word: str) -> str:
    """Normalize UK/US spelling variants so urbanise/urbanize never duplicate."""
    w = word.lower().strip()
    w = re.sub(r"ize$", "ise", w)
    w = re.sub(r"ization$", "isation", w)
    w = re.sub(r"izing$", "ising", w)
    w = re.sub(r"ized$", "ised", w)
    w = re.sub(r"our$", "or", w)
    w = re.sub(r"ogue$", "og", w)
    w = w.replace("artefact", "artifact").replace("encyclopaedia", "encyclopedia")
    w = w.replace("archaeolog", "archeolog").replace("centre", "center")
    w = w.replace("fibre", "fiber").replace("metre", "meter")
    return w


def sibling_stem_key(word: str) -> str:
    """
    Surgical English derivational stemmer to block sibling flashcards like
    accuracy/accurately, efficient/efficiently, significant/significantly,
    deteriorate/deterioration without falsely colliding distinct roots.
    """
    w = normalize_uk_us(word)
    if " " in w or len(w) <= 5:
        return w

    # Ordered from longest to shortest suffix
    suffixes = (
        "isation", "ational", "iveness", "fulness", "ousness", "ibility", "ability",
        "ically", "ations", "ation", "ition", "ment", "ness", "ance", "ence",
        "ancy", "ency", "ible", "able", "ious", "eous", "ical", "ally",
        "ive", "ous", "ful", "less", "ity", "ety", "ism", "ist", "ise",
        "ion", "ate", "al", "ic", "ly", "cy", "ce",
    )
    stem = w
    for _ in range(2):
        changed = False
        for suf in suffixes:
            if stem.endswith(suf) and len(stem) - len(suf) >= 4:
                stem = stem[:-len(suf)]
                changed = True
                break
        if not changed:
            break
    # Collapse trailing e/t/d/i/y variations (accurat vs accura; efficien vs efficient)
    stem = re.sub(r"[eiy]+$", "", stem)
    if len(stem) >= 6 and stem.endswith(("t", "c")):
        stem = stem[:-1]
    return stem if len(stem) >= 4 else w


def clean_ipa(raw: str) -> str:
    s = (raw or "").strip().strip("/[]").strip()
    if not s:
        return ""
    s = re.sub(r"\s+", " ", s)
    return f"/{s}/"


def clean_translation(raw: str, max_len: int = 44) -> Tuple[str, str]:
    """
    Clean ECDICT Chinese gloss:
      - Strips [网络], [人名], slang senses (迷幻药, etc.), and 'pl.'/'abbr.' noise
      - Caps to concise mobile-friendly senses (zero '|' characters that break Markdown)
    """
    if not raw:
        return ("", "")
    text = raw.replace("\\r\\n", "\n").replace("\\n", "\n").replace("\r", "\n")
    lines = [ln.strip() for ln in text.split("\n") if ln.strip()]

    filtered: List[str] = []
    for ln in lines:
        if ln.startswith("["):
            continue
        ln = re.sub(r"\[[^\]]+\]", "", ln).strip()
        if ln:
            filtered.append(ln)
    if not filtered:
        filtered = lines[:1]

    pos_found = ""
    pos_pat = re.compile(
        r"^(n|v|vt|vi|adj|adv|a|prep|conj|pron|num|int|art)\.\s*(.+)$",
        re.IGNORECASE,
    )

    def norm_pos(p: str) -> str:
        p = p.lower()
        if p in ("vt", "vi", "v"):
            return "v."
        if p in ("a", "adj"):
            return "adj."
        return f"{p}."

    # Keep primary POS line only for ultra-clean flashcards (avoid bloated multi-POS walls)
    primary = filtered[0]
    m = pos_pat.match(primary)
    if m:
        pos_found = norm_pos(m.group(1))
        body = m.group(2).strip()
    else:
        body = primary

    # Strip leading "pl. " / "abbr. "
    body = re.sub(r"^(pl\.|sing\.|abbr\.|美|英)\s*", "", body).strip()

    # Split senses, drop noisy slang / ultra-rare senses, keep top 3 concise items
    raw_senses = re.split(r"[；;，,]", body)
    good_senses: List[str] = []
    for s in raw_senses:
        s = s.strip().replace("|", "、")
        if not s:
            continue
        if any(bad in s for bad in BAD_GLOSS_SUBSTRINGS):
            continue
        if s not in good_senses:
            good_senses.append(s)
        if len(good_senses) >= 3:
            break

    gloss = "；".join(good_senses) if good_senses else body.replace("|", "、")
    gloss = re.sub(r"\s+", " ", gloss).strip(" ；;，,")
    if len(gloss) > max_len:
        cut = gloss[:max_len]
        if "；" in cut[8:]:
            cut = cut.rsplit("；", 1)[0]
        gloss = cut.strip(" ；;，,")
    return (pos_found, gloss)


def parse_ecdict_pos(pos_field: str, fallback: str = "") -> str:
    if fallback:
        return fallback
    if not pos_field:
        return ""
    best_p, best_score = "", -1
    for item in pos_field.split("/"):
        if ":" in item:
            p, sc = item.split(":", 1)
            try:
                val = int(sc)
            except ValueError:
                val = 0
            if val > best_score:
                best_score = val
                best_p = p.strip().lower()
    mapping = {
        "n": "n.", "v": "v.", "a": "adj.", "j": "adj.", "adj": "adj.",
        "r": "adv.", "adv": "adv.", "i": "prep.", "c": "conj.",
    }
    return mapping.get(best_p, "")


def parse_lemma_from_exchange(word: str, exchange: str) -> Optional[str]:
    low = word.lower()
    if low in CANONICAL_PLURALS or not exchange:
        return None
    for part in exchange.split("/"):
        if part.startswith("0:"):
            lemma = part[2:].strip().lower()
            if lemma and lemma != low:
                return lemma
    return None


def safe_int(val: str) -> int:
    try:
        return int(float(val.strip()))
    except (ValueError, AttributeError):
        return 0


def load_ecdict(path: Path) -> Dict[str, dict]:
    print(f"[INFO] Loading ECDICT from {path} ...")
    entries: Dict[str, dict] = {}
    with open(path, "r", encoding="utf-8-sig", errors="replace", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            w = (row.get("word") or "").strip()
            if not w:
                continue
            low = w.lower()
            if low in entries and not w.islower():
                continue
            tags = set((row.get("tag") or "").lower().split())
            entries[low] = {
                "word": w,
                "phonetic": (row.get("phonetic") or "").strip(),
                "definition": (row.get("definition") or "").strip(),
                "translation": (row.get("translation") or "").strip(),
                "pos_raw": (row.get("pos") or "").strip(),
                "collins": safe_int(row.get("collins") or "0"),
                "oxford": safe_int(row.get("oxford") or "0"),
                "tags": tags,
                "bnc": safe_int(row.get("bnc") or "0"),
                "frq": safe_int(row.get("frq") or "0"),
                "exchange": (row.get("exchange") or "").strip(),
            }
    print(f"[OK] Loaded {len(entries):,} unique headwords from ECDICT.")
    return entries


# ---------------------------------------------------------------------------
# 5. STRICT BAND 7.5 QUALITY FILTERING & BALANCED ROUTING
# ---------------------------------------------------------------------------

def best_rank(info: dict) -> int:
    ranks = [r for r in (info["bnc"], info["frq"]) if r > 0]
    return min(ranks) if ranks else 999_999


def is_listening_spelling_trap(word: str) -> bool:
    w = word.lower()
    if w in SPELLING_TRAP_WHITELIST:
        return True
    if len(w) < 7 or len(w) > 15:
        return False
    patterns = (
        r"(cc|mm|nn|ss|tt|rr|ll|pp|ff)",
        r"(ei|ie)",
        r"(ance|ence|ancy|ency)$",
        r"(ible|able)$",
        r"(our|ise|ogue|metre|centre|tre)$",
        r"(ph|gh|kn|wr|ps|mn|bt|rh|sc[ei])",
        r"(tion|sion|cian|eous|ious)$",
    )
    return sum(1 for p in patterns if re.search(p, w)) >= 2


def classify_reading_unit(word: str, info: dict) -> str:
    blob = f"{word} {info['definition']} {info['translation']}".lower()
    scores: List[Tuple[int, str]] = []
    for unit, keywords in READING_DOMAIN_RULES:
        score = sum(1 for kw in keywords if kw in blob)
        if score > 0:
            scores.append((score, unit))
    if scores:
        scores.sort(key=lambda x: (-x[0], x[1]))
        return scores[0][1]
    return "Academic Verbs & Logic"


def classify_listening_unit(word: str, info: dict) -> str:
    blob = f"{word} {info['definition']} {info['translation']}".lower()
    rules = [
        ("Renting & Housing", ("rent", "house", "room", "flat", "building", "furniture", "房", "租", "住", "建筑")),
        ("Campus & Courses", ("student", "course", "university", "college", "degree", "exam", "课", "学", "校")),
        ("Library & Research", ("book", "library", "journal", "research", "paper", "data", "书", "研究", "论文")),
        ("Travel & Tourism", ("travel", "hotel", "train", "flight", "ticket", "tour", "coast", "旅", "票", "车", "船")),
        ("Food & Health", ("food", "diet", "health", "medical", "hospital", "eat", "meal", "食", "医", "病", "健康")),
        ("Work & Finance", ("money", "bank", "salary", "pay", "job", "office", "tax", "钱", "银", "薪", "工作")),
        ("Nature & Conservation", ("animal", "plant", "nature", "forest", "water", "climate", "动物", "植物", "自然", "环保")),
        ("Events & Venues", ("music", "art", "theatre", "concert", "museum", "event", "show", "演", "音乐", "展")),
    ]
    for unit, kws in rules:
        if any(k in blob for k in kws):
            return unit
    return "Campus & Courses"


def check_band75_single_word(
    word: str,
    info: dict,
    ngsl_top_floor: Set[str],
    allow_spelling_trap: bool = False,
) -> Tuple[bool, str]:
    """
    Strict v2 Academic IELTS 7.5 filter (applied uniformly, even on NAWL!):
      - Blocks STEM textbook trivia (abdominal, cosine, cytoplasm, etc.)
      - Blocks ALL 0-star Collins words (unless explicitly whitelisted spelling trap)
      - Blocks ALL >12,000 unranked/rare words
      - Blocks A1-B1 floor (zk or top 1,600 NGSL or rank < 1,200) unless spelling trap
    """
    low = word.strip().lower()
    if not re.match(r"^[a-z][a-z-]{2,22}$", low):
        return (False, "non-alpha-or-too-short")
    if low in STEM_JARGON_BLOCKLIST:
        return (False, "stem-jargon-blocklist")
    if not info["translation"]:
        return (False, "missing-chinese-gloss")
    if not info["phonetic"]:
        return (False, "missing-ipa")

    lemma = parse_lemma_from_exchange(low, info["exchange"])
    if lemma and low not in SPELLING_TRAP_WHITELIST:
        return (False, f"inflected-form-of:{lemma}")

    rank = best_rank(info)
    collins = info["collins"]
    tags = info["tags"]
    is_whitelisted_trap = allow_spelling_trap and (low in SPELLING_TRAP_WHITELIST)

    # Strict ceiling: ZERO 0-star words and ZERO >12,000 trivia!
    if not is_whitelisted_trap:
        if collins == 0:
            return (False, f"zero-collins:rank-{rank}")
        if rank > 12000:
            return (False, f"obscure-rank:r{rank}-c{collins}")
        if collins == 1 and rank > 9500:
            return (False, f"low-collins-high-rank:r{rank}")

    # Floor filter: strip A1-B1 basics unless Listening spelling trap
    if not is_whitelisted_trap:
        if "zk" in tags:
            return (False, "a1-b1-floor:zk")
        if low in ngsl_top_floor:
            return (False, "a1-b1-floor:ngsl-top")
        if 0 < rank < 1200 and not (allow_spelling_trap and is_listening_spelling_trap(low)):
            return (False, f"a1-b1-floor:rank-{rank}")

    return (True, "ok")


def build_row_from_ecdict(
    skill: str,
    unit: str,
    word: str,
    info: dict,
    paraphrase: str = "",
    example: str = "",
) -> dict:
    pos_from_tr, gloss = clean_translation(info["translation"])
    pos = parse_ecdict_pos(info["pos_raw"], pos_from_tr) or "n."
    ipa = clean_ipa(info["phonetic"])
    para = paraphrase or READING_PARAPHRASE_HINTS.get(word.lower(), "")
    return {
        "Skill": skill,
        "Unit": unit,
        "Word": word.lower() if info["word"].islower() else info["word"],
        "IPA": ipa,
        "POS": pos,
        "Definition": gloss,
        "Paraphrase": para,
        "Example": example,
        "_collins": info["collins"],
        "_rank": best_rank(info),
    }


def make_seed_row(
    skill: str,
    unit: str,
    word: str,
    ipa: str,
    pos: str,
    definition: str,
    paraphrase: str,
    example: str,
    ecdict: Dict[str, dict],
) -> dict:
    info = ecdict.get(word.lower())
    return {
        "Skill": skill,
        "Unit": unit,
        "Word": word,
        "IPA": clean_ipa(ipa) or (clean_ipa(info["phonetic"]) if info else ""),
        "POS": pos,
        "Definition": definition,
        "Paraphrase": paraphrase,
        "Example": example,
        "_collins": info["collins"] if info else -1,
        "_rank": best_rank(info) if info else -1,
    }


def discover_raw_files(raw_dir: Path) -> Dict[str, Optional[Path]]:
    found: Dict[str, Optional[Path]] = {
        "ecdict": None, "nawl": None, "ngsl": None, "ngsls": None, "awl": None, "acl": None,
    }
    if not raw_dir.exists():
        return found
    exts = {".csv", ".tsv", ".txt", ".xlsx"}
    for p in sorted(raw_dir.iterdir()):
        if not p.is_file() or p.suffix.lower() not in exts:
            continue
        name = p.name.lower()
        if "ecdict" in name and p.suffix.lower() == ".csv":
            found["ecdict"] = p
        elif "nawl" in name:
            found["nawl"] = p
        elif ("ngsl-s" in name or "ngsls" in name or ("ngsl" in name and "spoken" in name)):
            found["ngsls"] = p
        elif "ngsl" in name:
            found["ngsl"] = p
        elif re.search(r"(^|[_\-\s])awl([_\-\s\.]|$)", name):
            found["awl"] = p
        elif re.search(r"(^|[_\-\s])acl([_\-\s\.]|$)", name) or "collocation" in name:
            found["acl"] = p
    return found


# ---------------------------------------------------------------------------
# 6. MAIN CURATION PIPELINE (BALANCED 1,000-ENTRY ACADEMIC IELTS 7.5 PACK)
# ---------------------------------------------------------------------------

def curate_pack(args: argparse.Namespace) -> None:
    raw_dir = Path(args.raw_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    files = discover_raw_files(raw_dir)
    ecdict_path = files["ecdict"] or (raw_dir / "ecdict.csv")

    if args.fetch_ecdict:
        fetch_ecdict(ecdict_path)
        files["ecdict"] = ecdict_path

    if not ecdict_path.exists():
        print(f"[ERROR] Missing {ecdict_path}")
        print("Run: python curate_ielts_pack.py --fetch-ecdict")
        sys.exit(1)

    ecdict = load_ecdict(ecdict_path)

    ngsl_list = extract_wordlist_column(files["ngsl"]) if files["ngsl"] else []
    nawl_list = extract_wordlist_column(files["nawl"]) if files["nawl"] else []
    ngsls_list = extract_wordlist_column(files["ngsls"]) if files["ngsls"] else []
    awl_list = extract_wordlist_column(files["awl"]) if files["awl"] else []
    acl_list = (
        extract_wordlist_column(files["acl"], allow_phrases=True) if files["acl"] else []
    )
    print(
        f"[INFO] Open lists loaded: NGSL={len(ngsl_list)}, NAWL={len(nawl_list)}, "
        f"NGSL-S={len(ngsls_list)}, AWL={len(awl_list)}, ACL={len(acl_list)}"
    )

    ngsl_top_floor = {w.lower() for w in ngsl_list[:1600]}

    master_rows: List[dict] = []
    used_exact: Set[str] = set()
    used_single_stems: Set[str] = set()
    unit_counts: Dict[str, Counter] = defaultdict(Counter)
    excluded_log: List[Tuple[str, str, str, int, int]] = []

    def add_row(row: dict, unit_cap: int = 999, check_stem: bool = True) -> bool:
        word = row["Word"].strip()
        low = word.lower()
        norm = normalize_uk_us(low)
        sk = row["Skill"]
        un = row["Unit"]
        if not low or not row["Definition"]:
            return False
        if unit_counts[sk][un] >= unit_cap:
            return False
        if norm in used_exact:
            return False
        is_single = (" " not in low) and ("-" not in low)
        stem = sibling_stem_key(low) if is_single else ""
        if check_stem and is_single and stem in used_single_stems:
            excluded_log.append((low, sk, f"sibling-stem-dupe:{stem}", row["_collins"], row["_rank"]))
            return False
        used_exact.add(norm)
        if is_single and stem:
            used_single_stems.add(stem)
        unit_counts[sk][un] += 1
        master_rows.append(row)
        return True

    # -----------------------------------------------------------------------
    # DECK 1: WRITING (250) — Collocation-First! Added FIRST so multi-word
    # chunks + Task 1 verbs claim their exact core slots cleanly.
    # -----------------------------------------------------------------------
    writing_count = 0
    w_unit_cap = max(28, (args.writing // 9) + 3)

    for unit, word, ipa, pos, defn, para, ex in WRITING_CORE_SEEDS:
        if writing_count >= args.writing:
            break
        row = make_seed_row("Writing", unit, word, ipa, pos, defn, para, ex, ecdict)
        if add_row(row, unit_cap=w_unit_cap, check_stem=False):
            writing_count += 1

    # Optional ACL phrases
    if acl_list and writing_count < args.writing:
        for phrase in acl_list:
            if writing_count >= args.writing:
                break
            low = phrase.lower()
            if " " not in low:
                continue
            info = ecdict.get(low)
            if info and info["translation"]:
                _, gloss = clean_translation(info["translation"])
                row = {
                    "Skill": "Writing",
                    "Unit": "Argument & Hedging",
                    "Word": low,
                    "IPA": clean_ipa(info["phonetic"]),
                    "POS": "phr.",
                    "Definition": gloss,
                    "Paraphrase": "",
                    "Example": "",
                    "_collins": info["collins"],
                    "_rank": best_rank(info),
                }
                if add_row(row, unit_cap=w_unit_cap, check_stem=False):
                    writing_count += 1

    # Top up Writing evenly across topic units with Band 7.5 precision verbs/adjectives
    if writing_count < args.writing:
        w_topic_map = [
            ("Environment", ("pollut", "ecolog", "climate", "toxic", "sustain", "emission", "环境", "污染", "生态")),
            ("Government & Law", ("law", "legal", "policy", "tax", "ban", "regulat", "court", "法律", "政策", "禁止", "法规")),
            ("Economy & Work", ("econom", "financ", "profit", "employ", "invest", "wage", "market", "经济", "金融", "投资", "市场")),
            ("Education", ("educat", "teach", "learn", "school", "literacy", "academic", "教育", "学习", "学术")),
            ("Health & Ageing", ("health", "medic", "diet", "chronic", "mental", "elder", "健康", "医疗", "衰老")),
            ("Technology & AI", ("tech", "digital", "automat", "innovat", "network", "data", "科技", "技术", "创新")),
            ("Culture & Media", ("cultur", "media", "tradit", "heritage", "press", "art", "文化", "媒体", "传统")),
            ("Argument & Hedging", ()),
        ]
        w_cands: List[Tuple[int, int, int, str, dict]] = []
        for low, info in ecdict.items():
            if normalize_uk_us(low) in used_exact:
                continue
            if "ielts" not in info["tags"] and low not in READING_PARAPHRASE_HINTS:
                continue
            pos_tr, _ = clean_translation(info["translation"])
            pos = parse_ecdict_pos(info["pos_raw"], pos_tr)
            if pos not in ("v.", "adj."):
                continue
            ok, _ = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=False)
            if not ok or info["collins"] < 2:
                continue
            rk = best_rank(info)
            if rk <= 8500:
                has_para = 0 if low in READING_PARAPHRASE_HINTS else 1
                w_cands.append((has_para, -info["collins"], rk, low, info))
        w_cands.sort(key=lambda x: (x[0], x[1], x[2]))
        for _, _, _, low, info in w_cands:
            if writing_count >= args.writing:
                break
            blob = f"{low} {info['definition']} {info['translation']}".lower()
            unit = "Argument & Hedging"
            for u, kws in w_topic_map:
                if kws and any(k in blob for k in kws):
                    unit = u
                    break
            row = build_row_from_ecdict("Writing", unit, low, info)
            if add_row(row, unit_cap=w_unit_cap):
                writing_count += 1

    # -----------------------------------------------------------------------
    # DECK 2: SPEAKING (200) — Balanced ~25 per Unit across 8 Speaking Themes
    # -----------------------------------------------------------------------
    speaking_count = 0
    s_unit_cap = max(25, (args.speaking // 8) + 1)

    for unit, word, ipa, pos, defn, para, ex in SPEAKING_CORE_SEEDS:
        if speaking_count >= args.speaking:
            break
        row = make_seed_row("Speaking", unit, word, ipa, pos, defn, para, ex, ecdict)
        if add_row(row, unit_cap=s_unit_cap, check_stem=False):
            speaking_count += 1

    for unit, w in SPEAKING_BOOST_WORDS:
        if speaking_count >= args.speaking:
            break
        low = w.lower()
        info = ecdict.get(low)
        if not info:
            continue
        ok, _ = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=False)
        if not ok and info["collins"] < 1:
            continue
        row = build_row_from_ecdict("Speaking", unit, low, info)
        if add_row(row, unit_cap=s_unit_cap):
            speaking_count += 1

    if ngsls_list and speaking_count < args.speaking:
        for w in ngsls_list:
            if speaking_count >= args.speaking:
                break
            low = w.lower()
            info = ecdict.get(low)
            if not info:
                continue
            ok, _ = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=False)
            if not ok:
                continue
            # Put into least-populated Speaking unit
            target_u = min(
                ("Hometown & Cities", "People & Character", "Work & Study",
                 "Leisure & Travel", "Food & Lifestyle", "Media & Tech",
                 "Culture & Arts", "Natural Idioms"),
                key=lambda u: unit_counts["Speaking"][u],
            )
            row = build_row_from_ecdict("Speaking", target_u, low, info)
            if add_row(row, unit_cap=s_unit_cap):
                speaking_count += 1

    if speaking_count < args.speaking:
        s_cands: List[Tuple[int, int, str, dict]] = []
        for low, info in ecdict.items():
            if normalize_uk_us(low) in used_exact or "ielts" not in info["tags"]:
                continue
            if info["collins"] < 2:
                continue
            pos_tr, _ = clean_translation(info["translation"])
            if parse_ecdict_pos(info["pos_raw"], pos_tr) != "adj.":
                continue
            ok, _ = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=False)
            rk = best_rank(info)
            if ok and 1500 <= rk <= 8500:
                s_cands.append((-info["collins"], rk, low, info))
        s_cands.sort(key=lambda x: (x[0], x[1]))
        spk_units = (
            "Hometown & Cities", "People & Character", "Work & Study",
            "Leisure & Travel", "Food & Lifestyle", "Media & Tech",
            "Culture & Arts", "Natural Idioms",
        )
        for _, _, low, info in s_cands:
            if speaking_count >= args.speaking:
                break
            target_u = min(spk_units, key=lambda u: unit_counts["Speaking"][u])
            row = build_row_from_ecdict("Speaking", target_u, low, info)
            if add_row(row, unit_cap=s_unit_cap):
                speaking_count += 1

    # -----------------------------------------------------------------------
    # DECK 3: LISTENING (250) — Balanced ~31-33 per Unit across 8 IELTS Scenes
    # -----------------------------------------------------------------------
    listening_count = 0
    l_unit_cap = max(32, (args.listening // 8) + 2)

    # Round-robin across the 8 Listening scenes so every unit gets balanced depth!
    max_seed_len = max(len(v) for v in LISTENING_SCENE_SEEDS.values())
    for idx in range(max_seed_len):
        for unit, seeds in LISTENING_SCENE_SEEDS.items():
            if listening_count >= args.listening:
                break
            if idx >= len(seeds):
                continue
            low = seeds[idx].lower()
            info = ecdict.get(low)
            if not info or not info["translation"] or not info["phonetic"]:
                continue
            # Keep Listening scene words with Collins >= 1 OR whitelisted traps
            if info["collins"] == 0 and low not in SPELLING_TRAP_WHITELIST:
                excluded_log.append((low, "Listening-seed", "zero-collins", 0, best_rank(info)))
                continue
            row = build_row_from_ecdict("Listening", unit, low, info)
            if add_row(row, unit_cap=l_unit_cap):
                listening_count += 1

    # Add remaining spelling-trap whitelist entries
    for w in sorted(SPELLING_TRAP_WHITELIST):
        if listening_count >= args.listening:
            break
        info = ecdict.get(w)
        if not info:
            continue
        unit = classify_listening_unit(w, info)
        row = build_row_from_ecdict("Listening", unit, w, info)
        if add_row(row, unit_cap=l_unit_cap + 2):
            listening_count += 1

    # Auto-mine any remaining Listening slots from high-Collins spelling traps
    if listening_count < args.listening:
        l_cands: List[Tuple[int, str, dict]] = []
        for low, info in ecdict.items():
            if normalize_uk_us(low) in used_exact or "ielts" not in info["tags"]:
                continue
            if info["collins"] < 2 or not is_listening_spelling_trap(low):
                continue
            ok, reason = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=True)
            rk = best_rank(info)
            if ok and 1000 <= rk <= 7500:
                l_cands.append((rk, low, info))
            elif not ok:
                excluded_log.append((low, "Listening-cand", reason, info["collins"], rk))
        l_cands.sort(key=lambda x: x[0])
        for _, low, info in l_cands:
            if listening_count >= args.listening:
                break
            unit = classify_listening_unit(low, info)
            row = build_row_from_ecdict("Listening", unit, low, info)
            if add_row(row, unit_cap=l_unit_cap + 2):
                listening_count += 1

    # -----------------------------------------------------------------------
    # DECK 4: READING (300) — Balanced ~42-46 per Unit across 7 Academic Domains
    # Priority: Curated Paraphrase Core -> Filtered NAWL/AWL -> ECDICT B2-C1
    # -----------------------------------------------------------------------
    reading_count = 0
    r_unit_cap = max(44, (args.reading // 7) + 4)

    # Priority 1: Curated Reading Paraphrase Anchors (highest Reading ROI!)
    para_ranked: List[Tuple[int, int, str, dict]] = []
    for w in READING_PARAPHRASE_HINTS:
        info = ecdict.get(w)
        if not info:
            continue
        ok, reason = check_band75_single_word(word=w, info=info, ngsl_top_floor=ngsl_top_floor)
        if not ok:
            # Allow curated paraphrase anchors if collins >= 1 and rank <= 12000
            if info["collins"] == 0 or best_rank(info) > 12000:
                excluded_log.append((w, "Reading-para", reason, info["collins"], best_rank(info)))
                continue
        para_ranked.append((-info["collins"], best_rank(info), w, info))
    para_ranked.sort(key=lambda x: (x[0], x[1]))

    for _, _, low, info in para_ranked:
        if reading_count >= args.reading:
            break
        unit = classify_reading_unit(low, info)
        row = build_row_from_ecdict("Reading", unit, low, info)
        if add_row(row, unit_cap=r_unit_cap):
            reading_count += 1

    # Priority 2: Strictly filtered NAWL 1.2 + AWL (NO 0-star, NO STEM jargon!)
    nawl_awl = nawl_list + [w for w in awl_list if w.lower() not in {x.lower() for x in nawl_list}]
    for w in nawl_awl:
        if reading_count >= args.reading:
            break
        low = w.lower()
        info = ecdict.get(low)
        if not info:
            continue
        ok, reason = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=False)
        if not ok:
            excluded_log.append((low, "NAWL/AWL", reason, info["collins"], best_rank(info)))
            continue
        unit = classify_reading_unit(low, info)
        row = build_row_from_ecdict("Reading", unit, low, info)
        if add_row(row, unit_cap=r_unit_cap):
            reading_count += 1

    # Priority 3: Top up any under-represented Reading domain from ECDICT IELTS B2-C1
    if reading_count < args.reading:
        rd_cands: List[Tuple[int, int, str, dict]] = []
        for low, info in ecdict.items():
            if normalize_uk_us(low) in used_exact or "ielts" not in info["tags"]:
                continue
            ok, reason = check_band75_single_word(low, info, ngsl_top_floor, allow_spelling_trap=False)
            rk = best_rank(info)
            if not ok:
                excluded_log.append((low, "ECDICT-IELTS", reason, info["collins"], rk))
                continue
            if info["collins"] >= 2 and 1400 <= rk <= 9500:
                rd_cands.append((-info["collins"], rk, low, info))
        rd_cands.sort(key=lambda x: (x[0], x[1]))
        for _, _, low, info in rd_cands:
            if reading_count >= args.reading:
                break
            unit = classify_reading_unit(low, info)
            row = build_row_from_ecdict("Reading", unit, low, info)
            if add_row(row, unit_cap=r_unit_cap):
                reading_count += 1

    # -----------------------------------------------------------------------
    # 7. SAVE MASTER CSV, EXCLUDED LOG, AUDIT REPORT & NOTICES
    # -----------------------------------------------------------------------
    skill_order = {"Listening": 0, "Reading": 1, "Writing": 2, "Speaking": 3}
    master_rows.sort(key=lambda r: (skill_order.get(r["Skill"], 9), r["Unit"], r["Word"].lower()))

    master_csv = out_dir / "ielts_vocab.csv"
    fieldnames = ["Skill", "Unit", "Word", "IPA", "POS", "Definition", "Paraphrase", "Example"]
    with open(master_csv, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in master_rows:
            writer.writerow({k: r[k] for k in fieldnames})

    excluded_csv = out_dir / "review_excluded.csv"
    with open(excluded_csv, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Word", "Pool", "Reason", "CollinsStars", "BestRank"])
        seen_ex: Set[str] = set()
        for item in sorted(excluded_log, key=lambda x: (x[2], x[0])):
            if item[0] not in seen_ex:
                seen_ex.add(item[0])
                w.writerow(item)

    write_audit_report(out_dir / "audit_report.md", master_rows, files, excluded_log)
    write_notices(Path("THIRD_PARTY_NOTICES.md"))

    print(f"\n[DONE] Generated {len(master_rows):,} spotless Academic IELTS 7.5 entries!")
    print(f"  -> Master CSV:    {master_csv}")
    print(f"  -> Audit Report:  {out_dir / 'audit_report.md'}")
    print(f"  -> Excluded Log:  {excluded_csv}")
    print("  -> Attribution:   THIRD_PARTY_NOTICES.md")
    print("\nNext step: inspect data/audit_report.md, then run:")
    print("  python curate_ielts_pack.py --export-batches")


# ---------------------------------------------------------------------------
# 8. ZERO-API BATCH EXPORT & AUTO-VALIDATED MERGE (WAY 2)
# ---------------------------------------------------------------------------

BATCH_PROMPT_HEADER = """You are an Academic IELTS Band 7.5+ British English lexicographer.
For EVERY row in the input list below, output clean CSV with EXACTLY 4 columns:
Word,Definition,Paraphrase,Example

STRICT RULES:
1. Keep the EXACT same Word spelling (do not skip, merge, or reorder rows).
2. Definition: concise, accurate IELTS Chinese meaning (2-14 Chinese chars, use '；' between 2 senses max, NO slang/English/pipes '|').
3. Paraphrase: 2 crisp British English synonyms or Band 7.5 paraphrases separated by ' / ' (e.g., worsen / decline).
4. Example: ONE natural Academic IELTS Band 7.5 British English sentence (10-18 words) that MUST contain the exact Word (or natural conjugated form) and end with a period.
5. Wrap any field containing a comma in double quotes "...". Output ONLY a ```csv code block with header Word,Definition,Paraphrase,Example.

INPUT ROWS:
"""


def export_batches(args: argparse.Namespace) -> None:
    out_dir = Path(args.out_dir)
    master_csv = out_dir / "ielts_vocab.csv"
    if not master_csv.exists():
        print(f"[ERROR] {master_csv} not found. Run `python curate_ielts_pack.py` first.")
        sys.exit(1)

    with open(master_csv, "r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    pending = [
        r for r in rows
        if not (r.get("Example") or "").strip() or not (r.get("Paraphrase") or "").strip()
    ]
    if not pending:
        print("[OK] 100% of rows already have Paraphrase + Example! Ready for build_vocab.py.")
        return

    batch_dir = out_dir / "batches"
    done_dir = out_dir / "batches_done"
    batch_dir.mkdir(parents=True, exist_ok=True)
    done_dir.mkdir(parents=True, exist_ok=True)

    # Clear old batch prompt files cleanly
    for old in batch_dir.glob("batch_*_prompt.txt"):
        old.unlink()

    size = max(20, args.batch_size)
    num_batches = 0
    for start in range(0, len(pending), size):
        num_batches += 1
        chunk = pending[start:start + size]
        lines = [BATCH_PROMPT_HEADER, "Skill,Unit,Word,POS,CurrentDef,CurrentPara"]
        for r in chunk:
            cur_def = (r.get("Definition") or "").replace('"', "'")
            cur_para = (r.get("Paraphrase") or "").replace('"', "'")
            lines.append(
                f'{r["Skill"]},{r["Unit"]},{r["Word"]},{r["POS"]},"{cur_def}","{cur_para}"'
            )
        dest = batch_dir / f"batch_{num_batches:02d}_prompt.txt"
        dest.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"[OK] Exported {len(pending)} rows into {num_batches} ready-to-paste batch files:")
    print(f"  -> Prompt files: {batch_dir}\\batch_01_prompt.txt ... batch_{num_batches:02d}_prompt.txt")
    print(f"  -> Save returned CSVs into: {done_dir}\\batch_01.csv ... batch_{num_batches:02d}.csv")
    print("  -> Then run: python curate_ielts_pack.py --merge-batches")


def _word_in_example(word: str, example: str) -> bool:
    """Verify the target word (or natural root/inflection) appears in Example for Cloze."""
    ex_low = example.lower()
    w_low = word.lower().strip()
    if w_low in ex_low:
        return True
    # Check phrase tokens (at least 75% of content words present)
    tokens = [t for t in re.split(r"[\s'-]+", w_low) if len(t) >= 3]
    if len(tokens) >= 2:
        hits = sum(1 for t in tokens if t[:max(3, len(t) - 2)] in ex_low)
        return hits >= max(1, len(tokens) - 1)
    # Single-word inflection tolerance (e.g., deteriorate -> deteriorated / deteriorating)
    stem = w_low[:-1] if w_low.endswith(("e", "y")) and len(w_low) >= 5 else w_low
    return stem in ex_low


def _extract_csv_lines_from_text(text: str) -> List[str]:
    """Strip markdown ```csv fences or chatter around returned CSV blocks."""
    fenced = re.findall(r"```(?:csv)?\s*\n(.*?)```", text, flags=re.DOTALL | re.IGNORECASE)
    body = "\n".join(fenced) if fenced else text
    out: List[str] = []
    for ln in body.splitlines():
        s = ln.strip()
        if not s or s.startswith("```"):
            continue
        if "," in s:
            out.append(s)
    return out


def merge_batches(args: argparse.Namespace) -> None:
    out_dir = Path(args.out_dir)
    master_csv = out_dir / "ielts_vocab.csv"
    done_dir = out_dir / "batches_done"
    if not master_csv.exists():
        print(f"[ERROR] {master_csv} not found.")
        sys.exit(1)
    if not done_dir.exists():
        print(f"[ERROR] {done_dir} not found. Run --export-batches first.")
        sys.exit(1)

    with open(master_csv, "r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    by_word: Dict[str, dict] = {r["Word"].strip().lower(): r for r in rows}

    done_files = sorted(
        p for p in done_dir.iterdir()
        if p.is_file() and p.suffix.lower() in (".csv", ".txt")
    )
    if not done_files:
        print(f"[INFO] No completed .csv/.txt files found in {done_dir} yet.")
        return

    updated = 0
    warnings: List[str] = []
    for fp in done_files:
        raw = read_text_with_fallback(fp)
        lines = _extract_csv_lines_from_text(raw)
        reader = csv.reader(lines)
        for idx, rec in enumerate(reader, 1):
            if len(rec) < 4:
                continue
            w = rec[0].strip()
            if w.lower() == "word":
                continue
            target = by_word.get(w.lower())
            if not target:
                warnings.append(f"[{fp.name}:{idx}] Unknown word skipped: {w}")
                continue
            defn = rec[1].strip().replace("|", "；")
            para = rec[2].strip().replace("|", " / ")
            ex = re.sub(r"\s+", " ", rec[3].strip())
            if ex and ex[-1] not in ".?!":
                ex += "."
            if defn:
                target["Definition"] = defn
            if para:
                target["Paraphrase"] = para
            if ex:
                if not _word_in_example(target["Word"], ex):
                    warnings.append(
                        f"[{fp.name}] Cloze check warning — '{target['Word']}' not found in: {ex}"
                    )
                target["Example"] = ex
            updated += 1

    fieldnames = ["Skill", "Unit", "Word", "IPA", "POS", "Definition", "Paraphrase", "Example"]
    with open(master_csv, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in rows:
            writer.writerow({k: r.get(k, "") for k in fieldnames})

    # Recompute completeness audit
    total = len(rows)
    para_ok = sum(1 for r in rows if (r.get("Paraphrase") or "").strip())
    ex_ok = sum(1 for r in rows if (r.get("Example") or "").strip())
    print(f"[OK] Merged {updated} enriched rows from {len(done_files)} file(s) into {master_csv}")
    print(f"  -> Paraphrase filled: {para_ok}/{total} ({para_ok * 100 / max(1, total):.1f}%)")
    print(f"  -> Example filled:    {ex_ok}/{total} ({ex_ok * 100 / max(1, total):.1f}%)")
    if warnings:
        print(f"\n[WARN] {len(warnings)} validation note(s) (showing up to 15):")
        for msg in warnings[:15]:
            print(f"  - {msg}")
    if ex_ok < total:
        print(f"\n[INFO] {total - ex_ok} rows still need examples. Run --export-batches to export remaining rows.")
    else:
        print("\n[READY] 100% of your 1,000-entry IELTS Master Pack is enriched and validated!")


# ---------------------------------------------------------------------------
# 9. AUDIT REPORT & THIRD-PARTY NOTICES
# ---------------------------------------------------------------------------

def _md(val: str) -> str:
    return (val or "").replace("|", "／").replace("\n", " ").strip()


def write_audit_report(
    path: Path,
    rows: List[dict],
    files: Dict[str, Optional[Path]],
    excluded_log: List[Tuple[str, str, str, int, int]],
) -> None:
    total = len(rows)
    by_skill = Counter(r["Skill"] for r in rows)
    by_unit: Dict[str, Counter] = defaultdict(Counter)
    collins_dist = Counter()
    rank_buckets = Counter()
    ipa_filled = sum(1 for r in rows if r["IPA"])
    para_filled = sum(1 for r in rows if r["Paraphrase"])
    ex_filled = sum(1 for r in rows if r["Example"])

    for r in rows:
        by_unit[r["Skill"]][r["Unit"]] += 1
        c = r["_collins"]
        collins_dist[f"{c}-star" if c >= 0 else "phrase/multi-word"] += 1
        rk = r["_rank"]
        if rk < 0:
            rank_buckets["phrase/multi-word"] += 1
        elif rk <= 2000:
            rank_buckets["1-2,000 (Core/Traps)"] += 1
        elif rk <= 5000:
            rank_buckets["2,001-5,000 (High-ROI B2)"] += 1
        elif rk <= 10000:
            rank_buckets["5,001-10,000 (Academic C1)"] += 1
        elif rk <= 12000:
            rank_buckets["10,001-12,000 (Upper C1)"] += 1
        else:
            rank_buckets[">12,000 / Unranked"] += 1

    lines: List[str] = [
        "# Academic IELTS 7.5 Gold Word Pack - Audit Report (v2)",
        "",
        "## 1. Input Sources Detected",
    ]
    for key, p in files.items():
        status = f"`{p}`" if p else "_not provided_"
        lines.append(f"- **{key.upper()}**: {status}")

    lines.extend([
        "",
        "## 2. Deck Balance & Completeness",
        f"- **Total Entries:** **{total:,}** (zero cross-deck duplicates, zero sibling-stem duplicates)",
        f"- **British IPA filled:** {ipa_filled:,} / {total:,} ({ipa_filled * 100 / max(1, total):.1f}%)",
        f"- **Paraphrase filled:** {para_filled:,} / {total:,} ({para_filled * 100 / max(1, total):.1f}%)",
        f"- **Example sentences filled:** {ex_filled:,} / {total:,} ({ex_filled * 100 / max(1, total):.1f}%)",
        "",
        "| Skill | Count | Units |",
        "| :--- | :---: | :--- |",
    ])
    for sk in ("Listening", "Reading", "Writing", "Speaking"):
        u_summary = ", ".join(f"{u} ({c})" for u, c in by_unit[sk].most_common())
        lines.append(f"| **{sk}** | {by_skill[sk]} | {u_summary} |")

    lines.extend(["", "## 3. Frequency & Collins Star Quality Check (Band 7.5 Calibration)", ""])
    lines.append("### BNC/COCA Frequency Distribution")
    for bucket, cnt in rank_buckets.most_common():
        lines.append(f"- {bucket}: **{cnt}**")

    lines.extend(["", "### Collins Star Distribution"])
    for star, cnt in sorted(collins_dist.items()):
        lines.append(f"- {star}: **{cnt}**")

    ex_reasons = Counter(x[2].split(":")[0] for x in excluded_log)
    lines.extend(["", "## 4. Filtered-Out Summary (`data/review_excluded.csv`)"])
    for reason, cnt in ex_reasons.most_common(10):
        lines.append(f"- `{reason}`: {cnt:,} words quarantined")

    lines.extend(["", "## 5. Sample Rows (First 5 Per Skill)"])
    for sk in ("Listening", "Reading", "Writing", "Speaking"):
        lines.append(f"\n### {sk}")
        lines.append("| Unit | Word | IPA | POS | Definition | Paraphrase | Example |")
        lines.append("| :--- | :--- | :--- | :---: | :--- | :--- | :--- |")
        for r in [x for x in rows if x["Skill"] == sk][:5]:
            ex_short = (r["Example"][:52] + "...") if len(r["Example"]) > 52 else r["Example"]
            lines.append(
                f"| {_md(r['Unit'])} | **{_md(r['Word'])}** | `{_md(r['IPA'])}` | "
                f"{_md(r['POS'])} | {_md(r['Definition'])} | {_md(r['Paraphrase'])} | {_md(ex_short)} |"
            )

    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_notices(path: Path) -> None:
    text = """# Third-Party Data & License Notices

This Academic IELTS 7.5 vocabulary project uses only open-licensed lexical resources alongside freshly authored IELTS examples, collocations, and paraphrases:

1. **ECDICT** (`skywind3000/ECDICT`)
   - License: **MIT License**
   - Used for: British phonetic transcriptions (IPA), part-of-speech metadata, initial Chinese glosses, and BNC/COCA/Collins frequency auditing.
   - Source: https://github.com/skywind3000/ECDICT

2. **New General Service List (NGSL 1.2) & New Academic Word List (NAWL 1.2)** *(Browne, Culligan & Phillips)*
   - License: **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**
   - Used for: A1-B1 frequency-floor filtering (NGSL) and academic vocabulary selection (NAWL).
   - Source: https://www.newgeneralservicelist.com

3. **Original Curated Content**
   - IELTS Writing Task 1/2 collocations, Speaking Band 7.5 upgrades & idioms, Reading paraphrase pairs, and Academic IELTS example sentences authored specifically for this project.
"""
    path.write_text(text, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Curate, audit, export, and merge a 1,000-entry Academic IELTS 7.5 master CSV."
    )
    parser.add_argument("--fetch-ecdict", action="store_true", help="Download ecdict.csv (~63 MB, MIT).")
    parser.add_argument("--export-batches", action="store_true", help="Export rows missing Example/Paraphrase into chat batches.")
    parser.add_argument("--merge-batches", action="store_true", help="Merge & validate completed CSVs from data/batches_done/.")
    parser.add_argument("--batch-size", type=int, default=90, help="Rows per enrichment batch (default: 90).")
    parser.add_argument("--raw-dir", default="raw_data", help="Folder with raw open datasets.")
    parser.add_argument("--out-dir", default="data", help="Output folder for master CSV & reports.")
    parser.add_argument("--listening", type=int, default=250, help="Target Listening entries (default: 250).")
    parser.add_argument("--reading", type=int, default=300, help="Target Reading entries (default: 300).")
    parser.add_argument("--writing", type=int, default=250, help="Target Writing entries (default: 250).")
    parser.add_argument("--speaking", type=int, default=200, help="Target Speaking entries (default: 200).")
    args = parser.parse_args()

    if args.export_batches:
        export_batches(args)
    elif args.merge_batches:
        merge_batches(args)
    else:
        curate_pack(args)


if __name__ == "__main__":
    main()