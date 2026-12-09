import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createInitialCoachMarket,
  createInitialLaLigaClubs,
  createInitialTransferMarket,
} from "../data/laLigaClubs";
import type {
  CareerState,
  Club,
  CoachStyle,
  FacilityLevels,
  LeagueRow,
  MatchFixture,
  MatchGoalEvent,
  MatchReport,
  NewsItem,
  Player,
  PlayerPosition,
  PresidentEvent,
  SponsorContract,
} from "../types/game";

const SAVE_KEY = "GRAND_CLUB_PRESIDENT_SAVE_V1";
const SEASON_TOTAL_DAYS = 290;

const ARABIC_MONTHS = [
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
];

const GENERATED_FIRST_NAMES = [
  "ماتيو",
  "لوكاس",
  "دييغو",
  "إنزو",
  "نيكولاس",
  "تياغو",
  "رافاييل",
  "أدريان",
  "إلياس",
  "سامي",
  "كريم",
  "جوليان",
  "ليو",
  "نوح",
  "فابيو",
];

const GENERATED_LAST_NAMES = [
  "مينديز",
  "كاسترو",
  "فاسكيز",
  "سيلفا",
  "موراليس",
  "رومانو",
  "دياز",
  "بن علي",
  "كوستا",
  "ألفاريز",
  "هيرنانديز",
  "فونتانا",
  "لوران",
  "فان دايك",
  "سانتوس",
];

const GENERATED_NATIONALITIES = [
  "إسبانيا",
  "البرازيل",
  "الأرجنتين",
  "فرنسا",
  "البرتغال",
  "المغرب",
  "إيطاليا",
  "هولندا",
  "ألمانيا",
  "إنجلترا",
];

export function formatSeasonDate(season: number, dayOfSeason: number): string {
  const clamped = Math.max(1, Math.min(SEASON_TOTAL_DAYS, dayOfSeason));
  const monthIdx = Math.min(9, Math.floor((clamped - 1) / 29));
  const dayInMonth = ((clamped - 1) % 29) + 1;
  const year = monthIdx >= 5 ? season + 1 : season;
  return `${dayInMonth} ${ARABIC_MONTHS[monthIdx]} ${year}`;
}

export function formatMoneyM(amountM: number): string {
  const abs = Math.abs(amountM);
  const sign = amountM < 0 ? "-" : "";
  if (abs >= 100) return `${sign}€${Math.round(abs)}M`;
  return `${sign}€${abs.toFixed(1)}M`;
}

export function selectBestStartingEleven(club: Club): {
  xi: Player[];
  positionalPenalty: number;
} {
  const fit = club.players.filter((p) => p.injuredDays <= 0);
  const pool = fit.length >= 11 ? fit : club.players;

  const byPos = (pos: PlayerPosition) =>
    pool.filter((p) => p.position === pos).sort((a, b) => b.ovr - a.ovr);

  const gks = byPos("GK").slice(0, 1);
  const defs = byPos("DEF").slice(0, 4);
  const mids = byPos("MID").slice(0, 3);
  const fwds = byPos("FWD").slice(0, 3);

  const chosen = [...gks, ...defs, ...mids, ...fwds];
  const chosenIds = new Set(chosen.map((p) => p.id));

  if (chosen.length < 11) {
    const rest = pool
      .filter((p) => !chosenIds.has(p.id))
      .sort((a, b) => b.ovr - a.ovr);
    for (const p of rest) {
      if (chosen.length >= 11) break;
      chosen.push(p);
    }
  }

  let positionalPenalty = 0;
  if (gks.length === 0) positionalPenalty += 5;
  if (defs.length < 3) positionalPenalty += (3 - defs.length) * 1.8;
  if (mids.length < 2) positionalPenalty += (2 - mids.length) * 1.5;
  if (fwds.length < 1) positionalPenalty += 2;

  return { xi: chosen.slice(0, 11), positionalPenalty };
}

export function getClubOvr(club: Club): number {
  const { xi, positionalPenalty } = selectBestStartingEleven(club);
  if (!xi.length) return 70;
  const avg = xi.reduce((s, p) => s + p.ovr, 0) / xi.length;
  const avgFitness = xi.reduce((s, p) => s + (p.fitness ?? 95), 0) / xi.length;
  const fitnessAdj = (avgFitness - 88) * 0.08;
  const coachBonus = (club.coach.ovr - 78) * 0.14;
  return Math.max(55, Math.round(avg + coachBonus + fitnessAdj - positionalPenalty));
}

export function getWeeklyWagesM(club: Club): number {
  const playersK = club.players.reduce((s, p) => s + p.wageK, 0);
  const totalK = playersK + club.coach.wageK;
  return Math.round((totalK / 1000) * 100) / 100;
}

export function getFacilityUpgradeCostM(key: keyof FacilityLevels, currentLevel: number): number {
  const baseMap: Record<keyof FacilityLevels, number> = {
    stadium: 18,
    training: 10,
    youth: 9,
    medical: 8,
    marketing: 11,
  };
  return Math.round(baseMap[key] * Math.pow(1.42, currentLevel - 1) * 10) / 10;
}

export function generateSponsorOffers(club: Club): SponsorContract[] {
  const baseWeekly =
    0.8 + club.facilities.marketing * 0.35 + club.reputation * 0.025;
  const round1 = (v: number) => Math.round(v * 10) / 10;

  return [
    {
      id: `sp_safe_${Date.now()}_1`,
      name: "طيران الأندلس الدولي",
      weeklyIncomeM: round1(baseWeekly * 1.15),
      titleBonusM: 12,
      seasonsLeft: 2,
    },
    {
      id: `sp_bal_${Date.now()}_2`,
      name:
        club.id === "real_madrid"
          ? "طيران الإمارات VIP"
          : club.id === "barcelona"
          ? "سبوتيفاي العالمي"
          : "بنك إسبانيا الرياضي",
      weeklyIncomeM: round1(baseWeekly),
      titleBonusM: 25,
      seasonsLeft: 2,
    },
    {
      id: `sp_bonus_${Date.now()}_3`,
      name: "مجموعة نيكسوس للتقنية",
      weeklyIncomeM: round1(baseWeekly * 0.82),
      titleBonusM: 42,
      seasonsLeft: 1,
    },
  ];
}

