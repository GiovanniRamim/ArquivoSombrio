# Implementation Blueprint: Data Services

## 1. Purpose

Implement shared services that load creator-owned music catalogs and expose
normalized songs, links, tags, and structured issues to the built-in library and
reusable UI.

The initial catalog format is CSV and the initial playback provider is YouTube.
Catalogs are static files hosted with the site. The design must allow more
catalog importers and provider adapters later without requiring pages to parse
raw rows or provider-specific URLs.

This document defines target behavior. It does not claim that all requirements
are already implemented.

## 2. Scope and constraints

### In scope

- Load a configured catalog file from a static URL.
- Parse CSV rows into normalized song records.
- Preserve arbitrary creator-defined song metadata.
- Require a `links` column and parse one or more URLs from it.
- Parse optional creator-defined tags.
- Derive the available filter tags from the loaded catalog.
- Validate links and identify supported providers.
- Expose consistent catalog status, link status, and structured issues.
- Provide normalized data to the song list, player, playlists, and queue.

### Out of scope

- A server, database, or required backend.
- A fixed taxonomy of tags or required metadata columns beyond `links`.
- Automatically editing or repairing creator data.
- Guaranteeing that an external URL is reachable.
- Treating a YouTube IFrame Player API error as definitive proof that a URL is
  permanently broken.
- Requiring API keys for the initial YouTube playback integration.

## 3. Normative language

The words **MUST**, **MUST NOT**, **SHOULD**, and **MAY** describe requirements:

- **MUST / MUST NOT**: required behavior.
- **SHOULD / SHOULD NOT**: expected behavior unless a documented reason
  justifies a deviation.
- **MAY**: optional behavior.

## 4. Component responsibilities

### 4.1 Catalog service

The catalog service MUST:

1. Accept a catalog URL or configured source.
2. Fetch the source and delegate format parsing to an importer.
3. Validate headers and rows.
4. Normalize valid rows to the shared `Song` shape.
5. Parse `links` and `tags` into arrays.
6. Return all valid songs, unique tags, and structured issues together.
7. Expose loading, success, and failure state to its consumers.

The catalog service MUST NOT:

- Make pages interpret CSV rows directly.
- Require creator-defined metadata columns such as `title` or `artist`.
- Discard creator-defined columns from valid rows.
- Silently hide invalid rows or links.

### 4.2 CSV importer

The CSV importer MUST:

- Parse a CSV header and rows into named string values.
- Support standard quoted CSV fields, including escaped quotes and embedded
  delimiters or newlines.
- Return parsing failures explicitly.
- Leave interpretation of `links` and `tags` to catalog normalization.

The CSV field delimiter MAY be comma or semicolon if supported by the existing
CSV parser. The list delimiter inside `links` and `tags` is always a pipe
(`|`), independent of the CSV field delimiter.

### 4.3 Link service

The link service MUST process each URL independently of song metadata. It
MUST:

- Trim surrounding whitespace.
- Validate URL syntax and accept only `http` or `https` URLs.
- Identify a supported provider when possible.
- Extract a provider-specific content identifier when possible.
- Preserve the source URL for display/opening.
- Return a structured status instead of throwing an unclassified error for
  expected invalid or unverifiable links.

Provider-specific parsing and checks MUST be isolated behind a provider
adapter. The initial adapter is YouTube.

## 5. Data contracts

The following TypeScript-like interfaces describe the target contract. Property
names may be adapted to project conventions, but the meaning and behavior MUST
remain consistent.

```ts
interface Song {
  /** All non-reserved CSV columns, preserved as string metadata. */
  metadata: Record<string, string>;
  /** Every parsed link from the CSV `links` cell. */
  links: SongLink[];
  /** Parsed, creator-defined tags from the CSV `tags` cell. */
  tags: string[];
}

interface SongLink {
  /** Original URL from the catalog, after trimming whitespace. */
  url: string;
  /** Supported provider identifier, or null when unsupported. */
  provider: 'youtube' | null;
  /** Provider-specific ID when it can be extracted, otherwise null. */
  providerId: string | null;
  /** URL shape and provider recognition result. */
  validationStatus: LinkValidationStatus;
  /** Provider availability knowledge; starts as not-checked. */
  availabilityStatus: LinkAvailabilityStatus;
}

type LinkValidationStatus =
  | 'valid'
  | 'unsupported'
  | 'invalid';

type LinkAvailabilityStatus =
  | 'not-checked'
  | 'available'
  | 'unavailable'
  | 'unverified';

interface CatalogIssue {
  code: CatalogIssueCode;
  severity: 'warning' | 'error';
  message: string;
  row?: number;
  column?: string;
  url?: string;
}

type CatalogIssueCode =
  | 'CATALOG_FETCH_FAILED'
  | 'CSV_PARSE_FAILED'
  | 'LINKS_COLUMN_MISSING'
  | 'ROW_WITHOUT_LINKS'
  | 'INVALID_URL'
  | 'LINK_UNAVAILABLE'
  | 'LINK_UNVERIFIED';

interface CatalogResult {
  songs: Song[];
  /** Unique tags found in valid songs, preserving first-seen display spelling. */
  tags: string[];
  issues: CatalogIssue[];
}
```

