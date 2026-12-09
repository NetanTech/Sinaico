import { apiRequest, apiRequestWithMeta } from "./client";
import { cacheKey, cachedFetch, invalidateCache } from "./cache";
import { getToken } from "../auth/session";

function tokenOrThrow() {
  const token = getToken();
  if (!token) throw new Error("Sign in before continuing.");
  return token;
}

function get<T>(path: string, ttlMs?: number) {
  const token = tokenOrThrow();
  return cachedFetch(
    cacheKey(path, token),
    () => apiRequest<T>(path, { token }),
    { ttlMs },
  );
}

function bust(...parts: string[]) {
  for (const part of parts) invalidateCache(part);
}

export function fetchOverview() {
  return get<{
    metrics: Array<{ label: string; value: string | number; delta: string | number | null; up: boolean | null }>;
    openAlerts: Array<Record<string, unknown>>;
    recentChanges: Array<Record<string, unknown>>;
    negativeBalances: Array<Record<string, unknown>>;
    stockWithoutBatch: Array<Record<string, unknown>>;
    expiryWatch: Array<Record<string, unknown>>;
  }>("/api/v1/overview", 20_000);
}

export function fetchProducts(query: Record<string, string | number | undefined> = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value != null && value !== "") params.set(key, String(value));
  });
  const qs = params.toString();
  const path = `/api/v1/products${qs ? `?${qs}` : ""}`;
  const token = tokenOrThrow();
  return cachedFetch(
    cacheKey(path, token),
    () =>
      apiRequestWithMeta<Array<Record<string, unknown>>, { total: number; page: number; pageSize: number }>(path, {
        token,
      }),
    { ttlMs: 15_000 },
  );
}

export function fetchAlerts(query: Record<string, string | undefined> = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();
  return get<Array<Record<string, unknown>>>(`/api/v1/alerts${qs ? `?${qs}` : ""}`, 15_000);
}

export async function acknowledgeAlert(id: string) {
  const result = await apiRequest(`/api/v1/alerts/${id}/acknowledge`, {
    method: "POST",
    token: tokenOrThrow(),
    body: {},
  });
  bust("/api/v1/alerts", "/api/v1/overview");
  return result;
}

export async function acknowledgeAllAlerts() {
  const result = await apiRequest("/api/v1/alerts/acknowledge-all", {
    method: "POST",
    token: tokenOrThrow(),
    body: {},
  });
  bust("/api/v1/alerts", "/api/v1/overview");
  return result;
}

export async function resolveAlert(id: string) {
  const result = await apiRequest(`/api/v1/alerts/${id}/resolve`, {
    method: "POST",
    token: tokenOrThrow(),
    body: {},
  });
  bust("/api/v1/alerts", "/api/v1/overview");
  return result;
}

export function fetchChangeLog(query: Record<string, string | undefined> = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();
  return get<Array<Record<string, unknown>>>(`/api/v1/change-log${qs ? `?${qs}` : ""}`, 20_000);
}

export function fetchUsers() {
  return get<Array<Record<string, unknown>>>("/api/v1/users", 30_000);
}

export async function inviteUser(body: { name: string; email: string; role: string }) {
  const result = await apiRequest("/api/v1/users", { method: "POST", token: tokenOrThrow(), body });
  bust("/api/v1/users");
  return result;
}

export async function patchUser(id: string, body: Record<string, unknown>) {
  const result = await apiRequest(`/api/v1/users/${id}`, { method: "PATCH", token: tokenOrThrow(), body });
  bust("/api/v1/users");
  return result;
}

export function fetchSettings() {
  return get<Record<string, unknown>>("/api/v1/settings", 45_000);
}

export async function patchSettings(body: Record<string, unknown>) {
  const result = await apiRequest("/api/v1/settings", { method: "PATCH", token: tokenOrThrow(), body });
  bust("/api/v1/settings", "/api/v1/overview", "/api/v1/products", "/api/v1/alerts");
  return result;
}

export async function putRecipients(recipients: unknown[]) {
  const result = await apiRequest("/api/v1/settings/recipients", {
    method: "PUT",
    token: tokenOrThrow(),
    body: { recipients },
  });
  bust("/api/v1/settings", "/api/v1/alerts");
  return result;
}

