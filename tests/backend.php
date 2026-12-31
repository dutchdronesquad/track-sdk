<?php
require __DIR__.'/../node_modules/.laravel-test/vendor/autoload.php';
require __DIR__.'/../examples/TrackDraw.php';

use Illuminate\Http\Client\Factory;
use App\Services\TrackDraw;

function config($key) {
    return ['services.trackdraw.key' => 'fixture', 'services.trackdraw.team_id' => 'club'][$key];
}

$http = new Factory();
$http->preventStrayRequests();
$meta = ['meta' => ['api_version' => 'v1']];
$project = $meta + ['data' => ['id' => 'apex-circuit', 'revision' => 8]];
$snapshot = $meta + ['data' => ['type' => 'viewer_snapshot', 'source' => ['type' => 'project', 'id' => 'apex-circuit']]];
$http->fakeSequence()
    ->push($meta + ['data' => []])
    ->push($project)->push($snapshot)->push($project)
    ->push($project)->push($snapshot)->push($meta + ['data' => ['id' => 'apex-circuit', 'revision' => 9]])
    ->push('private', 429, ['Retry-After' => '30']);

$tracks = new TrackDraw($http);
$tracks->projects('next +');
if ($http->recorded(fn($request) => $request->hasHeader('Authorization', 'Bearer fixture')
    && $request['team_id'] === 'club' && $request['cursor'] === 'next +')->isEmpty()) throw new Exception('Wrong request');
if ($tracks->candidate('apex-circuit', 8) !== $snapshot['data']) throw new Exception('Wrong snapshot');
foreach (['Review the new revision', 'TrackDraw request failed. Retry after 30 seconds.'] as $message) {
    try {
        $tracks->candidate('apex-circuit', 8);
        throw new Exception('Should have rejected candidate');
    } catch (RuntimeException $error) {
        if ($error->getMessage() !== $message) throw $error;
    }
}
