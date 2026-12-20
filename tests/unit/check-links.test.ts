import { execFile } from "node:child_process";
import { createServer, type Server } from "node:http";
import { type AddressInfo } from "node:net";
import path from "node:path";

const script = path.resolve("scripts/check-links.mjs");

const READY: Record<string, string> = {
  "/sitemap.xml": "<loc>https://example.com/</loc><loc>https://example.com/terms</loc>",
  "/": `<link rel="canonical" href="https://example.com/"><img src="/logo.png"><h2 id="contact"></h2>
    <a class="x" href="/terms#top">T</a><a href="#contact">C</a><a href="mailto:a@example.com">M</a>
    <a href="https://cal.example/x">Book</a><script>"<a href=\\"/ignored\\">"</script>`,
  "/terms": `<h1 id="top"></h1><a href="/">Home</a>`,
  "/logo.png": "",
};

describe("check-links", () => {
  let server: Server | undefined;
  afterEach(() => server?.close());

  async function check(pages: Record<string, string> = {}) {
    const site = { ...READY, ...pages };
    server = createServer((request, response) => {
      const body = site[request.url ?? ""];
      response.writeHead(body === undefined ? 404 : 200, { "Content-Type": "text/html" });
      response.end(body);
    });
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    return new Promise<{ failed: boolean; output: string }>((resolve) => {
      execFile(process.execPath, [script, `http://127.0.0.1:${port}`], (error, stdout, stderr) =>
        resolve({ failed: error !== null, output: stdout + stderr }),
      );
    });
  }

  it("passes a site without dead links, and lists external ones without opening them", async () => {
    const { failed, output } = await check();
    expect(output).toContain("No dead links.");
    expect(output).toContain("not opened  https://cal.example/x");
    expect(failed).toBe(false);
  });

  it.each([
    ["a missing page", `<a href="/gone">x</a>`, "/terms: /gone answers 404"],
    ["a missing anchor", `<a href="/#gone">x</a>`, "/terms: /#gone points to a place"],
    ["a missing file", `<img src="/gone.png">`, "/terms: /gone.png answers 404"],
    ["an empty target", `<a href="#">x</a>`, "/terms: # leads nowhere"],
    ["a link without a target", `<a class="button">x</a>`, "/terms: 1 links have no address"],
    ["an insecure link", `<a href="http://other.example/">x</a>`, "is not HTTPS"],
    ["a broken email link", `<a href="mailto:hello">x</a>`, "is not an email address"],
  ])("fails on %s", async (_, html, expected) => {
    const { failed, output } = await check({ "/terms": `<h1 id="top"></h1>${html}` });
    expect(failed).toBe(true);
    expect(output).toContain(expected);
  });

  it("follows links to pages that the sitemap does not list", async () => {
    const { output } = await check({
      "/terms": `<h1 id="top"></h1><a href="/extra">x</a>`,
      "/extra": `<a href="/gone">x</a>`,
    });
    expect(output).toContain("/extra: /gone answers 404");
  });
});