function createRandomPresidentEvent(club: Club, day: number): PresidentEvent {
  const templates: PresidentEvent[] = [
    {
      id: `ev_tour_${day}`,
      emoji: "✈️",
      title: "عرض جولة ترويجية عالمية",
      description: `تلقت إدارة ${club.nameAr} عرضاً للمشاركة في مباراة استعراضية دولية خلال فترة التوقف مقابل عائد مالي فوري، لكنها قد ترهق اللاعبين قليلاً.`,
      choices: [
        {
          id: "accept_tour",
          label: "قبول العرض (+€8M)",
          hint: "+€8M للميزانية · -8 لياقة للاعبين · +2 سمعة",
          budgetDeltaM: 8,
          fitnessDelta: -8,
          reputationDelta: 2,
          confidenceDelta: 2,
          newsResult: "حققت الجولة الترويجية عوائد ممتازة بلغت €8M وأنعشت خزينة النادي.",
        },
        {
          id: "decline_tour",
          label: "الرفض وإراحة اللاعبين",
          hint: "+6 لياقة للاعبين · +3 ثقة الإدارة",
          fitnessDelta: 6,
          confidenceDelta: 3,
          newsResult: "فضّلت الإدارة التركيز الرياضي وإراحة اللاعبين للاستحقاقات القادمة.",
        },
      ],
    },
    {
      id: `ev_tickets_${day}`,
      emoji: "🎟️",
      title: "مطلب جماهيري بتخفيض التذاكر",
      description: "تطالب رابطة مشجعي النادي بمبادرة لتخفيض أسعار تذاكر المدرجات هذا الشهر لتعزيز الحضور والدعم الجماهيري.",
      choices: [
        {
          id: "cut_prices",
          label: "الموافقة على التخفيض (-€3M)",
          hint: "-€3M ميزانية · +7 ثقة · +2 سمعة",
          budgetDeltaM: -3,
          confidenceDelta: 7,
          reputationDelta: 2,
          newsResult: "قوبلت مبادرة تخفيض التذاكر بترحيب واسع ورفعت شعبية الرئيس.",
        },
        {
          id: "keep_prices",
          label: "الإبقاء على الأسعار الحالية",
          hint: "+€2M عوائد إضافية · -4 ثقة",
          budgetDeltaM: 2,
          confidenceDelta: -4,
          newsResult: "تمسّكت الإدارة بسياسة التسعير الحالية للحفاظ على التوازن المالي.",
        },
      ],
    },
    {
      id: `ev_scouts_${day}`,
      emoji: "🔍",
      title: "فرصة توسيع شبكة الكشافين",
      description: "اقترح المدير الرياضي تمويل رحلة كشفية خاصة في أمريكا الجنوبية لاكتشاف مواهب وتقوية سمعة النادي العالمية.",
      choices: [
        {
          id: "fund_scouts",
          label: "تمويل الرحلة (-€5M)",
          hint: "-€5M ميزانية · +4 سمعة · +4 ثقة",
          budgetDeltaM: -5,
          reputationDelta: 4,
          confidenceDelta: 4,
          newsResult: "نجحت شبكة الكشافين في تعزيز حضور النادي وسمعته الدولية.",
        },
        {
          id: "skip_scouts",
          label: "تأجيل الاستثمار حالياً",
          hint: "توفير الميزانية بدون تأثير",
          confidenceDelta: -1,
          newsResult: "قررت الرئاسة الحفاظ على السيولة المالية وتأجيل خطة الكشافين.",
        },
      ],
    },
    {
      id: `ev_bonus_${day}`,
      emoji: "🔥",
      title: "مكافأة تحفيزية لغرفة الملابس",
      description: `قبل المرحلة الحاسمة من الموسم، يقترح قائد ${club.nameAr} صرف مكافأة تحفيزية لرفع معنويات ولياقة الفريق.`,
      choices: [
        {
          id: "pay_bonus",
          label: "صرف المكافأة (-€4M)",
          hint: "-€4M ميزانية · +10 لياقة · +5 ثقة",
          budgetDeltaM: -4,
          fitnessDelta: 10,
          confidenceDelta: 5,
          newsResult: "أشعلت المكافأة التحفيزية الحماس داخل غرفة الملابس ورفعت جاهزية الفريق.",
        },
        {
          id: "no_bonus",
          label: "ربط المكافآت بالألقاب فقط",
          hint: "لا تكلفة · -2 ثقة",
          confidenceDelta: -2,
          newsResult: "شدّدت الإدارة على أن المكافآت مرتبطة بتحقيق البطولات فقط.",
        },
      ],
    },
    {
      id: `ev_media_${day}`,
      emoji: "📺",
      title: "صفقة وثائقي رياضي خاص",
      description: "عرضت منصة بث عالمية إنتاج وثائقي خلف الكواليس داخل مقر النادي مقابل مبلغ مغرٍ.",
      choices: [
        {
          id: "sign_doc",
          label: "توقيع العقد (+€6.5M)",
          hint: "+€6.5M ميزانية · +3 سمعة · -3 لياقة",
          budgetDeltaM: 6.5,
          reputationDelta: 3,
          fitnessDelta: -3,
          confidenceDelta: 2,
          newsResult: "وقّع النادي صفقة الوثائقي الرياضي بعائد €6.5M وانتشار إعلامي واسع.",
        },
        {
          id: "reject_doc",
          label: "الحفاظ على خصوصية الفريق",
          hint: "+4 لياقة · +2 ثقة",
          fitnessDelta: 4,
          confidenceDelta: 2,
          newsResult: "فضّل المدرب والإدارة إبعاد الكاميرات للحفاظ على تركيز اللاعبين.",
        },
      ],
    },
  ];

  return templates[Math.floor(Math.random() * templates.length)];
}

