import { Pressable, Text, View } from "react-native";
import { useAuth } from "../../lib/auth-context";

export default function Familie() {
  const { me, logout } = useAuth();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16 }}>
      <Text style={{ fontSize: 18 }}>{me?.household.name}</Text>
      <Pressable onPress={logout}>
        <Text style={{ color: "#2e7d32", fontSize: 16, fontWeight: "600" }}>Abmelden</Text>
      </Pressable>
    </View>
  );
}