import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import PlayerCardModal from "../components/PlayerCardModal";
import {
  formatMoneyM,
  getClubOvr,
  getWeeklyWagesM,
  selectBestStartingEleven,
} from "../engine/gameEngine";
import { t } from "../i18n";
import type { CareerState, Player, PlayerPosition } from "../types/game";

interface SquadScreenProps {
  career: CareerState;
  onSellPlayer: (playerId: string) => void;
  onGoToCoachMarket: () => void;
}

const POS_COLORS: Record<PlayerPosition, string> = {
  GK: "#F59E0B",
  DEF: "#38BDF8",
  MID: "#34D399",
  FWD: "#F43F5E",
};

function getShortPlayerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  // If last word is "جونيور" or very short, show first + last
  if (last === "جونيور" || last.length <= 3) return parts.slice(0, 2).join(" ");
  return last;
}

function getDefenderRole(index: number, total: number): string {
  if (total === 4) {
    if (index === 0) return "ظهير أيمن";
    if (index === 3) return "ظهير أيسر";
    return "قلب دفاع";
  }
  return "دفاع";
}

export default function SquadScreen({ career, onSellPlayer, onGoToCoachMarket }: SquadScreenProps) {
  const [viewMode, setViewMode] = useState<"pitch" | "list">("pitch");
  const [filter, setFilter] = useState<"ALL" | PlayerPosition>("ALL");
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const club = career.clubs.find((c) => c.id === career.userClubId)!;

  const { xi } = selectBestStartingEleven(club);
  const xiIds = new Set(xi.map((p) => p.id));
  const bench = club.players
    .filter((p) => !xiIds.has(p.id))
    .sort((a, b) => b.ovr - a.ovr);

  const fwds = xi.filter((p) => p.position === "FWD").sort((a, b) => b.ovr - a.ovr);
  const mids = xi.filter((p) => p.position === "MID").sort((a, b) => b.ovr - a.ovr);
  const defs = xi.filter((p) => p.position === "DEF").sort((a, b) => b.ovr - a.ovr);
  const gks = xi.filter((p) => p.position === "GK").sort((a, b) => b.ovr - a.ovr);

  // Striker on top alone, wingers underneath on left & right
  const striker = fwds.length >= 1 ? fwds[0] : null;
  const wingers = fwds.length >= 2 ? fwds.slice(1) : [];

  const list = club.players
    .filter((p) => (filter === "ALL" ? true : p.position === filter))
    .sort((a, b) => b.ovr - a.ovr);

  const renderPitchNode = (pl: Player, roleLabel: string) => {
    const ringColor = POS_COLORS[pl.position];
    return (
      <TouchableOpacity
        key={pl.id}
        activeOpacity={0.82}
        onPress={() => setSelectedPlayer(pl)}
        style={styles.pitchNode}
      >
        <View style={[styles.ovrCircle, { borderColor: ringColor }]}>
          <Text style={styles.ovrCircleNum}>{pl.ovr}</Text>
          {pl.injuredDays > 0 && <Text style={styles.nodeInj}>🏥</Text>}
        </View>
        <View style={styles.nodeNamePill}>
          <Text style={styles.nodeNameTxt} numberOfLines={1}>
            {getShortPlayerName(pl.name)}
          </Text>
        </View>
        <Text style={styles.nodeRoleTxt}>{roleLabel}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Head Coach Card */}
      <View style={styles.coachCard}>
        <View style={styles.coachTop}>
          <TouchableOpacity onPress={onGoToCoachMarket} style={styles.changeCoachBtn}>
            <Text style={styles.changeCoachText}>تغيير المدرب</Text>
          </TouchableOpacity>
          <View style={{ alignItems: "flex-end", flex: 1 }}>
            <Text style={styles.coachLabel}>👔 المدير الفني الحالي</Text>
            <Text style={styles.coachName}>{club.coach.name}</Text>
            <Text style={styles.coachSub}>
              {club.coach.nationality} · تقييم {club.coach.ovr} · {club.coach.style} ({club.coach.formation})
            </Text>
          </View>
        </View>
      </View>

      {/* View Mode Switcher: Pitch Formation vs Full List */}
      <View style={styles.segRow}>
        <TouchableOpacity
          onPress={() => setViewMode("list")}
          style={[styles.segBtn, viewMode === "list" && styles.segBtnActive]}
        >
          <Text style={[styles.segText, viewMode === "list" && styles.segTextActive]}>
            📋 القائمة الكاملة ({club.players.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setViewMode("pitch")}
          style={[styles.segBtn, viewMode === "pitch" && styles.segBtnActive]}
        >
          <Text style={[styles.segText, viewMode === "pitch" && styles.segTextActive]}>
            🏟️ التشكيلة ({getClubOvr(club)} OVR)
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === "pitch" ? (
        <>
          {/* Tactical Football Pitch */}
          <LinearGradient colors={["#0A4A2A", "#0E6238", "#0A4A2A"]} style={styles.pitch}>
            {/* Decorative Pitch Markings */}
            <View pointerEvents="none" style={styles.pitchTopBox} />
            <View pointerEvents="none" style={styles.pitchMidLine} />
            <View pointerEvents="none" style={styles.pitchMidCircle} />
            <View pointerEvents="none" style={styles.pitchBottomBox} />

            {/* Formation Tag */}
            <View style={styles.formationHeader}>
              <Text style={styles.formationHint}>اضغط على أي لاعب لعرض بطاقته</Text>
              <View style={styles.formationPill}>
                <Text style={styles.formationPillTxt}>خطة {club.coach.formation}</Text>
              </View>
            </View>

            {/* Row 1: Center Striker (رأس الحربة) */}
            {striker && (
              <View style={styles.pitchRowCenter}>
                {renderPitchNode(striker, "رأس حربة")}
              </View>
            )}

            {/* Row 2: Wingers (الأجنحة تحت رأس الحربة) */}
            {wingers.length > 0 && (
              <View style={styles.pitchRowWingers}>
                {wingers.map((w, idx) =>
                  renderPitchNode(w, idx === 0 ? "جناح أيمن" : "جناح أيسر")
                )}
              </View>
            )}

            {/* Row 3: Midfield (خط الوسط) */}
            {mids.length > 0 && (
              <View style={styles.pitchRowEven}>
                {mids.map((m, idx) =>
                  renderPitchNode(
                    m,
                    mids.length === 3 && idx === 1 ? "ارتكاز" : "وسط"
                  )
                )}
              </View>
            )}

            {/* Row 4: Defense (خط الدفاع) */}
            {defs.length > 0 && (
              <View style={styles.pitchRowEven}>
                {defs.map((d, idx) => renderPitchNode(d, getDefenderRole(idx, defs.length)))}
              </View>
            )}

            {/* Row 5: Goalkeeper (حارس المرمى) */}
            {gks.length > 0 && (
              <View style={styles.pitchRowCenter}>
                {gks.map((g) => renderPitchNode(g, "حارس مرمى"))}
              </View>
            )}
          </LinearGradient>

          {/* Substitutes / Bench Section */}
          <View style={styles.benchSection}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryMeta}>
                الرواتب: {formatMoneyM(getWeeklyWagesM(club))}/أسبوع
              </Text>
              <Text style={styles.summaryTitle}>🪑 دكة البدلاء ({bench.length})</Text>
            </View>

            <View style={{ gap: 8 }}>
              {bench.map((pl) => {
                const sellVal = Math.round(pl.valueM * 0.92 * 10) / 10;
                return (
                  <TouchableOpacity
                    key={pl.id}
                    activeOpacity={0.82}
                    onPress={() => setSelectedPlayer(pl)}
                    style={styles.playerRow}
                  >
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        onSellPlayer(pl.id);
                      }}
                      style={styles.sellBtn}
                    >
                      <Text style={styles.sellBtnText}>بيع {formatMoneyM(sellVal)}</Text>
                    </TouchableOpacity>

                    <View style={styles.playerTapArea}>
                      <View style={{ flex: 1, alignItems: "flex-end", marginHorizontal: 10 }}>
                        <View style={styles.nameLine}>
                          {pl.injuredDays > 0 && <Text style={styles.injTag}>🏥 {pl.injuredDays}ي</Text>}
                          <Text style={styles.playerName}>{pl.name}</Text>
                        </View>
                        <Text style={styles.playerMeta}>
                          {pl.nationality} · {pl.age} سنة · ⚡ {pl.fitness ?? 95}% · ⚽ {pl.goals}
                        </Text>
                      </View>

                      <View style={styles.ovrCol}>
                        <View style={[styles.posBadge, { backgroundColor: POS_COLORS[pl.position] }]}>
                          <Text style={styles.posText}>{pl.position}</Text>
                        </View>
                        <Text style={styles.ovrNum}>{pl.ovr}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </>
      ) : (
        <>
          {/* Squad Summary & Position Filters */}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryMeta}>
              الرواتب: {formatMoneyM(getWeeklyWagesM(club))}/أسبوع
            </Text>
            <Text style={styles.summaryTitle}>قائمة الفريق ({club.players.length} لاعباً)</Text>
          </View>

          <View style={styles.filterRow}>
            {(["ALL", "GK", "DEF", "MID", "FWD"] as const).map((pos) => (
              <TouchableOpacity
                key={pos}
                onPress={() => setFilter(pos)}
                style={[styles.filterChip, filter === pos && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, filter === pos && styles.filterTextActive]}>
                  {t.positions[pos]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Players List */}
          <View style={{ gap: 8 }}>
            {list.map((pl) => {
              const sellVal = Math.round(pl.valueM * 0.92 * 10) / 10;
              return (
                <TouchableOpacity
                  key={pl.id}
                  activeOpacity={0.82}
                  onPress={() => setSelectedPlayer(pl)}
                  style={styles.playerRow}
                >
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      onSellPlayer(pl.id);
                    }}
                    style={styles.sellBtn}
                  >
                    <Text style={styles.sellBtnText}>بيع {formatMoneyM(sellVal)}</Text>
                  </TouchableOpacity>

                  <View style={styles.playerTapArea}>
                    <View style={{ flex: 1, alignItems: "flex-end", marginHorizontal: 10 }}>
                      <View style={styles.nameLine}>
                        {pl.injuredDays > 0 && <Text style={styles.injTag}>🏥 {pl.injuredDays}ي</Text>}
                        <Text style={styles.playerName}>{pl.name}</Text>
                      </View>
                      <Text style={styles.playerMeta}>
                        {pl.nationality} · {pl.age} سنة · راتب €{pl.wageK}K · ⚽ {pl.goals} · 🎯 {pl.assists} · ⚡ {pl.fitness ?? 95}%
                      </Text>
                    </View>

                    <View style={styles.ovrCol}>
                      <View style={[styles.posBadge, { backgroundColor: POS_COLORS[pl.position] }]}>
                        <Text style={styles.posText}>{pl.position}</Text>
                      </View>
                      <Text style={styles.ovrNum}>{pl.ovr}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      <PlayerCardModal
        player={selectedPlayer}
        club={club}
        mode="squad"
        onClose={() => setSelectedPlayer(null)}
        onAction={onSellPlayer}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 12, gap: 10, paddingBottom: 28 },
  coachCard: {
    backgroundColor: "rgba(20,30,52,0.95)",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1.4,
    borderColor: "rgba(245,196,81,0.4)",
  },
  coachTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  coachLabel: { color: "#FDE68A", fontWeight: "800", fontSize: 11 },
  coachName: { color: "#FFFFFF", fontWeight: "900", fontSize: 17, marginTop: 2 },
  coachSub: { color: "#CBD5E1", fontWeight: "700", fontSize: 11, marginTop: 3 },
  changeCoachBtn: {
    backgroundColor: "#F5C451",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  changeCoachText: { color: "#090B10", fontWeight: "900", fontSize: 11.5 },
  segRow: { flexDirection: "row", gap: 8 },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(15,23,42,0.9)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
  },
  segBtnActive: { backgroundColor: "rgba(245,196,81,0.18)", borderColor: "#F5C451" },
  segText: { color: "#94A3B8", fontWeight: "800", fontSize: 12 },
  segTextActive: { color: "#FDE68A", fontWeight: "900" },

  // Tactical Pitch Styles
  pitch: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.22)",
    overflow: "hidden",
    gap: 14,
    position: "relative",
  },
  pitchTopBox: {
    position: "absolute",
    top: 0,
    alignSelf: "center",
    width: "54%",
    height: 58,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "rgba(255,255,255,0.22)",
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  pitchBottomBox: {
    position: "absolute",
    bottom: 0,
    alignSelf: "center",
    width: "54%",
    height: 58,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "rgba(255,255,255,0.22)",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  pitchMidLine: {
    position: "absolute",
    top: "52%",
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  pitchMidCircle: {
    position: "absolute",
    top: "52%",
    alignSelf: "center",
    width: 74,
    height: 74,
    marginTop: -37,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.2)",
  },
  formationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    marginBottom: 2,
  },
  formationHint: { color: "rgba(255,255,255,0.75)", fontSize: 10.5, fontWeight: "700" },
  formationPill: {
    backgroundColor: "rgba(7,11,20,0.65)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "rgba(245,196,81,0.5)",
  },
  formationPillTxt: { color: "#FDE68A", fontWeight: "900", fontSize: 10.5 },
  pitchRowCenter: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  pitchRowWingers: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: -4,
  },
  pitchRowEven: {
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    alignItems: "center",
  },
  pitchNode: {
    alignItems: "center",
    width: 76,
    gap: 3,
  },
  ovrCircle: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: "rgba(7,11,20,0.88)",
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 6,
  },
  ovrCircleNum: { color: "#FFFFFF", fontWeight: "900", fontSize: 16 },
  nodeInj: { position: "absolute", top: -6, right: -6, fontSize: 11 },
  nodeNamePill: {
    backgroundColor: "rgba(7,11,20,0.82)",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    maxWidth: 78,
  },
  nodeNameTxt: { color: "#FFFFFF", fontWeight: "900", fontSize: 10.5, textAlign: "center" },
  nodeRoleTxt: { color: "#D1FAE5", fontWeight: "800", fontSize: 9, textAlign: "center" },

  benchSection: { gap: 8, marginTop: 4 },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  summaryTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 14 },
  summaryMeta: { color: "#FCA5A5", fontWeight: "800", fontSize: 11.5 },
  filterRow: { flexDirection: "row-reverse", gap: 6 },
  filterChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "rgba(15,23,42,0.9)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
  },
  filterChipActive: { backgroundColor: "#F5C451", borderColor: "#F5C451" },
  filterText: { color: "#CBD5E1", fontWeight: "800", fontSize: 11.5 },
  filterTextActive: { color: "#090B10", fontWeight: "900" },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15,23,42,0.9)",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  playerTapArea: { flex: 1, flexDirection: "row", alignItems: "center" },
  ovrCol: { alignItems: "center", width: 42, gap: 3 },
  posBadge: { borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1.5 },
  posText: { color: "#090B10", fontWeight: "900", fontSize: 9 },
  ovrNum: { color: "#FFFFFF", fontWeight: "900", fontSize: 16 },
  nameLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  playerName: { color: "#FFFFFF", fontWeight: "900", fontSize: 13.5 },
  injTag: { color: "#F87171", fontWeight: "900", fontSize: 10.5 },
  playerMeta: { color: "#94A3B8", fontWeight: "700", fontSize: 10.5, marginTop: 2 },
  sellBtn: {
    backgroundColor: "rgba(239,68,68,0.16)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.45)",
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  sellBtnText: { color: "#FCA5A5", fontWeight: "900", fontSize: 10.5 },
});
