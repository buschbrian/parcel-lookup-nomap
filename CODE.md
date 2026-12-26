# Code Walkthrough

`index.html` is the complete general property lookup. `business-licensing.html` is a separate,
self-contained short-term-rental buffer lookup. Each contains its own semantic HTML, CSS,
configuration and plain JavaScript. Neither has runtime packages, build output or a map library.

This guide describes responsibilities and invariants instead of line numbers so it remains useful
as the file changes.

---

## 1. Design constraints

1. **WCAG 2.1 Level AA is the target.** Automated checks support that work but are not a public
   conformance claim; keyboard and screen-reader testing remain required.
2. **Each production page stays self-contained.** GIS staff can change its marked `CFG` block
   without a bundler.
3. **Third-party values are untrusted.** Rendering uses `textContent`; only validated HTTP(S) URLs
   and dialable North American phone numbers become links.
4. **Missing data is not a negative answer.** A missing FEMA classification is Unknown. Service
   failures and unexpected overlaps remain visible.
5. **A partial answer is better than a blank page.** Independent layer failures are contained and
   reported while successful results render normally.

The self-contained-page choice requires `'unsafe-inline'` in the CSP, for both `script-src` and
`style-src`: both lookup pages are deliberately self-contained HTML documents with inline `<style>`
and `<script>`, so GIS staff can edit each config block without a build step. That accepted tradeoff
is declared in `public/staticwebapp.config.json` and asserted by the unit suite. If production is
ever split into external CSS and JavaScript, remove both allowances.

**One caution about HSTS, which that file also declares.** `includeSubDomains` binds subdomains of
the host that sends it, and nothing above it. From `lookup.gis.millcreekut.gov` it reaches only that
name's own children, of which there are none — it does **not** reach `gis.millcreekut.gov`, and it
does not reach the `millcreekut.gov` apex. Serving this config from the apex would force HTTPS on
every City subdomain, so confirm that with whoever owns the domain before doing it. `preload` takes
effect only if the domain is submitted to hstspreload.org; sending the token enrols nothing by
itself.

---

## 2. Document structure and CSS

The body contains a banner, one main landmark and a footer. Main contains:

- an ARIA 1.2 address combobox;
- a polite status region;
- a results section that appears when the property record is ready;
- a static staffed fallback that remains available without JavaScript.

Results use headings and description lists. `dt` and `dd` preserve each label/value relationship.
The visual map is an optional link, not a prerequisite for the lookup.

CSS custom properties define light and dark palettes. Focus uses a three-pixel visible indicator.
Status is never colour-only: flags combine a glyph, a word and colour. `Yes`, `No` and `Unknown`
each have a distinct spoken word. Cards reflow to one column on narrow screens, controls meet the
44-pixel target, reduced-motion preferences are respected, and print keeps results and disclaimers
while hiding the form and buttons.

`.callout` is reserved for property-specific warnings or explanations. `.note` is quieter and
holds standing source limitations. Keeping those styles distinct prevents permanent caveats from
making actual warnings easy to ignore.

### Two CSS rules that look cosmetic and are not (added 13 August 2026)

```css
body{overflow-wrap:break-word}
dt,dd,li{overflow-wrap:anywhere}
```

Without these, enlarged text forced horizontal scrolling — at a 320 px container, 200% text produced
358 px of content, failing 1.4.10 and 1.4.4. The offenders are data rather than prose: 14-digit
parcel numbers and email addresses have no break opportunity.

`anywhere` on the list children is load-bearing. Only `anywhere` reduces the **min-content
contribution** that CSS Grid uses to size the label column; `break-word` alone leaves the track too
wide and the overflow survives. Do not collapse one into the other.

```css
#main:focus,#r-head:focus{outline:3px solid var(--focus);outline-offset:4px}
```

Script moves focus to `#r-head` after every lookup and to `#main` via the skip link. `:focus` is
cleared globally in favour of `:focus-visible`, but **`:focus-visible` does not match programmatic
focus on a non-interactive `tabindex="-1"` element** — so without this rule those two targets get no
indicator at all, and a sighted keyboard user has focus relocated with nothing on screen to show it.
This deliberately uses `:focus`, because the focus is always programmatic.

Both rules are covered by regression tests. Note that a computed-style assertion cannot verify the
focus rule: `outlineStyle` reads `none` whenever the window lacks OS focus, and `outlineWidth` reads
the UA default `medium` even when no rule exists. The tests therefore check behaviour and CSSOM
declaration separately.

---

## 3. Configuration (`CFG`)

Everything above the `No further edits needed below this line` marker is the maintenance surface.

