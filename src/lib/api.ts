/** A full page load, on purpose: nothing from the previous user may stay in memory */
export function openFresh(path: "/" | "/login") {
  window.location.assign(path);
}

/** Calls our own API. Throws an Error whose message can be shown to the user. */
export async function api<T>(method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
  }
  if (response.status === 401 && !path.startsWith("auth/")) openFresh("/login");
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง");
  return data as T;
}

export async function logout() {
  await api("POST", "auth/logout", {});
  openFresh("/login");
}
