import {
  validateViewerDesignSnapshot,
  ViewerSnapshotValidationError,
  MAX_VIEWER_SNAPSHOT_BYTES,
  readViewerArchive,
  MAX_VIEWER_ARCHIVE_BYTES,
  type ViewerDesignSnapshot,
} from "@trackdraw/schema";
import { assertViewerSnapshotSupported } from "@trackdraw/viewer/snapshot/archive";

export type Result = { field: string; message: string; valid?: boolean };
function compatibility(snapshot: ViewerDesignSnapshot): Result {
  try {
    assertViewerSnapshotSupported(snapshot);
  } catch {
    return {
      field: "requiredViewer",
      message:
        "This track needs a newer viewer or a feature this viewer does not support.",
    };
  }
  return {
    valid: true,
    field: "Compatible snapshot",
    message:
      snapshot.design.title + " · " + snapshot.design.shapes.length + " shapes",
  };
}
function problem(error: unknown): Result {
  if (error instanceof ViewerSnapshotValidationError) {
    const cause = error.cause_;
    if (cause.type === "too_large")
      return {
        field: "snapshot.json",
        message: "The track exceeds the JSON size limit.",
      };
    const issue = cause.issues[0];
    const field = issue.path.join(".") || "snapshot";
    let message = "Check this value against a fresh Viewer Snapshot export.";
    if (field === "schema" || field === "requiredViewer.schema")
      message =
        "Expected trackdraw.viewer-snapshot.v1. Export a Viewer Snapshot from Studio.";
    else if (field === "design.version")
      message = "This viewer reads design version 2.";
    else if (issue.code === "invalid_type")
      message = "Provide a value of type " + issue.expected + ".";
    else if (issue.code === "too_small")
      message =
        issue.origin === "number"
          ? (issue.inclusive ? "Use at least " : "Use a number greater than ") +
            issue.minimum +
            "."
          : "This value is too short.";
    else if (issue.code === "too_big")
      message = "This value exceeds the limit of " + issue.maximum + ".";
    else if (issue.code === "invalid_value")
      message = "Expected " + issue.values.join(" or ") + ".";
    else if (field.endsWith(".kind"))
      message = "Choose an obstacle type supported by this schema.";
    else if (field === "design.shapes")
      message = "Give every shape a unique ID.";
    else if (field.endsWith("minRendererVersion"))
      message = "Use a version with three numbers, such as 1.3.0.";
    return { field, message };
  }
  return {
    field: "snapshot.json",
    message: "Could not read JSON. Check quotes, commas and brackets.",
  };
}
export function checkJson(text: string) {
  try {
    return compatibility(validateViewerDesignSnapshot(JSON.parse(text)));
  } catch (error) {
    return problem(error);
  }
}
export async function checkFile(
  file: File
): Promise<{ text: string; result: Result }> {
  const zip = file.name.toLowerCase().endsWith(".zip");
  const limit = zip ? MAX_VIEWER_ARCHIVE_BYTES : MAX_VIEWER_SNAPSHOT_BYTES;
  if (file.size > limit)
    return {
      text: "",
      result: {
        field: "File size",
        message: "Choose a file up to " + limit / 1000000 + " MB.",
      },
    };
  try {
    if (!zip) {
      const text = await file.text();
      return { text, result: checkJson(text) };
    }
    const { snapshot } = readViewerArchive(
      new Uint8Array(await file.arrayBuffer())
    );
    return {
      text: JSON.stringify(snapshot, null, 2),
      result: compatibility(snapshot),
    };
  } catch (error) {
    if (
      error instanceof ViewerSnapshotValidationError ||
      error instanceof SyntaxError
    )
      return { text: "", result: problem(error) };
    return {
      text: "",
      result: {
        field: zip ? "Archive" : "File",
        message: zip
          ? "Check snapshot.json and all listed textures. Re-export the complete ZIP without changing its files."
          : "Could not read this file. Select it again.",
      },
    };
  }
}
