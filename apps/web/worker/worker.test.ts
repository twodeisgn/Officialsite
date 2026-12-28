import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTIFACTS, SPEC_SHA256, SPEC_VERSION } from './generated.ts';
import { handleRequest, prefersMarkdown, type AssetsFetcher } from './index.ts';

const mockAssets: AssetsFetcher = {
  async fetch(input: RequestInfo | URL): Promise<Response> {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    return new Response(`<!doctype html><title>t2.design</title><!-- ${url} -->`, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};

test('GET /design.md serves pure markdown with ETag, version, and SHA-256 headers', async () => {
  const res = await handleRequest(new Request('https://t2.design/design.md'), mockAssets);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.equal(res.headers.get('x-t2-design-version'), SPEC_VERSION);
  assert.equal(res.headers.get('x-t2-design-sha256'), SPEC_SHA256);
  assert.equal(res.headers.get('etag'), ARTIFACTS.designMd.etag);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  const body = await res.text();
  assert.ok(body.includes('# T2 Design Standard'));
  assert.ok(body.includes('## Delivery Summary Contract'));
});

test('GET /v1/design.md returns immutable caching headers', async () => {
  const res = await handleRequest(new Request('https://t2.design/v1/design.md'), mockAssets);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control') ?? '', /immutable/);
  assert.equal(await res.text(), ARTIFACTS.v1DesignMd.content);
});

test('If-None-Match returns 304 Not Modified for /design.md', async () => {
  const req = new Request('https://t2.design/design.md', {
    headers: { 'If-None-Match': ARTIFACTS.designMd.etag },
  });
  const res = await handleRequest(req, mockAssets);
  assert.equal(res.status, 304);
  assert.equal(await res.text(), '');
});

test('GET /llms.txt and /skill.md serve expected content types', async () => {
  const llms = await handleRequest(new Request('https://t2.design/llms.txt'), mockAssets);
  assert.equal(llms.status, 200);
  assert.equal(llms.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.ok((await llms.text()).includes('https://t2.design/design.md'));

  const skill = await handleRequest(new Request('https://t2.design/SKILL.md'), mockAssets);
  assert.equal(skill.status, 200);
  assert.equal(skill.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.ok((await skill.text()).includes('name: t2-design'));
});

test('Content negotiation on / serves HTML to browsers and Markdown to agents/curl', async () => {
  const browserReq = new Request('https://t2.design/', {
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    },
  });
  assert.equal(prefersMarkdown(browserReq), false);
  const browserRes = await handleRequest(browserReq, mockAssets);
  assert.equal(browserRes.status, 200);
  assert.match(browserRes.headers.get('content-type') ?? '', /text\/html/);
  assert.match(browserRes.headers.get('vary') ?? '', /Accept/);
  assert.match(browserRes.headers.get('link') ?? '', /\/design\.md/);

  const mdAcceptReq = new Request('https://t2.design/', {
    headers: { Accept: 'text/markdown, text/html;q=0.5' },
  });
  assert.equal(prefersMarkdown(mdAcceptReq), true);
  const mdRes = await handleRequest(mdAcceptReq, mockAssets);
  assert.equal(mdRes.status, 200);
  assert.equal(mdRes.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.ok((await mdRes.text()).includes('curl -fsSL https://t2.design/design.md'));

  const curlReq = new Request('https://t2.design/', {
    headers: { Accept: '*/*', 'User-Agent': 'curl/8.7.1' },
  });
  assert.equal(prefersMarkdown(curlReq), true);
  const curlRes = await handleRequest(curlReq, mockAssets);
  assert.equal(curlRes.headers.get('content-type'), 'text/markdown; charset=utf-8');
});

test('POST /design.md returns 405 Method Not Allowed', async () => {
  const res = await handleRequest(
    new Request('https://t2.design/design.md', { method: 'POST' }),
    mockAssets
  );
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET, HEAD');
});

test('www.t2.design redirects permanently to canonical t2.design', async () => {
  const res = await handleRequest(new Request('https://www.t2.design/design.md'), mockAssets);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://t2.design/design.md');
});