function generateLeagueFixtures(clubIds: string[]): MatchFixture[] {
  // Standard circle-method double round-robin (38 rounds, 10 matches per round)
  const list = [...clubIds];
  const n = list.length;
  const rounds = n - 1;
  const half = n / 2;
  const fixtures: MatchFixture[] = [];
  let fSeq = 1;

  for (let r = 0; r < rounds; r++) {
    const dayFirst = 6 + r * 7;
    const daySecond = 6 + (r + rounds) * 7;
    for (let i = 0; i < half; i++) {
      const t1 = list[i];
      const t2 = list[n - 1 - i];
      const flip = (r + i) % 2 === 1;
      const home = flip ? t2 : t1;
      const away = flip ? t1 : t2;
      fixtures.push({
        id: `lg_${fSeq++}`,
        competition: "league",
        round: r + 1,
        dayOfSeason: dayFirst,
        homeId: home,
        awayId: away,
        played: false,
      });
      fixtures.push({
        id: `lg_${fSeq++}`,
        competition: "league",
        round: r + 1 + rounds,
        dayOfSeason: daySecond,
        homeId: away,
        awayId: home,
        played: false,
      });
    }
    const last = list.pop()!;
    list.splice(1, 0, last);
  }
  return fixtures;
}

function generateCupRoundFixtures(
  clubIds: string[],
  cupRound: number,
  dayOfSeason: number
): MatchFixture[] {
  const shuffled = [...clubIds].sort(() => Math.random() - 0.5);
  const labels: Record<number, string> = {
    1: "دور الـ 16 - كأس إسبانيا",
    2: "ربع نهائي كأس إسبانيا",
    3: "نصف نهائي كأس إسبانيا",
    4: "نهائي كأس إسبانيا 🏆",
  };
  const out: MatchFixture[] = [];
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    out.push({
      id: `cup_r${cupRound}_${i / 2 + 1}_${dayOfSeason}`,
      competition: "cup",
      round: cupRound,
      roundLabel: labels[cupRound] || "كأس إسبانيا",
      dayOfSeason,
      homeId: shuffled[i],
      awayId: shuffled[i + 1],
      played: false,
    });
  }
  return out;
}

export function sortLeagueTable(rows: LeagueRow[]): LeagueRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubId.localeCompare(b.clubId);
  });
}

function createRegenPlayer(season: number, seq: number, minOvr = 72, maxOvr = 86): Player {
  const positions: PlayerPosition[] = ["GK", "DEF", "DEF", "MID", "MID", "FWD", "FWD"];
  const position = positions[Math.floor(Math.random() * positions.length)];
  const age = 18 + Math.floor(Math.random() * 9);
  const ovr = minOvr + Math.floor(Math.random() * (maxOvr - minOvr + 1));
  const valueM = Math.max(4, Math.round(Math.pow(Math.max(1, ovr - 66), 1.48) * 0.72));
  const wageK = Math.max(22, Math.round(valueM * 2.8));
  const first = GENERATED_FIRST_NAMES[Math.floor(Math.random() * GENERATED_FIRST_NAMES.length)];
  const last = GENERATED_LAST_NAMES[Math.floor(Math.random() * GENERATED_LAST_NAMES.length)];
  const nationality =
    GENERATED_NATIONALITIES[Math.floor(Math.random() * GENERATED_NATIONALITIES.length)];

  return {
    id: `rg_${season}_${seq}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${first} ${last}`,
    position,
    age,
    ovr,
    valueM,
    wageK,
    nationality,
    goals: 0,
    assists: 0,
    fitness: 97,
    injuredDays: 0,
  };
}

function refreshTransferMarket(market: Player[], season: number): Player[] {
  // Age existing market players & retire veterans
  const aged = market
    .map((p) => ({
      ...p,
      age: p.age + 1,
      ovr: p.age >= 33 && p.ovr > 70 ? p.ovr - 1 : p.ovr,
      valueM: p.age >= 33 ? Math.max(2, Math.round(p.valueM * 0.84 * 10) / 10) : p.valueM,
    }))
    .filter((p) => p.age <= 36);

  let seq = 1;
  while (aged.length < 28) {
    aged.push(createRegenPlayer(season, seq++, 73, 88));
  }
  return aged;
}

