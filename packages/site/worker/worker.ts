import { BUILT_FILES, builtFile } from "@rookmarch/tools/hosting/built-file";

type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } };

const HOST = "rookmarch.party";
const WWW = `www.${HOST}`;
/** A page that is away for a while. Browsers must not remember where it leads for ever. */
const AWAY = 302;
const MOVED = 301;
const MARKDOWN = "text/markdown";
const STRICT_TRANSPORT = { "Strict-Transport-Security": "max-age=31536000" } as const;

/**
 * Leaves one address for every page, where search engines would otherwise find several: with and without
 * `www`, and with and without the slash at the end. All else is up to the built files.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const isAlias = url.hostname === WWW;
    if (!isAlias && url.pathname.endsWith("/") && wantsMarkdown(request)) {
      return inMarkdown(request, url, env);
    }
    if (!isAlias && url.pathname.startsWith(BUILT_FILES)) {
      return builtFile(request, env.ASSETS);
    }
    const found = await env.ASSETS.fetch(request);
    const target = new URL(found.headers.get("Location") ?? url.href, url);
    const isElsewhere = target.hostname !== url.hostname;
    if (isElsewhere || (target.href === url.href && !isAlias)) {
      return found;
    }
    if (isAlias) {
      target.hostname = HOST;
    }
    const status = found.status === AWAY ? AWAY : MOVED;
    return new Response(null, { status, headers: { Location: target.href, ...STRICT_TRANSPORT } });
  },
};

/** Browsers never ask for it, but programs that read for somebody do. */
function wantsMarkdown(request: Request): boolean {
  return request.headers.get("Accept")?.includes(MARKDOWN) ?? false;
}

async function inMarkdown(request: Request, url: URL, env: Env): Promise<Response> {
  const text = await env.ASSETS.fetch(new Request(new URL("index.md", url), request));
  const answer = text.ok ? text : await env.ASSETS.fetch(request);
  const headers = new Headers(answer.headers);
  headers.append("Vary", "Accept");
  return new Response(answer.body, { status: answer.status, headers });
}
