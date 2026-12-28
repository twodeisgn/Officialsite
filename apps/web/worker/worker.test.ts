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

test('GET /.well-known/* skill discovery routes serve valid artifacts with headers and ETag/304', async () => {
  const routes = [
    {
      path: '/.well-known/skills/index.json',
      artifact: ARTIFACTS.wellKnownSkillsIndex,
      contentType: 'application/json; charset=utf-8',
      checkBody: (body: string) => {
        const parsed = JSON.parse(body) as { skills?: Array<{ name?: string; files?: string[] }> };
        assert.ok(Array.isArray(parsed.skills), 'skills index must contain skills array');
        const entry = parsed.skills.find((s) => s.name === 't2-design');
        assert.ok(entry, 'skills index must contain t2-design entry');
        assert.ok(Array.isArray(entry.files) && entry.files.includes('SKILL.md'));
      },
    },
    {
      path: '/.well-known/agent-skills/index.json',
      artifact: ARTIFACTS.wellKnownAgentSkillsIndex,
      contentType: 'application/json; charset=utf-8',
      checkBody: (body: string) => {
        const parsed = JSON.parse(body) as {
          $schema?: string;
          skills?: Array<{ name?: string; type?: string; url?: string; digest?: string }>;
        };
        assert.ok(parsed.$schema?.includes('agentskills.io/discovery/0.2.0'));
        assert.ok(Array.isArray(parsed.skills), 'agent-skills index must contain skills array');
        const entry = parsed.skills.find((s) => s.name === 't2-design');
        assert.ok(entry, 'agent-skills index must contain t2-design entry');
        assert.equal(entry.type, 'archive');
        assert.equal(entry.url, '/.well-known/agent-skills/t2-design.zip');
        assert.match(entry.digest ?? '', /^sha256:[0-9a-f]{64}$/);
      },
    },
    {
      path: '/.well-known/skills/t2-design/SKILL.md',
      artifact: ARTIFACTS.wellKnownSkillMd,
      contentType: 'text/markdown; charset=utf-8',
      checkBody: (body: string) => {
        assert.ok(body.includes('name: t2-design'));
      },
    },
    {
      path: '/.well-known/skills/t2-design/references/design.md',
      artifact: ARTIFACTS.wellKnownDesignMd,
      contentType: 'text/markdown; charset=utf-8',
      expectSha: true,
      checkBody: (body: string) => {
        assert.ok(body.includes('# T2 Design Standard'));
      },
    },
    {
      path: '/.well-known/skills/t2-design/scripts/audit.mjs',
      artifact: ARTIFACTS.wellKnownAuditMjs,
      contentType: 'text/javascript; charset=utf-8',
      checkBody: (body: string) => {
        assert.ok(body.length > 100, 'audit script must be non-empty');
        assert.equal(body, ARTIFACTS.wellKnownAuditMjs.content);
      },
    },
  ];

  for (const route of routes) {
    const url = `https://t2.design${route.path}`;
    const res = await handleRequest(new Request(url), mockAssets);
    assert.equal(res.status, 200, `${route.path} should return 200`);
    assert.equal(res.headers.get('content-type'), route.contentType, `${route.path} content-type`);
    assert.equal(res.headers.get('etag'), route.artifact.etag, `${route.path} etag`);
    assert.equal(res.headers.get('access-control-allow-origin'), '*', `${route.path} CORS`);
    assert.equal(res.headers.get('x-t2-design-version'), SPEC_VERSION, `${route.path} version`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${route.path} nosniff`);
    if (route.expectSha) {
      assert.equal(res.headers.get('x-t2-design-sha256'), SPEC_SHA256, `${route.path} sha256`);
    }

    const body = await res.text();
    route.checkBody(body);

    const notModified = await handleRequest(
      new Request(url, { headers: { 'If-None-Match': route.artifact.etag } }),
      mockAssets
    );
    assert.equal(notModified.status, 304, `${route.path} should return 304 on matching ETag`);
    assert.equal(await notModified.text(), '', `${route.path} 304 body must be empty`);

    const headRes = await handleRequest(new Request(url, { method: 'HEAD' }), mockAssets);
    assert.equal(headRes.status, 200, `${route.path} HEAD should return 200`);
    assert.equal(headRes.headers.get('etag'), route.artifact.etag);
    assert.equal(await headRes.text(), '');
  }
});

test('GET /.well-known/agent-skills/t2-design.zip forwards archive with CORS and version headers', async () => {
  const zipAssets: AssetsFetcher = {
    async fetch(): Promise<Response> {
      return new Response(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), {
        status: 200,
        headers: { 'Content-Type': 'application/zip', ETag: '"zip-etag"' },
      });
    },
  };
  const res = await handleRequest(
    new Request('https://t2.design/.well-known/agent-skills/t2-design.zip'),
    zipAssets
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/zip');
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.equal(res.headers.get('x-t2-design-version'), SPEC_VERSION);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');

  const postRes = await handleRequest(
    new Request('https://t2.design/.well-known/agent-skills/t2-design.zip', { method: 'POST' }),
    zipAssets
  );
  assert.equal(postRes.status, 405);
});
