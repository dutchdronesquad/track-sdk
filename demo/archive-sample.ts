import {
  createViewerArchiveWithCurrentAssets,
  getViewerSnapshotId,
  validateViewerDesignSnapshot,
} from "@trackdraw/schema";
import { createCatalogShapeDraft } from "../packages/viewer/src/lib/track/elements/catalog";
import { sampleSnapshot } from "./examples";
import apexCircuit from "./race-event/apex-circuit.snapshot.json";

// Original 64 × 32 blue and white stripes stand in for remote catalog artwork.
const stripes =
  "UklGRoIAAABXRUJQVlA4THYAAAAvP8AHAB8gEEFqooH211iDQICimOf/HkICQvf/nS/mP/4zFE5wFMm2q8zPAZCBBKQMOUlAAia+n28CR+ftWUb0X23aBoy9p7yhHZwVvqYHuGvDWrCHt9ZwTH7w0R2ckiUyJjibNqwZGWRGEalmRhGpFhnLv35c";
export async function apexCircuitArchive() {
  const { design } = validateViewerDesignSnapshot(apexCircuit);
  design.shapes.push({
    ...createCatalogShapeDraft("multigp-hurdle", {
      x: 10,
      y: 10,
      includeCatalogMetadata: true,
    }),
    id: "sample-hurdle",
  });
  const snapshot = sampleSnapshot(design);
  snapshot.snapshotId = getViewerSnapshotId(snapshot);
  return createViewerArchiveWithCurrentAssets(snapshot, async () =>
    Uint8Array.from(atob(stripes), (c) => c.charCodeAt(0))
  );
}