`metadata` MUST preserve the creator's column names and values. The reserved
columns `links` and `tags` MUST be exposed through their normalized properties,
not duplicated in `metadata`.

## 6. CSV schema and normalization rules

### 6.1 Headers

- A `links` header is required.
- A `tags` header is optional.
- Other headers are creator-defined metadata fields.
- Header matching for reserved names SHOULD trim whitespace and ignore case.
- Duplicate headers SHOULD make the catalog invalid because mapping values
  would be ambiguous.

Example:

```csv
title,artist,links,tags,notes
Song A,Artist A,https://youtu.be/abc|https://www.youtube.com/watch?v=xyz,darkwave|gothic rock,"Optional creator metadata"
```

Commas delimit CSV columns in this example. Pipes delimit items within the
`links` and `tags` cells.

### 6.2 List fields

For `links` and `tags`, the normalizer MUST:

1. Split the cell on `|`.
2. Trim whitespace around each item.
3. Ignore empty items.
4. Preserve the order of non-empty items.

An empty or missing `tags` value produces an empty array and is valid. A row
with no valid links MUST produce a `ROW_WITHOUT_LINKS` issue and MUST NOT
produce a `Song`.

The same pipe convention applies to both list columns. A literal pipe within a
single URL or tag is not supported by this format.

### 6.3 Metadata

Every non-reserved column MUST be preserved as a string value in `metadata`.
The system MUST NOT require specific metadata keys. Built-in components MAY
display conventional fields such as title or artist when present, but MUST
remain usable when those fields are absent.

## 7. Tag behavior

- Tags are arbitrary creator-provided labels; the system MUST NOT impose a
  predefined category list.
- The catalog service MUST derive filter options from tags in valid songs.
- Tag options MUST be unique under case-insensitive comparison.
- The first-seen spelling SHOULD be used as the display label.
- Tag order SHOULD follow first appearance in the catalog.
- Tags MUST remain associated with their song in normalized data.
- Pages MUST receive the derived tag list rather than hardcoding categories.

Example:

```text
CSV cell: "darkwave | gothic rock | Darkwave"
Song tags: ["darkwave", "gothic rock", "Darkwave"] or equivalent preserved
           values, according to implementation convention
Filter options: ["darkwave", "gothic rock"]
```

Filtering MUST compare tags case-insensitively. The exact interaction for
selecting multiple filters (AND versus OR) is a page-level decision and is not
defined by this data-service blueprint.

## 8. Link validation and provider behavior

### 8.1 URL validation

- A URL that cannot be parsed or does not use HTTP(S) MUST have status
  `validationStatus: invalid` and produce an `INVALID_URL` issue.
- A syntactically valid URL from a provider without an adapter MUST have status
  `validationStatus: unsupported`.
- A syntactically valid YouTube URL with an extractable video ID MUST have
  provider `youtube`, a `providerId`, `validationStatus: valid`, and
  `availabilityStatus: not-checked`.
- Provider recognition MUST NOT discard the original URL.

An `unsupported` URL is still a syntactically valid link and MAY be opened
externally. Unsupported means the application has no provider-specific
integration for it; it does not mean the row is invalid.

### 8.2 Availability

Availability status MUST distinguish provider-confirmed unavailability from a
failed or inconclusive check:

- `not-checked`: no availability attempt has occurred.
- `available`: the provider confirms successful playback or availability.
- `unavailable`: the provider gives a sufficiently clear confirmation that
  the video cannot be played.
- `unverified`: the check cannot determine availability, including network,
  browser, or provider restrictions.

Validation and availability are separate dimensions. A URL may be
`validationStatus: valid` while its `availabilityStatus` is `not-checked` or
`unverified`. A valid URL MUST NOT be presented as proof that the video is
currently playable.

The YouTube IFrame Player API supports embedded playback without a YouTube Data
API key, but it is not a general-purpose preflight availability API. An
IFrame/player error MUST NOT automatically be interpreted as a permanently
broken link. The service MUST use `unverified` unless the signal supports a
clear `unavailable` conclusion.

The UI MAY show a default alert for `unavailable`. It SHOULD use wording such
as “Could not verify this link” for `unverified`, not “Broken link.”

