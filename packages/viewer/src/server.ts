import { z } from "zod";
import {
  parsePresentation,
  projectIdSchema,
  type PresentationOptions,
} from "@trackdraw/schema/presentation";
import { viewerSnapshotFromApi } from "@trackdraw/schema/snapshot/api";
import { getViewerSnapshotId } from "@trackdraw/schema/snapshot/identity";
import {
  MAX_VIEWER_SNAPSHOT_BYTES,
  validateViewerDesignSnapshot,
} from "@trackdraw/schema/snapshot/schema";
import type { ViewerDesignSnapshot } from "@trackdraw/schema/snapshot/types";
import { assertViewerSnapshotSupported } from "./snapshot/archive.js";

const projectsUrl = "https://trackdraw.app/api/v1/projects";
const project = z.object({
  type: z.literal("project"),
  id: projectIdSchema,
  title: z.string(),
  field: z.object({
    width: z.number().nonnegative(),
    height: z.number().nonnegative(),
    unit: z.literal("m"),
  }),
  shape_count: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string(),
});
const details = project.extend({ revision: z.number().int().positive() });
const pagination = z.object({
  limit: z.number().int().min(1).max(100),
  has_more: z.boolean(),
  next_cursor: z.string().min(1).nullable(),
});
const envelope = z.object({ meta: z.object({ api_version: z.literal("v1") }) });
const page = envelope.extend({ data: z.array(project).max(100), pagination });
const metadata = envelope.extend({ data: details });
const snapshot = envelope.extend({
  data: z.looseObject({
    type: z.literal("viewer_snapshot"),
    source: z.object({ type: z.literal("project"), id: projectIdSchema }),
  }),
});

function summary(value: z.infer<typeof project>) {
  const { id, title, field, shape_count, created_at, updated_at } = value;
  return {
    id,
    title,
    field,
    shapeCount: shape_count,
    createdAt: created_at,
    updatedAt: updated_at,
  };
}
export type ProjectSummary = ReturnType<typeof summary>;
export interface ProjectPage {
  projects: ProjectSummary[];
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}
export interface ClientOptions {
  /** Server-side bearer credential. Never send this to the browser or store it in a presentation. */
  apiKey: string;
  /** Must match the team bound to the bearer key. Omit for personal keys. */
  teamId?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}
type RequestOptions = { signal?: AbortSignal };
export class TrackDrawApiError extends Error {
  constructor(
    readonly code:
      "http" | "invalid_response" | "too_large" | "timeout" | "network",
    readonly status?: number,
    readonly retryAfterSeconds?: number
  ) {
    super("TrackDraw API request failed (" + (status ?? code) + ").");
    this.name = "TrackDrawApiError";
  }
}

// Include room for the REST envelope and snake_case keys. The validated
// snapshot itself remains subject to the canonical byte limit.
const maxBytes = MAX_VIEWER_SNAPSHOT_BYTES * 2;
async function readJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new TrackDrawApiError("invalid_response");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "",
    size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new TrackDrawApiError("too_large");
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    void reader.cancel().catch(() => {});
    if (error instanceof TrackDrawApiError) throw error;
    throw new TrackDrawApiError("invalid_response");
  } finally {
    reader.releaseLock();
  }
}

function projectPath(id: string) {
  if (!projectIdSchema.safeParse(id).success)
    throw new RangeError("Invalid project ID.");
  return "/" + id;
}