export function createNewCareer(userClubId: string, presidentName = "الرئيس"): CareerState {
  const clubs = createInitialLaLigaClubs();
  const userClub = clubs.find((c) => c.id === userClubId) || clubs[0];
  const clubIds = clubs.map((c) => c.id);
  const leagueFixtures = generateLeagueFixtures(clubIds);

  // Pick 16 clubs for Copa del Rey R16 (always include user club!)
  const others = clubIds.filter((id) => id !== userClub.id).sort(() => Math.random() - 0.5).slice(0, 15);
  const cupFixtures = generateCupRoundFixtures([userClub.id, ...others], 1, 74);

  const table: LeagueRow[] = clubs.map((c) => ({
    clubId: c.id,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));

  const offers = generateSponsorOffers(userClub);
  const initialSponsor = offers[1];

  return {
    version: 2,
    season: 2025,
    dayOfSeason: 1,
    userClubId: userClub.id,
    presidentName,
    clubs,
    table,
    fixtures: [...leagueFixtures, ...cupFixtures],
    cupRound: 1,
    cupWinnerId: null,
    transferMarket: createInitialTransferMarket(),
    coachMarket: createInitialCoachMarket(),
    sponsor: initialSponsor,
    sponsorOffers: offers,
    boardConfidence: 76,
    lastUserMatch: null,
    pendingEvent: null,
    news: [
      {
        id: "n_init",
        day: 1,
        dateLabel: formatSeasonDate(2025, 1),
        title: `👑 تنصيبك رئيساً لنادي ${userClub.nameAr}!`,
        body: `ميزانيتك الافتتاحية ${formatMoneyM(userClub.budgetM)}. قُد النادي نحو لقب الدوري الإسباني وكأس إسبانيا!`,
        type: "season",
      },
    ],
    totalIncomeM: 0,
    totalExpenseM: 0,
    trophiesLeague: 0,
    trophiesCup: 0,
    seasonFinished: false,
  };
}

function getStyleModifiers(style: CoachStyle): { att: number; def: number; poss: number } {
  switch (style) {
    case "هجومي":
      return { att: 0.22, def: -0.14, poss: 2 };
    case "استحواذ":
      return { att: 0.1, def: 0.08, poss: 6 };
    case "متوازن":
      return { att: 0.05, def: 0.05, poss: 0 };
    case "مرتدات":
      return { att: 0.14, def: -0.02, poss: -4 };
    case "دفاعي":
      return { att: -0.12, def: 0.22, poss: -5 };
  }
}

function simulateSingleMatch(home: Club, away: Club, isCup: boolean) {
  const homeStyle = getStyleModifiers(home.coach.style);
  const awayStyle = getStyleModifiers(away.coach.style);

  const homeStr = getClubOvr(home) + 2.4 + home.facilities.stadium * 0.15;
  const awayStr = getClubOvr(away);
  const diff = (homeStr - awayStr) / 14;

  const expectedHome = Math.max(
    0.3,
    Math.min(4.0, 1.42 + diff + homeStyle.att - awayStyle.def + (Math.random() - 0.5) * 0.78)
  );
  const expectedAway = Math.max(
    0.22,
    Math.min(3.5, 1.12 - diff + awayStyle.att - homeStyle.def + (Math.random() - 0.5) * 0.78)
  );

  const sampleGoals = (lambda: number) => {
    let g = 0;
    for (let i = 0; i < 6; i++) {
      if (Math.random() < lambda / 4.2) g++;
    }
    return g;
  };

  const homeGoals = sampleGoals(expectedHome);
  const awayGoals = sampleGoals(expectedAway);

  const events: MatchGoalEvent[] = [];

  const assignGoals = (club: Club, count: number) => {
    const { xi } = selectBestStartingEleven(club);
    const attackers = xi.filter((p) => p.position === "FWD" || p.position === "MID");
    const scorersPool = attackers.length ? attackers : xi;
    for (let i = 0; i < count; i++) {
      const scorer = scorersPool[Math.floor(Math.random() * scorersPool.length)] || club.players[0];
      if (!scorer) continue;
      scorer.goals += 1;

      // Optional assist from another teammate in XI
      let assistName: string | undefined;
      if (Math.random() < 0.72) {
        const providers = xi.filter((p) => p.id !== scorer.id && p.position !== "GK");
        const assister = providers[Math.floor(Math.random() * providers.length)];
        if (assister) {
          assister.assists += 1;
          assistName = assister.name;
        }
      }

      events.push({
        minute: 3 + Math.floor(Math.random() * 88),
        scorerName: scorer.name,
        assistName,
        teamId: club.id,
      });
    }

    // Apply matchday fatigue to starting XI
    for (const pl of xi) {
      const fatigue = 5 + Math.floor(Math.random() * 4);
      pl.fitness = Math.max(52, (pl.fitness ?? 95) - fatigue);
    }
  };

  assignGoals(home, homeGoals);
  assignGoals(away, awayGoals);
  events.sort((a, b) => a.minute - b.minute);

  const rawPoss = 50 + (homeStr - awayStr) * 0.9 + (homeStyle.poss - awayStyle.poss);
  const homePossession = Math.max(34, Math.min(68, Math.round(rawPoss)));
  const homeShots = Math.max(homeGoals + 2, Math.round(expectedHome * 5.2 + Math.random() * 4));
  const awayShots = Math.max(awayGoals + 1, Math.round(expectedAway * 5.0 + Math.random() * 4));

  let penaltiesWinnerId: string | undefined;
  if (isCup && homeGoals === awayGoals) {
    penaltiesWinnerId = Math.random() < 0.5 + diff * 0.08 ? home.id : away.id;
  }

  return {
    homeGoals,
    awayGoals,
    penaltiesWinnerId,
    homePossession,
    homeShots,
    awayShots,
    events,
  };
}

function runAiTransfers(state: CareerState, day: number) {
  if (state.transferMarket.length < 6) return;
  const aiClubs = state.clubs
    .filter((c) => c.id !== state.userClubId && c.budgetM >= 12)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);

  for (const ai of aiClubs) {
    if (Math.random() > 0.55) continue;
    const affordable = state.transferMarket.filter(
      (p) => p.valueM <= ai.budgetM * 0.7 && p.ovr >= getClubOvr(ai) - 3
    );
    if (!affordable.length) continue;
    const target = affordable[Math.floor(Math.random() * Math.min(4, affordable.length))];
    const idx = state.transferMarket.findIndex((p) => p.id === target.id);
    if (idx === -1) continue;

    ai.budgetM = Math.round((ai.budgetM - target.valueM) * 100) / 100;
    ai.players.unshift(target);
    state.transferMarket.splice(idx, 1);

    if (target.ovr >= 82) {
      state.news.unshift({
        id: `ai_tr_${day}_${target.id}`,
        day,
        dateLabel: formatSeasonDate(state.season, day),
        title: `📰 صفقة في الليغا: ${target.name} إلى ${ai.nameAr}`,
        body: `تعاقد ${ai.nameAr} مع ${target.name} (${target.ovr} OVR) مقابل ${formatMoneyM(target.valueM)}.`,
        type: "transfer",
      });
    }
  }
}

