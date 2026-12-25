type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const worker = {
  fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const legacyDomain = url.hostname === "viewer.trackdraw.app";
    const legacyExamples = ["/develop", "/develop/", "/develop.html"].includes(
      url.pathname
    );

    if (!legacyDomain && !legacyExamples) return env.ASSETS.fetch(request);

    if (legacyDomain) {
      url.protocol = "https:";
      url.hostname = "developers.trackdraw.app";
      url.port = "";
    }
    if (legacyExamples) url.pathname = "/examples";
    return Response.redirect(url.href, 308);
  },
};

export default worker;
