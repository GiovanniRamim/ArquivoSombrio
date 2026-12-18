# Implementation Blueprint: Application Services

## 1. Purpose

Guide AI agents and developers implementing the shared application services for
the static music-library toolkit:

1. Playback
2. Data and CSV catalog
3. Queue
4. Playlist
5. Integrations

These services power both the built-in library page and creator-customized
pages. The services own reusable behavior and state; pages own composition,
content presentation, and styling.

This is a target architecture, not a claim that the current code already
implements it. Before changing code, inspect the existing Angular services,
models, components, and tests. Preserve unrelated behavior and follow existing
repository conventions where they do not conflict with this blueprint.

## 2. Normative language

The words **MUST**, **MUST NOT**, **SHOULD**, and **MAY** describe requirements:

- **MUST / MUST NOT**: required behavior.
- **SHOULD / SHOULD NOT**: expected behavior unless a documented reason
  justifies a deviation.
- **MAY**: optional behavior.

## 3. Shared implementation rules

### 3.1 Signals

Every service MUST expose relevant application state through Angular Signals.

- Keep writable signals private.
- Expose read-only signals to components and other services.
- Use `computed()` for derived values rather than manually synchronizing
  duplicate state.
- Update arrays and objects immutably.
- Use explicit service methods for commands and state changes.
- Keep loading, readiness, cache, playback, and error state observable.
- Components MUST NOT maintain competing copies of service-owned state.

RxJS MAY be used internally for `HttpClient`, provider callbacks, or existing
library integration. Observable streams MUST NOT be the primary public state
contract when a Signal can express that state.

Conceptual pattern:

```ts
private readonly _items = signal<readonly Item[]>([]);
readonly items = this._items.asReadonly();
readonly count = computed(() => this.items().length);
```

Do not use effects as an implicit command bus. Playback commands, cache
operations, and user actions MUST be explicit method calls. Effects MAY be
used for necessary synchronization such as persistence, provided they do not
cause hidden playback or selection behavior.

### 3.2 Errors and status

- Expected failures MUST be represented as typed status/error information.
- Do not silently convert failures into empty successful data.
- Keep link verification failures distinct from confirmed unavailable links.
- Keep provider errors distinct from normal track completion.
- Services expose structured issues through Signals; the UI decides how to
  display them using the project's Portuguese localization conventions.
- Reuse common error/status types where possible instead of inventing
  per-component message shapes.

For detailed catalog/link errors, follow the
[Data Services blueprint](./services.md). For exact playback behavior and
unresolved player decisions, follow the
[Player Behavior blueprint](./player-behavior.md).

## 4. Service overview

| Service | Owns | Public Signal state (examples) |
|---|---|---|
| `PlaybackService` | Current song, playback status, provider session, active source/cursor, interrupted source | `status`, `currentSong`, `position`, `duration`, `activeSource`, `error` |
| `DataService` / catalog service | Static catalog fetch, CSV parsing/normalization, songs, tags, catalog issues | `catalogStatus`, `songs`, `tags`, `issues` |
| `QueueService` | Ordered queue collection and its persisted cache | `queue`, `cacheStatus`, `issues` |
| `PlaylistService` | Playlist collections, selected playlist, playlist cache | `playlists`, `selectedPlaylistId`, `cacheStatus`, `issues` |
| `IntegrationService` and provider adapters | Provider SDK lifecycle and media commands/events | `providers`, `activeProvider`, `providerStatus`, `providerError` |

Signal names are illustrative. Implementations MAY use repository-standard
names while keeping these ownership boundaries.

## 5. PlaybackService

### Responsibility

`PlaybackService` owns playback of the currently selected song and coordinates
the active provider. It MUST NOT parse CSV or own queue/playlist membership.

The service MUST be instantiated once during page startup and shared for that
page. It MUST expose current playback state through read-only Signals and
provide explicit commands to select/play, pause, stop, seek, set volume, move
next, and move previous.

### Playback statuses

Expose these normal statuses:

| Status | Meaning |
|---|---|
| `Empty` | No song is selected. |
| `Loading` | The selected song is loading in the provider. |
| `Playing` | The provider reports active playback. |
| `Pause` | Playback is paused at the current position. |
| `Stop` | A song remains selected, is stopped, and its position is `00:00`. |

Provider/loading errors are separate from these normal statuses. The service
MUST NOT treat a provider error as a successful end-of-track event.