export function advanceCareerDays(prev: CareerState, days: number): CareerState {
  if (prev.seasonFinished) return prev;
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  const userClub = state.clubs.find((c) => c.id === state.userClubId)!;
  const clubMap = new Map<string, Club>(state.clubs.map((c) => [c.id, c]));
  const rowMap = new Map<string, LeagueRow>(state.table.map((r) => [r.clubId, r]));

  const pushNews = (title: string, body: string, type: NewsItem["type"], day: number) => {
    state.news.unshift({
      id: `n_${day}_${Math.random().toString(36).slice(2, 7)}`,
      day,
      dateLabel: formatSeasonDate(state.season, day),
      title,
      body,
      type,
    });
    if (state.news.length > 40) state.news = state.news.slice(0, 40);
  };

  for (let step = 0; step < days; step++) {
    if (state.dayOfSeason >= SEASON_TOTAL_DAYS) break;
    state.dayOfSeason += 1;
    const d = state.dayOfSeason;

    // 1. Daily recovery & injury healing for ALL clubs
    for (const club of state.clubs) {
      const healStep = club.facilities.medical >= 7 ? 2 : 1;
      const fitnessRec = club.facilities.training >= 6 ? 3 : 2;
      for (const pl of club.players) {
        if (pl.injuredDays > 0) {
          pl.injuredDays = Math.max(0, pl.injuredDays - healStep);
        } else {
          pl.fitness = Math.min(100, (pl.fitness ?? 95) + fitnessRec);
        }
      }
    }

    // 2. Weekly economy & training progression every 7 days
    if (d % 7 === 0) {
      const wages = getWeeklyWagesM(userClub);
      const facilityUpkeep =
        Math.round(
          (userClub.facilities.stadium +
            userClub.facilities.training +
            userClub.facilities.youth +
            userClub.facilities.medical +
            userClub.facilities.marketing) *
            0.04 *
            100
        ) / 100;
      const merchIncome =
        Math.round((userClub.facilities.marketing * 0.28 + userClub.reputation * 0.015) * 100) / 100;
      const sponsorIncome = state.sponsor.weeklyIncomeM;

      const net = sponsorIncome + merchIncome - wages - facilityUpkeep;
      userClub.budgetM = Math.round((userClub.budgetM + net) * 100) / 100;
      state.totalIncomeM = Math.round((state.totalIncomeM + sponsorIncome + merchIncome) * 100) / 100;
      state.totalExpenseM = Math.round((state.totalExpenseM + wages + facilityUpkeep) * 100) / 100;

      // Financial distress check
      if (userClub.budgetM < 0) {
        state.boardConfidence = Math.max(10, state.boardConfidence - 2);
        if (d % 28 === 0) {
          pushNews(
            "⚠️ تحذير مالي من مجلس الإدارة",
            `الميزانية في العجز (${formatMoneyM(userClub.budgetM)}). بع بعض اللاعبين أو طوّر التسويق لتفادي تراجع الثقة!`,
            "finance",
            d
          );
        }
      }

      // Training growth for young players across ALL clubs
      for (const club of state.clubs) {
        const growChance = 0.04 + club.facilities.training * 0.014;
        for (const pl of club.players) {
          if (pl.age <= 24 && pl.ovr < 95 && Math.random() < growChance) {
            pl.ovr += 1;
            pl.valueM = Math.round(pl.valueM * 1.07 * 10) / 10;
          }
        }
      }
    }

    // 2b. Monthly AI transfers & Presidential Events
    if (d % 28 === 0) {
      runAiTransfers(state, d);
      if (!state.pendingEvent && d < SEASON_TOTAL_DAYS - 15) {
        state.pendingEvent = createRandomPresidentEvent(userClub, d);
      }
    }

    // 3. Play scheduled matches on day d
    const todayMatches = state.fixtures.filter((f) => !f.played && f.dayOfSeason === d);
    let cupJustFinishedRound = false;
    const cupWinnersThisRound: string[] = [];

    for (const fx of todayMatches) {
      const home = clubMap.get(fx.homeId)!;
      const away = clubMap.get(fx.awayId)!;
      const res = simulateSingleMatch(home, away, fx.competition === "cup");
      fx.played = true;
      fx.homeGoals = res.homeGoals;
      fx.awayGoals = res.awayGoals;
      fx.penaltiesWinnerId = res.penaltiesWinnerId;

      if (fx.competition === "league") {
        const rh = rowMap.get(home.id)!;
        const ra = rowMap.get(away.id)!;
        rh.played++;
        ra.played++;
        rh.gf += res.homeGoals;
        rh.ga += res.awayGoals;
        ra.gf += res.awayGoals;
        ra.ga += res.homeGoals;
        if (res.homeGoals > res.awayGoals) {
          rh.won++;
          rh.points += 3;
          ra.lost++;
        } else if (res.homeGoals < res.awayGoals) {
          ra.won++;
          ra.points += 3;
          rh.lost++;
        } else {
          rh.drawn++;
          ra.drawn++;
          rh.points += 1;
          ra.points += 1;
        }
      } else {
        cupJustFinishedRound = true;
        const winnerId =
          res.homeGoals > res.awayGoals
            ? home.id
            : res.awayGoals > res.homeGoals
            ? away.id
            : res.penaltiesWinnerId || home.id;
        cupWinnersThisRound.push(winnerId);
      }

      // Small injury chance for AI clubs too
      for (const side of [home, away]) {
        if (side.id === userClub.id) continue;
        const aiInjChance = Math.max(0.015, 0.075 - side.facilities.medical * 0.006);
        if (Math.random() < aiInjChance) {
          const fitList = side.players.filter((p) => p.injuredDays === 0);
          const victim = fitList[Math.floor(Math.random() * fitList.length)];
          if (victim) victim.injuredDays = 7 + Math.floor(Math.random() * 12);
        }
      }

      // User matchday ticket revenue + match report + confidence + news
      if (home.id === userClub.id || away.id === userClub.id) {
        const isHome = home.id === userClub.id;
        const opp = isHome ? away : home;
        const myG = isHome ? res.homeGoals : res.awayGoals;
        const oppG = isHome ? res.awayGoals : res.homeGoals;

        if (isHome) {
          const attendanceRate = Math.min(0.99, 0.72 + userClub.reputation * 0.0025);
          const ticketM =
            Math.round(
              ((userClub.stadiumCapacity * attendanceRate * (42 + userClub.facilities.stadium * 4)) /
                1_000_000) *
                100
            ) / 100;
          userClub.budgetM = Math.round((userClub.budgetM + ticketM) * 100) / 100;
          state.totalIncomeM = Math.round((state.totalIncomeM + ticketM) * 100) / 100;
        }

        // Update board confidence from match outcome
        if (myG > oppG) {
          state.boardConfidence = Math.min(100, state.boardConfidence + (fx.competition === "cup" ? 3 : 2));
        } else if (myG < oppG) {
          state.boardConfidence = Math.max(10, state.boardConfidence - (fx.competition === "cup" ? 3 : 2));
        }

        const compName =
          fx.competition === "cup" ? fx.roundLabel || "كأس إسبانيا" : `الدوري · الجولة ${fx.round}`;

        state.lastUserMatch = {
          fixtureId: fx.id,
          competition: fx.competition,
          roundLabel: compName,
          dayOfSeason: d,
          homeId: home.id,
          awayId: away.id,
          homeGoals: res.homeGoals,
          awayGoals: res.awayGoals,
          penaltiesWinnerId: res.penaltiesWinnerId,
          homePossession: res.homePossession,
          homeShots: res.homeShots,
          awayShots: res.awayShots,
          events: res.events,
        };

        const badge = myG > oppG ? "✅ فوز" : myG < oppG ? "❌ خسارة" : "🤝 تعادل";
        const penTxt = fx.penaltiesWinnerId
          ? fx.penaltiesWinnerId === userClub.id
            ? " (تأهل بركلات الترجيح)"
            : " (خروج بركلات الترجيح)"
          : "";
        pushNews(
          `${badge} ${userClub.nameAr} ${myG} - ${oppG} ${opp.nameAr}`,
          `${compName}${penTxt}`,
          fx.competition === "cup" ? "cup" : "match",
          d
        );

        // Small injury chance reduced by Medical Center
        const injChance = Math.max(0.015, 0.09 - userClub.facilities.medical * 0.008);
        if (Math.random() < injChance) {
          const fitList = userClub.players.filter((p) => p.injuredDays === 0);
          const victim = fitList[Math.floor(Math.random() * fitList.length)];
          if (victim) {
            victim.injuredDays = 7 + Math.floor(Math.random() * 14);
            pushNews(`🏥 إصابة ${victim.name}`, `سيغيب عن الملاعب قرابة ${victim.injuredDays} يوماً.`, "match", d);
          }
        }
      }
    }

    // Advance Copa del Rey knockout bracket
    if (cupJustFinishedRound && cupWinnersThisRound.length > 0) {
      if (cupWinnersThisRound.length === 1) {
        state.cupWinnerId = cupWinnersThisRound[0];
        state.cupRound = 5;
        const champ = clubMap.get(state.cupWinnerId)!;
        if (champ.id === userClub.id) {
          state.trophiesCup += 1;
          state.boardConfidence = Math.min(100, state.boardConfidence + 12);
          userClub.reputation = Math.min(100, userClub.reputation + 2);
          userClub.budgetM = Math.round((userClub.budgetM + 15) * 100) / 100;
          state.totalIncomeM = Math.round((state.totalIncomeM + 15) * 100) / 100;
          pushNews("🏆 بطل كأس إسبانيا!", `فاز ${userClub.nameAr} بكأس إسبانيا وحصل على جائزة €15M!`, "cup", d);
        } else {
          pushNews(`🏆 ${champ.nameAr} يتوّج بكأس إسبانيا`, "انتهت منافسات الكأس لهذا الموسم.", "cup", d);
        }
      } else {
        state.cupRound += 1;
        const nextCupDays: Record<number, number> = { 2: 126, 3: 182, 4: 245 };
        const nextDay = nextCupDays[state.cupRound] || d + 35;
        const nextFx = generateCupRoundFixtures(cupWinnersThisRound, state.cupRound, nextDay);
        state.fixtures.push(...nextFx);
        if (cupWinnersThisRound.includes(userClub.id)) {
          userClub.budgetM = Math.round((userClub.budgetM + 3.5) * 100) / 100;
          state.totalIncomeM = Math.round((state.totalIncomeM + 3.5) * 100) / 100;
        }
      }
    }

    // 4. End of season check (when all 38 league rounds played)
    const remainingLeague = state.fixtures.some((f) => f.competition === "league" && !f.played);
    if (!remainingLeague && !state.seasonFinished) {
      state.seasonFinished = true;
      state.table = sortLeagueTable(state.table);
      const pos = state.table.findIndex((r) => r.clubId === userClub.id) + 1;
      const prizeM = pos === 1 ? 65 : pos <= 4 ? 42 : pos <= 10 ? 25 : 14;
      const bonusM = pos === 1 ? state.sponsor.titleBonusM : 0;
      userClub.budgetM = Math.round((userClub.budgetM + prizeM + bonusM) * 100) / 100;
      state.totalIncomeM = Math.round((state.totalIncomeM + prizeM + bonusM) * 100) / 100;
      if (pos === 1) {
        state.trophiesLeague += 1;
        state.boardConfidence = Math.min(100, state.boardConfidence + 15);
        userClub.reputation = Math.min(100, userClub.reputation + 3);
      } else if (pos <= 4) {
        state.boardConfidence = Math.min(100, state.boardConfidence + 5);
      } else if (pos >= 15) {
        state.boardConfidence = Math.max(15, state.boardConfidence - 12);
      }
      pushNews(
        pos === 1 ? `👑 ${userClub.nameAr} بطل الدوري الإسباني!` : `🏁 نهاية موسم ${state.season}/${state.season + 1}`,
        `أنهيت الدوري في المركز #${pos} وحصلت على جوائز بقيمة ${formatMoneyM(prizeM + bonusM)}.`,
        "season",
        d
      );
      break;
    }
  }

  state.table = sortLeagueTable(state.table);
  return state;
}

