import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../lib/api";
import { clearToken, getToken, saveToken } from "../lib/token";

type Me = {
  name: string;
  role: string;
  household: { name: string; inviteCode: string };
};

export default function Index() {
  const [status, setStatus] = useState<"loading" | "loggedOut" | "loggedIn">("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadMe() {
    try {
      setMe(await api<Me>("/auth/me"));
      setStatus("loggedIn");
    } catch {
      await clearToken();
      setStatus("loggedOut");
    }
  }

  useEffect(() => {
    (async () => {
      if (await getToken()) await loadMe();
      else setStatus("loggedOut");
    })();
  }, []);

  async function handleLogin() {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      await saveToken(res.token);
      await loadMe();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Login fehlgeschlagen";
      setError(msg === "Network request failed" ? "Server nicht erreichbar" : msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await clearToken();
    setMe(null);
    setPassword("");
    setStatus("loggedOut");
  }

  if (status === "loading") {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  if (status === "loggedIn" && me) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Hallo {me.name}!</Text>
        <Text style={styles.text}>Haushalt: {me.household.name}</Text>
        <Text style={styles.text}>Einladungscode: {me.household.inviteCode}</Text>
        <Pressable style={[styles.button, styles.secondary]} onPress={handleLogout}>
          <Text style={styles.secondaryText}>Abmelden</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>HausHelden</Text>
      <Text style={styles.subtitle}>Melde dich an</Text>
      <TextInput
        style={styles.input}
        placeholder="E-Mail"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Passwort"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable style={styles.button} onPress={handleLogin} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Anmelden</Text>}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  container: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
  title: { fontSize: 32, fontWeight: "700" },
  subtitle: { fontSize: 16, color: "#666", marginBottom: 12 },
  text: { fontSize: 16 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 14, fontSize: 16 },
  error: { color: "#c62828" },
  button: { backgroundColor: "#2e7d32", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 8 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  secondary: { backgroundColor: "transparent", borderWidth: 1, borderColor: "#2e7d32" },
  secondaryText: { color: "#2e7d32", fontSize: 16, fontWeight: "600" },
});