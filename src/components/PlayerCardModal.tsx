import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import ClubCrest from "./ClubCrest";
import { formatMoneyM } from "../engine/gameEngine";
import type { Club, Player, PlayerPosition } from "../types/game";

interface PlayerCardModalProps {
  player: Player | null;
  club?: Club | null;
  mode: "squad" | "market";
  canAfford?: boolean;
  onClose: () => void;
  onAction?: (playerId: string) => void;
}

const POS_LABEL_AR: Record<PlayerPosition, string> = {
  GK: "حارس مرمى",
  DEF: "مدافع",
  MID: "لاعب وسط",
  FWD: "مهاجم",
};

const POS_COLOR: Record<PlayerPosition, string> = {
  GK: "#F59E0B",
  DEF: "#38BDF8",
  MID: "#34D399",
  FWD: "#F43F5E",
};

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getDerivedAttributes(player: Player): { label: string; code: string; value: number }[] {
  const seed = hashSeed(player.id + player.name);
  const jitter = (offset: number) => ((seed >> (offset * 3)) % 9) - 4;
  const clamp = (v: number) => Math.max(42, Math.min(99, Math.round(v)));
  const base = player.ovr;
  const paceAgeAdj = player.age <= 25 ? 3 : player.age >= 33 ? -6 : 0;

  if (player.position === "GK") {
    return [
      { label: "الارتماء", code: "DIV", value: clamp(base + 1 + jitter(1)) },
      { label: "الإمساك", code: "HAN", value: clamp(base - 1 + jitter(2)) },
      { label: "الركل", code: "KIC", value: clamp(base - 3 + jitter(3)) },
      { label: "رد الفعل", code: "REF", value: clamp(base + 2 + jitter(4)) },
      { label: "السرعة", code: "SPD", value: clamp(base - 24 + jitter(5)) },
      { label: "التمركز", code: "POS", value: clamp(base + 1 + jitter(6)) },
    ];
  }

  if (player.position === "FWD") {
    return [
      { label: "السرعة", code: "PAC", value: clamp(base + 2 + paceAgeAdj + jitter(1)) },
      { label: "التسديد", code: "SHO", value: clamp(base + 2 + jitter(2)) },
      { label: "التمرير", code: "PAS", value: clamp(base - 6 + jitter(3)) },
      { label: "المراوغة", code: "DRI", value: clamp(base + 1 + jitter(4)) },
      { label: "الدفاع", code: "DEF", value: clamp(base - 34 + jitter(5)) },
      { label: "البدنية", code: "PHY", value: clamp(base - 6 + jitter(6)) },
    ];
  }

  if (player.position === "MID") {
    return [
      { label: "السرعة", code: "PAC", value: clamp(base - 2 + paceAgeAdj + jitter(1)) },
      { label: "التسديد", code: "SHO", value: clamp(base - 5 + jitter(2)) },
      { label: "التمرير", code: "PAS", value: clamp(base + 3 + jitter(3)) },
      { label: "المراوغة", code: "DRI", value: clamp(base + 2 + jitter(4)) },
      { label: "الدفاع", code: "DEF", value: clamp(base - 8 + jitter(5)) },
      { label: "البدنية", code: "PHY", value: clamp(base - 4 + jitter(6)) },
    ];
  }

  // DEF
  return [
    { label: "السرعة", code: "PAC", value: clamp(base - 4 + paceAgeAdj + jitter(1)) },
    { label: "التسديد", code: "SHO", value: clamp(base - 24 + jitter(2)) },
    { label: "التمرير", code: "PAS", value: clamp(base - 8 + jitter(3)) },
    { label: "المراوغة", code: "DRI", value: clamp(base - 11 + jitter(4)) },
    { label: "الدفاع", code: "DEF", value: clamp(base + 3 + jitter(5)) },
    { label: "البدنية", code: "PHY", value: clamp(base + 2 + jitter(6)) },
  ];
}

