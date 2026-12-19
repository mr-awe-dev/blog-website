import type { ApiError } from "../../shared/types";
import { authClient } from "./auth-client";

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "";

export const API_BASE = BASE_URL.replace(/\/$/, "");

export class AdminUnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "AdminUnauthorizedError";
  }
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

async function errorFromResponse(response: Response): Promise<ApiRequestError> {
  const payload = (await response
    .json()
    .catch(() => null)) as Partial<ApiError> | null;
  const code = payload?.error?.code ?? "error";
  const message =
    payload?.error?.message ||
    response.statusText ||
    `Request failed with status ${response.status}`;
  return new ApiRequestError(message, response.status, code);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    throw await errorFromResponse(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const body = await response.text();
  if (!body) {
    return undefined as T;
  }
  const payload = JSON.parse(body) as { data: T };
  return payload.data;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path);
}

export interface ApiSendOptions {
  method: string;
  body?: unknown;
}

export function apiSend<T>(
  path: string,
  { method, body }: ApiSendOptions,
): Promise<T> {
  const init: RequestInit = { method };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { "Content-Type": "application/json" };
  }
  return request<T>(path, init);
}

export async function getAuthToken(): Promise<string | null> {
  try {
    const { data } = await authClient.token();
    return data?.token ?? null;
  } catch {
    return null;
  }
}

export async function adminFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await getAuthToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  try {
    return await request<T>(path, { ...init, headers });
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      throw new AdminUnauthorizedError(error.message);
    }
    throw error;
  }
}