export function createTrackDrawClient({
  apiKey,
  teamId,
  fetch: request = globalThis.fetch,
  timeoutMs = 10000,
}: ClientOptions) {
  if (typeof window !== "undefined")
    throw new Error("Create the TrackDraw client on the server.");
  if (typeof apiKey !== "string" || !/^\S+$/.test(apiKey))
    throw new Error("A TrackDraw API key is required.");
  if (
    teamId !== undefined &&
    (typeof teamId !== "string" || !teamId.trim() || teamId.length > 128)
  )
    throw new RangeError("Invalid team ID.");
  if (
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 2147483647
  )
    throw new RangeError("Invalid timeout.");
  async function get<T>(
    path: string,
    signal: AbortSignal | undefined,
    parse: (value: unknown) => T
  ): Promise<T> {
    signal?.throwIfAborted();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, timeoutMs);
    try {
      const url = new URL(projectsUrl + path);
      if (teamId !== undefined) url.searchParams.set("team_id", teamId);
      const response = await request(url.href, {
        method: "GET",
        redirect: "error",
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal,
        headers: {
          Authorization: "Bearer " + apiKey,
          Accept: "application/json",
        },
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => {});
        const retry = response.headers.get("retry-after");
        throw new TrackDrawApiError(
          "http",
          response.status,
          retry && /^\d+$/.test(retry) ? Number(retry) : undefined
        );
      }
      const value = await readJson(response);
      controller.signal.throwIfAborted();
      try {
        return parse(value);
      } catch {
        throw new TrackDrawApiError("invalid_response");
      }
    } catch (error) {
      signal?.throwIfAborted();
      if (controller.signal.aborted) throw new TrackDrawApiError("timeout");
      if (error instanceof TrackDrawApiError) throw error;
      throw new TrackDrawApiError("network");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }
  return {
    projects: {
      async list({
        limit = 50,
        cursor,
        signal,
      }: RequestOptions & {
        limit?: number;
        cursor?: string;
      } = {}): Promise<ProjectPage> {
        if (!Number.isInteger(limit) || limit < 1 || limit > 100)
          throw new RangeError("Limit must be between 1 and 100.");
        const params = new URLSearchParams({ limit: String(limit) });
        if (cursor !== undefined) {
          if (!/^[A-Za-z0-9_-]{1,1024}$/.test(cursor))
            throw new RangeError("Invalid cursor.");
          params.set("cursor", cursor);
        }
        return get("?" + params, signal, (value) => {
          const { data, pagination: p } = page.parse(value);
          if (p.has_more !== (p.next_cursor !== null)) throw new Error();
          return {
            projects: data.map(summary),
            limit: p.limit,
            nextCursor: p.next_cursor,
            hasMore: p.has_more,
          };
        });
      },
      async get(id: string, { signal }: RequestOptions = {}) {
        return get(projectPath(id), signal, (value) => {
          const { data } = metadata.parse(value);
          if (data.id !== id) throw new Error();
          return { ...summary(data), revision: data.revision };
        });
      },
      async viewerSnapshot(
        id: string,
        { signal }: RequestOptions = {}
      ): Promise<ViewerDesignSnapshot> {
        return get(projectPath(id) + "/viewer-snapshot", signal, (value) => {
          const { data } = snapshot.parse(value);
          if (data.source.id !== id) throw new Error();
          return viewerSnapshotFromApi(data);
        });
      },
    },
  };
}
export type TrackDrawClient = ReturnType<typeof createTrackDrawClient>;

export interface PresentationLoaders {
  project?: (id: string) => Promise<unknown>;
  snapshot?: (id: string) => Promise<unknown>;
}

/** Resolve only CMS records already authorized by the host. Never expose the source reference. */
export async function resolvePresentation(
  input: unknown,
  loaders: PresentationLoaders
): Promise<PresentationOptions & { source: ViewerDesignSnapshot }> {
  const { source, options } = parsePresentation(input);
  let data: unknown;
  if (source.type === "project") {
    if (!loaders.project) throw new Error("A project loader is required.");
    data = await loaders.project(source.projectId);
  } else {
    if (!loaders.snapshot) throw new Error("A snapshot loader is required.");
    data = await loaders.snapshot(source.snapshotId);
  }
  const track = validateViewerDesignSnapshot(data);
  if (
    source.type === "snapshot" &&
    (track.snapshotId !== source.snapshotId ||
      getViewerSnapshotId(track) !== source.snapshotId)
  )
    throw new Error("Stored snapshot does not match the pinned content.");
  assertViewerSnapshotSupported(track);
  return { ...options, source: track };
}
