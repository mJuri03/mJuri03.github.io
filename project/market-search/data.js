// Market search demo data.
// Companies: real, public facts only (trial registries, press). Taken from the market search tool's results,
// minus every company linked to one of our studies or marked as ours. People, emails and team names: invented.
// "Us" in the story is the fictional Halden Eye Imaging Lab.
window.MS = {
  query: "I want to know which eye-disease biotechs run imaging-heavy Phase 2-3 trials in 2026-27 and still need an independent reading center",
  searches: [
    "phase 3 geographic atrophy FAF central reading center 2027",
    "DME pivotal trial OCT start 2026",
    "corneal fluorescein staining endpoint reading center registry",
    "gene therapy retina subretinal pivotal imaging",
    "ophthalmology biotech series A 2026 phase 2",
  ],
  stats: { pages: 1284, trials: 214, companies: 38, kept: 14 },
  // fit: 0-100; area: Retina | Cornea | Device
  leads: [
    { co: "Annexon", program: "ANX007, ARCHER II", area: "Retina", ind: "Geographic atrophy", phase: "Phase 3", n: 659, endpoint: "FAF lesion area", partner: "Unnamed central reader", fit: 94, status: "Active, completes Jul 2027", why: ["Registry calls for an independent central reading center for FAF", "659 patients, many visits per eye", "Reader not named publicly"] },
    { co: "Ocugen", program: "OCU410, ArMaDa3", area: "Retina", ind: "Geographic atrophy", phase: "Phase 3", n: null, endpoint: "FAF, GA growth", partner: "None named", fit: 92, status: "Recruiting, RMAT", why: ["Single global pivotal trial", "GA progression needs independent grading", "First patients dosed in 2026"] },
    { co: "Stealth BioTherapeutics", program: "Elamipretide, ReNEW", area: "Retina", ind: "Dry AMD / GA", phase: "Phase 3", n: null, endpoint: "FAF lesion, EZ mapping", partner: "Unnamed reading center", fit: 90, status: "Active, completes Aug 2027", why: ["FAF and ellipsoid zone measurements", "Reading center unnamed in registry", "Readout window 2027"] },
    { co: "Kodiak Sciences", program: "Tabirafusp tedromer, ALTO", area: "Retina", ind: "DME", phase: "Phase 3", n: 910, endpoint: "OCT central thickness", partner: "None named", fit: 88, status: "Recruiting since Aug 2026", why: ["910-patient pivotal trial", "Central OCT reads at every visit", "New start, vendor choices still open"] },
    { co: "EyePoint Pharmaceuticals", program: "DURAVYU, COMO", area: "Retina", ind: "DME", phase: "Phase 3", n: null, endpoint: "OCT, fundus", partner: "None named", fit: 84, status: "Enrolled, topline 2027", why: ["Non-inferiority vs aflibercept", "Fundus and OCT central reads", "Companion wet AMD program"] },
    { co: "Opus Genetics", program: "OPGx-BEST1", area: "Retina", ind: "Best disease", phase: "Pivotal", n: 10, endpoint: "OCT, FAF", partner: "Central reader, unspecified", fit: 82, status: "Recruiting", why: ["Registry confirms a central reading center", "Subretinal gene therapy imaging", "Small, image-dense cohort"] },
    { co: "Atsena Therapeutics", program: "ATSN-201, LIGHTHOUSE", area: "Retina", ind: "X-linked retinoschisis", phase: "Phase 3", n: null, endpoint: "OCT schisis cavity", partner: "None named", fit: 80, status: "Recruiting", why: ["Gene therapy with OCT structure endpoints", "First Phase 3 patient dosed", "No reader named"] },
    { co: "ONL Therapeutics", program: "ONL1204, GALAXY", area: "Retina", ind: "Geographic atrophy", phase: "Phase 2", n: 324, endpoint: "GA lesion area", partner: "None named", fit: 79, status: "Recruiting to Nov 2028", why: ["324 patients, GA growth endpoint", "Long follow-up", "Reader not named"] },
    { co: "Tarsus Pharmaceuticals", program: "TP-06, Capellion", area: "Cornea", ind: "Persistent epithelial defect", phase: "Phase 2", n: 32, endpoint: "Corneal fluorescein imaging", partner: "Imaging reader, unnamed", fit: 78, status: "Recruiting to Jul 2028", why: ["Registry names an imaging reading center", "Corneal staining endpoint", "Cornea is our specialty"] },
    { co: "ReGenTree", program: "RGN-259, SEER-2", area: "Cornea", ind: "Neurotrophic keratopathy", phase: "Phase 3", n: null, endpoint: "Corneal staining / PED", partner: "Central reader named", fit: 72, status: "Recruiting", why: ["Central reading center required", "Cornea endpoint", "CRO already chosen"] },
    { co: "PulseSight Therapeutics", program: "PST-611", area: "Retina", ind: "Geographic atrophy", phase: "Phase 2a", n: 24, endpoint: "OCT biomarkers, FAF", partner: "RetinAI (analytics)", fit: 70, status: "Starting, to Jun 2028", why: ["AI analytics partner, no human reader named", "GA endpoints need independent reads", "Early, good time to talk"] },
    { co: "Breye Therapeutics", program: "Danegaptide", area: "Retina", ind: "NPDR", phase: "Phase 2", n: null, endpoint: "Fundus, OCT", partner: "None yet", fit: 68, status: "Series A, trial 2027", why: ["EUR 67.5M Series A in Sep 2026", "First trial, no vendors yet", "Diabetic retinopathy grading"] },
    { co: "GenEditBio", program: "GEB-101", area: "Cornea", ind: "TGFBI corneal dystrophy", phase: "Phase 1/2", n: 30, endpoint: "AS-OCT, confocal", partner: "None named", fit: 66, status: "Starts Oct 2026", why: ["In-vivo CRISPR in the cornea", "Serial corneal imaging", "Two countries, small start"] },
    { co: "Avisi Technologies", program: "VisiPlate, SAPPHIRE", area: "Device", ind: "Glaucoma shunt", phase: "Pivotal", n: 165, endpoint: "Endothelial cell density", partner: "None named", fit: 64, status: "Recruiting", why: ["Glaucoma devices face ECD safety scrutiny", "165 patients", "Specular microscopy fit"] },
  ],
  competitors: [
    { co: "OptymEdge (Emmes Group)", kind: "CRO + reading center", note: "New integrated ophthalmology CRO with AI-assisted reading." },
    { co: "RetinAI", kind: "Imaging AI platform", note: "Image management and AI segmentation for studies." },
    { co: "Ora Clinical", kind: "Ophthalmology CRO", note: "Chooses reading centers for many sponsors. Partner or rival." },
  ],
  // invented contacts (role-real, person-fake)
  // invented people (role-real, person-fake). Past employers are invented too; "recent" items react to the company's real news.
  people: [
    { co: "Annexon", name: "Dana Whitfield", role: "VP Clinical Operations", src: "Company site",
      hist: [["VP Clinical Operations", "Annexon", "2023 to now"], ["Sr Director, Clinical Ops", "Corvane Bio", "2018 to 2023"], ["Clinical Trial Manager", "Retina CRO", "2013 to 2018"]],
      recent: [["Dec 2026", "Shared the ARCHER II Month 24 update"], ["Sep 2026", "Attended Retina Society, Los Angeles"]] },
    { co: "Annexon", name: "Priya Raman", role: "Director, Clinical Imaging", src: "Conference attendee list",
      hist: [["Director, Clinical Imaging", "Annexon", "2024 to now"], ["Imaging Scientist", "Velmora Therapeutics", "2019 to 2024"], ["OCT Grader", "University reading center", "2015 to 2019"]],
      recent: [["Dec 2026", "Commented on the DMC decision: more masked OCT visits ahead"], ["Jul 2026", "Attended ASRS 2026, Montreal"]] },
    { co: "Ocugen", name: "Marcus Ellery", role: "Head of Clinical Development", src: "Press release",
      hist: [["Head of Clinical Development", "Ocugen", "2022 to now"], ["Medical Director", "Halcyon Gene", "2017 to 2022"]],
      recent: [["Sep 2026", "Quoted on first ArMaDa3 patients dosed"]] },
    { co: "Kodiak Sciences", name: "Hana Okafor", role: "Sr Director, Trial Management", src: "LinkedIn profile",
      hist: [["Sr Director, Trial Management", "Kodiak Sciences", "2021 to now"], ["Trial Lead", "Brightline CRO", "2016 to 2021"]],
      recent: [["Aug 2026", "Posted: ALTO enrolling across 3 continents"]] },
  ],
  // the webset the agent builds from the question (shown as an editable spec, like Exa Websets)
  // the long tail: cleared, non-client companies only, streamed past as "logged to the list"
  more: [
    ["Allotex", "ALLO-1 corneal implant", "Cornea", "Presbyopia", "Pivotal", "Corneal topography", "None named", 58, "IDE approved"],
    ["Amgen", "ABP 938", "Retina", "Wet AMD", "Pivotal", "OCT thickness", "None named", 52, "Active"],
    ["Appletree CI Group", "Ophthalmology CRO", "Device", "Various", "n/a", "n/a", "n/a", null, "CRO, not a sponsor"],
    ["Atsena Therapeutics", "ATSN-201, LIGHTHOUSE", "Retina", "X-linked retinoschisis", "Pivotal", "OCT, EZ", "None named", 71, "Recruiting"],
    ["CROMSOURCE", "Ophthalmology CRO", "Device", "Various", "n/a", "n/a", "n/a", null, "CRO, not a sponsor"],
    ["Ciliatech", "INTERCIL uveal spacer", "Device", "Glaucoma", "Feasibility", "IOP, AS-OCT", "None named", 44, "First in US"],
    ["Dompé", "Cenegermin (rhNGF)", "Cornea", "Neurotrophic keratitis", "Phase 3", "Corneal staining", "None named", 63, "Recruiting"],
    ["Eyenuk", "EyeArt", "Retina", "Diabetic retinopathy", "Cleared", "Fundus photos", "n/a", 40, "Cleared device"],
    ["Notal Vision", "SCANLY Home OCT", "Retina", "Wet AMD", "Cleared", "Home OCT", "n/a", 42, "Cleared device"],
    ["ONL Therapeutics", "ONL1204, GALAXY", "Retina", "Geographic atrophy", "Phase 2", "FAF lesion area", "None named", 74, "Recruiting"],
    ["Optain Health", "Oculomics platform", "Retina", "Screening", "n/a", "Fundus photos", "n/a", 38, "AI platform"],
    ["Ora Clinical", "Ophthalmology CRO", "Device", "Various", "n/a", "n/a", "n/a", null, "CRO, not a sponsor"],
    ["PPD", "Ophthalmology CRO", "Device", "Various", "n/a", "n/a", "n/a", null, "CRO, not a sponsor"],
    ["Parexel", "Ophthalmology CRO", "Device", "Various", "n/a", "n/a", "n/a", null, "CRO, not a sponsor"],
    ["Price Vision Group", "Corneal cross-linking", "Cornea", "Keratoconus", "Phase 2/3", "Topography", "None named", 61, "Recruiting"],
    ["PulseSight Therapeutics", "PST-611", "Retina", "Geographic atrophy", "Phase 2", "FAF lesion area", "None named", 69, "Recruiting"],
    ["RetinAI Medical", "RetinAI Discovery", "Retina", "Data platform", "n/a", "OCT", "n/a", 35, "Software"],
    ["Rophibio", "RBS-001", "Retina", "Retinal disease", "Pivotal", "OCT", "None named", 60, "Planned"],
    ["TECLens", "CXLens, TEC-006", "Cornea", "Keratoconus", "Phase 1", "Topography", "None named", 41, "Device study"],
    ["Tarsus Pharmaceuticals", "TP-06", "Cornea", "Ocular rosacea", "Phase 2", "Slit lamp", "None named", 55, "Recruiting"],
    ["eyeFlow", "Schlemm canal stent", "Device", "Glaucoma", "Pivotal", "IOP", "None named", 47, "Planned"],
    ["iHealthScreen", "iPredict-DR", "Retina", "Diabetic retinopathy", "Cleared", "Fundus photos", "n/a", 37, "Cleared device"],
  ],
  webset: {
    title: "Imaging-heavy eye trials, 2026 to 2027",
    search: "Ophthalmic drug, gene therapy or device trials (Phase 2, Phase 3 or pivotal) whose endpoints are read from retinal or corneal images: FAF, OCT, fundus photos, corneal staining or specular microscopy.",
    rowIs: "a company",
    find: { first: 25, then: 10, every: "Monday", soFar: 38 },
    criteria: [
      "A biotech, pharma or device sponsor running its own ophthalmic trial, not a CRO, journal or news site",
      "At least one endpoint is graded from images (FAF lesion area, OCT thickness or EZ, fundus, corneal staining, endothelial cell density)",
      "Phase 2, Phase 3 or pivotal, recruiting or active at any time from 2026 to 2027",
      "No independent reading center named in the registry or press, or the reader is unnamed",
    ],
    columns: ["Company", "Program", "Area", "Indication", "Phase", "Imaging endpoint", "Current reader", "Fit", "Status"],
    note: "Never name a client.",
  },
  // ONE real case: Annexon. Public news and literature found with Exa on 2026-12-16.
  case: {
    co: "Annexon",
    tag: "Retina",
    sub: "Vonaprument (formerly ANX007), anti-C1q Fab · Geographic atrophy",
    news: [
      { d: "2026-12-16", src: "ophthalmologymanagement.com", t: "Annexon's vonaprument Phase 3 trial to continue", s: "ARCHER II cleared its prespecified efficacy futility analysis and safety review but did not reach the Month 15 threshold; Month 24 topline expected Q3 2027." },
      { d: "2026-12-15", src: "globenewswire.com", t: "ARCHER II continues to Month 24 primary endpoint", s: "Independent DMC recommends continuing fully masked. About 90% of 659 patients remain on study; an open-label extension is enrolling." },
      { d: "2026-11-09", src: "sec.gov", t: "Q3 2026 results; up to $200M credit facility", s: "Cash of $213M with runway into 2028. Month 15 assessment on track for Q4 2026; completion including Month 24 expected Q3 2027." },
      { d: "2026-09-24", src: "annexonbio.com", t: "ARCHER II baseline characteristics at Retina Society", s: "Two oral presentations: Phase 3 baseline mirrors Phase 2, and vision outcomes in eyes with subfoveal RPE lesions." },
      { d: "2026-08-12", src: "annexonbio.com", t: "Month 24 dual primary endpoint added; open-label extension launched", s: "ARCHER II can succeed at Month 15 or Month 24. Discontinuation under 10%, compliance over 95%." },
      { d: "2026-07-14", src: "annexonbio.com", t: "Phase 2 baseline factors for 15-letter loss at ASRS 2026", s: "Findings that informed patient selection for the Phase 3 trial." },
    ],
    lit: [
      { y: 2026, venue: "Macula Society 2026", t: "Structure-function association between EZ and ELM status and visual acuity in GA in the ARCHER trial", a: "Jaffe G et al.", s: "EZ and ELM integrity in central subfields correlates with BCVA; greatest EZ preservation near the fovea." },
      { y: 2025, venue: "IOVS (ARVO 2025)", t: "Microglia-induced neuronal injury attenuation with C1q inhibition in GA and Huntington's disease", a: "Kuriyan A et al.", s: "29% less EZ loss vs sham at 12 months; 72% risk reduction of 15-letter loss with monthly dosing." },
      { y: 2024, venue: "IOVS (ARVO 2024)", t: "Protection against vision loss by ANX007: results from the Phase 2 ARCHER trial", a: "Boyer DS et al.", s: "270 patients. Monthly dosing cut persistent 15-letter loss hazard by 72%; effect held for foveal and non-foveal lesions." },
      { y: 2024, venue: "Am J Ophthalmol", t: "Drug approval for the treatment of geographic atrophy: how we got here and where we need to go", a: "Csaky KG et al.", s: "Cites ARCHER: vision loss reduced despite no significant slowing of GA growth, a challenge for structural endpoints." },
    ],
    // what the agent concludes from news + literature (feeds the email)
    angle: [
      "Month 24 readout in Q3 2027 means nine more months of masked FAF and OCT reads",
      "Their story rests on EZ and ELM integrity on Spectralis OCT, not GA area alone",
      "Open-label extension adds new imaging visits through 2028",
    ],
  },
  // right-panel thread: people tag each other and ask @dev agents
  thread: [
    { who: "SK", t: "Annexon just moved ARCHER II to Month 24 (yesterday's news). That's nine more months of masked reads." },
    { who: "JM", t: "@Dev pull everything from the last 6 months and find what they've published on EZ." },
    { who: "Dev", bot: true, t: "Found 6 items since July. Key one: DMC continues to Month 24, topline Q3 2027. Added to the News tab." },
    { who: "Dev", bot: true, t: "4 papers. Their Phase 2 win was EZ loss on Spectralis OCT (29% less than sham), not GA area. Added to Literature." },
    { who: "AL", t: "So we pitch EZ and ELM segmentation, not just FAF area. @JM want me on the email?" },
    { who: "JM", t: "@Dev write to their imaging lead. Lead with the Month 24 extension and our EZ grading, cite the ARVO abstract." },
    { who: "Dev", bot: true, t: "Draft ready for Priya Raman, cc Dana Whitfield. 2 sources cited. Waiting for approval." },
  ],
  email: {
    to: "Priya Raman", cc: "Dana Whitfield", co: "Annexon",
    subject: "ARCHER II Month 24: EZ and ELM reads",
    body: [
      "Hi Priya,",
      "Congratulations on clearing the futility analysis. With ARCHER II now running to Month 24 and the open-label extension enrolling, you have nine more months of masked imaging ahead.",
      "Your ARVO 2025 data showed the effect lives in the ellipsoid zone. We grade EZ and ELM on Spectralis OCT alongside FAF lesion area, with certified graders and a two-week turnaround.",
      "Could we show you a sample EZ read on 10 de-identified scans?",
      "Best regards,\nHalden Eye Imaging Lab",
    ],
    cites: ["globenewswire.com, 2026-12-15", "IOVS, ARVO 2025"],
  },
  team: [
    { n: "JM", c: "#2563EB" }, { n: "SK", c: "#30A46C" }, { n: "AL", c: "#E9A23B" },
  ],
};
