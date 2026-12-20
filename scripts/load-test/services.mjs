// Stand-ins for Supabase, Cloudflare Turnstile and Resend. Each answers "fine" after a
// realistic delay and is counted, so that the test can prove nothing was lost.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

/** Milliseconds per call. Estimates for a function in Ohio and a database in Frankfurt. */
export const DELAYS = { supabase: 110, turnstile: 100, resend: 250 };

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return chunks.length > 0 ? JSON.parse(Buffer.concat(chunks).toString()) : undefined;
}

export async function startServices() {
  const counts = { lookups: 0, inserts: 0, spamChecks: 0, emails: 0, unexpected: 0 };

  async function answer(request) {
    const [, host] = request.url.split("/");
    const body = await readBody(request);
    if (host === "database.example" && request.method === "GET") {
      counts.lookups++;
      await wait(DELAYS.supabase);
      // No earlier inquiry: this also keeps the rate limit from stopping the test.
      return [200, []];
    }
    if (host === "database.example" && request.method === "POST") {
      counts.inserts++;
      await wait(DELAYS.supabase);
      const now = new Date().toISOString();
      return [201, { ...body, id: randomUUID(), status: "new", created_at: now }];
    }
    if (host === "challenges.cloudflare.com") {
      counts.spamChecks++;
      await wait(DELAYS.turnstile);
      return [200, { success: true, "error-codes": [] }];
    }
    if (host === "api.resend.com") {
      counts.emails++;
      await wait(DELAYS.resend);
      return [200, { id: randomUUID() }];
    }
    counts.unexpected++;
    return [404, {}];
  }

  const server = createServer(async (request, response) => {
    const [status, body] = await answer(request);
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${server.address().port}`, counts, stop: () => server.close() };
}