| Section | Responsibility |
|:--|:--|
| `release` | Static version, publication date and data-review date |
| `referenceWebMap` | Public Planning web-map item used for source-parity checks |
| `request` | Fetch timeout, one-retry delay, suggestion debounce delay and the concurrent-request cap |
| `address` | Address service, field names, synonyms and safe local aliases |
| `parcel` | Parcel service, identifier, centroid fields, owner/care-of/Assessor-link field names and owner visibility |
| `contact` | Phone, email and staffed response commitment |
| `planning` | Planning & Zoning contact for binding determinations |
| `LAYERS` | Local or absolute ArcGIS sources, spatial method and display rules |
| `PARCEL_FACTS` | Ordered parcel-record facts and field-specific formatting |
| `GROUP_NOTES` | Standing limitations for third-party result groups |

Every displayed layer carries:

- `sourceOwner` and `reviewedOn` for governance, and — since 10 September 2026 (section 6, "Every
  card names its data owner and review date") — for a resident-facing "Sources:" sentence on every
  rendered card;
- `cardinality`, normally `"one"`, so an unexpected overlap becomes a warning;
- an explicit `fields` map for resident-facing output;
- optional `boolean`, `note`, `geometryMode`, `kind`, distance, link or attachment settings.

Every parcel field the page displays is named in `CFG`, including `ownerField`, `careOfField` and
`assessorLinkField`. That is not decoration: `npm run check:services` verifies exactly what `CFG`
declares, so a field read by name in the rendering code is a field no check can notice disappearing.
When the County renames one, the result is not an error — the owner block or the valuation link
simply stops appearing, in every result, silently. Name a field in `CFG` before displaying it.

Layer indices are service-specific and are not assumed to be zero. `DATA-SOURCES.md` is the review
register; a newer-looking ArcGIS item is not adopted without data-owner approval and comparison.

The licensing page has a deliberately smaller `CFG`: address points, parcels, published STR
parcels and published STR buffers. It does not import zoning, hazards, utilities or owner-record
output from the general page. Its spatial buffer query removes a feature when that feature's source
`parcel_id` equals the selected parcel before answering “within 400 feet of another published
STR.”

The parcel's denormalized hazard/designation flags are deliberately not displayed. Boolean source
layers use a successful spatial query as Yes/No; a failed query renders Unavailable. FEMA is
specialized: no returned classification renders Unknown rather than No.

---

## 4. DOM and request helpers

Both pages carry the request layer — `svcError`, `RUNNING_FROM_FILE`, `fetchJson`, `withRetry`,
`acquireSlot`, `releaseSlot`, `pump`, `layerUrl`, `transportFor`, `rawQuery`, `query` and `explain` — between
`==== SHARED REQUEST LAYER ====` markers, and a unit test compares the two copies **byte for byte**.
Do not reformat that block or specialise it for one page. It reads `org`, `request.timeoutMs`,
`request.retryDelayMs`, `request.maxConcurrent`, `request.maxUrlBytes` and `contact.phone` from whichever `CFG` it is embedded in, so the licensing
page offers Business Licensing's number and the general page offers GIS's.

Holding two copies identical looks like the opposite of removing duplication, and it is deliberate.
Divergence is what produced the defects: one page retried rejected queries and permanent HTTP errors,
one sent superseded requests to the network, and the two reported failures in different vocabularies.
ADR-0001 replaces both inline scripts with shared modules, and identical copies extract mechanically
while divergent ones force an undocumented merge decision per difference. Converging them is a step
toward that extraction, not a substitute for it. `el()`, `flagPair` and the address parser are the
next candidates.

`el(tag, attributes, children)` is the only general element builder. Attribute values and text are
assigned without `innerHTML`.

`say(message, tone)` updates the live status region and its visual error tone.

`startTask(kind)` increments the sequence ticket, aborts the prior controller and returns the new
ticket and signal. Every input edit, search, lookup and Clear action starts or invalidates a task.
This prevents a slow response from reopening cleared suggestions or repopulating cleared results.

`fetchJson(url, signal, init)` provides the common network contract:

- a bounded timeout from `CFG.request.timeoutMs`;
- propagation of user/task cancellation;
- HTTP, rate-limit, server, malformed-JSON and ArcGIS error-body classification;
- the failing URL in diagnostic detail.

`init` is merged into the fetch options and is how the POST branch below passes a method, a body and
a content type. It changes nothing else: timeout, cancellation, the concurrency slot and error
classification are identical for both transports.

### GET or POST is decided on the full URL (added 10 September 2026)

`transportFor(fullUrl, cfg)` returns `"GET"` or `"POST"` by measuring
`new TextEncoder().encode(fullUrl).length` against `CFG.request.maxUrlBytes` (1900). `rawQuery()`
encodes the parameters, builds the complete GET URL, and asks it: at or under the limit the request
goes out as it always did; over it, the identical parameters are posted to the same endpoint as
`application/x-www-form-urlencoded`.

The hosted ArcGIS service answers **HTTP 404** — not a query error — once the full URL passes about
2,048 bytes, and a parcel boundary is the only parameter large enough to reach that. Verified
10 September 2026: parcel 16273550010000 encodes to a 3,700-byte query; GET returned 404 from every
hosted polygon layer and the identical parameters returned 200 as a POST. Roughly 12 of every 1,000
Millcreek parcels are over the limit, and for each of them every polygon-queried layer rendered
"Temporarily unavailable" — which a resident cannot tell apart from a genuine "No".

Three things about this are deliberate.

**The threshold is on the complete URL**, origin and path included, because that is what the server
counts. A longer service path leaves less room for the geometry, so measuring the parameters alone
would let path and query add up past the limit undetected.

**It is measured in bytes, not characters.** A URL that fits in 1,900 characters can be more than
1,900 bytes on the wire.

**The geometry is never shortened.** `geometryPrecision`, coordinate rounding and any other
simplification are out of bounds here: precision is what decides whether a parcel touches a flood
zone or a 400-foot rental buffer, so trimming a boundary to fit a URL would change published
answers. A longer request is the correct answer; a smaller one would be a wrong answer.

POST is used only above the limit, so ordinary lookups keep their cacheable, loggable GETs. The CSP
is unaffected: same host, and `application/x-www-form-urlencoded` is a CORS-safelisted content type,
so there is no preflight.

`scripts/service-contract-core.mjs` carries a **textually identical** copy of `transportFor`, and
`scripts/check-services.mjs` applies the same rule in its `json()` helper, so the live monitor cannot
pass a parcel the page would fail on. A unit test compares the two copies, the same discipline as the
byte-identical block itself.

### Every query names its fields (added 10 September 2026)

No query anywhere sends `outFields=*`. `outFieldsFor(L)` returns the unique union of a layer's
`fields`, `nameField`, `rankField` and `extraFields`; `hits()` sends exactly that list instead of
asking for every attribute a layer happens to have. `parcelOutFields()` does the same for the
parcel record — `CFG.parcel`'s named fields plus every `PARCEL_FACTS` and `PARCEL_FLAGS` field —
so `load()`'s parcel query carries only what the page actually renders.

The object id is added only where something reads it: the layer whose attachments are joined by
it, and a layer that configures no `fields` of its own (the boolean overlays), which would
otherwise be left naming no field at all. ArcGIS rejects an entire query that names a field the
layer does not have, so asking every layer for an object id made all 18 depend on that field's
name being right, and nothing that runs on a pull request can check a name against a live
service. Two layers' object id is not the ArcGIS default: `ccoz` is `OBJECTID_1` and `council` is
`OBJECTID_12`, verified against the live service metadata and configured as `oidField`. Only
`ccoz` still needs its override; `council`'s is kept as verified documentation. Getting one wrong
is not silent — `npm run check:services` verifies every `oidField` the page actually requests
against the live schema.

Beyond the obvious (owner and mailing fields no longer transit on every layer query, only on the
parcel query that actually shows them), this shrinks a query's contribution from other,
unnecessary fields — though the parcel boundary is still what decides GET vs. POST above.
`scripts/service-contract-core.mjs` carries the same `layerFieldList`/`parcelFieldList` formula for
the live monitor; a self-contained page cannot import it, so `outFieldsFor`/`parcelOutFields` are a
duplicate by necessity, and a unit test compares the page's output against the shared module's.

`withRetry()` retries network, timeout, HTTP 429 and server failures once. It never retries rejected
queries, ordinary HTTP errors or cancelled work. `explain()` turns the classification into public
language and always includes the staffed route where appropriate.

`layerUrl()` supports both Millcreek-relative and authoritative absolute service URLs. `query()`
builds ArcGIS `/query` requests through `rawQuery()`, which chooses the transport. `schema()` reads aliases and coded-value domains through the same
classified helper and caches only successful metadata. A schema failure does not erase feature
values; it marks the layer as degraded and leaves codes undecoded.

`decode()` expands coded domains, trims strings and treats whitespace-only values as absent. It does
not treat numeric zero as missing.

Two escaping helpers, and they are not interchangeable. `esc()` doubles single quotes and is for
equality operands. `likeOperand()` also escapes `%` and `_`, and every `LIKE` built with it carries
`ESCAPE '\'`. Without that, a typed wildcard silently changes the search rather than being looked
for: `330_ E` matches every house number from 3300 to 3309 and reports the result as if the resident
had asked for it. Escaping wildcards in an equality operand would be the opposite mistake, inserting
backslashes into a literal value, which is why the two are separate.

---

## 5. Address parsing and combobox

`parseAddress()` uppercases and normalizes the resident's input:

- spelled directions and street types become stored abbreviations;
- punctuation and a trailing city/state/ZIP are removed;
- `APT`, `UNIT`, `STE`, `LOT` and `#3` forms are removed from the search address;
- verified local aliases such as `MILL CREEK` become the stored street spelling;
- house number and street name are extracted without losing the full normalized address.

Configured aliases are regular-expression escaped before use. An alias must never collapse two
real, distinct street names.

`findAddresses()` tries the documented tiers in order and stops at the first tier with results:

1. normalized `FullAdd` prefix;
2. house number plus street name;
3. street name without a house number;
4. a broad contains search.

The returned note tells the live region whenever matching was broadened.

A tier can match more addresses than the service will return. `resultRecordCount` caps the result at
`address.max` and ArcGIS reports the cap in `exceededTransferLimit`; a street such as Santa Rosa has
49 matching points. The cap is read from that flag rather than inferred from the row count, because
address points without a parcel ID are discarded after the response arrives. When the list is
partial the live region says so and names what to add to narrow it, because announcing a bare count
would present ten of forty-nine as the complete answer and silently strand a resident whose address
is not among them. Submitting free text does not auto-load a lone surviving row when the service
reported a cap: one row out of a truncated result is not a unique match.

Input events invalidate older requests immediately and debounce suggestions for
`request.suggestDebounceMs`. That delay is configuration rather than a literal so cancellation races
can be tested deterministically instead of depending on how fast a test run happens to be. A
sequence ticket and abort signal both protect against stale output. The listbox implements Down, Up, Home,
End, Escape and Enter while DOM focus remains in the input. Moving focus out of the combobox closes
the list, including when the user presses Tab.

Both pages follow one rule about which code claims a ticket. **The event that starts a user action
claims it; work that the action merely schedules never does.** The input event therefore clears the
stored selection and takes the ticket itself, and the debounced search inherits that ticket rather
than opening its own. A search that ticketed itself when its timer fired would abort whatever the
user did during the debounce window — and because the abort is classified as cancellation, it is
discarded silently, leaving the page mid-progress with no error. Anything that supersedes a queued
suggestion — choosing an option, submitting, clearing, dismissing — cancels the pending timer.
Choosing with a pointer happens to survive without that step, because emptying the listbox detaches
the clicked option and the document-level handler then treats the click as falling outside the
combobox; choosing with Enter fires no click and has no such accident to rely on. `activeKind`
records what the live ticket belongs to, so dismissing suggestions can invalidate a pending search
without disturbing a lookup.

Selecting an option stores its parcel ID and starts a lookup. Submitting free text uses the same
tiered search; multiple candidates are shown rather than guessed. A 9–14 digit parcel entry is
left-padded to the stored 14-digit form.

---

## 6. Loading and rendering a property

`load(parcelId, label)` fetches the parcel record and schema together. It requires the parcel
record and geometry but treats individual overlay services independently. If centroid coordinates
are present, `hits()` runs all configured spatial queries in parallel. Layers marked
`geometryMode: "parcel"` receive the full boundary; others receive the stored point. A layer can
also define an ArcGIS search distance and units. Layers marked `coverage: true` are handled by
`coverageHits()` before that split — they answer from the boundary and own their own fallback for a
missing one, described below.

The parcel card and map link appear first. Each group has a labeled placeholder while its
queries run. `hits()` starts requests in configuration order and updates each group when its
rows and dependencies settle. The Natural hazards card waits for both flood sources so the
comparison never appears as an interim determination. Results fill the placeholder below its
existing heading. Placeholders use `data-pending`, not `aria-busy`, because JAWS skips busy
content. A new search cancels pending requests and discards the unfinished report and its link.

`layerSchema()` skips metadata for boolean answers and the hidden local flood comparison.
These use raw values. Fields that display decoded values still use live metadata, cached for
the life of the page after a successful response.

For each layer, `hits()`:

1. settles feature and schema requests separately;
2. keeps raw feature values when only schema metadata fails;
3. records all matches and warns when a singular layer returns more than one;
4. retrieves configured attachments through the same timeout/retry helper;
5. distinguishes no attachment from an attachment-listing failure;
6. returns a visible failed-layer record for non-cancellation errors.

### Coverage layers answer from the whole parcel (added 10 September 2026)

Base zoning, future land use and the City Center Overlay carry `coverage: true`. A point is not a
property: read from the parcel's stored point, zoning answered "Not in this area" for parcels whose
point falls in a gap in the zoning map, and named one designation for parcels the map splits between
two. `coverageHits()` asks each coverage layer three questions instead, all with standard ArcGIS
parameters and no new host:

| | Question | Parameters |
|:--|:--|:--|
| Q1 | What does the parcel boundary touch at all? | parcel polygon, `spatialRel=esriSpatialRelIntersects`, explicit `outFields` |
| Q2 | Which of those cover real area inside it? | multipoint of probe points, `esriSpatialRelIntersects`, `outFields=<oidField>` |
| Q3 | Does one of them contain the whole parcel? | parcel polygon, `esriSpatialRelWithin`, `outFields=<oidField>` |

`esriSpatialRelWithin` means "the geometry sent is within the feature returned". The REST reference
does not state the direction, so `check-services.mjs`'s `spatial-relation-direction` contract pins it
against the live service.

For each report, `hits()` reuses the serialized boundary and the interior probe set
across layers. Queries, results and failure handling remain separate for each layer.

**Probe points** (`probePoints()`) are the centres of a `CFG.coverage.probeGrid` × `probeGrid` grid
over the parcel's bounding box, offered together with the parcel's stored point, each rounded to
`coordDecimals` **first** and kept only if the rounded point is strictly inside an outer ring and
outside every hole (`pointInRings()`, even–odd parity; a point on a ring is rejected). At most
`maxProbes` are sent. The stored point gets no privilege: an exterior, in-hole or on-boundary stored
point is dropped like any other failing probe. If no probe survives, or there is no usable boundary,
the layer runs a real query at the stored point instead and says so.

Probes are **evidence of presence only**. A designation the probes missed is reported as
unconfirmed, never as absent and never with a size or a proportion — nothing here measures one.

**Identity is the designation, not the feature.** Zoning and future land use group by a field
(`designationKey`: `ZONE_`, `LandUse`); the overlay has none, so `designationConstant` maps every
feature to one local key. Q2 and Q3 return the object id and nothing else and join back to Q1 by it;
grouping happens after the join, so two adjacent polygons with the same code are one answer.

**A response is only an answer if it carries a `features` array.** A body without one is a failed
query, never an empty result. `exceededTransferLimit` is followed with `resultOffset` under a budget:
at most `CFG.coverage.maxPages` requests, a page repeating an earlier page's object ids stops it
immediately, and every page carries the lookup's abort signal. Whatever arrived is kept and the query
is `incomplete`, which renders as a warning beside the answer rather than in place of it.

`coverageState()` returns `{state, health}` and keeps the two apart on purpose — what the evidence
shows, and how much of the map could be read. States, in evaluation order: `failed`, `pointOnly-unknown`
/ `-none` / `-one` / `-many` / `-unusable`, `none`, `conflict`, `whole`, `overlap`, `split`, `present`,
`unknown`, `unconfirmedOnly`. Health flags: `probesFailed`, `wholeCheckFailed`, `incomplete`,
`identityMissing`. Any health flag, or a state of `unconfirmedOnly`, `conflict`, `overlap` or
`pointOnly-*`, counts the layer as degraded in the closing summary.

`coverageSentences()` builds every resident-facing sentence, so each one is unit-testable exactly as
published. Unconfirmed candidates — `candidates − (confirmed ∪ whole)` — are shown in **every** state:
nothing Q1 found is ever suppressed. No coverage state can render "Not in this area", and the words
"most", "small" and "too small" appear in none of these sentences, because the page measures no
proportion.

**Absence is never inferred from a match this page could not read (10 September 2026 review, A3-R01).**
`groupByDesignation()` keeps a feature with a readable designation but no object id as a real,
unconfirmable candidate rather than dropping it, and separately counts `unidentified` — features that
returned with no attributes at all, or a blank/missing designation value. `coverageState()` only
resolves to `none` when Q1 is complete **and** genuinely empty; a complete Q1 that returned nothing
identifiable (`unidentified > 0`) resolves to `unknown` instead, exactly like an incomplete Q1 that
retained nothing. A CCOZ match with bare `attributes:{}` can therefore never read as a confirmed "No".

**An entry with no `attributes` object is evidence too (COV-001).** `readFeatureRows()` splits a
`features` array into rows this page can read and a count of rows it cannot, and `coverageQuery()`
returns that count as `unreadable` alongside the rows; `coverageHits()` adds it to
`groupByDesignation()`'s `unidentified`. Without it, `{features:[{}]}` was silently dropped down to
`status:"ok", features:[]` — a non-empty response reported as a complete empty one, which rendered the
City Center Overlay as a confident "No". Unreadable rows also count toward `resultOffset`, so paging a
truncated response cannot re-request rows the service already sent. An unreadable Q2 or Q3 row sets
`identityMissing`, like an object id Q1 never returned.

**The point-only path concludes absence under the same rule (COV-002).** An incomplete point query, or
one whose matches could not be identified, with nothing retained resolves to `pointOnly-unknown` — "We
could only check the centre of this property, and we could not read the map there. We do not know what
covers this property." — instead of `pointOnly-none`, whose sentence asserts that nothing was found
there. `coverageFlag()` reads it as Unknown, and it counts as degraded like every other `pointOnly-*`.

**A stored coordinate is validated before conversion (A3-R02).** `Number(null)` and `Number("")` are
both `0`, so a missing latitude or longitude used to pass a naive `Number.isFinite` check and be sent
as a real point query at `(0, 0)`. `validCoordinate(value, min, max)` rejects `null`, blank strings and
non-numeric values before any conversion, and checks the result is in range (longitude −180…180,
latitude −90…90); `coverageGeometry()` uses it for both the probe-generation point and the point-only
query, and serialises only the validated number. Missing geometry together with an invalid stored
point sends no spatial query at all and renders `pointOnly-unusable`.

`draw()` renders one row set per shown designation, then the state's sentence, then any health
warning. The overlay's Yes / No / Unknown comes from `coverageFlag()`: only a complete query that
found nothing is No, and an unconfirmed boundary touch is Unknown rather than Yes.

**Every coverage layer identifies itself, even with nothing to show (A3-R03).** A non-boolean coverage
layer whose state renders no designation (`none`, `unknown`, `pointOnly-none`, `pointOnly-unusable`)
used to contribute only an unlabelled sentence paragraph — indistinguishable from another coverage
layer's equally generic fallback sentence in the same card, both on screen and in the copied text,
since base zoning and future land use share the "Zoning" card. `draw()` now emits one labelled fallback
row (`<dt>` "`<Layer label>` — Result", `<dd>` the state's own first sentence) whenever a coverage
layer has no `shownKeys`, so a reader — and the clipboard copy — can always tell which layer a fallback
sentence belongs to. That row **is** the first sentence, so the paragraphs that follow it start at
`sentences.slice(1)`; rendering the whole list after the row repeated the sentence immediately below
itself in the DOM and in the copied text (RENDER-001).

`draw()` keeps the same order even when requests finish out of order.

1. **Property record** with formatted facts, owners and a validated Assessor link.
2. **`CFG.firstGroup`** when present. The default is Zoning. Base zoning and future land use
   each include `plainMeaning` after the coverage explanation.
3. **Remaining configured groups**, in `CFG.LAYERS` order — explicit values, booleans, attachments,
   overlap/schema warnings and standing data notes.
4. **Location** — centroid coordinates and an optional visual-map link.

FEMA's specialized renderer shows SFHA status, the selected highest zone/subtype and all
intersecting classifications. Its conservative precedence is not presented as a FEMA risk score.
A hidden query compares those classifications with the public-map flood copy, normalizes its
`PERCENT`/`PCT` label difference, ignores the local layer's documented minimal-X omission, and
makes every other mismatch visible. Surface fault rupture is an explicit Yes/No full-parcel query
against the public map's special-study-area polygon. Historic fields preserve the distinction
between National Register and local-ordinance designations.

Every configured row is labelled `<Layer label> — <Field label>` so repeated labels such as
"Phone" remain self-describing outside their visual context. URLs use the provider name where
available. Phone links are created only for ten digits or eleven digits beginning with 1.

Recorded-plat links include the plat name, format and size. The adjacent note describes the current
scanned files as not screen-reader accessible and gives the staffed description route. An attachment
failure is visible instead of looking like the parcel has no plat.

Focus moves once to the results heading when the property record appears. When all cards
settle, `finishReport()` announces the result and any degraded sources without moving focus.
Copy and Print are disabled until then. Browser printing retains the incomplete-report notice
and pending section labels.

### Every card names its data owner and review date (added 10 September 2026)

`sourceOwner` and `reviewedOn` (section 3) were, until this change, governance-only: read by
`npm run check:services` and by the "every displayed layer carries source-governance metadata" unit
test, never rendered. `attributionNote(items)` — `items` is a list of `{owner, reviewedOn, label}` —
turns them into resident-facing sentences: `"Sources: <owner>, checked <spokenDate(reviewedOn)> —
<layer label>, <layer label>."` `spokenDate(iso)` is the pure formatter behind the date half of that
sentence (`"2026-08-09"` → `"9 August 2026"`); it never calls `new Date()` on the visitor's clock, the
same reason `CFG.release`'s own comment gives for its dates — a visitor's timezone can roll a parsed
date backward or forward from the calendar date a person actually reviewed. Anything that is not a
plain `YYYY-MM-DD` string comes back unchanged rather than silently blank.

**Layers sharing an identical owner and review date collapse into one sentence.** `attributionNote()`
groups its input by the exact `owner`+`reviewedOn` pair and lists every contributing label in one
sentence per distinct pair, in first-appearance order. Zoning's three layers (`zone`, `futureland`,
`ccoz`) all carry the same `sourceOwner`/`reviewedOn` today, so the Zoning card renders exactly one
sentence naming all three labels, not three sentences saying the same thing. A group whose layers do
not share an owner or date — Natural hazards' FEMA and UGS/County sources, for example — renders one
sentence per distinct pair instead.

**Where it renders.** Every `renderGroupCard(g)` computes its attribution from `rows` — the same
overlay list the card's own rows come from, so a layer's attribution appears even when that layer's
query failed or found nothing, because `sourceOwner`/`reviewedOn` are static `CFG` facts, not query
results.

**A hidden layer whose data feeds a visible result is attributed too (ATTR-001).** `rows` excludes
`hidden` layers, but a hidden layer's data can still be on screen: "Millcreek flood layer matches live
FEMA" is a comparison against the hidden `flood_local` layer, so a resident was shown a flood
comparison whose second source was never named. A visible layer now declares the hidden layers its
results are derived from — `dependsOn:["flood_local"]` on the FEMA layer — and `renderGroupCard()`
appends each declared dependency's `{owner, reviewedOn, label}` directly after its consumer's, so the
dependency's sentence sits beside the result it produced. A dependency already among the visible rows
is skipped, and a key named twice is attributed once; declaring a dependency renders no row for it,
only its attribution. It is appended as one `p` per sentence inside the card's existing `.note` — after the group's
`GROUP_NOTES` text when the group has one, or as the whole note when it does not (two groups,
Subdivision and plat and Representation, have no `GROUP_NOTES` entry and previously rendered no note
at all). The Property record and Location cards are not built from `CFG.LAYERS`, so they call
`attributionNote()` directly with `CFG.parcel.sourceOwner`/`reviewedOn` — Location's coordinates come
from the parcel record too, so it uses the same pair, labelled `"Location"` rather than `"Property
record"`. Rendering inside the existing `.note` means `plainText()`'s existing `.note p` selector
(section 7) picks the sentences up for Copy results with no change.

### Deep links open and share a report (added 10 September 2026)

A report can be opened by link and shared by link. `parcelFromQuery(search)` and
`addressFromQuery(search)` — pure helpers, alongside `mapLinkUrl()` — read `?parcel=` and
`?address=` from `location.search` at boot, right after the `$("#build")` line: a valid parcel id
calls `load(id, id)` directly; a valid address fills `#q` and calls `requestSubmit()` on the form,
so it runs through the same tiered search a resident's own typing would, several-candidates branch
included, rather than a second code path that could disagree with it. A malformed or absent value
of either is silently ignored and the page opens exactly as it does with no query string.

**URL state lives outside the shared block, and only `replaceState` is used, never `pushState`.**
`load()` calls `history.replaceState(null,"",location.pathname+"?parcel="+parcelId)` immediately
after a successful `draw()` — never on a failed lookup, and never with the typed address, only the
resolved parcel id. SECURITY.md is why: a typed address plus a shared link is not itself public
record the way the parcel id is, so nothing about what a visitor typed is written to a URL a
browser will keep in history. `pushState` is never used because there is no `popstate` handler;
a history entry per lookup would only make the Back button appear to do nothing. Clearing the form
calls `history.replaceState(null,"",location.pathname)`, dropping whichever parameter the page
opened with, so a cleared report does not reload on refresh and a cleared address deep link does
not re-run its search on the next visit.

The map link (`mapLinkUrl(CFG.fallbackMapUrl,{lon,lat,scale:CFG.mapLinkScale})`) reuses the same
`lat`/`lon` already in scope in `draw()` from the parcel record, and lands the planning map's own
`?lon=&lat=&scale=` deep link on the property instead of its default view. It degrades to the bare
`CFG.fallbackMapUrl` when either coordinate is not a finite number, the same as before this change.

**The caller validates before converting (MAP-001).** `mapLinkUrl()`'s own `Number.isFinite` guard
cannot catch a missing coordinate that has already been converted: `Number(null)` and `Number("")`
are both `0`, and `0` is a finite, in-range coordinate. `draw()` used to pass `Number(lon)`,
`Number(lat)` straight from the parcel record, so a parcel with no stored point produced
`?lon=0.000000&lat=0.000000&scale=2000` — the planning map opened in the Gulf of Guinea rather than
at its default view. `draw()` now validates both with `validCoordinate()` (the A3-R02 rule: `null`,
blank, non-numeric and out-of-range are all rejected before conversion) and calls `mapLinkUrl()` with
the validated numbers or with no point at all. The "Latitude, longitude" row answers from the same
validated pair, so it cannot print `0.000000, 0.000000` for a parcel that has no point either.

---

## 7. Copy, print and release information

Copy walks the rendered cards and includes:

- every label/value pair and HTTP(S) destination;
- callouts, source notes and non-duplicated metadata;
- the public disclaimer;
- the static release and data-review dates plus the actual copy timestamp.

If Clipboard API access fails, the previous fallback is removed and a labelled, preselected
textarea is inserted. Print uses the same visible result DOM and includes the footer disclaimer.

The footer release label comes from `CFG.release`. It never uses the visitor's date as a fake build
date.

---

## 8. Verification and operations

### Performance audit

Use system Chrome as described in `AGENTS.md` and run
`LOOKUP_BENCHMARK=1 npm run test:e2e -- --grep "report timing audit"`.
The opt-in test measures 15 first and 15 repeat reports at each of two viewport widths.
It uses a synthetic report with a plat attachment, a 45 ms delay per mocked request,
and a 450 ms FEMA query every fifth pair. Results show median and 95th percentile
request counts and elapsed milliseconds from parcel selection to the first property field,
zoning code and completed report. These are DOM timings. They exclude address search,
initial page load, paint and real network conditions. The narrow viewport uses desktop CPU.
With 15 samples per row the 95th percentile is the maximum.

### Routine checks

`npm test` runs JavaScript and Python pure-function checks plus deterministic Playwright/axe browser
tests with mocked ArcGIS responses. Those tests cover parser forms, FEMA ordering, historic
designation wording, zeroes, cancellation races, pointer/keyboard combobox selection, attachments,
overlap warnings, copied output and automated accessibility rules.

`npm run check:services` is intentionally separate because it calls public production services. It
verifies configured endpoints and fields, a known address, FEMA/local flood congruence, the two
historic designation types, and parity between adopted local sources and the public Planning web
map. CI runs it on a schedule or manual dispatch, not as a pull-request dependency.

`npm run check:deployment` is a post-deploy gate. It requires the live HTML of both pages to match
the built `dist/` artifact **exactly** — Azure Static Web Apps does not post-process HTML, so there
are no tolerated transformations at all since Netlify was retired (ADR-0005) — checks CSP,
permissions, referrer, HSTS, MIME-sniffing and cache headers, and probes repository paths to confirm
the publish directory is not exposing them. It refuses to run without `dist/`, because comparing
against source would prove nothing about what the host actually publishes. Every header it asserts
is declared in `public/staticwebapp.config.json`, so a failure points at something in this
repository rather than at a hosting default. It asserts HSTS directives,
not merely the presence of `max-age`, because a shortened window or a dropped `includeSubDomains` is
a downgrade worth failing on.

> **This check was red from 13 to 26 August 2026, and until then the byte comparison had never gated
> anything.** Netlify's Pretty URLs post-processing rewrote links in the deployed HTML, so the live
> bytes matched no commit in the repository; the check asserted exact bytes and aborted on the first
> failure, never reaching the header or allowlist gates. It was first run with network access on
> 13 August 2026 and failed immediately.
>
> **There were two rewrite forms, and both had to be handled by any normalising repair:**
>
> | Page | Repository | Live |
> |:--|:--|:--|
> | `index.html` | `href="/business-licensing.html"` | `href='/business-licensing'` |
> | `business-licensing.html` | `href="/index.html"` | `href='/'` |
>
> The second is not extension-stripping but `/index.html` collapsing to the directory root, so a repair
> that only stripped `.html` would have made the property page pass while the licensing page kept
> failing. Apart from these, the live property page was byte-equal to its source — there was no other
> drift.
>
> While it was red, everything after that first assertion was verified by hand instead and passed —
> all six headers on both pages, and every repository-path probe confirmed unpublished. Note that
> `/netlify.toml` returns Netlify's own 404 page rather than the app, because Netlify reserves that
> path, so that probe accepts a 404.
>
> **Repaired 26–27 August 2026.** Of the two repairs on the table, the second was taken: Pretty URLs
> is turned off in `netlify.toml`, as docs/changes/CHANGES-2026-08-13.md §7 recommended, and the explicit redirect
> already routes `/business-licensing`. The check no longer aborts on the first failure — every gate
> runs and all findings are reported together — and it compares against the built `dist/` artifact.

Automated checks do not replace the manual keyboard, reflow, zoom, forced-colors, print and NVDA
matrix documented in `USAGE.md`.
