import { getToken } from "./token";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.178.50:3000";

type Options = { method?: string; body?: string };

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    body: options.body,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Fehler ${res.status}`);
  return data as T;
}