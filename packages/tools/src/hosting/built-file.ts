type Assets = { fetch: (request: Request) => Promise<Response> };

/** Files under this path carry a mark of what is in them in their names, and never change. */
export const BUILT_FILES = "/assets/";

/**
 * Answers with a built file. One that is not there must not be kept: while a release spreads, some places do not have
 * its files yet, and what stands in for them would otherwise be remembered for a year.
 */
export async function builtFile(request: Request, assets: Assets): Promise<Response> {
  const found = await assets.fetch(request);
  // A path without a file is answered with a page.
  const isPage = found.headers.get("Content-Type")?.startsWith("text/html") ?? false;
  if (!isPage) {
    return found;
  }
  return new Response("Not found.", { status: 404, headers: { "Cache-Control": "no-store" } });
}
