import test from "node:test";
import assert from "node:assert/strict";

const BASE_URL = (process.env.TEST_BASE_URL || "http://127.0.0.1:3199").replace(
  /\/$/,
  ""
);

function extractReadableText(html) {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const raw = bodyMatch ? bodyMatch[1] : html;
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractHeadingLevels(html) {
  const levels = [];
  const re = /<h([1-6])\b/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    levels.push(Number(m[1]));
  }
  return levels;
}

test("1. Homepage serves >=500 chars of meaningful no-JS HTML with sequential headings & Vary: Accept", async () => {
  const res = await fetch(`${BASE_URL}/`, {
    headers: { Accept: "text/html" },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/html/i);

  const vary = (res.headers.get("vary") || "").toLowerCase();
  assert.ok(
    vary.includes("accept"),
    `Expected Vary header on HTML response to include Accept, got: "${vary}"`
  );

  const html = await res.text();
  const text = extractReadableText(html);
  assert.ok(
    text.length >= 500,
    `Expected >=500 chars of raw HTML text on /, got ${text.length}`
  );

  const levels = extractHeadingLevels(html);
  assert.ok(levels.includes(1), "Homepage must contain an <h1>");
  for (let i = 1; i < levels.length; i++) {
    assert.ok(
      levels[i] <= levels[i - 1] + 1,
      `Heading level skipped: h${levels[i - 1]} -> h${levels[i]}`
    );
  }
});

test("2. Homepage honors Accept: text/markdown negotiation with Vary: Accept", async () => {
  const res = await fetch(`${BASE_URL}/`, {
    headers: { Accept: "text/markdown" },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/markdown/i);

  const vary = (res.headers.get("vary") || "").toLowerCase();
  assert.ok(
    vary.includes("accept"),
    `Expected Vary header on Markdown response to include Accept, got: "${vary}"`
  );

  const md = await res.text();
  assert.ok(md.trim().startsWith("# "), "Markdown homepage should begin with H1");
  assert.ok(md.length >= 200, "Markdown homepage should be substantive");
  assert.match(md, /llms\.txt/i);
});

test("3. Nonexistent path returns HTTP 404 with Markdown error body and discovery links", async () => {
  const res = await fetch(`${BASE_URL}/__agent-readiness-404-probe`, {
    headers: { Accept: "text/markdown" },
  });
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type") || "", /text\/markdown/i);

  const vary = (res.headers.get("vary") || "").toLowerCase();
  assert.ok(vary.includes("accept"), `Expected Vary: Accept on 404, got "${vary}"`);

  const body = await res.text();
  assert.ok(body.length >= 40, "Markdown 404 body should explain the error");
  assert.match(body, /404/);
  assert.match(body, /llms\.txt|sitemap\.xml/i);
});

test("4. Trust anchor pages (/about, /privacy, /contact) and docs (/guide, /faq, /compare) return 200 with >=500 chars", async () => {
  const routes = ["/about", "/privacy", "/contact", "/guide", "/faq", "/compare"];
  for (const route of routes) {
    const res = await fetch(`${BASE_URL}${route}`, {
      headers: { Accept: "text/html" },
    });
    assert.equal(res.status, 200, `${route} did not return 200`);
    const html = await res.text();
    const text = extractReadableText(html);
    assert.ok(
      text.length >= 500,
      `Expected >=500 chars on ${route}, got ${text.length}`
    );

    const mdRes = await fetch(`${BASE_URL}${route}`, {
      headers: { Accept: "text/markdown" },
    });
    assert.equal(mdRes.status, 200, `${route} Markdown did not return 200`);
    assert.match(mdRes.headers.get("content-type") || "", /text\/markdown/i);
  }
});

test("5. Machine-readable discovery endpoints (llms.txt, llms-full.txt, ard.json, robots.txt, sitemap.xml) are valid", async () => {
  const llmsRes = await fetch(`${BASE_URL}/llms.txt`);
  assert.equal(llmsRes.status, 200);
  const llms = await llmsRes.text();
  assert.match(llms, /^#\s+Koi Web/m);
  assert.match(llms, /When to Use Koi Web/i);

  const fullRes = await fetch(`${BASE_URL}/llms-full.txt`);
  assert.equal(fullRes.status, 200);
  assert.ok((await fullRes.text()).length >= 1000);

  const ardRes = await fetch(`${BASE_URL}/.well-known/ard.json`);
  assert.equal(ardRes.status, 200);
  const ard = await ardRes.json();
  assert.equal(ard.name, "Koi Web");
  assert.ok(ard.documentation?.llms_txt);

  const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const robots = await robotsRes.text();
  assert.match(robots, /Sitemap:/i);
  assert.match(robots, /GPTBot/i);
  assert.match(robots, /PerplexityBot/i);

  const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  const sitemap = await sitemapRes.text();
  for (const expected of ["/guide", "/faq", "/compare", "/about", "/privacy", "/contact"]) {
    assert.ok(sitemap.includes(expected), `sitemap.xml missing ${expected}`);
  }
});

test("6. Homepage JSON-LD @graph contains complete Organization (email, contactPoint, PostalAddress), SoftwareApplication, HowTo, and FAQPage", async () => {
  const res = await fetch(`${BASE_URL}/`, {
    headers: { Accept: "text/html" },
  });
  const html = await res.text();
  const match = html.match(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i
  );
  assert.ok(match, "Missing application/ld+json script on homepage");

  const data = JSON.parse(match[1]);
  assert.ok(Array.isArray(data["@graph"]), "JSON-LD should expose @graph");

  const byType = new Map(data["@graph"].map((node) => [node["@type"], node]));
  const org = byType.get("Organization");
  assert.ok(org, "Missing Organization node");
  assert.ok(org.email, "Organization missing email");
  assert.ok(org.contactPoint?.email, "Organization missing contactPoint.email");
  assert.ok(org.contactPoint?.contactType, "Organization missing contactPoint.contactType");
  assert.equal(org.address?.["@type"], "PostalAddress");
  assert.ok(org.address?.addressCountry, "Organization address missing addressCountry");

  assert.ok(byType.get("WebSite")?.potentialAction, "WebSite missing SearchAction");
  assert.ok(byType.get("SoftwareApplication"), "Missing SoftwareApplication node");
  assert.ok(byType.get("HowTo"), "Missing HowTo node");
  assert.ok(byType.get("FAQPage")?.mainEntity?.length >= 4, "FAQPage needs >=4 questions");
});