### Playback and source rules

- A song MAY be played directly even when it is not in the queue or a playlist.
- Queue and playlist are separate ordered playback sources.
- Selecting a standalone song MUST NOT add it to either collection.
- When a standalone song is selected during queue/playlist playback, preserve
  the interrupted source item and position. After the standalone song ends,
  restore that item and resume it.
- If Next or Previous is pressed during that temporary standalone playback,
  return to the interrupted source and navigate to its next or previous item.
- When status is `Empty`, Next or Previous selects the queue's first item if
  the queue is non-empty. If the queue is empty, choose a random song from the
  loaded catalog. If the catalog is also empty, remain `Empty` and expose a
  no-songs-available outcome.
- Adding a song to the queue or a playlist is a membership operation, not a
  selection/play command.

Do not invent behavior for unresolved cases listed in the Player Behavior
blueprint, such as next/previous while a standalone song is playing without an
active queue or playlist.

## 6. DataService and catalog

### Responsibility

The Data/catalog service loads creator-owned static catalog data and returns
normalized records. The built-in page and playback services consume this
normalized state; they MUST NOT parse raw CSV independently.

### CSV rules

- Fetch a configured static CSV path.
- Use the CSV parser for CSV syntax, including quoted cells, escaped quotes,
  and embedded delimiters.
- Require a `links` column.
- Support an optional `tags` column.
- Preserve arbitrary other columns as creator-defined metadata; do not require
  standard title or artist columns.
- Split `links` and `tags` cells on `|`, trim whitespace, ignore empty
  entries, and preserve list order.
- Treat commas/semicolons as CSV column delimiters according to the importer;
  `|` remains the list delimiter inside `links` and `tags`.
- Derive unique filter tags from valid songs. Deduplicate tags
  case-insensitively while preserving first-seen display spelling.
- Publish normalized songs, derived tags, catalog loading state, and
  structured issues through Signals.

Fetch failures, malformed CSV, missing `links` headers, rows without usable
links, and invalid URLs MUST be reported explicitly. A malformed link MUST NOT
discard other usable links in the same row. Availability that cannot be
verified MUST NOT be mislabeled as confirmed broken.

### Suggested state

```text
catalogStatus: idle | loading | loaded | failed
songs: normalized song records
tags: unique tags from valid songs
issues: structured catalog/link issues
```

## 7. QueueService

### Responsibility

`QueueService` owns queue contents and ordering only. The queue is not a
playlist and is not the same as the current song.

It MUST expose its ordered items and cache state through Signals and provide
explicit operations to add, remove, reorder, clear, save, and restore items.
Queue membership changes MUST NOT silently replace the currently playing
song.

### Cache restoration

On page startup, the service MUST:

1. Expose a restoring/loading cache status.
2. Read the saved queue from the existing browser storage mechanism (or a
   shared storage abstraction).
3. Parse and validate the cached value before exposing it.
4. Restore valid entries in their saved order.
5. Expose cache errors or invalid-entry issues instead of silently reporting
   success.

Restoring queue contents MUST NOT itself play a song or restore an active
provider session. Automatic playback restoration is a separate product
decision.

Playback source cursor and interruption state belong to `PlaybackService`.
`QueueService` MAY expose lookup/navigation helpers but MUST NOT own the
Playback status.

## 8. PlaylistService

### Responsibility

`PlaylistService` owns playlist records, membership, names, and the selected
playlist. It MUST remain independent of queue membership and playback status.

It MUST expose playlist records, selected playlist, cache status, and issues
through Signals. It MUST provide explicit create, rename, delete, open, add
song, remove song, save, and restore operations.

### Cache restoration

On page startup, the service MUST:

1. Expose a restoring/loading cache status.
2. Read and parse cached playlists.
3. Validate each playlist and its song/link records.
4. Restore valid playlists and report invalid entries as structured issues.
5. Expose the selected playlist and cache status through Signals.

Opening/restoring a playlist MUST NOT implicitly play it. A separate user
action asks `PlaybackService` to play that source. Playback cursor and
interruption state MUST remain owned by `PlaybackService`.

Inspect the current storage mechanism before changing it. The current app uses
different browser storage mechanisms for queue and playlist data; do not merge
or migrate them silently.

## 9. IntegrationService and provider adapters

### Responsibility

The Integrations boundary isolates media-provider APIs, URLs, events, and
commands from the catalog, queue, playlist, and UI code.