## 9. Catalog status and error handling

Catalog loading SHOULD expose these states:

```text
idle -> loading -> loaded
               \-> failed
```

- `loaded` means the file parsed and the result is available. It MAY include
  row-level issues if some rows were rejected.
- `failed` means the catalog could not be fetched or parsed sufficiently to
  produce a usable result.
- Expected failures MUST be returned as structured issues or typed results,
  not hidden by an empty success-shaped fallback.
- Every issue MUST include a stable code and human-readable message.
- Include row, column, and URL context whenever applicable.
- User-facing messages MUST follow the project's localization conventions
  (Portuguese in the current application).

Suggested handling:

| Condition | Result |
|---|---|
| Network/HTTP fetch failure | Catalog fails with `CATALOG_FETCH_FAILED` |
| CSV syntax cannot be parsed | Catalog fails with `CSV_PARSE_FAILED` |
| Required `links` header missing | Catalog fails with `LINKS_COLUMN_MISSING` |
| Row has no usable link | Reject row; add `ROW_WITHOUT_LINKS` |
| One link is malformed | Keep other valid links; add `INVALID_URL` for that URL |
| Provider confirms video unavailable | Keep record; set `availabilityStatus: unavailable`; add `LINK_UNAVAILABLE` |
| Availability check is inconclusive | Keep record; set `availabilityStatus: unverified`; add `LINK_UNVERIFIED` |

If a row contains both valid and invalid links, the valid links MUST remain
usable and each invalid link MUST be reported. A row is rejected only when it
has no syntactically valid HTTP(S) links after normalization. A syntactically
valid but unsupported URL counts as a usable link for catalog loading and can
still be opened externally.

## 10. Data flow

```text
Configured static catalog URL
        |
        v
Catalog service: set status to loading
        |
        v
Importer: fetch/parse CSV into named rows
        |
        v
Catalog normalizer: validate headers and normalize rows
        |                     \
        |                      -> Link service -> YouTube adapter (when applicable)
        |                     /
        +-> parse tags and collect unique filter options
        |
        v
CatalogResult: songs + tags + issues
        |
        +-> Built-in song list and tag filters
        +-> Player
        +-> Playlists
        +-> Queue
```

The built-in library and creator-authored pages MUST consume the same
normalized catalog contract and services. They MUST NOT implement separate CSV
parsing or YouTube URL parsing.

## 11. Implementation sequence

1. Review the existing CSV/data abstractions and preserve useful behavior.
2. Define typed catalog, song, link, status, and issue contracts.
3. Implement reserved-header detection and row normalization.
4. Implement `links` and `tags` parsing and tag-option derivation.
5. Implement URL validation and YouTube URL/provider ID recognition.
6. Integrate the normalized catalog with the built-in song list, player,
   playlists, and queue.
7. Add availability reporting only where the provider provides a meaningful
   signal; preserve the `unverified` outcome.
8. Document the creator-facing CSV format and error messages.

Do not migrate unrelated features or replace the existing application
architecture as part of this work.

## 12. Acceptance criteria

The implementation is complete when all of the following hold:

1. A CSV with arbitrary extra columns and a `links` header loads without
   requiring title or artist columns.
2. Multiple links in one cell are parsed in order using `|`.
3. Optional tags are parsed using `|`; a missing `tags` column is valid.
4. Distinct filter options are derived from valid catalog rows and compared
   case-insensitively without losing the chosen display spelling.
5. CSV quoting works independently of the pipe list convention.
6. Missing `links` header and rows without usable links produce explicit,
   structured issues.
7. A malformed link is reported without discarding other usable links in the
   same row.
8. Unsupported providers are distinguishable from malformed URLs.
9. An inconclusive YouTube availability check is not reported as a confirmed
   broken link.
10. The built-in library, player, playlists, and queue consume normalized
    records rather than parsing raw catalog rows independently.
11. User-facing errors follow the application's Portuguese localization
    convention.

## 13. Current implementation context

The current application has a foundation that should be examined before
implementation:

- `src/app/services/data/data.service.ts` fetches supported files and delegates
  extraction.
- `src/app/services/data/spreadsheet/csv.service.ts` parses CSV into generic
  named rows.
- `src/app/models/musica.model.ts` currently models `Artista`, `Obra`, and a
  single `Link`.
- `src/app/pages/musica/musica.component.ts` currently maps raw rows in the
  page component.
- `src/app/services/feature/musicPlayer/player.service.ts` currently loads the
  music CSV and uses YouTube playback.

The target architecture moves row interpretation into the catalog service and
represents a song as creator-defined metadata plus `links` and `tags` arrays.
Existing behavior outside this requirement SHOULD be preserved.
