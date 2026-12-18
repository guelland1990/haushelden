import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "../lib/auth-context";

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="neue-aufgabe"
            options={{ presentation: "modal", headerShown: true, title: "Neue Aufgabe" }}
          />
          <Stack.Screen
            name="neues-kind"
            options={{ presentation: "modal", headerShown: true, title: "Kind hinzufügen" }}
          />
        </Stack>
      </AuthProvider>
    </QueryClientProvider>
  );
}