Define a common typed adapter contract. Each provider adapter SHOULD support,
where available:

- Provider identity and link recognition.
- Initialization/readiness state.
- Loading a normalized provider link.
- Play, pause, stop, seek, and volume commands.
- Playback state, current time, duration, completion, and error events.

Adapters MUST expose their relevant lifecycle/playback state through Signals.
The Playback service calls the active adapter; other services MUST NOT embed
provider SDK logic directly.

### Initial provider: YouTube

- Use the YouTube IFrame Player API for playback; it does not require the
  YouTube Data API key.
- Use the provider ID/link data supplied by the Data service.
- Do not implement generic availability checks using browser requests that may
  be blocked by CORS.
- Do not treat every iframe error as proof that a video is permanently broken.
- Report inconclusive status separately from confirmed unavailability.
- Do not promise uninterrupted background playback on mobile when the screen
  is locked or the browser is backgrounded.

Adding another platform later SHOULD mean implementing/registering a new
adapter, not adding provider-specific conditionals throughout the UI or
Playback service.

## 10. Dependency and initialization rules

Recommended ownership and dependency direction:

```text
Page/components
    ├── read DataService signals
    ├── read QueueService signals
    ├── read PlaylistService signals
    └── issue commands through PlaybackService or the relevant collection service

PlaybackService
    ├── reads already-loaded catalog state for random fallback
    ├── coordinates the active queue/playlist source
    └── commands the active provider adapter

DataService ──> HTTP client + CSV parser
QueueService ──> browser storage (or StorageService)
PlaylistService ──> browser storage (or StorageService)
Integration adapters ──> provider SDKs
```

- Services MUST NOT depend on UI component instances.
- QueueService and PlaylistService MUST NOT inject PlaybackService to update
  collection membership.
- Avoid circular service dependencies.
- If the app must instantiate PlaybackService at page load, initialize it from
  the root/page shell rather than relying on a Player component being rendered.
- Load the catalog and restore queue/playlist data independently; expose each
  readiness state through Signals.
- Do not auto-play after cache restoration unless that behavior is explicitly
  approved.

## 11. Implementation sequence

1. Inspect existing models/services and tests; identify behavior to preserve.
2. Define shared typed song, link, status, error, and cache contracts.
3. Implement DataService normalization and Signals.
4. Implement cache read/validation and Signals for QueueService and
   PlaylistService.
5. Implement provider adapter contract and YouTube adapter Signals/events.
6. Implement PlaybackService as the current-session owner and apply the
   agreed playback/source rules.
7. Connect the built-in page and independent controls to the shared services.
8. Add focused tests for state transitions, cache validation, CSV normalization,
   provider event mapping, and navigation/interruption behavior.

Do not perform broad unrelated rewrites. Preserve creator-controlled pages,
styles, and content boundaries.

## 12. Acceptance criteria

The services are ready when:

1. All five services expose relevant state through read-only Signals and use
   computed signals for derived state where appropriate.
2. Components do not maintain duplicate service-owned application state.
3. DataService loads CSV and publishes normalized songs, links, tags, and
   structured issues.
4. Queue and playlist caches restore independently, validate their contents,
   and expose status/errors without automatically starting playback.
5. PlaybackService owns current song/status/provider session independently of
   catalog parsing and collection membership.
6. The YouTube adapter is isolated and reports errors separately from normal
   completion.
7. Queue and playlist remain separate playback sources.
8. The agreed standalone-song interruption and Next/Previous fallback
   behavior is implemented without silently inventing unresolved policies.
9. A future provider can be added behind the adapter contract without
   provider-specific code being added to pages or collection services.

## 13. Three additional service ideas

These are recommendations, not first-release requirements:

1. **StorageService** — Centralize browser storage reads/writes, JSON
   serialization, cache validation boundaries, versioned keys, and storage
   failure reporting. This avoids duplicating fragile cache logic across Queue
   and Playlist services.
2. **LibraryConfigService** — Load creator-specific static settings such as
   catalog path and title/subtitle metadata-field mapping, keeping custom
   configuration out of shared service code.
3. **SearchFilterService** — Own search text and selected tags through Signals
   and expose a computed filtered catalog. Define whether multiple selected
   tags use AND or OR semantics explicitly.

Common error/status types can initially be shared models consumed by each
service. Add a dedicated notification service only if multiple pages need
coordinated alert presentation.