export async function createCategory(name: string) {
  const result = await apiRequest("/api/v1/settings/categories", {
    method: "POST",
    token: tokenOrThrow(),
    body: { name },
  });
  bust("/api/v1/settings");
  return result;
}

export async function patchCategory(id: string, body: Record<string, unknown>) {
  const result = await apiRequest(`/api/v1/settings/categories/${id}`, {
    method: "PATCH",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/settings");
  return result;
}

export async function createUnit(body: { name: string; abbreviation: string }) {
  const result = await apiRequest("/api/v1/settings/units", {
    method: "POST",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/settings");
  return result;
}

export async function patchUnit(id: string, body: Record<string, unknown>) {
  const result = await apiRequest(`/api/v1/settings/units/${id}`, {
    method: "PATCH",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/settings");
  return result;
}

export function fetchPartners() {
  return get<{ id: string; name: string }[]>("/api/v1/settings/partners", 60_000);
}

export async function createPartner(name: string) {
  const result = await apiRequest("/api/v1/settings/partners", {
    method: "POST",
    token: tokenOrThrow(),
    body: { name },
  });
  bust("/api/v1/settings", "/api/v1/settings/partners");
  return result;
}

export async function patchPartner(id: string, body: Record<string, unknown>) {
  const result = await apiRequest(`/api/v1/settings/partners/${id}`, {
    method: "PATCH",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/settings", "/api/v1/settings/partners");
  return result;
}

export async function createProduct(body: Record<string, unknown>) {
  const result = await apiRequest<Record<string, unknown>>("/api/v1/products", {
    method: "POST",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/products", "/api/v1/overview", "/api/v1/settings");
  return result;
}

export async function updateProduct(id: string, body: Record<string, unknown>) {
  const result = await apiRequest<Record<string, unknown>>(`/api/v1/products/${id}`, {
    method: "PATCH",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/products", `/api/v1/products/${id}`, "/api/v1/overview");
  return result;
}

export async function addBatch(productId: string, body: Record<string, unknown>) {
  const result = await apiRequest(`/api/v1/products/${productId}/batches`, {
    method: "POST",
    token: tokenOrThrow(),
    body,
  });
  bust("/api/v1/products", `/api/v1/products/${productId}`, "/api/v1/overview", "/api/v1/alerts");
  return result;
}

export function fetchRoles() {
  return get<unknown>("/api/v1/roles", 120_000);
}

export function suggestSku(categoryId: string) {
  return apiRequest<{ sku: string }>("/api/v1/products/sku", {
    method: "POST",
    token: tokenOrThrow(),
    body: { categoryId },
  });
}

export function fetchProduct(id: string) {
  return get<Record<string, unknown>>(`/api/v1/products/${id}`, 15_000);
}

export async function recordStock(id: string, body: Record<string, unknown>, idempotencyKey?: string) {
  const result = await apiRequest(`/api/v1/products/${id}/stock`, {
    method: "POST",
    token: tokenOrThrow(),
    body,
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
  });
  bust("/api/v1/products", `/api/v1/products/${id}`, "/api/v1/overview", "/api/v1/alerts", "/api/v1/change-log");
  return result;
}

export async function archiveProduct(id: string, reason: string) {
  const result = await apiRequest(`/api/v1/products/${id}/archive`, {
    method: "POST",
    token: tokenOrThrow(),
    body: { reason },
  });
  bust("/api/v1/products", `/api/v1/products/${id}`, "/api/v1/overview", "/api/v1/alerts");
  return result;
}

export function forgotPasswordForUser(email: string) {
  return apiRequest("/api/v1/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export function clearApiCache() {
  invalidateCache();
}

export function prefetchRouteData(href: string) {
  try {
    if (href.startsWith("/overview")) void fetchOverview();
    else if (href.startsWith("/alerts")) {
      void fetchAlerts({ tab: "open" });
      void fetchAlerts({ tab: "resolved" });
    } else if (href.startsWith("/inventory") && !href.includes("/new") && href.split("/").length <= 2) {
      void fetchProducts({ page: 1, pageSize: 25 });
    } else if (href.startsWith("/change-log")) void fetchChangeLog();
    else if (href.startsWith("/users")) void fetchUsers();
    else if (href.startsWith("/settings")) void fetchSettings();
  } catch {
    /* prefetch is best-effort */
  }
}
