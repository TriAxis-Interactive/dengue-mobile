import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { clearAuthToken, getAuthToken, listReports } from "../src/services/api.ts";
import { login, restoreSession, type TokenStorage } from "../src/services/auth.ts";

const originalFetch = globalThis.fetch;
const originalApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

function createMemoryStorage(): TokenStorage {
  const map = new Map<string, string>();
  return {
    async getItem(key: string): Promise<string | null> {
      return map.get(key) ?? null;
    },
    async setItem(key: string, value: string): Promise<void> {
      map.set(key, value);
    },
    async removeItem(key: string): Promise<void> {
      map.delete(key);
    },
  };
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearAuthToken();
  if (originalApiBaseUrl === undefined) {
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
  } else {
    process.env.EXPO_PUBLIC_API_BASE_URL = originalApiBaseUrl;
  }
});

describe("citizen login", () => {
  it("stores the access token and later public requests send it", async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:8000/v1";
    const storage = createMemoryStorage();
    const calls: { url: string; init: RequestInit }[] = [];

    globalThis.fetch = (async (
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push({ url, init: init ?? {} });
      if (url.endsWith("/auth/login")) {
        return new Response(
          JSON.stringify({
            accessToken: "citizen-jwt",
            tokenType: "Bearer",
            role: "citizen",
            expiresIn: 43200,
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          items: [],
          pagination: { page: 1, pageSize: 20, total: 0 },
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    const result = await login("citizen", "citizen-pass", { storage });
    assert.equal(result.role, "citizen");
    assert.equal(getAuthToken(), "citizen-jwt");
    assert.equal(await storage.getItem("dengue_auth_token"), "citizen-jwt");

    await listReports({ page: 1, pageSize: 20 });
    const headers = calls[1].init.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer citizen-jwt");
    assert.equal(calls[0].url, "http://localhost:8000/v1/auth/login");
    const loginBody = JSON.parse(String(calls[0].init.body));
    assert.deepEqual(loginBody, {
      username: "citizen",
      password: "citizen-pass",
    });

    clearAuthToken();
    await restoreSession({ storage });
    assert.equal(getAuthToken(), "citizen-jwt");
  });
});
