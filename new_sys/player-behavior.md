# Implementation Blueprint: Playback and Player Behavior

## 1. Purpose

Define the behavior and boundaries of the built-in music Player and the
Playback service. The Playback service owns the active playback session. The
Player is the reusable, built-in UI for the current song; creators should not
need to implement a player from scratch.

This document defines target behavior for future implementation. It does not
claim that the current application already follows this design.

## 2. Normative language

The words **MUST**, **MUST NOT**, **SHOULD**, and **MAY** describe requirements:

- **MUST / MUST NOT**: required behavior.
- **SHOULD / SHOULD NOT**: expected behavior unless a documented reason
  justifies a deviation.
- **MAY**: optional behavior.

## 3. Core architecture

```text
Page startup
    |
    +-- Playback service is instantiated once for the page
            |
            +-- owns current song, playback status, provider session,
            |   and active playback-source context
            |
            +-- built-in Player UI displays current song information
            |   and provides play/pause commands
            |
            +-- standalone controls communicate with their owning
                service/controller and the shared playback session
```

The Playback service MUST be the owner of the active playback session. It MUST
be instantiated during page startup and shared by the Player UI and independent
controls for that page.

The Player UI MUST NOT fetch or parse catalog data. It MUST use the current
song and playback state exposed by the Playback service.

UI controls MUST NOT depend on a reference to, or the presence of, the Player
component. They communicate through their service/controller interfaces and
the shared playback session. The Volume control MUST be usable without the
Player UI being mounted, while still controlling the active provider's current
song.

## 4. Player statuses

The Playback service MUST expose exactly these normal playback statuses:

| Status | Meaning |
|---|---|
| `Empty` | No song is currently selected. |
| `Loading` | The selected song is being loaded by its provider. |
| `Playing` | The provider reports that the current song is playing. |
| `Pause` | Playback is paused at its current position. |
| `Stop` | A song remains selected, playback is stopped, and position is `00:00`. |

Playback errors are not normal playback statuses. The service MUST report
provider or loading errors separately, without treating an error as a normal
`Stop` or as a successful end-of-track event.

### 4.1 State transitions

Expected transitions:

```text
Empty --select/play--> Loading --provider starts--> Playing
Playing --pause------> Pause
Pause --play/resume--> Playing
Playing/Pause --stop-> Stop (position resets to 00:00)
Stop --play----------> Loading --> Playing
```

Provider events are authoritative for whether playback is actually `Playing`.
Selecting a song sets it as current and starts loading; it MUST NOT report
`Playing` before the provider indicates playback has started.

If a provider fails to load or play a song, the service MUST expose an error
separately. It MUST NOT emit a normal end-of-track event just to make the
queue advance.

## 5. Responsibilities

### 5.1 Playback service

The Playback service MUST:

- Own the active song and normal playback status.
- Own or coordinate the active provider playback session.
- Expose current song display information, position, and duration.
- Provide commands needed to select, play, pause, stop, and seek the current
  song.
- Accept provider state and error events and publish the resulting state.
- Preserve and restore an interrupted queue or playlist playback context when
  a standalone song is played.
- Be independent of catalog-file parsing.

The service MUST NOT own catalog parsing, playlist membership, or the queue's
collection-management behavior.

### 5.2 Built-in Player UI

The Player UI MUST:

- Be reusable and available as part of the project toolkit.
- Show information for the current song, including title and subtitle when
  available.
- Provide play and pause commands for the current song.
- Reflect the Playback service's current song and playback status.
- Avoid calling catalog, CSV, or other data-loading methods.

The Player UI MUST NOT own queue navigation, playlist membership, volume
controls, or catalog loading.

### 5.3 Independent controls

These are separate controls/flows, not child behaviors owned by the Player UI:

| Control or flow | Responsibility |
|---|---|
| Choose song | Select and play a song; it need not be in the queue or a playlist. |
| Add to queue | Change queue membership/order. This action is separate from choosing a song. |
| Add to playlist | Change playlist membership. This action is separate from choosing a song. |
| Volume | Control the active provider's current song through the shared playback session. |
| Next / Previous | Select a song according to the active playback source and fallback rules. |
| Progress bar | Display and seek the current song's playback position. |
| Play / Pause control | Send playback commands through the shared Playback service. |

Controls MUST NOT call methods on a mounted Player component or require that
component to exist. They MUST communicate through the appropriate service or
controller.

Adding a song to the queue or to a playlist MUST NOT be treated as choosing
that song. If a product decision later requires adding to an empty queue to
start playback, document that behavior explicitly rather than coupling it
implicitly.

## 6. Playback sources and selection flows

The active playback source is distinct from the current song:

- A song MAY be played directly without being present in a queue or playlist.
- A queue is an ordered playback source, not a playlist.
- A playlist is a separate ordered playback source.
- Choosing a song, changing queue membership, and changing playlist membership
  are separate flows.

The Playback service SHOULD retain a source context containing at least:

```text
Playback source context
├── source type: queue | playlist | standalone
├── source identity when applicable
├── current item position when applicable
└── interrupted song position when temporarily suspended
```

The queue and playlist services remain responsible for their own contents.
The Playback service coordinates which source is active and which song is
currently sent to the provider.

## 7. Next and Previous behavior

### 7.1 General rules

When a queue or playlist is the active source, Next and Previous navigate that
source. They MUST NOT silently switch between queue and playlist.

