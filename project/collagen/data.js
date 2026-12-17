// Collagen to Korean beauty market: the regulatory strategy for a fish-collagen skin claim in Korea (2024).
// Facts come from the project files: protocol, MFDS guide summary, competitor database, roadmap decks, document checklist.
// Left out on purpose: prices, people's names, contract terms, distributor names.
window.CG = {
  // Project log: dated work in date order, shown on the left as the film runs. [date, kind, text, which screen of the film shows it (1 to 7, in date order)]
  log: [
    ["Feb 15", "Wrote", "Question lists for the factory and the CRO: dose, visits, tests", 1],
    ["Feb 17", "Wrote", "Trial protocol, English and Korean", 1],
    ["Feb 21", "Meeting", "First CRO meeting: a trial for marketing claims", 2],
    ["Feb 27", "Wrote", "Monitoring and coordination proposal, EN and KR", 2],
    ["Mar 11", "Revised", "Six quote rounds; visits cut from 5 to 4", 3],
    ["Mar 13", "Decision", "Switch to MFDS registration; client confirms", 3],
    ["Mar 18", "Wrote", "English summary of the MFDS skin-health guide", 4],
    ["Mar 27", "Wrote", "Bilingual MFDS submission list", 4],
    ["Apr 11", "Memo", "Only a Korean company can file: options for who applies", 5],
    ["Jun 06", "Deck", "Roadmap: standard vs expedited", 5],
    ["Jun 13", "Deck", "Competitor database: 13 registered collagens", 6],
    ["Jul 02", "Scraped", "Coupang scraper: 33 collagen products, price and ratings", 6],
    ["Jul 08", "Wrote", "Document checklist for the submission", 7],
    ["Aug 27", "Options", "Three scopes: full, without non-clinical, marketing only", 7],
  ],
  // MFDS individually recognized collagen ingredients (public registry), from the competitor database.
  rivals: [
    ["Amorepacific", 2010, "1 to 1.5 g", "", "Hydration, UV"],
    ["CJ", 2012, "2 g", "", "Hydration, UV"],
    ["Newtree", 2013, "1 to 3 g", "", "Hydration, UV, joints"],
    ["Juyeong NS", 2019, "3.27 g", "79 women", "Hydration, UV"],
    ["Seoheung, Geltech", 2022, "2 g", "84", "Hydration, UV"],
    ["Daehan Chemtech", 2022, "2 g", "87", "Hydration, UV"],
    ["Naticol (Cosmax NS)", 2022, "1.5 g", "94", "Hydration, UV"],
    ["Amicogen", 2023, "1 g", "85 women", "Same fish skin. Closest rival"],
  ],
  // Coupang search for "콜라겐", scraped with Python (requests, BeautifulSoup, Selenium), Jul 2024. Top seller per brand by number of ratings.
  shelf: [
    ["에버콜라겐 타임 비오틴", "Powder sticks", 40830, 5.0, 45141],
    ["홀리데이즈 프리미엄 콜라겐", "Tablets", 10900, 4.5, 28941],
    ["순수식품 석류 저분자 콜라겐 젤리", "Jelly sticks", 62820, 4.5, 26796],
    ["비타할로 피쉬 콜라겐 석류맛", "Fish collagen powder", 16390, 4.5, 15589],
    ["로엘 히알루론산 콜라겐정", "Tablets", 9900, 4.5, 15564],
    ["Neocell 마린 콜라겐", "Tablets", 21690, 4.5, 13731],
  ],
  sales: [["Newtree", 296], ["Amorepacific", 262], ["Juyeong NS", 174]], // 2022 production value, 억 KRW
  routes: [
    { t: "Marketing claim", d: "Run a human trial and use the results in ads. Fast, but anyone can sell collagen with the general claim.", pts: ["3 to 6 months", "No MFDS filing", "No exclusivity"] },
    { t: "MFDS individual recognition", d: "Register the ingredient with its own skin claim. Needs animal, cell and human data plus a full dossier.", pts: ["6 years of exclusive rights", "RCT with biomarkers", "120-day MFDS review"], pick: true },
  ],
  who: [
    ["Several distributors", "Each files on the same documents."],
    ["One sales agent", "A single Korean partner holds the recognition."],
    ["Korean branch office", "The client keeps the recognition. Recommended.", true],
  ],
  trial: [
    ["Design", "Randomized, double-blind, placebo-controlled", "shuffle"],
    ["People", "Women 45 to 60, BMI 20 to 29.9", "users"],
    ["Dose", "2.5 g a day in water, vs placebo", "drop"],
    ["Length", "12 weeks, 4 visits", "calendar"],
    ["Size", "100 for MFDS (50 per arm)", "users-three"],
  ],
  endpoints: [["Wrinkles", "Antera 3D, Primos CR", "wave-sine"], ["Elasticity", "Cutometer", "arrows-out-line-horizontal"], ["Density", "Skin Scanner DUB", "cube"], ["Texture", "Visioscan", "grid-four"], ["Hydration", "Epsilon", "drop-half"], ["Self-rating", "VAS 0 to 100", "smiley"]],
  markers: ["MMP-1, 3, 9 (wrinkles)", "HAS 1 to 3 (hydration)", "Fibrillin-1 (elasticity)", "TGFβR1, Collagen I (synthesis)"],
  // months on a 0..30 axis: [label, start, length]
  standard: [["Standardization tests", 0, 6], ["Animal and cell work", 6, 8], ["IRB and human trial", 14, 9], ["Dossier", 23, 3], ["MFDS review", 26, 4]],
  fast: [["Standardization tests", 0, 4], ["Animal and cell work", 1, 6], ["IRB and human trial", 1, 6], ["Dossier", 7, 1], ["MFDS review", 8, 4]],
  // My bilingual MFDS submission list (Mar 2024): 34 documents in 9 sections.
  docs: [
    ["files", "Summary", ["Summary of all submission documents"]],
    ["globe-hemisphere-east", "Origin and history", ["Domestic or imported, raw material origin", "Development background", "Recognition and use at home and abroad"]],
    ["factory", "Manufacturing", ["Process by unit step: temperature, time, pressure", "Maker and contractors, GMP status", "Ingredients and additives meet the Food Code", "Marker content and yield by step"]],
    ["fingerprint", "Ingredient profile", ["Defining attributes, certified test data", "Marker compound and its basis", "Nutrition data", "How it differs from similar materials"]],
    ["test-tube", "Marker tests", ["Test reports, 3 lots", "Reference standard", "Test method", "Validation for in-house methods"]],
    ["warning", "Hazardous substances", ["Heavy metals, microbes, solvents: 3 lots", "Pesticides: 1 lot", "Test methods"]],
    ["shield-check", "Safety", ["Safety decision tree", "History of use", "Intake assessment", "Safety literature search", "Human trial safety data", "Toxicity tests", "Probiotic stability, if any"]],
    ["heartbeat", "Function", ["Proposed claim, dose, mechanism", "Functional evidence, biomarkers", "Human trial: IRB, protocol, report", "Animal study, published", "Cell study, published"]],
    ["pill", "Dosage", ["Dose and rationale", "How to take it", "Precautions"]],
  ],
};
