# Implementation Blueprint: Generic Table Component

## 1. Purpose

Define the behavior and extension points for a reusable Table UI component.
The Table displays tabular data from the Data services or from custom rows and
columns supplied by a creator. It supports custom cell content and pluggable
filters without owning catalog parsing or filter algorithms.

This is a target design for future implementation, not a claim that the current
Table component already implements every requirement.

## 2. Normative language

The words **MUST**, **MUST NOT**, **SHOULD**, and **MAY** describe requirements:

- **MUST / MUST NOT**: required behavior.
- **SHOULD / SHOULD NOT**: expected behavior unless a documented reason
  justifies a deviation.
- **MAY**: optional behavior.

## 3. Core responsibilities

The Table component MUST:

- Render rows and columns supplied to it.
- Support data loaded from the Data services and custom data supplied by a
  parent.
- Render a custom template/component inside any cell, with that row's data
  available to the cell.
- Display filter controls configured for columns.
- Apply registered filter algorithms without embedding their implementations
  in the component.
- Expose loading, error, empty, and no-results states accessibly.

The Table component MUST NOT:

- Parse CSV itself.
- Assume a fixed song schema or require specific columns such as `Link`,
  `Artista`, or `Obra`.
- Hardcode special actions for particular columns.
- Contain implementations of text, list, or creator-specific filter
  algorithms.
- Mutate the source rows when filtering.

## 4. Data input modes

The Table MUST support both of these input modes:

1. **Data service source:** display data supplied by the Data services, such as
   normalized catalog records or rows loaded from a selected CSV.
2. **Custom data source:** receive explicit rows and column definitions from a
   parent component, without requiring the Data services.

The component SHOULD accept already-loaded data as its primary contract. If it
also supports loading a CSV path directly for compatibility with the current
component, that behavior MUST delegate all fetching and CSV parsing to the Data
services.

The parent MUST NOT need to convert custom data into CSV first. Data-source
configuration MUST make it clear which source is active. If both source modes
are supplied, the component MUST follow one documented precedence rule or
report a configuration error; it MUST NOT silently merge unrelated datasets.

### 4.1 Row and column contract

Rows MAY contain scalar values, arrays/lists, nested objects, or creator-defined
fields. The Table MUST treat row values as data, not assume all values are
strings.

Conceptual types:

```ts
type TableRow = Record<string, unknown>;

interface TableColumn<Row extends TableRow = TableRow> {
  id: string;
  header: string;
  value?: (row: Row) => unknown;
  cellTemplate?: TemplateRef<TableCellContext<Row>>;
  filter?: TableFilterBinding<Row>;
}

interface TableCellContext<Row> {
  $implicit: Row;
  row: Row;
  column: TableColumn<Row>;
  value: unknown;
  rowIndex: number;
}
```

These are conceptual shapes, not a requirement to use these exact property
names. A column's `id` MUST be stable and unique within the table. `value`
allows a column to display a derived value without changing the source row.

For Data-service songs, the parent or an adapter MAY map metadata, links, and
tags into columns. The Table MUST remain usable with unrelated custom row
shapes.

## 5. Cell templates and custom components

Every cell MUST be eligible for custom rendering. Provide an Angular template
extension point, such as a projected `ng-template` associated with a column or
a `cellTemplate` on the column definition.

The template context MUST provide:

- The complete current row.
- The current column definition.
- The resolved cell value.
- The visible row index.

A creator can then:

- Render a custom tag component for an array-valued cell.
- Render one or more buttons in an action cell.
- Pass the current row to those components or actions.
- Render a custom fallback for missing or complex values.

Custom cell content MUST receive the row as context; it MUST NOT need to look
up the row by displayed index or reach into private Table state. Components
inside cell templates MUST retain normal Angular input/output behavior.

Cells without a custom template SHOULD use a documented default renderer for
common scalar values. The Table MUST NOT stringify arbitrary objects into
misleading output; use a clear fallback or require a template for complex
values.

## 6. Pluggable filtering

### 6.1 Separation of concerns

Filter algorithms MUST live outside the Table component in the application's
`utils` area, for example `src/app/utils/table-filters/`.

The Table owns:

- Filter configuration and current filter criteria.
- Rendering/configuring filter controls.
- Applying the configured filter definitions to rows.
- Combining the active filter results.

Utilities own pure comparison logic. A filter algorithm MUST NOT depend on
Angular components, the DOM, Data services, or mutable global state.

Creators MUST be able to provide a custom filter definition and attach it to a
column without editing the Table component's source.

### 6.2 Filter contract

Use a typed filter definition that describes how a value is tested and can be
attached to a column. For example:

```ts
interface TableFilter<Row extends TableRow, Criteria = unknown> {
  id: string;
  matches: (row: Row, value: unknown, criteria: Criteria) => boolean;
}

interface TableFilterBinding<Row extends TableRow> {
  definition: TableFilter<Row, unknown>;
  initialCriteria?: unknown;
  controlTemplate?: TemplateRef<TableFilterControlContext<Row>>;
}
```