When the current status is `Empty`:

1. If the queue has one or more songs, either Next or Previous MUST select the
   queue's first song and start loading it.
2. If the queue is empty, either Next or Previous MUST select a random song
   from the loaded catalog/repository and start loading it.
3. If both the queue and catalog are empty, the service MUST remain `Empty`
   and expose a suitable no-songs-available outcome; it MUST NOT fabricate a
   song.

### 7.2 Standalone selection while a queue or playlist is playing

When the listener chooses a standalone song while a queue or playlist is
playing:

1. Preserve the active queue/playlist source, its current item, and the
   interrupted song's playback position.
2. Play the chosen song as a temporary standalone interruption.
3. Do not change queue or playlist membership as a side effect.
4. When the temporary song ends normally, return to the interrupted source
   item and resume it from its preserved position.

If Next or Previous is pressed during this temporary standalone playback:

1. End the temporary standalone playback.
2. Return to the interrupted queue or playlist source.
3. Navigate to that source's next or previous item, respectively.
4. Load the selected item and continue playback.

### 7.3 End of a source

The exact behavior at the end or beginning of a queue or playlist (wrap,
stop, or another policy) is not defined here. Implementations MUST NOT assume
that a queue and playlist share the same end policy. Resolve this as a separate
product decision or preserve an explicitly documented existing behavior.

## 8. Provider behavior

The initial playback provider is YouTube through its supported IFrame Player
API. Playback integration MUST be isolated behind a provider boundary so the
Playback service and controls do not depend on YouTube-specific URL details.

The YouTube IFrame Player API can support embedded playback without a YouTube
Data API key. It does not guarantee background playback when a mobile device's
screen is locked or the browser page is backgrounded. The project MUST NOT
promise uninterrupted mobile background playback for YouTube embeds.

Provider errors MUST be distinct from normal completion. An unavailable or
unverifiable link MUST be surfaced using the shared link/error model defined
in the [Data Services blueprint](./services.md).

## 9. Playback flow examples

### Direct song, no active collection

```text
Choose song -> Playback service selects it -> Loading -> Playing
```

The song may play while absent from both queue and playlists.

### Queue starts from Empty

```text
Status is Empty
    -> Next or Previous
    -> first queue item selected
    -> Loading -> Playing
```

### Empty with no queue

```text
Status is Empty and queue is empty
    -> Next or Previous
    -> choose a random song from the loaded catalog
    -> Loading -> Playing
```

### Standalone interruption of a playlist

```text
Playlist song A is playing at position T
    -> listener chooses standalone song X
    -> preserve playlist A at T
    -> play X
    -> X ends
    -> restore playlist song A at T and resume
```

If Next is pressed while X is playing, restore the playlist source and play its
next item instead of resuming A. Previous behaves analogously.

## 10. Acceptance criteria

The implementation is complete when:

1. One Playback service instance owns the page's active playback state.
2. The normal statuses and transitions in section 4 are observable and
   correctly reflect provider state.
3. The built-in Player displays the current song's title/subtitle and supports
   play/pause without loading catalog data.
4. The Player UI can be absent while independent controls still communicate
   with the Playback service and active provider session.
5. A standalone song can play when it is not in the queue or a playlist.
6. Adding a song to the queue or playlist does not implicitly select it.
7. Next/Previous from `Empty` use the queue's first item, or a random catalog
   song when the queue is empty.
8. Empty queue and empty catalog do not create a fake playback item.
9. A standalone song selected during queue/playlist playback temporarily
   interrupts playback and restores the source item and position on normal
   completion.
10. Next/Previous during that interruption return to the source and navigate
    in the requested direction.
11. Provider errors are not mistaken for normal track completion.
12. The queue and playlist remain separate sources with independently defined
    membership.

## 11. Decisions not specified by this blueprint

Do not silently invent these behaviors during implementation:

- What Next/Previous do when a standalone song is playing with no active
  queue/playlist and status is not `Empty`.
- Whether random selection may immediately repeat the current song.
- Whether a second standalone selection replaces the current temporary song
  or creates nested interruptions.
- Whether Next/Previous wrap, stop, or use another policy at a queue or
  playlist boundary.
- What title/subtitle metadata fields are used when creator columns are
  arbitrary or absent.
- Whether playback errors leave the current song selected as `Stop` or retain
  another non-playing state. Errors must remain separately observable either
  way.

Resolve these decisions explicitly before implementing behavior that depends
on them.

## 12. Current implementation context

The current application has related playback code that should be examined
before implementation:

- [PlayerService](../src/app/services/feature/musicPlayer/player.service.ts)
  controls the YouTube iframe, tracks current song/time/state, and currently
  also loads the music CSV.
- [QueueService](../src/app/services/feature/musicPlayer/queue/queue.service.ts)
  manages queue navigation and can currently play a standalone song.
- [MusicPlayerComponent](../src/app/ui/feature/music-player/music-player.component.ts)
  and its [template](../src/app/ui/feature/music-player/music-player.component.html)
  provide the current Player UI and controls.
- [MusicaPlayer model](../src/app/models/musica-player.model.ts) defines the
  current player-song shape and extracts a YouTube video ID.

These files describe current implementation, not necessarily desired
responsibility boundaries. Future work SHOULD preserve unrelated behavior and
move responsibilities only as required by this blueprint.
