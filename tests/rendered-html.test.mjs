import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);

test("renders the bilingual entrance before the portfolio", async () => {
  const { default: worker } = await import(workerUrl.href);
  const response = await worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="es">/);
  assert.match(html, /<title>Strike — Editor de video &amp; motion<\/title>/);
  assert.match(html, /<main class="language-gate">/);
  assert.match(html, /Elige tu idioma/);
  assert.match(html, /<button type="button" lang="es">.*Español<\/span>/s);
  assert.match(html, /<button type="button" lang="en">.*English<\/span>/s);
  assert.match(html, /src="\/media\/poke-elle-edit-poster.webp"/);
  assert.doesNotMatch(html, /id="trabajos"|<video\b/);
  await access(new URL("../dist/client/media/poke-elle-edit-poster.webp", import.meta.url));
});
