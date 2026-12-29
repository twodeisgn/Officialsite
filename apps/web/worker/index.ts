import { ARTIFACTS, SPEC_SHA256, SPEC_VERSION, type StaticArtifact } from './generated.ts';

const CLI_USER_AGENT_RE =
  /\b(curl|wget|httpie|python-requests|httpx|undici|node-fetch|got|axios|go-http-client|lynx|claude-user|anthropic|openai|codex|cursor)\b/i;

const CANONICAL_HOST = 't2.design';
const HSTS_HEADER_VALUE = 'max-age=31536000; includeSubDomains';
const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);

function getForwardedProto(request: Request): string | undefined {
  const raw = request.headers.get('x-forwarded-proto');
  if (!raw) return undefined;
  return raw.split(',')[0]?.trim().toLowerCase();
}

function isPlaintextHttp(url: URL, request: Request): boolean {
  return url.protocol === 'http:' || getForwardedProto(request) === 'http';
}

function isHttpsRequest(url: URL, request: Request): boolean {
  return url.protocol === 'https:' && getForwardedProto(request) !== 'http';
}

function withHsts(response: Response, enableHsts: boolean): Response {
  if (!enableHsts || response.status === 101) return response;
  const headers = new Headers(response.headers);
  headers.set('Strict-Transport-Security', HSTS_HEADER_VALUE);
  return new Response(NULL_BODY_STATUSES.has(response.status) ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

interface AcceptEntry {
  type: string;
  q: number;
}

function parseAcceptHeader(header: string | null): AcceptEntry[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part) => {
      const [rawType, ...params] = part.trim().split(';');
      const type = (rawType ?? '').trim().toLowerCase();
      let q = 1;
      for (const param of params) {
        const [k, v] = param.trim().split('=');
        if (k === 'q' && v !== undefined) {
          const parsed = Number.parseFloat(v);
          if (!Number.isNaN(parsed)) q = parsed;
        }
      }
      return { type, q };
    })
    .filter((entry) => entry.type.length > 0 && entry.q > 0);
}

function qualityFor(entries: AcceptEntry[], mime: string): number {
  let best = 0;
  for (const entry of entries) {
    if (entry.type === mime) {
      best = Math.max(best, entry.q);
    }
  }
  return best;
}

export function prefersMarkdown(request: Request): boolean {
  const url = new URL(request.url);
  const formatParam = url.searchParams.get('format')?.toLowerCase();
  if (formatParam === 'md' || formatParam === 'markdown') return true;
  if (formatParam === 'html') return false;

  const acceptEntries = parseAcceptHeader(request.headers.get('accept'));
  const mdQ = Math.max(
    qualityFor(acceptEntries, 'text/markdown'),
    qualityFor(acceptEntries, 'text/x-markdown')
  );
  const htmlQ = Math.max(
    qualityFor(acceptEntries, 'text/html'),
    qualityFor(acceptEntries, 'application/xhtml+xml')
  );

  // Explicit Markdown preference wins over HTML.
  if (mdQ > 0 && mdQ >= htmlQ) return true;
  // Explicit HTML preference serves the visual page.
  if (htmlQ > 0) return false;

  // Wildcard or absent Accept: serve Markdown to CLI / agent user-agents.
  const ua = request.headers.get('user-agent') ?? '';
  if (CLI_USER_AGENT_RE.test(ua)) return true;

  // Explicit text/plain without HTML also receives Markdown.
  if (qualityFor(acceptEntries, 'text/plain') > 0) return true;

  return false;
}

function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  if (ifNoneMatch.trim() === '*') return true;
  const normalize = (tag: string): string => tag.trim().replace(/^W\//i, '');
  const target = normalize(etag);
  return ifNoneMatch.split(',').some((candidate) => normalize(candidate) === target);
}

