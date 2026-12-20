import "server-only";

export type ReadJsonResult = { ok: true; value: unknown } | { ok: false; status: 400 | 413 | 415 };

/**
 * Reads a JSON body of at most `maxBytes`, stopping as soon as it grows past that.
 * Requiring the JSON content type also keeps other sites from posting here with a
 * plain form: browsers ask permission (CORS preflight) before sending JSON.
 */
export async function readJson(request: Request, maxBytes: number): Promise<ReadJsonResult> {
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json") return { ok: false, status: 415 };
  if (!request.body) return { ok: false, status: 400 };

  const decoder = new TextDecoder();
  const reader = request.body.getReader();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { ok: false, status: 413 };
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400 };
  }
}
