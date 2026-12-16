import {
  clearAuthToken,
  login as loginRequest,
  setAuthToken,
  type LoginResponse,
} from "./api.ts";

export const AUTH_TOKEN_KEY = "dengue_auth_token";

export interface TokenStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface AuthOptions {
  storage?: TokenStorage;
}

async function nativeStorage(): Promise<TokenStorage> {
  const { default: AsyncStorage } = await import(
    "@react-native-async-storage/async-storage"
  );
  return {
    getItem: (key) => AsyncStorage.getItem(key),
    setItem: (key, value) => AsyncStorage.setItem(key, value),
    removeItem: (key) => AsyncStorage.removeItem(key),
  };
}

async function resolveStorage(options: AuthOptions): Promise<TokenStorage> {
  return options.storage ?? nativeStorage();
}

export async function login(
  username: string,
  password: string,
  options: AuthOptions = {},
): Promise<LoginResponse> {
  const storage = await resolveStorage(options);
  const result = await loginRequest(username, password);
  if (result.role !== "citizen") {
    throw new Error("Citizen login is required for this app.");
  }
  setAuthToken(result.accessToken);
  await storage.setItem(AUTH_TOKEN_KEY, result.accessToken);
  return result;
}

export async function restoreSession(
  options: AuthOptions = {},
): Promise<string | null> {
  const storage = await resolveStorage(options);
  const token = await storage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    setAuthToken(token);
    return token;
  }
  clearAuthToken();
  return null;
}

export async function logout(options: AuthOptions = {}): Promise<void> {
  const storage = await resolveStorage(options);
  clearAuthToken();
  await storage.removeItem(AUTH_TOKEN_KEY);
}
