"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function authHeaders() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new ApiError(500, "Supabase is not configured.");
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new ApiError(401, error.message);
  const token = data.session?.access_token;
  if (!token) throw new ApiError(401, "Your session has expired. Please sign in again.");
  return { Authorization: `Bearer ${token}` };
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  authenticated = true,
): Promise<T> {
  // Use the configured API origin for local development. On Vercel Services,
  // leave NEXT_PUBLIC_API_URL unset so same-origin requests route to FastAPI.
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");
  if (authenticated) {
    const auth = await authHeaders();
    headers.set("Authorization", auth.Authorization);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Could not reach Lumabela's server. Check your connection and try again.");
  }

  if (response.status === 204) return undefined as T;

  const responseText = await response.text();
  const contentType = response.headers.get("content-type") ?? "";
  let payload: unknown = null;

  if (responseText) {
    if (contentType.includes("application/json") || contentType.includes("+json")) {
      try {
        payload = JSON.parse(responseText);
      } catch {
        throw new ApiError(response.status, "Lumabela's server returned an invalid response. Please try again later.");
      }
    } else {
      payload = responseText;
    }
  }

  if (!response.ok) {
    let detail = "The request could not be completed.";
    if (typeof payload === "string" && payload.trim()) {
      detail = payload.trim().slice(0, 240);
    } else if (typeof payload === "object" && payload !== null) {
      const body = payload as { detail?: unknown; message?: unknown };
      if (typeof body.detail === "string") detail = body.detail;
      else if (Array.isArray(body.detail)) {
        detail = body.detail
          .map((item) => typeof item === "object" && item !== null && "msg" in item ? String(item.msg) : "")
          .filter(Boolean)
          .join(", ") || detail;
      } else if (typeof body.message === "string") detail = body.message;
    }
    throw new ApiError(response.status, detail);
  }

  if (responseText && typeof payload === "string") {
    throw new ApiError(response.status, "Lumabela's server returned an unexpected response format.");
  }

  return payload as T;
}
