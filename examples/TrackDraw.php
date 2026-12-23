<?php
namespace App\Services;

use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\ConnectionException;
use RuntimeException;

final class TrackDraw
{
    public function __construct(private Factory $http) {}

    private function get(string $path, array $query = []): array
    {
        $key = config('services.trackdraw.key');
        if (!$key) throw new RuntimeException('Missing TrackDraw key');
        if ($team = config('services.trackdraw.team_id')) {
            $query['team_id'] = $team;
        }

        try {
            $response = $this->http->withToken($key)->acceptJson()
                ->withoutRedirecting()->timeout(10)
                ->get("https://trackdraw.app/api/v1/projects$path", $query);
        } catch (ConnectionException) {
            throw new RuntimeException('TrackDraw unavailable');
        }
        if (!$response->successful()) {
            $delay = $response->header('Retry-After');
            $retry = ctype_digit($delay) ? " Retry after $delay seconds." : '';
            throw new RuntimeException('TrackDraw request failed.' . $retry, $response->status());
        }
        $body = $response->json();
        if (($body['meta']['api_version'] ?? null) !== 'v1' || !is_array($body['data'] ?? null)) {
            throw new RuntimeException('Invalid TrackDraw response');
        }
        return $body;
    }

    public function projects(?string $cursor = null): array
    {
        return $this->get('', array_filter(['limit' => 25, 'cursor' => $cursor], fn($v) => $v !== null));
    }

    public function candidate(string $id, int $approvedRevision): array
    {
        if (!preg_match('/^[a-zA-Z0-9_-]+$/D', $id)) throw new RuntimeException('Invalid ID');
        $check = function () use ($id, $approvedRevision) {
            $project = $this->get("/$id")['data'];
            if (($project['id'] ?? null) !== $id || ($project['revision'] ?? null) !== $approvedRevision) {
                throw new RuntimeException('Review the new revision');
            }
        };
        $check();
        $data = $this->get("/$id/viewer-snapshot")['data'];
        $check();
        if (($data['type'] ?? null) !== 'viewer_snapshot' ||
            ($data['source']['type'] ?? null) !== 'project' ||
            ($data['source']['id'] ?? null) !== $id) {
            throw new RuntimeException('Unexpected snapshot');
        }
        return $data; // Private input for validation, never a public response.
    }
}
