import { expect, test } from "./fixtures";

/**
 * The API routes as served by the production build. playwright.config.ts blanks the
 * secrets, so nothing here can reach a real service.
 * The pipeline itself is covered by tests/integration.
 */

test("inquiry API validates input and is never cached", async ({ request }) => {
  const response = await request.post("/api/inquiry", { data: { fullName: "A" } });
  expect(response.status()).toBe(400);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(await response.json()).toMatchObject({
    ok: false,
    error: { code: "validation_failed", fieldErrors: { fullName: "too_short" } },
  });
});

test("inquiry API accepts POST only", async ({ request }) => {
  expect((await request.get("/api/inquiry")).status()).toBe(405);
});

test("inquiry API accepts nothing while the spam check is not configured", async ({ request }) => {
  const response = await request.post("/api/inquiry", {
    data: {
      fullName: "Ada Example",
      workEmail: "ada@prospect.example",
      problem: "We copy orders between two systems by hand.",
      consent: true,
      turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
      idempotencyKey: "00000000-0000-4000-8000-000000000001",
    },
  });
  expect(response.status()).toBe(503);
  expect(await response.json()).toMatchObject({ ok: false, error: { code: "server_error" } });
});

test("keep-alive refuses requests without the secret, so it is not prerendered", async ({
  request,
}) => {
  for (const authorization of ["", "Bearer undefined"]) {
    const response = await request.get("/api/cron/keepalive", {
      headers: { Authorization: authorization },
    });
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toBe("no-store");
  }
});
