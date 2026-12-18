import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

const AVATARS = ["🦁", "🐯", "🐻", "🐼", "🦊", "🐸", "🐵", "🦄", "🐶", "🐱", "🐰", "🐧"];

export default function NeuesKind() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);

  const create = useMutation({
    mutationFn: () =>
      api("/members", { method: "POST", body: JSON.stringify({ name: name.trim(), avatar }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
      router.back();
    },
    onError: (e) => Alert.alert("Fehler", e instanceof Error ? e.message : "Unbekannter Fehler"),
  });

  const canSave = name.trim().length > 0 && !create.isPending;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        placeholder="z. B. Lena"
        value={name}
        onChangeText={setName}
        maxLength={30}
        autoFocus
      />

      <Text style={styles.label}>Avatar</Text>
      <View style={styles.grid}>
        {AVATARS.map((a) => (
          <Pressable
            key={a}
            style={[styles.avatar, a === avatar && styles.avatarActive]}
            onPress={() => setAvatar(a)}
          >
            <Text style={styles.avatarText}>{a}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={[styles.button, !canSave && styles.buttonDisabled]}
        disabled={!canSave}
        onPress={() => create.mutate()}
      >
        <Text style={styles.buttonText}>Kind hinzufügen</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 10 },
  label: { fontSize: 15, fontWeight: "600", color: "#444", marginTop: 8 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 14, fontSize: 16, backgroundColor: "#fff" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  avatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: "transparent", backgroundColor: "#f1f1f1", alignItems: "center", justifyContent: "center" },
  avatarActive: { borderColor: "#2e7d32", backgroundColor: "#e8f5e9" },
  avatarText: { fontSize: 28 },
  button: { backgroundColor: "#2e7d32", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 20 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});