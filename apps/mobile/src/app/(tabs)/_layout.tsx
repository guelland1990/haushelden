import { Redirect, Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../lib/auth-context";

export default function TabsLayout() {
  const { status } = useAuth();
  if (status !== "loggedIn") return <Redirect href="/login" />;

  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#2e7d32", headerTitleAlign: "center" }}>
      <Tabs.Screen
        name="aufgaben"
        options={{
          title: "Aufgaben",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="checkbox-outline" color={String(color)} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="familie"
        options={{
          title: "Familie",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" color={String(color)} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="rangliste"
        options={{
          title: "Rangliste",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="trophy-outline" color={String(color)} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}