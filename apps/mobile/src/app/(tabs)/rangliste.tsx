import { useCallback } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";

type Leaderboard = {
  month: string;
  ranking: { id: number; name: string; avatar: string | null; points: number }[];
};

const MEDALS = ["🥇", "🥈", "🥉"];

export default function Rangliste() {
  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => api<Leaderboard>("/leaderboard"),
  });

  // Neu laden, sobald der Tab geöffnet wird
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  if (isLoading || !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const monthName = new Date(`${data.month}-01`).toLocaleDateString("de-DE", {
    month: "long",
    year: "numeric",
  });

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={data.ranking}
      keyExtractor={(item) => String(item.id)}
      refreshing={isRefetching}
      onRefresh={refetch}
      ListHeaderComponent={<Text style={styles.month}>{monthName}</Text>}
      ListEmptyComponent={<Text style={styles.empty}>Noch keine Kinder angelegt.</Text>}
      renderItem={({ item, index }) => (
        <View style={[styles.row, index === 0 && item.points > 0 && styles.leader]}>
          <Text style={styles.place}>{MEDALS[index] ?? `${index + 1}.`}</Text>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.points}>{item.points} P.</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, gap: 10 },
  month: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
  empty: { color: "#666", marginTop: 20 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  leader: { borderWidth: 2, borderColor: "#2e7d32" },
  place: { fontSize: 22, width: 36 },
  name: { flex: 1, fontSize: 18 },
  points: { fontSize: 18, fontWeight: "700" },
});