function serveArtifact(
  request: Request,
  artifact: StaticArtifact,
  options?: { includeSpecSha?: boolean; vary?: string }
): Response {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: {
        Allow: 'GET, HEAD',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  const headers = new Headers({
    'Content-Type': artifact.contentType,
    ETag: artifact.etag,
    'Cache-Control': artifact.cacheControl,
    'X-T2-Design-Version': SPEC_VERSION,
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  });

  if (options?.includeSpecSha) {
    headers.set('X-T2-Design-SHA256', SPEC_SHA256);
  }
  if (options?.vary) {
    headers.set('Vary', options.vary);
  }

  if (etagMatches(request.headers.get('if-none-match'), artifact.etag)) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(method === 'HEAD' ? null : artifact.content, {
    status: 200,
    headers,
  });
}

export interface AssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

async function routeRequest(
  request: Request,
  url: URL,
  assets: AssetsFetcher
): Promise<Response> {
  const path = url.pathname;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Accept, If-None-Match',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  if (path === '/design.md') {
    return serveArtifact(request, ARTIFACTS.designMd, { includeSpecSha: true });
  }

  if (path === '/v1/design.md') {
    return serveArtifact(request, ARTIFACTS.v1DesignMd, { includeSpecSha: true });
  }

  if (path === '/skill.md' || path === '/SKILL.md') {
    return serveArtifact(request, ARTIFACTS.skillMd);
  }

  if (path === '/llms.txt') {
    return serveArtifact(request, ARTIFACTS.llmsTxt);
  }

  if (path === '/.well-known/skills/index.json') {
    return serveArtifact(request, ARTIFACTS.wellKnownSkillsIndex);
  }

  if (path === '/.well-known/agent-skills/index.json') {
    return serveArtifact(request, ARTIFACTS.wellKnownAgentSkillsIndex);
  }

  if (path === '/.well-known/skills/t2design/SKILL.md') {
    return serveArtifact(request, ARTIFACTS.wellKnownSkillMd);
  }

  if (path === '/.well-known/skills/t2design/references/design.md') {
    return serveArtifact(request, ARTIFACTS.wellKnownDesignMd, { includeSpecSha: true });
  }

  if (path === '/.well-known/skills/t2design/scripts/audit.mjs') {
    return serveArtifact(request, ARTIFACTS.wellKnownAuditMjs);
  }

  if (path === '/.well-known/agent-skills/t2design.zip') {
    const method = request.method.toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: {
          Allow: 'GET, HEAD',
          'Content-Type': 'text/plain; charset=utf-8',
        },
      });
    }
    const assetResponse = await assets.fetch(request);
    const headers = new Headers(assetResponse.headers);
    if (assetResponse.status === 200) {
      headers.set('Content-Type', 'application/zip');
    }
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    headers.set('X-T2-Design-Version', SPEC_VERSION);
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(
      assetResponse.status === 304 || method === 'HEAD' ? null : assetResponse.body,
      {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      }
    );
  }

  if (path === '/' || path === '/index.html') {
    if (prefersMarkdown(request)) {
      return serveArtifact(request, ARTIFACTS.agentHomeMd, {
        vary: 'Accept, User-Agent',
      });
    }

    const assetResponse = await assets.fetch(request);
    const headers = new Headers(assetResponse.headers);
    headers.set('Vary', 'Accept, User-Agent');
    headers.set('X-T2-Design-Version', SPEC_VERSION);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.append(
      'Link',
      '</design.md>; rel="describedby"; type="text/markdown", </llms.txt>; rel="alternate"; type="text/plain", </.well-known/skills/index.json>; rel="alternate"; type="application/json"'
    );
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  }

  return assets.fetch(request);
}

export async function handleRequest(request: Request, assets: AssetsFetcher): Promise<Response> {
  let https = false;
  try {
    const url = new URL(request.url);
    https = isHttpsRequest(url, request);

    if (
      url.hostname === 'www.t2.design' ||
      (url.hostname === CANONICAL_HOST && isPlaintextHttp(url, request))
    ) {
      const headers = new Headers({
        Location: `https://${CANONICAL_HOST}${url.pathname}${url.search}`,
      });
      if (https) {
        headers.set('Strict-Transport-Security', HSTS_HEADER_VALUE);
      }
      return new Response(null, { status: 301, headers });
    }

    const response = await routeRequest(request, url, assets);
    return withHsts(response, https);
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'worker_error',
        path: new URL(request.url).pathname,
        message: err instanceof Error ? err.message : String(err),
      })
    );
    return withHsts(
      new Response('Internal Server Error', {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      }),
      https
    );
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env.ASSETS);
  },
} satisfies ExportedHandler<Env>;
