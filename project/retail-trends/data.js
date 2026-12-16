// Retailer trend search: what the research run actually did (December 2026).
// One agent session: a Google Trends script, three research agents, a bilingual report, then four Target pages.
// Every figure is from those files: Target statements, cited press, Google Trends US 5-year pulls.
window.TG = {
  brief: "We design boys' clothes and want to pitch Target. Find what boys will wear in 2027, why Target is losing shoppers, and what its buyer wants. Prepare the report in English and Korean.",
  // data/trends.py, US, 5 years. YoY = last 13 weeks vs the same weeks of 2025.
  trends: [
    ["salomon kids", 101, "3 → 28"], ["boys wide leg jeans", 93, "0 → 16"], ["gorpcore", 92, "23 → 52"],
    ["boys streetwear", 49, "7 → 41"], ["boys polo shirt", 30, "21 → 43"], ["boys jersey", 27, "56 → 60"],
    ["boys baggy jeans", 19, "6 → 32"], ["boys cargo pants", null, "rate-limited (429), not measured"],
    ["boys basketball shorts", 7, "23 → 35"], ["boys hoodie", 2, "24 → 36"], ["kids crocs", -7, "50 → 48"],
    ["kids puffer jacket", -8, "12 → 25"], ["new balance kids", -9, "20 → 32"], ["adidas samba kids", -13, "36 → 43"],
    ["boys tracksuit", -14, "15 → 30"], ["boys skate shoes", -31, "4 → 19"],
  ],
  agents: [
    { name: "Social and retail trend scan", method: "Trend scan and comment mining. A trend counts only with 2+ independent sources.", src: 23, file: "01_social-trend-scan.md",
      find: ["Baggy and wide-leg denim: at its peak", "Soccer jerseys: TikTok Shop orders +527%, cooling in 2027", "New prep, quarter-zips: rising for ages 11 to 16", "Samba sneakers: fading"] },
    { name: "Trend brief", method: "Fashion director method: mood, colour, silhouettes, fabrics, market size.", src: 23, file: "02_trend-brief_fashion-director-method.md",
      find: ["Wide or balloon utility pants, cargo pockets", "Four-pocket chore jackets in ripstop or canvas", "US childrenswear $40.7bn, about 3% a year", "Price tiers: core to sportstyle, $45 to $115"] },
    { name: "Consumer psychology", method: "Segments and evidence labels: every claim marked as evidence or inference.", src: 16, file: "03_consumer-psychology.md",
      find: ["The parent pays, the boy chooses", "Peers beat ads", "Avoiding exclusion beats showing off", "Ages 11 to 14 choose on fit 46%, style 35%, brand 26%"] },
  ],
  summary: [
    ["Fits keep getting wider.", "\"boys baggy jeans\" is up about 20× since 2023 and still +19% on last year."],
    ["Outdoor and prep are rising.", "Salomon kids +101%, gorpcore +92%, boys' polos +30%."],
    ["Samba, Crocs and tracksuits are cooling.", "−13%, −7% and −14% on last year."],
  ],
  summaryKo: [
    ["핏은 계속 넓어지는 중.", "\"boys baggy jeans\" 검색은 2023년 대비 약 20배, 작년 대비 +19%."],
    ["아웃도어와 프레피가 상승세.", "Salomon 키즈 +101%, 고프코어 +92%, 남아 폴로 +30%."],
    ["삼바, 크록스, 트레이닝복은 식는 중.", "작년 대비 −13%, −7%, −14%."],
  ],
  // Korean for the report view: trend names and signals in the order of verdicts, from 00_REPORT (Korean lines).
  verdictsKo: [
    ["배기·와이드 데님, 카고", "+19% / +93%"], ["고프코어·아웃도어, 키즈 가격대로", "+92% / +101%"], ["뉴 프레피: 폴로, 하프집업, 바시티", "+30%"],
    ["스트릿·스케이트 유틸리티", "+49%"], ["축구 저지", "+27%, 월드컵"], ["게임·애니 그래픽", "콜라보 완판"], ["삼바·크록스·트레이닝복", "−7% ~ −14%"],
  ],
  // [trend, search signal, Google Trends terms, source name, source URL, verdict]
  verdicts: [
    ["Baggy and wide-leg denim, cargo", "+19% / +93%", "boys baggy jeans,boys wide leg jeans", "Livetrend", "https://livetrend.co/wp-content/uploads/2025/04/SS26-KIDS-PANTS-DENIMS-UPDATE_nu20250915.pdf", "Adopt"],
    ["Gorpcore and outdoor, at kids' prices", "+92% / +101%", "gorpcore,salomon kids", "SGB Media", "https://sgbonline.com/exec-who-were-the-big-brand-winners-and-losers-in-piper-sandlers-teen-survey/", "Adopt"],
    ["New prep: polos, quarter-zips, varsity", "+30%", "boys polo shirt", "Retail Dive", "https://www.retaildive.com/news/teen-spending-grows-trade-athletic-apparel-fashion-piper-sandler/833565/", "Adopt"],
    ["Streetwear and skate utility", "+49%", "boys streetwear", "SGB Media", "https://sgbonline.com/exec-who-were-the-big-brand-winners-and-losers-in-piper-sandlers-teen-survey/", "Adapt"],
    ["Soccer jerseys", "+27%, World Cup", "boys jersey", "Yahoo", "https://www.yahoo.com/lifestyle/article/gen-alpha-has-made-soccer-jerseys-the-new-cool-kid-uniform-the-world-cup-only-sped-it-up-150509604.html", "Adapt"],
    ["Gaming and anime graphics", "Collabs sell out", "", "Licensing Magazine", "https://www.licensingmagazine.com/2026/05/20/minecraft-global-growth-and-new-deals-at-expo-2026/", "Adapt"],
    ["Samba, Crocs, tracksuits", "−7% to −14%", "adidas samba kids,kids crocs,boys tracksuit", "Google Trends", "", "Skip"],
  ],
  // 06_target-boycott.html + 10_target-buyer.html
  sales: [["FY 2025", -2.6], ["Holiday 2025", -2.5], ["Q1 2026", 5.6], ["Q2 2026", 3.8], ["Q3 2026", 5.6]],
  timeline: [
    ["Jan 2025", "Target ends its three-year DEI goals and its REACH program."],
    ["Feb to Mar 2025", "Boycotts begin, including a 40-day \"Target Fast\" that grows into a year-long protest."],
    ["Feb 2026", "Michael Fiddelke replaces Brian Cornell as CEO."],
    ["Mar 2026", "Fiddelke: \"It was one of the things that impacted our sales.\""],
    ["Aug 2026", "A children's costume is pulled after criticism; Target apologises."],
    ["Nov 2026", "Best sales growth in more than five years. Men's and kids' clothing is growing."],
  ],
  wants: [
    ["\"More denim, layers, occasion dressing and style-forward choices\"", "Pieces that fit one of these four"],
    ["More focus on ages 3 to 8", "Samples in these sizes"],
    ["Age six is the \"tipping point\"; 94% of parents say kids influence what they buy", "Feedback from boys, not only parents"],
    ["Steady \"drops\" of newness", "A small set that can launch quickly"],
  ],
  rivals: [["Cat & Jack", "Target's own, nearly $3B a year"], ["Art Class", "Target's own tween brand, up 50%"], ["Pacsun Kids", "Since July 2026, tweens"]],
  prices: [["Cat & Jack basics", "from $5"], ["Cat & Jack boys' jeans", "$15"], ["Cat & Jack zip hoodie", "$12"], ["Family pajamas", "from $10"]],
  // Photos the research collected, with the credits its pages gave them.
  photos: {
    hero: ["protest", "Protest at Target headquarters, 30 Jan 2025. Photo via MPR News"],
    why: ["organizers", "Boycott organizers outside Target headquarters, Aug 2026. Photo via FOX 9"],
    buyer: [["cj-hero", "The new Cat & Jack look, Oct 2026. Photo: Target"], ["cj-fleece", "Cat & Jack fleece, Oct 2026. Photo: Target"]],
  },
  // 08_boys-pitch.html: "Big Like Dad"
  pieces: [
    { n: "Piqué polo", p: "$12 to $18", dad: true, img: "polo", cr: "Photo via WWD", why: "A Father's Day best seller in 2026" },
    { n: "Track jacket", p: "$20 to $30", dad: true, img: "track", cr: "Photo: Paras Griffin/Getty, via AOL", why: "Target wants more layers" },
    { n: "Workwear jean", p: "$15 to $25", dad: false, img: "denim", cr: "Photo via Playtime", why: "Target wants more denim" },
    { n: "Sports graphic tee", p: "$8 to $15", dad: false, img: "tee", cr: "Photo: Target", why: "More sports graphics, Target says" },
    { n: "Holiday pajama set", p: "$10 to $15", dad: true, img: "pajamas", cr: "Photo via Glossy", why: "Family pajamas sell fast at Target" },
  ],
  proof: [["Roller Rabbit x Target", "family pajamas \"nearly sold out in the first 30 minutes\""], ["A kid-size polo add-on", "made orders 54% bigger"]],
  line: "You said Cat & Jack needs more denim, layers and occasion wear for ages 3 to 8. Here are five boys' pieces that do that.",
  when: [["Holiday 2027", "Family pajamas"], ["Father's Day 2028", "Polo and track jacket"]],
  // 09_pitch-risks.html
  risks: [
    ["Parents won't pay much for boys", "Keep boys' prices at $8 to $30. Show cost per wear.", "Partly checked"],
    ["Quality has to beat Cat & Jack", "Reinforced knees, adjustable waist, consistent fit.", "Partly checked"],
    ["Safety rules", "No hood drawstrings. Lab test and certificate before samples.", "Strong"],
    ["A design upsets people", "Review every graphic with a mixed panel; keep politics off the clothes.", "Strong"],
    ["Boycott", "A smaller risk now. Keep a second retailer in mind.", "My inference"],
  ],
  files: ["00_REPORT_boys-fashion-target.md", "01_social-trend-scan.md", "02_trend-brief_fashion-director-method.md", "03_consumer-psychology.md",
    "06_target-boycott.html", "08_boys-pitch.html", "09_pitch-risks.html", "10_target-buyer.html", "boys-fashion-report.html", "boys-fashion-report_ko.html"],
  // The Korean report: same shapes as the English arrays above.
  ko: {
    sales: ["2025 회계연도", "2025 연말", "2026 1분기", "2026 2분기", "2026 3분기"],
    timeline: [
      ["2025년 1월", "타깃이 3개년 DEI 목표와 REACH 프로그램을 종료."],
      ["2025년 2~3월", "불매운동 시작. 40일 '타깃 단식'이 1년짜리 시위로 확대."],
      ["2026년 2월", "마이클 피델케가 브라이언 코넬의 뒤를 이어 CEO 취임."],
      ["2026년 3월", "피델케: \"매출에 영향을 준 요인 중 하나였다.\""],
      ["2026년 8월", "아동 의상이 비판을 받고 판매 중단, 타깃 사과."],
      ["2026년 11월", "5년여 만에 최고의 매출 성장. 남성복과 아동복이 성장 중."],
    ],
    wants: [
      ["\"데님, 레이어링, 행사복, 스타일 있는 선택지를 더\"", "이 네 가지 중 하나에 맞는 아이템"],
      ["3~8세에 더 집중", "이 사이즈의 샘플"],
      ["6세가 '전환점'. 부모 94%가 아이가 구매에 영향을 준다고 답함", "부모만이 아닌 남자아이들의 피드백"],
      ["꾸준한 신상품 '드롭'", "빠르게 출시할 수 있는 소규모 세트"],
    ],
    rivals: ["타깃 자체 브랜드, 연 매출 약 30억 달러", "타깃 자체 트윈 브랜드, 50% 성장", "2026년 7월 출시, 트윈 대상"],
    prices: [["Cat & Jack 베이직", "5달러부터"], ["Cat & Jack 남아 청바지", "15달러"], ["Cat & Jack 집업 후디", "12달러"], ["패밀리 파자마", "10달러부터"]],
    pieces: [
      ["피케 폴로", "12~18달러", "2026년 아버지의 날 베스트셀러"],
      ["트랙 재킷", "20~30달러", "타깃이 원하는 레이어링"],
      ["워크웨어 청바지", "15~25달러", "타깃이 원하는 데님"],
      ["스포츠 그래픽 티", "8~15달러", "타깃이 말한 스포츠 그래픽 확대"],
      ["홀리데이 파자마 세트", "10~15달러", "타깃에서 빠르게 팔리는 패밀리 파자마"],
    ],
    line: "Cat & Jack에 3~8세용 데님, 레이어링, 행사복이 더 필요하다고 하셨죠. 그 요구에 맞춘 남아 아이템 다섯 가지입니다.",
    proof: [["Roller Rabbit x Target", "패밀리 파자마 \"첫 30분 만에 거의 품절\""], ["키즈 사이즈 폴로 추가", "주문 금액 54% 증가"]],
    when: [["2027 연말", "패밀리 파자마"], ["2028 아버지의 날", "폴로와 트랙 재킷"]],
    risks: [
      ["부모는 남아 옷에 큰돈을 쓰지 않는다", "남아 가격을 8~30달러로 유지. 착용당 비용을 보여준다.", "일부 확인"],
      ["품질이 Cat & Jack보다 나아야 한다", "무릎 보강, 조절 허리, 일정한 핏.", "일부 확인"],
      ["안전 규정", "후드 조임끈 금지. 샘플 전에 시험과 인증서.", "근거 강함"],
      ["디자인이 논란이 된다", "다양한 패널로 모든 그래픽 검토. 옷에 정치색은 넣지 않는다.", "근거 강함"],
      ["불매운동", "지금은 작은 리스크. 두 번째 유통사를 염두에 둔다.", "내 추론"],
    ],
  },
};
