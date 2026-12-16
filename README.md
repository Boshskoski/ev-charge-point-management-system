# EV Charge Point Management

[![CI](https://github.com/Boshskoski/ev-charge-point-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Boshskoski/ev-charge-point-management-system/actions/workflows/ci.yml)

A portfolio project, built with Angular and Ionic, that grows step by step into an EV charge point management system (CPMS). The first part is done: a map of charging stations with details, filters, address search, the user's location, clustering, favorites and URL-driven state, on desktop and mobile, smooth with 10,000+ stations. The [roadmap](#roadmap) lists what comes next. The README explains the architecture decisions and their trade-offs.

![Map overview with 10,000 clustered stations](docs/screenshots/map-overview.png)

| Desktop: details in a side panel | Mobile: details in a bottom sheet |
|---|---|
| <img src="docs/screenshots/map-desktop.png" alt="Station details in the desktop side panel" width="560"> | <img src="docs/screenshots/map-mobile.png" alt="Station details in the mobile bottom sheet" width="240"> |

The data comes from a mock API in `public/mock/`: `stations.json` holds the station list and `station-details.json` the details of a station. The app serves these files itself, so it needs no backend. Operator names, logos and support contacts are fictional (`Example Charging`, `Example Nordic`, `example.com`).

## Setup

Requirements: Node 22+ and npm 11.

```bash
npm install
npx playwright install chromium                    # once: the browser the tests run in
npm start
```

Open `http://localhost:4200`. Other commands:

```bash
npm run build                                      # production build in dist/
npm run lint                                       # ESLint, including the layer import rules
npm test                                           # Vitest in Chromium, watch mode
npm run test:ci                                    # one headless run
npm run test:ci -- --coverage
```

CI (GitHub Actions) runs lint, test and build as three parallel jobs on every push to `master` and on pull requests.

## Using the app

| Feature | How |
|---|---|
| Station details | Click a marker. Desktop: a side panel. Mobile: a bottom sheet (`ion-modal` with breakpoints). Shows loading, error with Retry, and empty states. |
| Clusters | Click a cluster to zoom into it. Stations at identical coordinates fan out ("spiderfy") at the maximum zoom. |
| Filters | Availability (free chargers or not), opening (open or closed) and connector type. Saved in local storage. |
| Address search | Type 3+ characters (geocoded with Nominatim), pick a result or press Enter. |
| My location | The locate button in the top-right corner of the map. Permission denied, unsupported, insecure page and timeout each show their own message. |
| Favorites | Heart on a station or on a charge point ("connector") in the details. The Favorites button lists them; tapping a row opens that station and centres the map on it, and the heart in the list removes it. Saved in local storage only, not in the URL. |
| Theme | Sun/moon button. Dark by default, the choice is saved. |
| Demo data | The app loads 10,000 stations by default: the 44 API stations plus deterministic synthetic copies spread over the Nordics, to show the 10k+ case. `?demo=N` picks another count (up to 100,000), `?demo=0` shows only the API stations. |

### URL

State is in the query string, so a link restores the same view and Back/Forward step through it:

`/?station=34684&q=Oslo&status=available,open&type=4,7`

- `station`: selected station id
- `q`: address search text
- `status`: `available`, `unavailable`, `open`, `closed`
- `type`: connector type ids (`4` Type 2, `6` CHAdeMO, `7` CCS2)

Rules for links:

- **The URL never overwrites saved data on load.** A link's filters are shown in that tab only. They are saved only when the user changes a filter there. Back/Forward never saves.
- **A link without a param does not get one added.** A bare `/` keeps the saved filters on screen but not in the URL; they appear in the URL after the first user action.
- Invalid values are dropped and the URL is corrected.
- Selecting a station pushes a history entry; filter and search changes replace the current one.

## Structure

```
src/app/
  core/       station API contract: station DTOs and UI models, enums, StationMapper,
              StationsApiService, StationsStore (the station list), StorageService
  shared/     page header, toolbar button, favorite label and plural pipes, viewport and
              theme services, non-modal popover directive, OverlayInsets type
  features/
    map/        MapLibre component, layers, clustering, spiderfy, camera
    details/    station details (panel, side panel, sheet), details store with the selection
    filters/    filter model, matching, persistence, popover (desktop) / sheet (mobile)
    search/     Nominatim geocoding, address search store and results popover
    location/   geolocation service, error handling, locate button
    favorites/  favorites store, persistence, list popover / sheet
    demo/       ?demo=N synthetic data (HTTP interceptor)
  pages/
    map/        map page: composes the features, panel state, URL sync
src/environments/environment.ts   API, geocoder and tile URLs
```

Layers and their rules. The import rules are checked by ESLint with [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries) (`eslint.config.js`), so a violation fails CI; the store rule is checked in review.

- **Imports only go down:** `pages` → `features`, `shared`, `core`; a feature → `shared`, `core`, never another feature; `shared` → `core`; `core` imports nothing else. The plugin resolves every import to its file, so an alias (`@features/...`), a relative path (`../`) and a lazy `import()` are all checked. Anything used by one feature lives in that feature (services, stores, models, constants, test fixtures).
- **Stores are independent.** Each store owns one concern and injects only its own feature's services (API, storage, mapper), never another store.
- **Components** use their own feature's store, the core `StationsStore` and shared services. What belongs to another feature comes in through inputs and goes out through outputs. For example, the details panel gets the favorite ids and emits a toggle; it does not know `FavoritesStore`. The map declares its own input types (`MapPlace`, `MapPosition`), which the search and location models fit.
- **The page is where features meet.** `MapPage` combines the stores (the filtered list for the map, the station shown in the details) and handles actions that cross features: selecting a station closes the open panel and the address results, and opening a panel closes the details. `MapPageStore` holds only page state: which panel is open (filters or favorites, one at a time) and the camera focus.
- **`MapUrlSyncService` reads and writes every store on purpose.** Mirroring the state to the URL is cross-cutting by nature, so it lives in the page layer next to `MapPage`.

## Technical decisions

- **Standalone components, signals, OnPush, zoneless.** One signal store per concern (`StationsStore`, `FiltersStore`, `FavoritesStore`, `AddressSearchStore`, `StationDetailsStore`, `UserLocationStore`, `MapPageStore`). Requests use Angular `resource`/`rxResource`, so the status is Angular's own `ResourceStatus`.
- **The selection lives in `StationDetailsStore`.** A selected station is the station whose details are open, so the store that loads the details owns its id. `StationsStore` only holds the list. A station from a link is selected at once, and its details load while the list is still loading.
- **Overlay insets.** The details feature reports how much of the screen its side panel or sheet covers (`StationDetailsLayoutService.insets`). The page passes this to the map as `overlayInsets`, so the map keeps a focused or tapped station out of that area without knowing about the details.
- **MapLibre GL JS** (through `@maplibre/ngx-maplibre-gl`). Clustering is the GeoJSON source's built-in supercluster running in a Web Worker, and stations are drawn on the GPU as layers, so large datasets load fast and panning and zooming stay smooth. The trade-off is a bigger map chunk (lazy loaded, about 250 kB transferred) and markers that are canvas pixels, not focusable elements.
- **10k+ stations.** Filtering is a single pass over the stations. Filter changes are sent to the map as a diff (`GeoJSONSource.updateData`): MapLibre serializes everything it sends to its worker on the main thread, so only the stations that changed are sent, and most filter changes do not block the page, even at 50k stations. Layers are added with `map.addLayer`, and the map has one mouse-move listener for the pointer cursor. Only the id, available count and open flag go into the GeoJSON; details come from the store by id.
- **Details cache.** The resource reports the latest request; the store reports what the user sees. A station that was already opened shows its last details at once and refreshes in the background, and a failed refresh keeps them.
- **Page header.** Each Ionic page keeps its own `ion-header` (Ionic's page model: `ion-content` sizes against its page's header and transitions animate whole pages), rendered through the shared `PageHeader` (logo, title, theme toggle). A page adds its own parts through named slots: `headerContent` next to the title, `headerActions` before the theme button, and extra toolbar rows. The map page uses them for the search and the Favorites/Filters buttons.
- **Overlays.** From 768 px: details side panel and filters/favorites popovers. Below: `ion-modal` sheets. Ionic is used for controls and overlays; plain elements for layout and app-specific UI. Touch targets grow to 44 px on coarse pointers.
- **Favorites model.** One shape in the store and in local storage: `{ stations: [{ stationId, connectors: [{ id, name }] }] }`. A favorite connector always belongs to a favorite station: hearting a connector also hearts its station, removing a station removes its connectors, and removing the last connector keeps the station. "Connector" means a charge point, the unit that has a status and an id in the details endpoint. Stations are stored by id (the list is always loaded); connectors keep a name snapshot so the list can show them without fetching details.
- **Persistence.** `StorageService` wraps `localStorage` with versioned keys (`stations.filters.v1`, `stations.favorites.v2`, `stations.theme.v1`). Stored data is treated as untrusted and validated on load; it never throws.
- **Geocoding.** Nominatim (free, no key). A search starts when the user pauses typing (400 ms), and a new search cancels the one still running.
- **Location.** One-shot `getCurrentPosition` on a button press, no continuous tracking.
- **Directions.** The details card links to a Google Maps directions URL using the station coordinates.

## API notes

- The API uses camelCase keys. The details response holds only what the station list does not have: pricing, charge points, support contacts and the owner.
- The station counters always add up: `availableBoxes + occupiedBoxes + offlineBoxes = totalBoxes`.
- The list has no status field, only `isOpen` and the counters. The filters use `availableBoxes > 0` and `isOpen`.
- The details mock is one static file, so it returns the same details for every station. The app still requests the details per station (`?id=`), as a real API needs. Because of that, a favorite connector is keyed by station id + charge point id, and the station list provides name, address and counters.
- The API's `kWhMin`/`kWhMax` are charger power, so the card shows them as kW.
- DTOs mirror the API response; UI models hold only the fields the app reads, and the mappers (`*.mapper.ts`) are the boundary: they rename (`id` to `chargingStationId`) and flatten (`summary.pricingNow` to `pricing`), so an API change stays in the DTO and the mapper.

## Tests

About 680 unit and component tests (Vitest in browser mode with Playwright's Chromium, Angular `TestBed`, `HttpTestingController`). Coverage is about 94% of statements. The tests run in a real browser, because the app relies on browser features: canvas (the map icons), `matchMedia`, layout and scroll positions, and Ionic's overlay positioning. They cover details fetching (API, mapper, store with loading/error/cache, panel states), filtering (matching rules, store, storage validation, components), address search (API, mapper, store, results states), favorites (store, storage, components), user location, URL parsing and sync with a real router, and the map component with a fake MapLibre instance.

Not covered by specs: real MapLibre rendering (it needs WebGL); it is checked by hand in the browser.

## Roadmap

1. **Done:** the stations map described above, and CI with lint, test and build.
2. **Routed features from the existing data:** `/map` (the current page), `/stations` (a table of all stations with filters, sorting and search, virtual scrolling for 10k rows), `/stations/:id` (a full details page) and `/favorites`. The stores already work without the map, so the new pages reuse them.
3. **Charging sessions and reports** from our own mock data, marked as mock: `/sessions` (charging sessions per station and charge point) and `/reports` (charts built from the sessions).