export function resolvePresidentEvent(prev: CareerState, choiceId: string): CareerState {
  if (!prev.pendingEvent) return prev;
  const choice = prev.pendingEvent.choices.find((c) => c.id === choiceId);
  if (!choice) return prev;

  const state: CareerState = JSON.parse(JSON.stringify(prev));
  const club = state.clubs.find((c) => c.id === state.userClubId)!;

  if (choice.budgetDeltaM) {
    club.budgetM = Math.round((club.budgetM + choice.budgetDeltaM) * 100) / 100;
    if (choice.budgetDeltaM > 0) {
      state.totalIncomeM = Math.round((state.totalIncomeM + choice.budgetDeltaM) * 100) / 100;
    } else {
      state.totalExpenseM = Math.round((state.totalExpenseM + Math.abs(choice.budgetDeltaM)) * 100) / 100;
    }
  }
  if (choice.confidenceDelta) {
    state.boardConfidence = Math.max(5, Math.min(100, state.boardConfidence + choice.confidenceDelta));
  }
  if (choice.reputationDelta) {
    club.reputation = Math.max(30, Math.min(100, club.reputation + choice.reputationDelta));
  }
  if (choice.fitnessDelta) {
    for (const pl of club.players) {
      pl.fitness = Math.max(45, Math.min(100, (pl.fitness ?? 95) + choice.fitnessDelta));
    }
  }

  state.news.unshift({
    id: `ev_res_${Date.now()}`,
    day: state.dayOfSeason,
    dateLabel: formatSeasonDate(state.season, state.dayOfSeason),
    title: `${state.pendingEvent!.emoji} قرار رئاسي: ${state.pendingEvent!.title}`,
    body: choice.newsResult,
    type: "finance",
  });
  state.pendingEvent = null;
  return state;
}

