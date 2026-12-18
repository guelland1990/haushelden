import { useCallback } from "react";
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import type { Member } from "../../lib/types";

export default function Familie() {
  const router = useRouter();
  const { me, logout } = useAuth();

  const { data: members, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["members"],
    queryFn: () => api<Member[]>("/members"),
  });

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  if (isLoading || !members) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const sections = [
    { title: "Kinder", data: members.filter((m) => m.role === "CHILD") },
    { title: "Eltern", data: members.filter((m) => m.role === "PARENT") },
  ];

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        sections={sections}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListHeaderComponent={<Text style={styles.household}>{me?.household.name}</Text>}
        renderSectionHeader={({ section }) => (
          <Text style={styles.section}>
            {section.title} ({section.data.length})
          </Text>
        )}
        renderSectionFooter={({ section }) =>
          section.title === "Kinder" && section.data.length === 0 ? (
            <Text style={styles.empty}>Noch keine Kinder. Leg mit + das erste an!</Text>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.avatar}>
              {item.avatar ? (
                <Text style={styles.avatarEmoji}>{item.avatar}</Text>
              ) : (
                <Text style={styles.avatarLetter}>{item.name.charAt(0).toUpperCase()}</Text>
              )}
            </View>
            <Text style={styles.name}>{item.name}</Text>
            {item.id === me?.id && <Text style={styles.you}>Du</Text>}
          </View>
        )}
        ListFooterComponent={
          <Pressable style={styles.logout} onPress={logout}>
            <Text style={styles.logoutText}>Abmelden</Text>
          </Pressable>
        }
      />

      <Pressable style={styles.fab} onPress={() => router.push("/neues-kind")}>
        <Ionicons name="person-add" size={26} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, paddingBottom: 100, gap: 10 },
  household: { fontSize: 22, fontWeight: "700", textAlign: "center", marginBottom: 4 },
  section: { fontSize: 14, fontWeight: "700", color: "#666", marginTop: 12, marginBottom: 4, textTransform: "uppercase" },
  empty: { color: "#666", fontSize: 15 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#e8f5e9", alignItems: "center", justifyContent: "center" },
  avatarEmoji: { fontSize: 24 },
  avatarLetter: { fontSize: 20, fontWeight: "700", color: "#2e7d32" },
  name: { fontSize: 17, fontWeight: "600", flex: 1 },
  you: { color: "#666", fontSize: 14 },
  logout: { alignItems: "center", padding: 16, marginTop: 24 },
  logoutText: { color: "#c62828", fontSize: 16, fontWeight: "600" },
  fab: {
    position: "absolute", right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30,
    backgroundColor: "#2e7d32", alignItems: "center", justifyContent: "center", elevation: 4,
  },
});