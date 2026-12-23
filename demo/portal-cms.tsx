import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  layouts,
  startingOptions,
  cmsRecord,
  eventSnapshot,
  narrowCamera,
  wideCamera,
} from "./portal-model";
import { Code, Screen, useViewer } from "./portal-viewer";
import { LayoutPicker, Settings } from "./portal-settings";
export function Cms() {
  const [layout, choose] = useState(layouts[0]);
  const [options, set] = useState(() => ({
    ...startingOptions,
    camera3D: window.innerWidth <= 800 ? narrowCamera : wideCamera,
  }));
  const [pin, freeze] = useState(true);
  const [saved, save] = useState<ReturnType<typeof cmsRecord>>();
  const [event, visit] = useState(false);
  const [changed, revise] = useState(false);
  const draft = useMemo(
    () => cmsRecord(layout, options, pin),
    [layout, options, pin]
  );
  const active = event && saved ? saved : draft;
  const linked = active.record.source.type === "project";
  const settings = useMemo(
    () => ({
      ...active.record.options,
      source: eventSnapshot(active, event && changed),
    }),
    [event, changed, active]
  );
  const viewer = useViewer(settings, false, Number(event));
  return (
    <main className="portal-width lab-main">
      <header>
        <div>
          <h1>CMS demo</h1>
          <a href="/integrations/race-event">Race event website</a>
        </div>
        <div className="lab-tabs">
          <button aria-pressed={!event} onClick={() => visit(false)}>
            Manage event
          </button>
          <button
            disabled={!saved}
            aria-pressed={event}
            onClick={() => visit(true)}
          >
            Event page
          </button>
        </div>
      </header>
      <p>
        Sample projects only. This browser simulates a CMS and keeps your
        changes until you reload.
      </p>
      <div className="lab-layout cms-layout">
        <aside className="lab-form">
          {!event ? (
            <>
              <LayoutPicker layout={layout} choose={choose} />
              <label>
                Source
                <select
                  aria-label="Source"
                  value={pin ? "pin" : "link"}
                  onChange={(e) => freeze(e.target.value === "pin")}
                >
                  <option value="pin">Pinned snapshot</option>
                  <option value="link">Live project</option>
                </select>
              </label>
              <p>
                {pin
                  ? "Keep the layout you approve, even after edits."
                  : "Edits to the saved project can become visible before publication."}
              </p>
              <button
                className="lab-button hot"
                onClick={() => {
                  save(draft);
                  visit(true);
                  revise(false);
                }}
              >
                Save &amp; view event <ArrowRight size={16} />
              </button>
              <Settings
                options={options}
                change={(patch) => set({ ...options, ...patch })}
              />
            </>
          ) : (
            <>
              <h3>Simulate a project edit</h3>
              <button
                className="lab-button"
                aria-pressed={changed}
                onClick={() => revise(!changed)}
              >
                {changed ? "Restore original layout" : "Change source layout"}
              </button>
              <p role="status">
                {changed
                  ? linked
                    ? "The event follows the revised project."
                    : "The project changed. The pinned event still shows the approved layout."
                  : "Try editing the source after saving the event."}
              </p>
              <a href="/docs#backend">How the backend works →</a>
            </>
          )}
        </aside>
        <div className="lab-output">
          <div className={event ? "event-banner" : undefined}>
            <div className="lab-caption">
              {event ? "NORTH FPV / ALKMAAR OPEN" : "EDITOR PREVIEW"}
            </div>
            <h2>
              {settings.source.design.title} ·{" "}
              {settings.source.design.shapes.length} items
            </h2>
            {event && (
              <span>
                Pilot briefing &nbsp; / &nbsp;{" "}
                {linked ? "Live layout" : "Approved layout"}
              </span>
            )}
          </div>
          <Screen
            host={viewer.host}
            error={viewer.error}
            state={viewer.state}
          />
          <h2>{event ? "Saved event" : "Draft configuration"}</h2>
          <Code value={JSON.stringify(active.record, null, 2)} />
          <h2>Server integration</h2>
          <Code
            value={
              linked
                ? "const options = await resolvePresentation(record, {\n  project: client.projects.viewerSnapshot,\n});"
                : "const options = await resolvePresentation(record, {\n  snapshot: id => eventStorage.loadSnapshot(id),\n});"
            }
          />
        </div>
      </div>
    </main>
  );
}