export function acceptSponsorOffer(prev: CareerState, sponsorId: string): CareerState {
  const offer = prev.sponsorOffers.find((s) => s.id === sponsorId);
  if (!offer) return prev;
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  state.sponsor = { ...offer };
  state.sponsorOffers = [];
  state.news.unshift({
    id: `sp_sign_${Date.now()}`,
    day: state.dayOfSeason,
    dateLabel: formatSeasonDate(state.season, state.dayOfSeason),
    title: `🤝 عقد رعاية جديد: ${offer.name}`,
    body: `تم توقيع عقد رعاية بقيمة ${formatMoneyM(offer.weeklyIncomeM)} أسبوعياً ومكافأة دوري ${formatMoneyM(offer.titleBonusM)}.`,
    type: "finance",
  });
  return state;
}

export function startNextSeason(prev: CareerState): CareerState {
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  state.season += 1;
  state.dayOfSeason = 1;
  state.seasonFinished = false;
  state.cupRound = 1;
  state.cupWinnerId = null;
  state.lastUserMatch = null;
  state.pendingEvent = null;

  const userClub = state.clubs.find((c) => c.id === state.userClubId)!;
  const retiredUserNames: string[] = [];

  for (const club of state.clubs) {
    const remaining: Player[] = [];
    for (const pl of club.players) {
      pl.age += 1;
      pl.goals = 0;
      pl.assists = 0;
      pl.injuredDays = 0;
      pl.fitness = 98;
      if (pl.age >= 33 && pl.ovr > 70) {
        pl.ovr -= 1;
        pl.valueM = Math.max(2, Math.round(pl.valueM * 0.82 * 10) / 10);
      }

      // Retirement check for veterans (keeping at least 13 players)
      const retireProb =
        pl.age >= 39 ? 0.95 : pl.age === 38 ? 0.7 : pl.age === 37 ? 0.45 : pl.age === 36 ? 0.22 : 0;
      if (retireProb > 0 && remaining.length + (club.players.length - remaining.length) > 13 && Math.random() < retireProb) {
        if (club.id === userClub.id) retiredUserNames.push(pl.name);
        continue;
      }
      remaining.push(pl);
    }
    club.players = remaining;
  }

  // Graduate 1 youth academy talent for user club + AI clubs
  const youthNames = ["أليكس غاريدو", "مارك نافاس", "إيكر فاسكيز", "هوغو بيلتران", "بابلو سولير", "أدريان روكا", "دييغو كاستيلو"];
  const posList: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"];
  let userYouthName = "";
  let userYouthOvr = 74;

  for (const club of state.clubs) {
    const yOvr = Math.min(85, 68 + club.facilities.youth + Math.floor(Math.random() * 5));
    const yPos = posList[Math.floor(Math.random() * posList.length)];
    const yName = youthNames[(state.season + club.nameEn.length) % youthNames.length];
    club.players.push({
      id: `y_${club.id}_${state.season}_${Math.random().toString(36).slice(2, 6)}`,
      name: yName,
      position: yPos,
      age: 17,
      ovr: yOvr,
      valueM: Math.max(3, Math.round((yOvr - 64) * 1.4)),
      wageK: 22,
      nationality: "إسبانيا",
      goals: 0,
      assists: 0,
      fitness: 100,
      injuredDays: 0,
    });
    if (club.id === userClub.id) {
      userYouthName = yName;
      userYouthOvr = yOvr;
    }
  }

  // Refresh transfer market with new young talents
  state.transferMarket = refreshTransferMarket(state.transferMarket, state.season);

  // Sponsor contract countdown & new offers
  state.sponsor.seasonsLeft = Math.max(0, state.sponsor.seasonsLeft - 1);
  if (state.sponsor.seasonsLeft === 0) {
    state.sponsorOffers = generateSponsorOffers(userClub);
    state.sponsor = { ...state.sponsorOffers[1] };
  }

  const clubIds = state.clubs.map((c) => c.id);
  const leagueFixtures = generateLeagueFixtures(clubIds);
  const others = clubIds.filter((id) => id !== userClub.id).sort(() => Math.random() - 0.5).slice(0, 15);
  const cupFixtures = generateCupRoundFixtures([userClub.id, ...others], 1, 74);

  state.fixtures = [...leagueFixtures, ...cupFixtures];
  state.table = state.clubs.map((c) => ({
    clubId: c.id,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));

  if (retiredUserNames.length > 0) {
    state.news.unshift({
      id: `n_ret_${state.season}`,
      day: 1,
      dateLabel: formatSeasonDate(state.season, 1),
      title: `👏 اعتزال نجوم النادي`,
      body: `أعلن ${retiredUserNames.join("، ")} اعتزال كرة القدم بعد مسيرة حافلة.`,
      type: "season",
    });
  }

  state.news.unshift({
    id: `n_new_${state.season}`,
    day: 1,
    dateLabel: formatSeasonDate(state.season, 1),
    title: `⚽ انطلاق موسم ${state.season}/${state.season + 1}`,
    body: `تم تصعيد الموهبة الشابة ${userYouthName} (${userYouthOvr} OVR) من أكاديمية النادي، وتجديد سوق الانتقالات بمواهب جديدة!`,
    type: "season",
  });
  return state;
}

export function buyPlayerFromMarket(prev: CareerState, playerId: string): { state: CareerState; error?: string } {
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  const club = state.clubs.find((c) => c.id === state.userClubId)!;
  const idx = state.transferMarket.findIndex((p) => p.id === playerId);
  if (idx === -1) return { state: prev, error: "اللاعب غير متاح في السوق" };
  const player = state.transferMarket[idx];
  if (club.budgetM < player.valueM) {
    return { state: prev, error: `الميزانية لا تكفي! تحتاج ${formatMoneyM(player.valueM)}` };
  }
  club.budgetM = Math.round((club.budgetM - player.valueM) * 100) / 100;
  state.totalExpenseM = Math.round((state.totalExpenseM + player.valueM) * 100) / 100;
  club.players.unshift(player);
  state.transferMarket.splice(idx, 1);
  state.news.unshift({
    id: `tr_buy_${Date.now()}`,
    day: state.dayOfSeason,
    dateLabel: formatSeasonDate(state.season, state.dayOfSeason),
    title: `✍️ صفقة رسمية: ${player.name}`,
    body: `انضم إلى ${club.nameAr} مقابل ${formatMoneyM(player.valueM)} (OVR ${player.ovr}).`,
    type: "transfer",
  });
  return { state };
}

export function sellPlayerFromSquad(prev: CareerState, playerId: string): { state: CareerState; error?: string } {
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  const club = state.clubs.find((c) => c.id === state.userClubId)!;
  if (club.players.length <= 13) {
    return { state: prev, error: "لا يمكنك بيع المزيد؛ يجب الحفاظ على 13 لاعباً على الأقل." };
  }
  const idx = club.players.findIndex((p) => p.id === playerId);
  if (idx === -1) return { state: prev, error: "اللاعب غير موجود" };
  const player = club.players[idx];
  const sellPrice = Math.round(player.valueM * 0.92 * 10) / 10;
  club.budgetM = Math.round((club.budgetM + sellPrice) * 100) / 100;
  state.totalIncomeM = Math.round((state.totalIncomeM + sellPrice) * 100) / 100;
  club.players.splice(idx, 1);
  state.transferMarket.unshift(player);
  state.news.unshift({
    id: `tr_sell_${Date.now()}`,
    day: state.dayOfSeason,
    dateLabel: formatSeasonDate(state.season, state.dayOfSeason),
    title: `💰 بيع اللاعب: ${player.name}`,
    body: `انتعشت خزينة ${club.nameAr} بمبلغ ${formatMoneyM(sellPrice)}.`,
    type: "transfer",
  });
  return { state };
}

export function hireCoachFromMarket(prev: CareerState, coachId: string): { state: CareerState; error?: string } {
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  const club = state.clubs.find((c) => c.id === state.userClubId)!;
  const idx = state.coachMarket.findIndex((c) => c.id === coachId);
  if (idx === -1) return { state: prev, error: "المدرب غير متاح" };
  const nextCoach = state.coachMarket[idx];
  if (club.budgetM < nextCoach.feeM) {
    return { state: prev, error: `الميزانية لا تكفي! رسوم التعاقد ${formatMoneyM(nextCoach.feeM)}` };
  }
  const oldCoach = club.coach;
  club.budgetM = Math.round((club.budgetM - nextCoach.feeM) * 100) / 100;
  state.totalExpenseM = Math.round((state.totalExpenseM + nextCoach.feeM) * 100) / 100;
  club.coach = nextCoach;
  state.coachMarket.splice(idx, 1, oldCoach);
  state.news.unshift({
    id: `co_${Date.now()}`,
    day: state.dayOfSeason,
    dateLabel: formatSeasonDate(state.season, state.dayOfSeason),
    title: `👔 مدرب جديد: ${nextCoach.name}`,
    body: `تولى تدريب ${club.nameAr} بأسلوب (${nextCoach.style} · ${nextCoach.formation}).`,
    type: "transfer",
  });
  return { state };
}

export function upgradeFacility(
  prev: CareerState,
  key: keyof FacilityLevels
): { state: CareerState; error?: string } {
  const state: CareerState = JSON.parse(JSON.stringify(prev));
  const club = state.clubs.find((c) => c.id === state.userClubId)!;
  const lvl = club.facilities[key];
  if (lvl >= 10) return { state: prev, error: "وصلت المنشأة للحد الأقصى (المستوى 10)!" };
  const cost = getFacilityUpgradeCostM(key, lvl);
  if (club.budgetM < cost) {
    return { state: prev, error: `تحتاج ${formatMoneyM(cost)} لتطوير هذه المنشأة.` };
  }
  club.budgetM = Math.round((club.budgetM - cost) * 100) / 100;
  state.totalExpenseM = Math.round((state.totalExpenseM + cost) * 100) / 100;
  club.facilities[key] = lvl + 1;
  if (key === "stadium") {
    club.stadiumCapacity += 5500;
  }
  if (key === "marketing") {
    state.sponsor.weeklyIncomeM = Math.round((state.sponsor.weeklyIncomeM + 0.4) * 10) / 10;
  }
  state.news.unshift({
    id: `fac_${Date.now()}`,
    day: state.dayOfSeason,
    dateLabel: formatSeasonDate(state.season, state.dayOfSeason),
    title: `🏗️ تطوير منشأة النادي للمستوى ${lvl + 1}`,
    body: `تم استثمار ${formatMoneyM(cost)} لتعزيز البنية التحتية لنادي ${club.nameAr}.`,
    type: "facility",
  });
  return { state };
}

function hydrateCareerState(parsed: CareerState): CareerState {
  const userClub = parsed.clubs.find((c) => c.id === parsed.userClubId) || parsed.clubs[0];
  return {
    ...parsed,
    boardConfidence: typeof parsed.boardConfidence === "number" ? parsed.boardConfidence : 76,
    lastUserMatch: parsed.lastUserMatch ?? null,
    pendingEvent: parsed.pendingEvent ?? null,
    sponsorOffers: Array.isArray(parsed.sponsorOffers)
      ? parsed.sponsorOffers
      : generateSponsorOffers(userClub),
  };
}

export async function saveCareerToStorage(state: CareerState): Promise<void> {
  try {
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadCareerFromStorage(): Promise<CareerState | null> {
  try {
    const raw = await AsyncStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (parsed && parsed.userClubId && Array.isArray(parsed.clubs)) {
      return hydrateCareerState(parsed);
    }
    return null;
  } catch {
    return null;
  }
}