These interfaces are illustrative. Keep the final API type-safe and
consistent with repository patterns. Avoid `any` and avoid having filter
utilities know about the Table component.

The filter-control UI and the filtering algorithm are separate extension
points. A filter may use a built-in control or a custom projected control
template. The control updates criteria; the pure utility decides whether a
row matches.

### 6.3 Built-in filter examples

- **Text filter:** compare a scalar text value with entered text. A useful
  default is case-insensitive, accent-insensitive substring matching.
- **List selection filter:** offer values found in the column as dropdown
  options and test a row's list/scalar value against the selected values.
- **Custom filter:** a creator supplies a pure matching function in a utility
  module and binds it to the relevant column.

Filter options for list-valued columns MAY be derived from the supplied rows.
They MUST be derived from the current input dataset rather than a hardcoded
global taxonomy.

### 6.4 Combining filters

Filtering MUST be a pure view over the source data:

- Keep the original rows unchanged.
- Recompute visible rows when source rows, column definitions, or criteria
  change.
- A row is visible only when it passes the active filters.

Recommended default behavior:

- Different active column filters combine with **AND**.
- Multiple selected values within a list filter combine with **OR**.

Keep combination behavior explicit in the filter API so a custom filter or
future configuration can change it without rewriting the Table component.

## 7. Signal-based UI state

The Table is a UI component rather than one of the application services, but
its derived state SHOULD use Angular Signals where consistent with the
repository:

- Inputs expose rows, columns, and optional source/loading/error state.
- Filter criteria are held as component state.
- `computed()` derives filtered rows, filter options, and empty/no-results
  state.
- The Table MUST NOT duplicate catalog data owned by a Data service.

The Table should distinguish:

| State | Meaning |
|---|---|
| Loading | The active data source is loading. |
| Error | The source could not provide usable data. |
| Empty data | Data loaded successfully but has no rows. |
| No results | Rows exist, but active filters match none. |
| Ready | At least one row is visible. |

Clearing filters MUST restore the full source row set. It MUST NOT reload the
CSV unless the parent explicitly requests a reload.

## 8. Accessibility and presentation

- Use semantic table markup (`table`, `thead`, `tbody`, `th`, `td`) for
  tabular data.
- Associate filter controls with their column labels.
- Keep keyboard interaction available for filter controls and custom cell
  actions.
- Provide accessible labels for action-only columns and buttons.
- Localize user-facing status and filter text using project conventions
  (Portuguese in the current application).
- The Table MUST allow creator CSS to style its structure without requiring
  edits to filter algorithms or data services.

## 9. Error and edge-case behavior

- Missing column values render as an empty/default cell, not as the string
  `"undefined"`.
- Duplicate column IDs are a configuration error and MUST be surfaced.
- A filter exception MUST NOT silently cause all rows to pass. Report the
  failure through a clear component error/issue state and avoid corrupting
  source data.
- If rows change, filter options derived from those rows MUST update.
- If the active filter criteria are no longer available, the component SHOULD
  clear or reconcile them using a documented rule.
- When there are no configured columns, show a clear empty/configuration
  state, not a malformed table.

## 10. Acceptance criteria

The implementation is complete when:

1. The Table renders data supplied by Data services without parsing CSV inside
   the component.
2. The Table also renders arbitrary custom rows and columns with no Data
   service dependency.
3. Columns can display primitive values, derived values, or custom cell
   templates.
4. A custom cell template receives the current row, column, value, and visible
   row index.
5. Custom cell templates can render other Angular components and pass the
   current row to them.
6. A custom filter algorithm can be added under `utils` and attached through
   column configuration without editing Table internals.
7. Built-in text and list filters work on scalar and list-valued data as
   configured.
8. Active filters combine predictably and do not mutate source rows.
9. Loading, source error, empty data, no results, and ready states are
   distinguishable.
10. The Table does not assume that a column named `Link` has special behavior.
11. Keyboard and accessible naming requirements are met for filter controls
    and cell actions.

## 11. Current implementation context

The current component should be examined before implementation:

- [TabelaComponent](../src/app/ui/components/tabela/tabela.component.ts)
  accepts a spreadsheet path or `TabelaDados`, loads through `DataService`,
  applies built-in per-column text filters, and supports a projected `#acoes`
  template for link actions.
- Its [template](../src/app/ui/components/tabela/tabela.component.html)
  currently contains the filter row and a special case for the `Link` column.
- Its [spec](../src/app/ui/components/tabela/tabela.component.spec.ts)
  verifies projected action-template content.

The target design generalizes this existing behavior. Preserve useful path/data
input compatibility and projected-template behavior where practical, while
removing hardcoded column assumptions and moving filter algorithms into
separate utilities.
