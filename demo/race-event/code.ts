// Excerpts from the fictional host application, never executed by the portal.
export const laravel = {
  "EventTrackController.php": `Gate::authorize('update', $event);
$round = $event->rounds()->where('slug', $slug)->firstOrFail();
$id = $request->validated('project_id');
abort_unless($event->allowedProjects()->where('external_id', $id)->exists(), 403);

try {
    $project = $trackDraw->project($id);
    $snapshot = $trackDraw->snapshot($id);
    // Reject a concurrent edit before pointing visitors to a new file.
    abort_if($trackDraw->project($id)['revision'] !== $project['revision'], 409);
    $path = "event-tracks/{$event->slug}/{$round->slug}/{$snapshot['snapshotId']}.json";
    $json = json_encode($snapshot, JSON_THROW_ON_ERROR);
    throw_unless(Storage::disk('private')->put($path, $json), RuntimeException::class);
} catch (Throwable $e) {
    report($e);
    return back()->withErrors(['track' => 'Could not refresh. Try again.']);
}

// One database update, only after the new file is complete.
$round->update([
    'path' => $path, 'title' => $project['title'],
    'revision' => $project['revision'], 'scene' => $request->validated('scene'),
]);`,
  "TrackDraw.php": `// Use a server-side key scoped to this organiser.
private function get(string $path): array
{
    return Http::baseUrl('https://trackdraw.app/api/v1/')
        ->withToken(config('services.trackdraw.key'))
        ->acceptJson()->withoutRedirecting()->timeout(10)
        ->get($path)->throw()->json('data');
}

public function projects(): array
{
    return $this->get('projects?limit=25');
}

public function project(string $id): array
{
    return $this->get('projects/'.rawurlencode($id));
}

public function snapshot(string $id): array
{
    $data = $this->get('projects/'.rawurlencode($id).'/viewer-snapshot');
    abort_unless(data_get($data, 'source.id') === $id, 502);
    // Host adapter validates and converts snake_case to the public schema.
    return $this->snapshots->fromApi($data);
}`,
  "EventController.php": `// routes/web.php
Route::get('/events/{event:slug}/tracks/{slug}', [EventController::class, 'track'])
    ->name('events.track');

// EventController
public function track(Event $event, string $slug)
{
    Gate::authorize('view', $event);
    $round = $event->rounds()->where('slug', $slug)
        ->whereNotNull('path')->firstOrFail();
    return Storage::disk('private')->response($round->path, null, [
        'Content-Type' => 'application/json',
        'Cache-Control' => 'private, no-store',
    ]);
}

public function show(Event $event)
{
    Gate::authorize('view', $event);
    return Inertia::render('Event', [
        'event' => $event->only('name'),
        'tracks' => $event->rounds()->whereNotNull('path')->get()
            ->map(fn ($round) => [
                'round' => $round->slug, 'title' => $round->title,
                'revision' => $round->revision,
                'url' => route('events.track', [$event->slug, $round->slug], false),
                'options' => ['initialView' => '3d', 'scene3D' => $round->scene],
            ]),
    ]);
}`,
  "EventPolicy.php": `public function view(?User $user, Event $event): bool
{
    return $event->is_public || ($user && $this->update($user, $event));
}

public function update(User $user, Event $event): bool
{
    return $event->organisers()->whereKey($user->getKey())->exists();
}`,
};
export const reactExample = `import { useEffect, useRef, useState } from "react";
import { mountTrack } from "@trackdraw/viewer";
import "@trackdraw/viewer/static/trackdraw-viewer.css";

export default function Event({ event, tracks }) {
  const [round, select] = useState();
  const track = tracks.find(t => t.round === round) ?? tracks[0];
  return <main>
    <h1>{event.name}</h1>
    {tracks.length > 1 && tracks.map(t =>
      <button key={t.round} aria-pressed={t === track}
        onClick={() => select(t.round)}>{t.round}</button>)}
    {track ? <Track key={track.round} track={track} /> : "Track coming soon"}
  </main>;
}

function Track({ track }) {
  const host = useRef(null);
  const viewer = useRef(null);
  const [state, setState] = useState();
  const [error, setError] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    setError(false);
    setState(undefined);
    mountTrack(host.current, {
      source: track.url, ...track.options, signal: abort.signal,
      showViewControls: false, flyThrough: { showControls: false }
    }).then(v => {
      if (abort.signal.aborted) return v.destroy();
      viewer.current = v;
      setState(v.getState());
      v.on("statechange", setState);
    }).catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => {
      abort.abort();
      viewer.current?.destroy();
      viewer.current = null;
    };
  }, [track]);
  const flying = state?.cameraMode === "flight";
  return <section>
    <h2>{track.title} · Revision {track.revision}</h2>
    {!state && <p role="status">{error ? "Track unavailable" : "Loading…"}</p>}
    <div ref={host} style={{ height: 420 }} />
    {["2d", "3d"].map(view => <button key={view}
      disabled={!state || flying || (view === "3d" && !state.available3D)}
      aria-pressed={state?.view === view}
      onClick={() => viewer.current.update({ view })}>{view}</button>)}
    <button disabled={!flying && (!state?.cameraReady || !state.flightAvailable || state.view !== "3d")}
      onClick={() => flying ? viewer.current.flight.stop() : viewer.current.flight.play()}>
      {flying ? "Stop" : "Fly"}
    </button>
  </section>;
}`;

// Short excerpt for the request walkthrough. Copy provides the full controller.
export const controllerExcerpt = `try {
    $project = $trackdraw->project($data['project_id']);
    $snapshot = $trackdraw->snapshot($data['project_id']);
} catch (ConnectionException|RequestException $e) {
    report($e);

    // Visitors keep the last published track.
    return back()->withErrors([
        'track' => 'TrackDraw did not respond.',
    ]);
}

// Replace the old copy only when the new one is complete
Storage::disk('private')->put($path, json_encode($snapshot));`;
