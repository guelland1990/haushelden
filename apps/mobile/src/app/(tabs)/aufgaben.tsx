import { useCallback } from "react";
import { ActivityIndicator, Alert, Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import type { Task } from "../../lib/types";

type Action = { id: number; kind: "approve" | "reject" | "delete" };

export default function Aufgaben() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: tasks, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => api<Task[]>("/tasks"),
  });

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const action = useMutation({
    mutationFn: ({ id, kind }: Action) =>
      kind === "delete"
        ? api(`/tasks/${id}`, { method: "DELETE" })
        : api(`/tasks/${id}/${kind}`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: (e) => Alert.alert("Fehler", e instanceof Error ? e.message : "Unbekannter Fehler"),
  });

  function confirmDelete(task: Task) {
    Alert.alert("Aufgabe löschen?", task.title, [
      { text: "Abbrechen", style: "cancel" },
      { text: "Löschen", style: "destructive", onPress: () => action.mutate({ id: task.id, kind: "delete" }) },
    ]);
  }

  if (isLoading || !tasks) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const sections = [
    { title: "Zu bestätigen", data: tasks.filter((t) => t.status === "DONE") },
    { title: "In Arbeit", data: tasks.filter((t) => t.status === "CLAIMED") },
    { title: "Offen", data: tasks.filter((t) => t.status === "OPEN") },
  ].filter((s) => s.data.length > 0);

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        sections={sections}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={
          <Text style={styles.empty}>Keine offenen Aufgaben. Leg mit + die erste an!</Text>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.section}>
            {section.title} ({section.data.length})
          </Text>
        )}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.card, item.status === "DONE" && styles.cardDone]}
            onLongPress={() => confirmDelete(item)}
          >
            <View style={styles.cardTop}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.points}>{item.points} P.</Text>
            </View>
            {item.assignedMember && <Text style={styles.who}>{item.assignedMember.name}</Text>}

            {item.status === "DONE" && (
              <View style={styles.actions}>
                <Pressable
                  style={[styles.btn, styles.approve]}
                  disabled={action.isPending}
                  onPress={() => action.mutate({ id: item.id, kind: "approve" })}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.approveText}>Bestätigen</Text>
                </Pressable>
                <Pressable
                  style={[styles.btn, styles.reject]}
                  disabled={action.isPending}
                  onPress={() => action.mutate({ id: item.id, kind: "reject" })}
                >
                  <Ionicons name="close" size={18} color="#c62828" />
                  <Text style={styles.rejectText}>Ablehnen</Text>
                </Pressable>
              </View>
            )}
          </Pressable>
        )}
      />

      <Pressable style={styles.fab} onPress={() => router.push("/neue-aufgabe")}>
        <Ionicons name="add" size={30} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, paddingBottom: 100, gap: 10 },
  empty: { color: "#666", textAlign: "center", marginTop: 40, fontSize: 16 },
  section: { fontSize: 14, fontWeight: "700", color: "#666", marginTop: 12, marginBottom: 4, textTransform: "uppercase" },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 6 },
  cardDone: { borderWidth: 2, borderColor: "#2e7d32" },
  cardTop: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  title: { fontSize: 17, fontWeight: "600", flex: 1 },
  points: { fontSize: 17, fontWeight: "700", color: "#2e7d32" },
  who: { color: "#666" },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  btn: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", padding: 12, borderRadius: 10 },
  approve: { backgroundColor: "#2e7d32" },
  approveText: { color: "#fff", fontWeight: "600" },
  reject: { borderWidth: 1, borderColor: "#c62828" },
  rejectText: { color: "#c62828", fontWeight: "600" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#2e7d32",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
  },
});