function getCardTheme(ovr: number): {
  gradient: [string, string, string];
  border: string;
  tierLabel: string;
} {
  if (ovr >= 90) {
    return {
      gradient: ["#422006", "#1E1B4B", "#0F172A"],
      border: "#F5C451",
      tierLabel: "نجم عالمي ★",
    };
  }
  if (ovr >= 84) {
    return {
      gradient: ["#292524", "#172554", "#0B1222"],
      border: "#EAB308",
      tierLabel: "نجم أساسي",
    };
  }
  if (ovr >= 78) {
    return {
      gradient: ["#1E293B", "#0F172A", "#070B14"],
      border: "#94A3B8",
      tierLabel: "لاعب محترف",
    };
  }
  return {
    gradient: ["#27272A", "#1C1917", "#09090B"],
    border: "#D97706",
    tierLabel: "موهبة صاعدة",
  };
}

export default function PlayerCardModal({
  player,
  club,
  mode,
  canAfford = true,
  onClose,
  onAction,
}: PlayerCardModalProps) {
  if (!player) return null;

  const theme = getCardTheme(player.ovr);
  const attrs = getDerivedAttributes(player);
  const sellPrice = Math.round(player.valueM * 0.92 * 10) / 10;

  return (
    <Modal visible={!!player} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <LinearGradient
          colors={theme.gradient}
          style={[styles.card, { borderColor: theme.border }]}
        >
          {/* Top Header: Tier + Close */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={onClose} style={styles.closeX}>
              <Text style={styles.closeXText}>✕</Text>
            </TouchableOpacity>
            <View style={[styles.tierPill, { borderColor: theme.border }]}>
              <Text style={[styles.tierText, { color: theme.border }]}>{theme.tierLabel}</Text>
            </View>
          </View>

          {/* Hero Identity: OVR + Crest + Name */}
          <View style={styles.heroRow}>
            <View style={styles.ovrBox}>
              <Text style={[styles.ovrBig, { color: theme.border }]}>{player.ovr}</Text>
              <View style={[styles.posTag, { backgroundColor: POS_COLOR[player.position] }]}>
                <Text style={styles.posTagText}>{player.position}</Text>
              </View>
              <Text style={styles.posAr}>{POS_LABEL_AR[player.position]}</Text>
            </View>

            <View style={styles.infoCol}>
              <Text style={styles.playerName}>{player.name}</Text>
              <Text style={styles.subInfo}>
                🌍 {player.nationality} · 🎂 {player.age} سنة
              </Text>
              <View style={styles.statusRow}>
                {player.injuredDays > 0 ? (
                  <View style={styles.injPill}>
                    <Text style={styles.injPillText}>🏥 مصاب ({player.injuredDays} يوم)</Text>
                  </View>
                ) : (
                  <View style={styles.fitPill}>
                    <Text style={styles.fitPillText}>⚡ اللياقة {player.fitness ?? 95}%</Text>
                  </View>
                )}
              </View>
            </View>

            {club ? (
              <ClubCrest
                clubId={club.id}
                shortName={club.shortName}
                primaryColor={club.primaryColor}
                secondaryColor={club.secondaryColor}
                accentColor={club.accentColor}
                size={48}
              />
            ) : (
              <View style={styles.marketBadge}>
                <Text style={styles.marketBadgeText}>السوق</Text>
              </View>
            )}
          </View>

          {/* Season Stats & Contract Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.miniStat}>
              <Text style={styles.miniLabel}>القيمة</Text>
              <Text style={[styles.miniVal, { color: "#34D399" }]}>{formatMoneyM(player.valueM)}</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniLabel}>الراتب/أسبوع</Text>
              <Text style={[styles.miniVal, { color: "#FCA5A5" }]}>€{player.wageK}K</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniLabel}>الأهداف</Text>
              <Text style={styles.miniVal}>⚽ {player.goals}</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniLabel}>الصناعة</Text>
              <Text style={styles.miniVal}>🎯 {player.assists}</Text>
            </View>
          </View>

          {/* 6 Attributes Grid */}
          <View style={styles.attrsGrid}>
            {attrs.map((a) => {
              const barColor =
                a.value >= 85 ? "#34D399" : a.value >= 75 ? "#F5C451" : "#38BDF8";
              return (
                <View key={a.code} style={styles.attrItem}>
                  <View style={styles.attrTop}>
                    <Text style={[styles.attrVal, { color: barColor }]}>{a.value}</Text>
                    <Text style={styles.attrLabel}>
                      {a.label} ({a.code})
                    </Text>
                  </View>
                  <View style={styles.attrTrack}>
                    <View
                      style={[
                        styles.attrFill,
                        { width: `${a.value}%`, backgroundColor: barColor },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          {/* Footer Action Buttons */}
          <View style={styles.footerRow}>
            <TouchableOpacity onPress={onClose} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>إغلاق</Text>
            </TouchableOpacity>

            {onAction && mode === "squad" && (
              <TouchableOpacity
                onPress={() => {
                  const id = player.id;
                  onClose();
                  onAction(id);
                }}
                style={styles.sellBtn}
              >
                <Text style={styles.sellBtnText}>💰 بيع ({formatMoneyM(sellPrice)})</Text>
              </TouchableOpacity>
            )}

            {onAction && mode === "market" && (
              <TouchableOpacity
                disabled={!canAfford}
                onPress={() => {
                  const id = player.id;
                  onClose();
                  onAction(id);
                }}
                style={[styles.buyBtn, !canAfford && styles.buyBtnDisabled]}
              >
                <Text style={[styles.buyBtnText, !canAfford && { color: "#64748B" }]}>
                  ✍️ شراء ({formatMoneyM(player.valueM)})
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    gap: 12,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeX: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeXText: { color: "#CBD5E1", fontWeight: "900", fontSize: 13 },
  tierPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  tierText: { fontWeight: "900", fontSize: 11 },
  heroRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  ovrBox: {
    alignItems: "center",
    backgroundColor: "rgba(7,11,20,0.65)",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  ovrBig: { fontSize: 30, fontWeight: "900", lineHeight: 34 },
  posTag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 1.5, marginTop: 2 },
  posTagText: { color: "#090B10", fontWeight: "900", fontSize: 10 },
  posAr: { color: "#CBD5E1", fontWeight: "700", fontSize: 9.5, marginTop: 3 },
  infoCol: { flex: 1, alignItems: "flex-end", gap: 3 },
  playerName: { color: "#FFFFFF", fontWeight: "900", fontSize: 18, textAlign: "right" },
  subInfo: { color: "#CBD5E1", fontWeight: "700", fontSize: 12 },
  statusRow: { flexDirection: "row-reverse", marginTop: 3 },
  fitPill: {
    backgroundColor: "rgba(52,211,153,0.16)",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.4)",
  },
  fitPillText: { color: "#34D399", fontWeight: "800", fontSize: 10.5 },
  injPill: {
    backgroundColor: "rgba(239,68,68,0.18)",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.45)",
  },
  injPillText: { color: "#FCA5A5", fontWeight: "800", fontSize: 10.5 },
  marketBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(245,196,81,0.15)",
    borderWidth: 1,
    borderColor: "rgba(245,196,81,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  marketBadgeText: { color: "#FDE68A", fontWeight: "900", fontSize: 11 },
  statsStrip: {
    flexDirection: "row-reverse",
    backgroundColor: "rgba(7,11,20,0.7)",
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  miniStat: { flex: 1, alignItems: "center", gap: 2 },
  miniLabel: { color: "#94A3B8", fontWeight: "700", fontSize: 9.5 },
  miniVal: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  attrsGrid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    backgroundColor: "rgba(7,11,20,0.55)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  attrItem: { width: "47%", gap: 4 },
  attrTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  attrLabel: { color: "#CBD5E1", fontWeight: "700", fontSize: 10.5 },
  attrVal: { fontWeight: "900", fontSize: 13 },
  attrTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
  },
  attrFill: { height: "100%", borderRadius: 999 },
  footerRow: { flexDirection: "row-reverse", gap: 8, marginTop: 2 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: "rgba(148,163,184,0.18)",
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
  },
  secondaryBtnText: { color: "#E2E8F0", fontWeight: "800", fontSize: 13 },
  sellBtn: {
    flex: 1.5,
    backgroundColor: "rgba(239,68,68,0.22)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.55)",
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
  },
  sellBtnText: { color: "#FCA5A5", fontWeight: "900", fontSize: 13 },
  buyBtn: {
    flex: 1.5,
    backgroundColor: "#34D399",
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
  },
  buyBtnDisabled: {
    backgroundColor: "rgba(30,41,59,0.8)",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.2)",
  },
  buyBtnText: { color: "#052E16", fontWeight: "900", fontSize: 13 },
});
