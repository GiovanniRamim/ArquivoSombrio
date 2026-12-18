That’s an important addition: the project should provide **both a reusable toolkit and a ready-to-use music library page**. Creators can start with the built-in page and customize it, or use the shared pieces to build their own pages.

```text
Shared music toolkit
├── Song and link data services
├── Player
├── Playlist management
├── Playback queue
├── Reusable UI components and directives
└── Provider integrations (YouTube first)

Built-in starter page
├── Song catalog
├── Player
├── Playlists
└── Queue
```

The built-in page should use the **same components and services** as the toolkit—not separate implementations—so fixes and improvements benefit both. The creator’s fork still owns the content, page composition, and styling.

This is the built-in experience within each hosted library, not an embedded playlist widget for placing on an unrelated website. The creator can link to their library from their existing site.