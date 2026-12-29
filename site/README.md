# DFW Drag Events Frontend

Static site for displaying drag racing events in the Dallas-Fort Worth area.

## Pages

- `index.html` - Monthly event calendar that opens on the month of the next event, with a Today button. Xtreme Raceway Park is green and Texas Motorplex is red (set in `assets/js/pages/homeCalendar.js`).
- `events.html` - Event list with date and track filters
- `event.html` - Event details with calendar download
- `about.html`, `about-technical.html` - Project information and dataset statistics

## Data Model

The frontend consumes:

- `data/events.json` - Website-ready event records synced from `bigsapper/drag-events-aggregator`
- `data/events.schema.json` - Upstream schema snapshot written by the sync step
- `data/tracks-filter.json` - Manually maintained filter definitions with `canonical` names and `aliases`

The frontend no longer depends on a separate `tracks.json` file. Track name, city, and state are embedded in each event record.
The raw source dataset lives in the [`bigsapper/drag-events-aggregator`](https://github.com/bigsapper/drag-events-aggregator) repository.

## Setup

Install frontend dependencies:

```bash
npm install
```

## Local Development

Start the local Node server:

```bash
npm start
```

Open http://localhost:8000 in your browser.

If you use VS Code, the `Debug Website` launch configuration starts this same local server and opens the site in a browser debug session.

## Testing

Run the frontend test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate a coverage report:

```bash
npm run test:coverage
```

Coverage output is written to `coverage/`.

Run the browser smoke test (Playwright):

```bash
npm run test:e2e
```

Coverage as of 2026-12-29:

- `app.js` - 100% statements, 100% branches, 100% functions, 100% lines
- Overall frontend - 98.49% statements, 90.49% branches, 99% functions, 100% lines

## Dataset Sync

Refresh the website dataset from the upstream aggregator:

```bash
npm run sync:data
```

This updates `data/events.json` and `data/events.schema.json`. If the upstream source is temporarily unreachable, it falls back to the checked-in cached copies of those files. It does not overwrite `data/tracks-filter.json`.

Current synced snapshot as of 2026-12-29:

- 77 total events
- 26 upcoming events
- 8 unique tracks
- 58 events with one or more listed classes

## Test Files

Tests live in `tests/`, one `*.test.js` file per area of the frontend.

## File Structure

```text
site/
├── assets/
│   ├── css/
│   └── js/
├── data/            # Synced event data and manual filter definitions
├── *.html           # Static pages
├── package.json     # Frontend scripts and dependencies
├── server.js        # Local Node development server
├── scripts/         # Data sync tooling
├── tests/           # Unit tests
├── e2e/             # Browser smoke test
└── vitest.config.js # Test configuration
```

## Technologies

- Vanilla JavaScript (ES modules)
- Bootstrap 5
- Vitest
- Happy DOM
