import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import ClubCrest from "../components/ClubCrest";
import {
  formatMoneyM,
  formatSeasonDate,
  getClubOvr,
  getWeeklyWagesM,
} from "../engine/gameEngine";
import { t } from "../i18n";
import type { CareerState } from "../types/game";

interface DashboardScreenProps {
  career: CareerState;
  onAdvance: (days: number) => void;
  onStartNextSeason: () => void;
  onResolveEvent: (choiceId: string) => void;
  onAcceptSponsor: (sponsorId: string) => void;
  onBackToMenu: () => void;
}

export default function DashboardScreen({
  career,
  onAdvance,
  onStartNextSeason,
  onResolveEvent,
  onAcceptSponsor,
  onBackToMenu,
}: DashboardScreenProps) {
  const [sponsorModalOpen, setSponsorModalOpen] = useState(false);

  const club = career.clubs.find((c) => c.id === career.userClubId)!;
  const clubMap = new Map(career.clubs.map((c) => [c.id, c]));
  const rank = career.table.findIndex((r) => r.clubId === club.id) + 1;
  const myRow = career.table.find((r) => r.clubId === club.id);
  const ovr = getClubOvr(club);
  const wages = getWeeklyWagesM(club);
  const confidence = career.boardConfidence ?? 76;

  const confidenceColor =
    confidence >= 70 ? "#34D399" : confidence >= 45 ? "#F5C451" : "#F87171";
  const confidenceLabel =
    confidence >= 75 ? "دعم كامل" : confidence >= 50 ? "مستقرة" : "تحت الضغط";

  const nextMatch = career.fixtures
    .filter((f) => !f.played && (f.homeId === club.id || f.awayId === club.id))
    .sort((a, b) => a.dayOfSeason - b.dayOfSeason)[0];

  const homeClub = nextMatch ? clubMap.get(nextMatch.homeId) : null;
  const awayClub = nextMatch ? clubMap.get(nextMatch.awayId) : null;

  const lastMatch = career.lastUserMatch;
  const lastHome = lastMatch ? clubMap.get(lastMatch.homeId) : null;
  const lastAway = lastMatch ? clubMap.get(lastMatch.awayId) : null;

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Club Executive Header Card */}
      <LinearGradient colors={["#131E36", "#0B1222"]} style={styles.heroCard}>
        <View style={styles.topRow}>
          <TouchableOpacity onPress={onBackToMenu} style={styles.menuBtn}>
            <Text style={styles.menuBtnText}>القائمة</Text>
          </TouchableOpacity>
          <View style={styles.datePill}>
            <Text style={styles.dateText}>
              📅 {formatSeasonDate(career.season, career.dayOfSeason)} · موسم {career.season}/{career.season + 1}
            </Text>
          </View>
        </View>

        <View style={styles.clubRow}>
          <ClubCrest
            clubId={club.id}
            shortName={club.shortName}
            primaryColor={club.primaryColor}
            secondaryColor={club.secondaryColor}
            accentColor={club.accentColor}
            size={64}
          />
          <View style={{ flex: 1, alignItems: "flex-end", marginRight: 12 }}>
            <Text style={styles.clubName}>{club.nameAr}</Text>
            <Text style={styles.clubMeta}>
              🏟️ {club.stadiumNameAr} · 👔 {club.coach.name} ({club.coach.style})
            </Text>
            <Text style={styles.trophyLine}>
              🏆 ألقاب الدوري: {career.trophiesLeague} · 🏅 الكأس: {career.trophiesCup}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>الميزانية</Text>
            <Text style={[styles.statVal, { color: club.budgetM >= 0 ? "#34D399" : "#F87171" }]}>
              {formatMoneyM(club.budgetM)}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>الترتيب</Text>
            <Text style={[styles.statVal, { color: "#F5C451" }]}>
              #{rank} ({myRow?.points ?? 0} ن)
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>قوة الفريق</Text>
            <Text style={styles.statVal}>{ovr} OVR</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>الرواتب/أسبوع</Text>
            <Text style={[styles.statVal, { color: "#FCA5A5" }]}>{formatMoneyM(wages)}</Text>
          </View>
        </View>

        {/* Board Confidence Bar */}
        <View style={styles.confWrap}>
          <View style={styles.confTop}>
            <Text style={[styles.confVal, { color: confidenceColor }]}>
              {confidence}% · {confidenceLabel}
            </Text>
            <Text style={styles.confLabel}>🏛️ ثقة مجلس الإدارة والجماهير</Text>
          </View>
          <View style={styles.confTrack}>
            <View
              style={[
                styles.confFill,
                { width: `${Math.max(4, Math.min(100, confidence))}%`, backgroundColor: confidenceColor },
              ]}
            />
          </View>
        </View>

        {club.budgetM < 0 && (
          <View style={styles.deficitBanner}>
            <Text style={styles.deficitText}>
              ⚠️ تحذير مالي: الخزينة في العجز! بع لاعبين أو طوّر التسويق لاستعادة التوازن.
            </Text>
          </View>
        )}
      </LinearGradient>

      {/* Fast Simulation Controls: Daily / Weekly / Monthly */}
      <View style={styles.simCard}>
        <Text style={styles.sectionTitle}>⚡ المحاكاة السريعة (التقدّم في الزمن)</Text>
        {career.seasonFinished ? (
          <TouchableOpacity activeOpacity={0.9} onPress={onStartNextSeason}>
            <LinearGradient colors={["#34D399", "#059669"]} style={styles.nextSeasonBtn}>
              <Text style={styles.nextSeasonText}>{t.sim.nextSeason}</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <View style={styles.simBtnRow}>
            <TouchableOpacity activeOpacity={0.88} onPress={() => onAdvance(1)} style={styles.simBtnWrap}>
              <LinearGradient colors={["#1E3A8A", "#1D4ED8"]} style={styles.simBtn}>
                <Text style={styles.simBtnTitle}>{t.sim.day}</Text>
                <Text style={styles.simBtnSub}>يومي</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.88} onPress={() => onAdvance(7)} style={styles.simBtnWrap}>
              <LinearGradient colors={["#D97706", "#B45309"]} style={styles.simBtn}>
                <Text style={styles.simBtnTitle}>{t.sim.week}</Text>
                <Text style={styles.simBtnSub}>أسبوعي</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.88} onPress={() => onAdvance(30)} style={styles.simBtnWrap}>
              <LinearGradient colors={["#059669", "#047857"]} style={styles.simBtn}>
                <Text style={styles.simBtnTitle}>{t.sim.month}</Text>
                <Text style={styles.simBtnSub}>شهري</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Urgent Presidential Decision Card */}
      {career.pendingEvent && (
        <View style={styles.eventCard}>
          <Text style={styles.eventBadge}>🔔 قرار رئاسي عاجل</Text>
          <Text style={styles.eventTitle}>
            {career.pendingEvent.emoji} {career.pendingEvent.title}
          </Text>
          <Text style={styles.eventDesc}>{career.pendingEvent.description}</Text>
          <View style={{ gap: 8, marginTop: 6 }}>
            {career.pendingEvent.choices.map((ch) => (
              <TouchableOpacity
                key={ch.id}
                activeOpacity={0.88}
                onPress={() => onResolveEvent(ch.id)}
                style={styles.eventChoiceBtn}
              >
                <Text style={styles.eventChoiceLabel}>{ch.label}</Text>
                <Text style={styles.eventChoiceHint}>{ch.hint}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Last Match Summary Report */}
      {lastMatch && lastHome && lastAway && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.fixtureMeta}>{formatSeasonDate(career.season, lastMatch.dayOfSeason)}</Text>
            <Text style={styles.sectionTitle}>📊 ملخص آخر مباراة · {lastMatch.roundLabel}</Text>
          </View>

          <View style={styles.lastScoreRow}>
            <View style={styles.lastTeamCol}>
              <ClubCrest
                clubId={lastHome.id}
                shortName={lastHome.shortName}
                primaryColor={lastHome.primaryColor}
                secondaryColor={lastHome.secondaryColor}
                accentColor={lastHome.accentColor}
                size={34}
              />
              <Text style={styles.lastTeamName} numberOfLines={1}>{lastHome.nameAr}</Text>
            </View>
            <Text style={styles.lastScoreNum}>
              {lastMatch.homeGoals} - {lastMatch.awayGoals}
            </Text>
            <View style={styles.lastTeamCol}>
              <ClubCrest
                clubId={lastAway.id}
                shortName={lastAway.shortName}
                primaryColor={lastAway.primaryColor}
                secondaryColor={lastAway.secondaryColor}
                accentColor={lastAway.accentColor}
                size={34}
              />
              <Text style={styles.lastTeamName} numberOfLines={1}>{lastAway.nameAr}</Text>
            </View>
          </View>

          <View style={styles.matchStatsStrip}>
            <Text style={styles.matchStatTxt}>
              الاستحواذ: {lastMatch.homePossession}% - {100 - lastMatch.homePossession}%
            </Text>
            <Text style={styles.matchStatTxt}>
              التسديدات: {lastMatch.homeShots} - {lastMatch.awayShots}
            </Text>
          </View>

          {lastMatch.events.length > 0 && (
            <View style={styles.goalsList}>
              {lastMatch.events.map((ev, idx) => {
                const sideName = clubMap.get(ev.teamId)?.shortName ?? "";
                return (
                  <Text key={`${ev.minute}_${idx}`} style={styles.goalLine}>
                    ⚽ {ev.minute}&apos; {ev.scorerName} ({sideName})
                    {ev.assistName ? ` · 🎯 ${ev.assistName}` : ""}
                  </Text>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* Next Fixture Card */}
      {nextMatch && homeClub && awayClub && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.fixtureMeta}>
              بعد {Math.max(1, nextMatch.dayOfSeason - career.dayOfSeason)} أيام
            </Text>
            <Text style={styles.sectionTitle}>
              ⚽ المباراة القادمة · {nextMatch.competition === "cup" ? (nextMatch.roundLabel || "كأس إسبانيا") : `الجولة ${nextMatch.round}`}
            </Text>
          </View>
          <View style={styles.matchBox}>
            <View style={styles.teamCol}>
              <ClubCrest
                clubId={homeClub.id}
                shortName={homeClub.shortName}
                primaryColor={homeClub.primaryColor}
                secondaryColor={homeClub.secondaryColor}
                accentColor={homeClub.accentColor}
                size={46}
              />
              <Text style={styles.teamName} numberOfLines={1}>{homeClub.nameAr}</Text>
              <Text style={styles.teamOvr}>{getClubOvr(homeClub)} OVR</Text>
            </View>
            <Text style={styles.vsText}>VS</Text>
            <View style={styles.teamCol}>
              <ClubCrest
                clubId={awayClub.id}
                shortName={awayClub.shortName}
                primaryColor={awayClub.primaryColor}
                secondaryColor={awayClub.secondaryColor}
                accentColor={awayClub.accentColor}
                size={46}
              />
              <Text style={styles.teamName} numberOfLines={1}>{awayClub.nameAr}</Text>
              <Text style={styles.teamOvr}>{getClubOvr(awayClub)} OVR</Text>
            </View>
          </View>
        </View>
      )}

      {/* Sponsor Summary */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          {career.sponsorOffers.length > 0 ? (
            <TouchableOpacity onPress={() => setSponsorModalOpen(true)} style={styles.offerPillBtn}>
              <Text style={styles.offerPillText}>عروض الرعاية ({career.sponsorOffers.length})</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.fixtureMeta}>متبقي {career.sponsor.seasonsLeft} موسم</Text>
          )}
          <Text style={styles.sectionTitle}>🤝 الراعي الرسمي للنادي</Text>
        </View>
        <View style={styles.sponsorRow}>
          <Text style={styles.sponsorMoney}>+{formatMoneyM(career.sponsor.weeklyIncomeM)} / أسبوع</Text>
          <Text style={styles.sponsorName}>{career.sponsor.name}</Text>
        </View>
        <Text style={styles.sponsorSub}>
          مكافأة الفوز بالدوري: +{formatMoneyM(career.sponsor.titleBonusM)}
        </Text>
      </View>

      {/* President's Inbox / Latest Reports */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>📩 تقارير مكتب الرئيس</Text>
        <View style={{ gap: 8, marginTop: 6 }}>
          {career.news.slice(0, 8).map((n) => (
            <View key={n.id} style={styles.newsItem}>
              <View style={styles.newsTop}>
                <Text style={styles.newsDate}>{n.dateLabel}</Text>
                <Text style={styles.newsTitle}>{n.title}</Text>
              </View>
              <Text style={styles.newsBody}>{n.body}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Sponsor Offers Modal */}
      <Modal
        visible={sponsorModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSponsorModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>🤝 اختر الراعي الرسمي للنادي</Text>
            <View style={{ gap: 8 }}>
              {career.sponsorOffers.map((sp) => (
                <TouchableOpacity
                  key={sp.id}
                  activeOpacity={0.85}
                  onPress={() => {
                    onAcceptSponsor(sp.id);
                    setSponsorModalOpen(false);
                  }}
                  style={styles.sponsorOfferCard}
                >
                  <Text style={styles.sponsorOfferName}>{sp.name}</Text>
                  <Text style={styles.sponsorOfferMeta}>
                    دخل أسبوعي: +{formatMoneyM(sp.weeklyIncomeM)} · مكافأة الدوري: +{formatMoneyM(sp.titleBonusM)} · {sp.seasonsLeft} موسم
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity onPress={() => setSponsorModalOpen(false)} style={styles.modalCloseBtn}>
              <Text style={styles.modalCloseText}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 12, gap: 12, paddingBottom: 28 },
  heroCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "rgba(245,196,81,0.38)",
    gap: 12,
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  menuBtn: {
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  menuBtnText: { color: "#CBD5E1", fontSize: 11, fontWeight: "800" },
  datePill: {
    backgroundColor: "rgba(245,196,81,0.14)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dateText: { color: "#FDE68A", fontSize: 11, fontWeight: "800" },
  clubRow: { flexDirection: "row-reverse", alignItems: "center" },
  clubName: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  clubMeta: { color: "#CBD5E1", fontSize: 11.5, fontWeight: "700", marginTop: 2 },
  trophyLine: { color: "#F5C451", fontSize: 11.5, fontWeight: "800", marginTop: 3 },
  statsRow: { flexDirection: "row-reverse", justifyContent: "space-between", gap: 6 },
  statBox: {
    flex: 1,
    backgroundColor: "rgba(7,11,20,0.72)",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  statLabel: { color: "#94A3B8", fontSize: 9.5, fontWeight: "700" },
  statVal: { color: "#FFFFFF", fontSize: 12, fontWeight: "900", marginTop: 2 },
  confWrap: { gap: 5 },
  confTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  confLabel: { color: "#CBD5E1", fontSize: 11, fontWeight: "800" },
  confVal: { fontSize: 11, fontWeight: "900" },
  confTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
  },
  confFill: { height: "100%", borderRadius: 999 },
  deficitBanner: {
    backgroundColor: "rgba(239,68,68,0.16)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.45)",
    borderRadius: 10,
    padding: 8,
  },
  deficitText: { color: "#FCA5A5", fontSize: 11, fontWeight: "800", textAlign: "right" },
  simCard: {
    backgroundColor: "rgba(15,23,42,0.92)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(245,196,81,0.28)",
    gap: 8,
  },
  simBtnRow: { flexDirection: "row-reverse", gap: 8 },
  simBtnWrap: { flex: 1 },
  simBtn: {
    borderRadius: 13,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  simBtnTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 14.5 },
  simBtnSub: { color: "rgba(255,255,255,0.85)", fontWeight: "700", fontSize: 10.5, marginTop: 1 },
  nextSeasonBtn: { borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  nextSeasonText: { color: "#052E16", fontWeight: "900", fontSize: 15 },
  eventCard: {
    backgroundColor: "rgba(30,27,75,0.92)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#F5C451",
    gap: 6,
  },
  eventBadge: { color: "#F5C451", fontWeight: "900", fontSize: 11, textAlign: "right" },
  eventTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 15, textAlign: "right" },
  eventDesc: { color: "#E2E8F0", fontWeight: "600", fontSize: 12, textAlign: "right", lineHeight: 18 },
  eventChoiceBtn: {
    backgroundColor: "rgba(15,23,42,0.88)",
    borderWidth: 1,
    borderColor: "rgba(245,196,81,0.45)",
    borderRadius: 12,
    padding: 10,
    alignItems: "flex-end",
  },
  eventChoiceLabel: { color: "#FDE68A", fontWeight: "900", fontSize: 13 },
  eventChoiceHint: { color: "#94A3B8", fontWeight: "700", fontSize: 10.5, marginTop: 2 },
  card: {
    backgroundColor: "rgba(15,23,42,0.9)",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  sectionTitle: { color: "#FDE68A", fontWeight: "900", fontSize: 13, textAlign: "right" },
  fixtureMeta: { color: "#38BDF8", fontWeight: "800", fontSize: 11 },
  lastScoreRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-around",
    marginBottom: 8,
  },
  lastTeamCol: { alignItems: "center", width: "36%", gap: 3 },
  lastTeamName: { color: "#F8FAFC", fontWeight: "800", fontSize: 12, textAlign: "center" },
  lastScoreNum: { color: "#34D399", fontWeight: "900", fontSize: 22 },
  matchStatsStrip: {
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    backgroundColor: "rgba(7,11,20,0.65)",
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  matchStatTxt: { color: "#CBD5E1", fontWeight: "800", fontSize: 11 },
  goalsList: { marginTop: 8, gap: 3, alignItems: "flex-end" },
  goalLine: { color: "#E2E8F0", fontSize: 11, fontWeight: "700", textAlign: "right" },
  matchBox: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-around" },
  teamCol: { alignItems: "center", width: "38%", gap: 4 },
  teamName: { color: "#FFFFFF", fontWeight: "900", fontSize: 13, textAlign: "center" },
  teamOvr: { color: "#94A3B8", fontWeight: "800", fontSize: 11 },
  vsText: { color: "#F5C451", fontWeight: "900", fontSize: 18 },
  offerPillBtn: {
    backgroundColor: "rgba(245,196,81,0.18)",
    borderWidth: 1,
    borderColor: "#F5C451",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  offerPillText: { color: "#FDE68A", fontWeight: "900", fontSize: 10.5 },
  sponsorRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  sponsorName: { color: "#FFFFFF", fontWeight: "900", fontSize: 14 },
  sponsorMoney: { color: "#34D399", fontWeight: "900", fontSize: 13 },
  sponsorSub: { color: "#94A3B8", fontSize: 11, fontWeight: "700", textAlign: "right", marginTop: 3 },
  newsItem: {
    backgroundColor: "rgba(7,11,20,0.68)",
    borderRadius: 11,
    padding: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  newsTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  newsTitle: { color: "#F8FAFC", fontWeight: "900", fontSize: 12, flex: 1, textAlign: "right" },
  newsDate: { color: "#64748B", fontWeight: "700", fontSize: 10 },
  newsBody: { color: "#CBD5E1", fontSize: 11, fontWeight: "600", textAlign: "right", marginTop: 3 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#0F172A",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: "#F5C451",
    gap: 12,
  },
  modalTitle: { color: "#FDE68A", fontWeight: "900", fontSize: 16, textAlign: "center" },
  sponsorOfferCard: {
    backgroundColor: "rgba(7,11,20,0.8)",
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.4)",
    borderRadius: 12,
    padding: 12,
    alignItems: "flex-end",
    gap: 3,
  },
  sponsorOfferName: { color: "#FFFFFF", fontWeight: "900", fontSize: 14 },
  sponsorOfferMeta: { color: "#34D399", fontWeight: "700", fontSize: 11, textAlign: "right" },
  modalCloseBtn: {
    backgroundColor: "#F5C451",
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
  },
  modalCloseText: { color: "#090B10", fontWeight: "900", fontSize: 14 },
});
