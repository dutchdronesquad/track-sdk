import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { answers, curl, paths } from "../../demo/backend-fixtures.ts";
import { candidate, listProjects } from "../../examples/backend.ts";
import { readEvent } from "../../examples/cms.mjs";

test("the server examples reject a concurrent edit and keep the published copy readable", async (t) => {
  process.env.TRACKDRAW_API_KEY = "fixture";
  process.env.TRACKDRAW_TEAM_ID = "club";
  const [, page, project, snapshot] = answers;
  const changed = structuredClone(project);
  changed.data.revision++;
  const responses = [
    page,
    project,
    snapshot,
    project,
    project,
    snapshot,
    changed,
  ];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new Request(url, options);
    assert.equal(request.headers.get("authorization"), "Bearer fixture");
    assert.equal(new URL(request.url).searchParams.get("team_id"), "club");
    const next = responses.shift();
    if (next === page)
      assert.equal(new URL(request.url).searchParams.get("cursor"), "page_one");
    return next
      ? Response.json(next)
      : new Response("private", {
          status: 429,
          headers: { "Retry-After": "30" },
        });
  });
  assert.equal((await listProjects("page_one")).next, "page_two");
  const draft = {
    version: 1,
    source: { type: "project", projectId: "apex-circuit" },
    options: { scene3D: "alkmaar" },
  };
  const published = await candidate(draft, "apex-circuit", 8);
  await assert.rejects(
    candidate(draft, "apex-circuit", 8),
    /Review the new revision/
  );
  await assert.rejects(candidate(draft, "apex-circuit", 8), {
    status: 429,
    retryAfterSeconds: 30,
  });
  await assert.rejects(
    candidate({ ...draft, options: { scene3D: "unknown" } }, "apex-circuit", 8)
  );
  const options = await readEvent(published.record, {
    loadSnapshot: async () => published.snapshot,
  });
  assert.equal(options.source.design.title, "Apex Circuit");
  assert.ok(!JSON.stringify(options).includes('"projectId"'));
});

test("Bash passes the header via stdin and scopes only project requests", () => {
  for (const [index, path] of paths.entries()) {
    const args = execFileSync(
      "bash",
      [
        "-c",
        `curl() {
 read -r line
 [[ "$line" == "Authorization: Bearer fixture" ]] || exit 1
 printf '%s\\n' "$@"
}
${curl(index)}`,
      ],
      {
        env: {
          TRACKDRAW_API_KEY: "fixture",
          TRACKDRAW_TEAM_ID: "club",
          cursor: "a +",
        },
      }
    )
      .toString()
      .trim()
      .split("\n");
    assert.ok(!args.join("").includes("fixture"));
    assert.equal(args.at(-1), "https://trackdraw.app/api/v1" + path);
    assert.equal(args.includes("team_id=club"), index !== 0);
    assert.equal(args.includes("cursor=a +"), index === 1);
  }
});
