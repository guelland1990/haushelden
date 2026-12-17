import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

const POINTS = [5, 10, 15, 20, 30];

export default function NeueAufgabe() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [points, setPoints] = useState(10);

  const create = useMutation({
    mutationFn: () =>
      api("/tasks", { method: "POST", body: JSON.stringify({ title: title.trim(), points }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      router.back();
    },
    onError: (e) => Alert.alert("Fehler", e instanceof Error ? e.message : "Unbekannter Fehler"),
  });

  const canSave = title.trim().length > 0 && !create.isPending;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Was ist zu tun?</Text>
      <TextInput
        style={styles.input}
        placeholder="z. B. Spülmaschine ausräumen"
        value={title}
        onChangeText={setTitle}
        maxLength={100}
        autoFocus
      />

      <Text style={styles.label}>Punkte</Text>
      <View style={styles.chips}>
        {POINTS.map((p) => (
          <Pressable
            key={p}
            style={[styles.chip, p === points && styles.chipActive]}
            onPress={() => setPoints(p)}
          >
            <Text style={[styles.chipText, p === points && styles.chipTextActive]}>{p}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={[styles.button, !canSave && styles.buttonDisabled]}
        disabled={!canSave}
        onPress={() => create.mutate()}
      >
        <Text style={styles.buttonText}>Aufgabe anlegen</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 10 },
  label: { fontSize: 15, fontWeight: "600", color: "#444", marginTop: 8 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 14, fontSize: 16, backgroundColor: "#fff" },
  chips: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  chip: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, borderWidth: 1, borderColor: "#2e7d32" },
  chipActive: { backgroundColor: "#2e7d32" },
  chipText: { fontSize: 16, color: "#2e7d32", fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  button: { backgroundColor: "#2e7d32", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 20 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});