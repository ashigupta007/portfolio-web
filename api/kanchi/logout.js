import { clearedCookie } from "../_lib/kanchi/auth.js";
import { json, sameOriginJson } from "../_lib/kanchi/http.js";

export function POST(request) {
  if (!sameOriginJson(request)) return json(403, { ok: false, error: "forbidden" });
  return json(200, { ok: true }, { "Set-Cookie": clearedCookie(request) });
}

export function GET() {
  return json(405, { ok: false }, { Allow: "POST" });
}
