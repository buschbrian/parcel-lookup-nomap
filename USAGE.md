# Usage Guide

Three audiences, three sections. Skip to the one you need.

1. [For residents and the public](#1-for-residents-and-the-public)
2. [For front-counter and phone staff](#2-for-front-counter-and-phone-staff)
3. [For GIS staff maintaining the configuration](#3-for-gis-staff-maintaining-the-configuration)

---

## 1. For residents and the public

### Looking up a property

Type a street address or a parcel number into the search box, then pick your property from the list
that appears.

**You do not need to type the address exactly as the County records it.** All of these find the same
property:

```text
1344 E Chambers Ave
1344 East Chambers Avenue
1344 EAST CHAMBERS
1344 e. chambers ave.
1344 E Chambers Ave, Millcreek, UT 84106
```

Grid addresses work spelled out too — `2760 South 2100 East` finds `2760 S 2100 E`.

**If you cannot find your property,** try just the house number and the street name and leave off
the direction and the street type — `1344 Chambers`. If that still fails, call **801-214-2754**
and staff will look it up for you.

You can also search by **parcel number**, the 14-digit number on your tax notice. Around 66 parcels
in Millcreek have no street address and can only be found this way.

### Using a keyboard

| Key | Action |
|:--|:--|
| <kbd>Tab</kbd> | Move between the search box and buttons |
| <kbd>↓</kbd> / <kbd>↑</kbd> | Move through the list of matching addresses |
| <kbd>Home</kbd> / <kbd>End</kbd> | Jump to the first or last match |
| <kbd>Enter</kbd> | Choose the highlighted address |
| <kbd>Esc</kbd> | Close the list of matches |

The first link on the page is **Skip to main content**.

### Using a screen reader

The page announces the number of matches as you type, tells you if it had to broaden your search,
and moves focus to the **Results** heading when your property loads, so you land directly on the
information rather than having to hunt for it.

The property record appears first. Each section says **Loading…** until its checks finish.
You can read other sections while you wait. The page announces **Results ready** without
moving you away from what you are reading. Check for any warnings in the report.

Results are organised under headings — Property record, Zoning, Historic designation, Hazard and
special designations, Subdivision and plat, Natural hazards, Informational hazard screening,
Representation, Services, Location — so you can jump between them by heading. Each item is a
description list, so labels and values are correctly associated.

Determinations are spoken as "Yes", "No", or "Unknown", never conveyed by colour alone. Unknown
means the authoritative source did not contain a definite value and staff should verify it.

### Who provided this data, and when was it checked

Every section ends with a line naming who owns that data and the date GIS staff last checked it —
for example, "Sources: Millcreek Planning and GIS, checked 9 August 2026 — Base zoning district,
Future land use, In the City Center Overlay (CCOZ)." When several results in one section come from
the same source and the same check date, they are named together in one line rather than repeated.
This is the same date this tool has always shown at the bottom of the page for the site as a whole —
here it is broken out per section, since different sources are checked at different times. It is
included in **Copy results as text**.

### Getting the results out

Wait for **Results ready** to use the Copy and Print buttons. If you print from the browser
while checks are running, the page marks the report as incomplete.

- **Copy results as text** puts the values, links, warnings, data notes and public disclaimer on your
  clipboard as plain text.
- **Print results** produces a clean printout, disclaimer included.
- **The page address itself is a link to this report.** When the property record appears, the address bar
  updates to end with the parcel number — copy it from there, or from your browser's share button,
  to send someone straight to this property's results. Only the parcel number is ever put in the
  address; if you searched by street address, what you typed is not. Selecting **Clear** removes it
  again, so refreshing a cleared page does not reload the old report.
- You can also open a report this way directly — the Planning web map's own "Property information"
  link for a parcel sends you here already loaded.
- **The interactive zoning map link, in Location, opens zoomed to your property** rather than the
  map's default city-wide view, once your report has coordinates for it.

### Reading the answers

**Zoning** answers are read from your whole property, not from one point inside it. A property can
touch more than one zoning district, and the page tells you which of these it found:

| What it says | What it means |
|:--|:--|
| All of this property is in the … district | One district covers the whole property |
| This property is in the … district | That district covers part of the property; the check found no single district covering all of it |
| This property has more than one zoning district | The map draws a boundary through your property. Call Planning & Zoning on **801-214-2700** to find out which rules apply to your project |
| The zoning map also touches this property with … | The map draws that district against your property, and the check could not confirm how much of the property it covers. It is shown rather than hidden |
| No zoning polygon was found at this property | A gap in the map. It does **not** mean the property has no zoning — call **801-214-2700** |
| We could only check the centre of this property | The property boundary was not available, so only the stored centre point was checked |

The page never says how much of your property a district covers, because it does not measure that.
The **City Center Overlay** answers Yes, No or Unknown: Unknown means the overlay boundary touches
the property and the check could not confirm that the property is inside it.

**Hazard and special designations** are the regulatory flags that affect what you can do with your
property:

| Flag | What it means |
|:--|:--|
| Wildland-Urban Interface | Wildfire-resistant construction and defensible space may be required |
| Sensitive Land Area | Additional review; slope, vegetation, stream corridor or wetland constraints may apply. Replaced the former FCOZ and RCOZ overlay zones |

**Natural hazards** reports FEMA's live flood zone and subtype, whether the public-map flood copy
agrees, and whether the parcel intersects the surface fault rupture special-study area.
**Informational hazard screening** reports liquefaction, debris-flow and alluvial-fan mapping from
the public Planning map. These results are generalized context and are deliberately not described
as ordinance or development determinations. Only the liquefaction item explicitly credits UGS and
UGRC; the other two items still need authoritative-source replacement or cross-verification.
**Historic designation** separately says whether the district is National Register only or also
protected by a Millcreek local ordinance.

### Short-term-rental licensing page

Use `business-licensing.html` for a focused licensing screen. It checks the published October 2026 STR
parcel layer and the 400-foot buffer layer against the full selected parcel. If the parcel is itself
listed, its own buffer is removed before answering whether the parcel is within 400 feet of
**another** published rental. The page does not expose owner or mailing-address fields and does not
report zoning, hazards, utilities or unrelated property facts.

A No result is not an approval or reservation. The snapshot can lag licensing actions, and the
page does not evaluate primary residence, district capacity, parking, inspections, taxes or other
requirements. Use the official Business Licensing page and contacts shown there for a decision.

**The recorded plat** is the surveyed subdivision drawing showing lot lines, dimensions and
easements. The currently linked scanned files are not screen-reader accessible. Call
**801-214-2754** and staff will read or describe what you need — tell them the property and what you
are looking for.

### Important limits

This tool reports the data of record. It is **not** a zoning verification letter, **not** a flood
determination for a lender or insurer, and **not** a decision about whether you can build.

Utility boundaries come from state agencies and providers. They are approximate, contain known
gaps and overlaps, and are checked at a stored point inside the parcel. Flood, the fault special-study area,
WUI, Sensitive Land and historic designations use the full parcel boundary. **Your utility bill or
meter is the real record of who serves you.** For anything binding, contact Planning & Zoning at
**801-214-2700** or **<planner@millcreekut.gov>**.

### If something does not work

Phone **801-214-2754** or email **<bbusch@millcreekut.gov>**. Staff will provide the information in an
accessible format, normally **within 5 business days**, or sooner for a permit or hearing deadline.
Please also report the problem so it can be fixed.

---

## 2. For front-counter and phone staff

### What this tool is for

When a resident asks "what's my zoning", "am I in a flood zone", "who's my water company", "which
council district am I in", "what day is my garbage" — this answers all of it from an address, in a
few seconds, in a form you can read down the phone.

It is also the City's **published accessible alternative** to the zoning map. If someone says they
cannot use the map, this is what you point them to. You do not need to apologise for the map or
explain the rule — just offer this.

### Handling a request

1. Ask for the street address, or the 14-digit parcel number from their tax notice.
2. Type it in. Exact formatting does not matter.
3. Read the relevant section back. Use **Copy results as text** to paste into an email.

### Requests you must log

If someone contacts you **because they could not use a City map or this page**, that is an
accessibility request and it must be logged — date received, what was asked, what was provided,
date resolved. The log is the record that demonstrates the City responds, and it matters if the
City is ever asked to show it.

Route to GIS at **<bbusch@millcreekut.gov>**. The published commitment is **5 business days**.

### Questions to hand off, not answer

| Request | Send to |
|:--|:--|
| Zoning verification letter | Planning and Development Services |
| Flood determination for a lender or insurer | Planning; this tool is not sufficient |
| "Can I build X here?" | Planning |
| Plat dimensions, easements, setbacks | GIS or Planning — staff read the plat aloud |
| Disputed utility provider | The provider; the bill or meter is authoritative |

### What not to say

- Don't say the data is definitive. Utility and hazard boundaries are approximate.
- Don't present the FEMA result as a lender's flood determination or the special-study-area result
  as a site-specific geologic assessment.
- Don't tell someone to "just use the map instead" if they've said they can't. That is the whole
  problem this exists to solve.

---

## 3. For GIS staff maintaining the configuration

Everything you need to edit is in the `CFG` object at the top of the `<script>` in `index.html`,
above the line:

```js
/* ==================================================================
   No further edits needed below this line.
   ================================================================== */
```

Edit, commit, push. `deploy-staging.yml` builds and stages the change automatically; production is a
separate, human-approved promotion — see `docs/azure-hosting.md`. If something breaks, roll back by
promoting the last known-good staging run, which needs the same approval as any other promotion.

### Contact details and the service commitment

```js
contact: {
  phone: "801-214-2754",
  phoneHref: "+18012142754",
  email: "bbusch@millcreekut.gov",
  sla: "within 5 business days"
},

planning: {
  phone: "801-214-2700",
  phoneHref: "+18012142700",
  email: "planner@millcreekut.gov",
  url: "https://millcreekut.gov/151/Planning-Zoning"
}
```

This feeds every error message and every fallback offer in the app. **The response time is a public
promise** — if staff cannot meet 5 business days, change it here rather than leaving it unmet.

### Owner of record

```js
parcel: { showOwner: true }
```

Set `false` to hide it. The Assessor stores multiple owners in one semicolon-delimited field with
tenancy codes; the app splits them into a list and expands the codes (`JT` → joint tenants). Add
codes to the `TENANCY` map if you meet an unfamiliar one.

### Adding a data layer

```js
{ key:"mylayer",                       // unique short id
  group:"Services",                    // which results card it appears under
  label:"My layer",                    // what the resident sees
  url:"/My_Service/FeatureServer/0",   // path after CFG.org
  fields:{ FIELDNAME:"Friendly label" }
}
```

**Before you add it, check two things.**

**1. The layer index.** It is usually not 0.

```text
https://services9.arcgis.com/XRrSFvEwSsReIxuA/arcgis/rest/services/<SERVICE>/FeatureServer?f=json
```

Known: Council districts **2**, water service **3**, subdivisions **7**.

**2. Whether the layer has usable attributes.**

```text
.../FeatureServer/<index>?f=json
```

If `fields` contains only `OBJECTID` and shape fields, a field-driven display renders **blank**.
Use boolean mode instead:

```js
{ key:"myoverlay", group:"Zoning", label:"In my overlay area",
  url:"/My_Overlay/FeatureServer/0", boolean:true,
  note:"What this overlay requires." }
```

Boolean layers always print an explicit Yes or No. Word the `label` as a statement — "In a historic
district" — so "Yes" reads correctly after it.

**If you omit `fields` entirely,** the app reads field aliases and coded-value domains from the
service and shows the first three useful fields. Fine for a quick addition; name the fields
explicitly for anything resident-facing.

### Layer options

| Option | Effect |
|:--|:--|
| `fields` | Which attributes show, and their labels. Order is preserved |
| `boolean: true` | Render as Yes/No. Use for layers with no attributes |
| `note` | Explanation shown when a boolean layer is "Yes" |
| `hidden: true` | Query it but don't display — used for cross-checks. Still give it a `sourceOwner` and `reviewedOn`: if a visible layer names it in `dependsOn`, residents see its attribution |
| `dependsOn` | Keys of hidden layers this layer derives a displayed result from (the FEMA layer's cross-check comparison). Their owners and review dates are named in the card's "Sources:" sentences, directly after this layer's, so no displayed result has an unnamed source |
| `attachments: true` | Also fetch attached files (the recorded plat) |
| `attachmentLabel` | Link label for attachments |
| `nameField` | Field holding the organisation's name. Used as **link text**, so a link reads "Rocky Mountain Power" rather than "Provider website" |
| `linkName` | Same idea, but a fixed string — for layers with no name field (the waste district) |
| `sourceOwner` | Organisation responsible for the source or local maintenance. Shown to residents, on every card, in a "Sources: <owner>, checked <date> — <label>" sentence (10 September 2026) — write it as a public-facing name, not an internal shorthand |
| `reviewedOn` | Date GIS last checked the source and configured fields (`YYYY-MM-DD`). Also shown to residents as part of the sentence above, spelled out in words ("9 August 2026"); update it whenever you actually re-check a layer, the same discipline as `CFG.release.dataReviewedOn` |
| `cardinality` | `"one"` when one polygon should match; unexpected overlaps are flagged |
| `geometryMode: "parcel"` | Intersect the full parcel boundary instead of its stored point |
| `coverage: true` | Report **every** designation that covers the parcel, not the first match. See "Coverage layers" below |
| `designationKey` | Field whose value identifies a designation (`ZONE_`, `LandUse`). Adjacent features sharing a value are one answer |
| `designationConstant: true` | The layer has no designation field; membership is the whole answer (the City Center Overlay) |
| `expectedCoverage: true` | Every parcel should be in one of these, so nothing found is a gap in the map rather than a real "No" |
| `coverageNoun`, `coverageNounPlural`, `coverageWholeNoun`, `coverageMapName`, `coveragePolygonNoun`, `coverageGapTail` | The words this layer's sentences are built from |
| `rankField`, `rankOrder` | For overlapping categorical polygons, display the highest configured category |
| `kind` | Select specialized behavior, currently `femaFlood` or the hidden `femaLocalCrosscheck` |
| `distance`, `units` | Add an ArcGIS proximity distance to the spatial query |

**Layers that share an identical `sourceOwner` and `reviewedOn` collapse into one "Sources:"
sentence** naming every one of their labels, instead of repeating the same source once per layer. If
you review two layers on different days, even by one day, give them their true, different
`reviewedOn` values — do not round them to match. Rounding two genuinely different review dates to
the same value makes them collapse into a sentence that claims a joint check that did not happen.

### Row shape is the same for every layer

**Every** row reads `<Layer label> — <Field label>` — not just the first. Four utilities each
contributing a row labelled simply "Phone" is ambiguous on screen, and worse with a screen reader,
which reads rows one at a time with no memory of which block they belong to. Every row has to stand
on its own.

**So keep `label` short.** It is prepended to every row of that layer. "Electrical" gives
"Electrical — Phone"; "Electrical service provider area" would give
"Electrical service provider area — Phone". Keep field labels short for the same reason — the layer
label already carries the context.

**Always configure `fields`** for anything resident-facing. The unconfigured fallback grabs the first
three attributes it finds, which is how an irrelevant Salt Lake County contact once appeared under
Services (it came from the fireworks layer, since removed).

### Links and phone numbers

URL values become links titled by `nameField` / `linkName`, falling back to the field label. Never a
bare URL — that fails 2.4.4.

Phone values become `tel:` links **only if they are actually dialable** — 10 digits, or 11 starting
with 1 — and are reformatted as `(801) 483-6900`. Anything else renders as plain text. This
validation previously exposed and helped correct a nine-digit waste-district value; a dead phone
link is worse than plain text for someone who cannot see that the number looks wrong.
**If you see a number rendered as plain text, that is a data defect worth fixing at source.**

### Hazard and designation sources

Do not display the denormalized `flood_zone`, `in_wui`, `sensitive_land`, or `is_historic` fields
from `Millcreek_Parcels`. They can lag behind their source layers. Current determinations are
spatial queries in `CFG.LAYERS`: FEMA NFHL is the primary flood source and the public-map flood
layer is a hidden cross-check; the surface fault rupture special-study area, WUI, Sensitive Land
and historic designations use their current public-map layers. All use `geometryMode: "parcel"`.

The FEMA handler preserves every classification touching the parcel, displays the highest using a
documented conservative precedence, and makes disagreement with Millcreek's copy visible. The
comparison ignores FEMA's minimal-X polygon because that classification is absent from the local
layer. The ordering is an application display rule, not a FEMA risk score. Run the same logic in an
ArcGIS Python environment with:

```bash
python scripts/fema_highest_hazard.py 16283040280000
```

### Standing disclaimers

```js
GROUP_NOTES: {
  "Services": "Service boundaries are approximate map data and may be incomplete or out of date.…",
  "Natural hazards": "Hazard maps are for general screening and may not show site-specific…"
}
```

Shown every time with the whole group, keyed by `group` name. These exist because utility and hazard
data are third-party products with real topological defects. **Do not remove them.** If you add a
group carrying third-party data, add a note for it.

### Address matching

Two tables, no logic changes needed:

```js
synonyms: { EAST:"E", AVENUE:"AVE", DRIVE:"DR", ... }
streetAliases: { "MILL CREEK":"MILLCREEK", "DEER CREEK":"DEERCREEK" }
```

`synonyms` maps spelled-out words to the abbreviation the data stores. `streetAliases` handles local
variants.

**Rule for `streetAliases`: only map a variant that does not already exist as its own street name.**
Both `MILLCREEK CANYON` and `MILLCREEK CYN` exist in the data — aliasing one to the other would hide
real addresses.

To find the real street names:

```text
.../Address_Points/FeatureServer/0/query?where=UPPER(StreetName) LIKE '%YOURTEXT%'
   &outFields=StreetName&returnDistinctValues=true&returnGeometry=false&f=json
```

### After any change — check these

Run the deterministic developer checks first:

```bash
npm ci
npx playwright install chromium
npm test
```

- [ ] Search `1344 East Chambers Avenue`. Results load, no blank rows.
- [ ] **Tab through with a keyboard only.** Every control reachable, focus always visible.
- [ ] Arrow keys move through the address list; <kbd>Esc</kbd> closes it.
- [ ] Any new boolean layer shows Yes **or** No, never blank.
- [ ] A successful boolean source query shows Yes or No; a missing FEMA classification shows
      **Unknown**, never an assumed No.
- [ ] New third-party layer has a `GROUP_NOTES` entry.
- [ ] Each new layer has `sourceOwner`, `reviewedOn`, and `cardinality`.
- [ ] Test over `http://localhost`, **not** by double-clicking the file. Over `file://` the browser
      blocks the ArcGIS request and every lookup fails even though nothing is wrong. The app warns
      you on load if you do this.
- [ ] Browser console is clean. Errors are logged as `[lookup] … <kind> <message>` — the kind tells
      you whether it was the network, the browser, rate limiting, or a rejected query.
- [ ] A CSP error means a new host needs adding to `public/staticwebapp.config.json`.
- [ ] Print preview still includes the disclaimer.
- [ ] Copied text includes warnings, data notes, links and the public disclaimer.

Then run `npm run check:services` against the public ArcGIS schemas. After the commit is promoted to
production, run `npm run build && npm run check:deployment` to compare the live HTML and security
headers with the built artifact. The check refuses to run without `dist/`, and since Netlify was
retired it requires an exact byte match with no tolerated host transformation.

> `check:deployment` was red from 13 to 26 August 2026 for a hosting reason, not a deployment fault —
> Netlify's Pretty URLs post-processing rewrote two links in the deployed pages, and the check aborted
> before reaching the header checks, which were verified by hand and passed. **Repaired 26–27 August
> 2026**: Pretty URLs is off, every gate now runs, and all findings are reported together. See
> docs/changes/CHANGES-2026-08-13.md §7.

### Coverage layers

Base zoning, future land use and the City Center Overlay carry `coverage: true`. They ask three
questions of their service per lookup instead of one: what the parcel boundary touches, which of
those cover area inside it (a multipoint of probe points), and whether one of them contains the whole
parcel (`esriSpatialRelWithin`). `CFG.coverage` holds the probe grid, the probe cap, the coordinate
precision and the paging budget.

Four rules govern what comes out, and none of them is optional:

- **Nothing the first query found is ever hidden.** A designation the probes could not confirm is
  labelled as an unconfirmed touch and shown anyway.
- **No proportion is ever published.** Probes prove a designation covers area inside the property;
  nothing measures how much. "Most", "small" and "too small" are not available words.
- **A coverage layer never renders "Not in this area."** No polygon on an `expectedCoverage` layer
  is a gap in the map; on the optional overlay it is a real "No".
- **A check that did not complete is reported next to the answer**, never instead of it and never
  silently.

Adding a coverage layer means adding its `designationKey` (or `designationConstant`), its wording
keys, and a live contract in `scripts/check-services.mjs` on a real parcel that exercises it. The
probe geometry lives in two places by necessity — the page's pure helper region and
`scripts/service-contract-core.mjs` — and a unit test compares them character for character. Edit
both together.

### Adding a layer from a different host

The CSP currently allows Millcreek ArcGIS Online and FEMA hazards services. Add any new origin to
`connect-src` in the `Content-Security-Policy` entry of `public/staticwebapp.config.json`'s
`globalHeaders`, or every query to it fails:

```text
"Content-Security-Policy": "… connect-src https://services9.arcgis.com https://hazards.fema.gov https://newhost.example.gov; …"
```

### Long parcel boundaries are posted, not shortened

Most requests go to ArcGIS as a normal GET. When the whole request URL would be longer than
`CFG.request.maxUrlBytes` (1900), the page sends exactly the same parameters as a form POST instead,
because the hosted service answers HTTP 404 above roughly 2,048 bytes and a parcel boundary is easily
that long. About 12 of every 1,000 Millcreek parcels are over the limit; before 10 September 2026
those parcels showed "Temporarily unavailable" on every boundary-queried layer.

Nothing to do when adding a layer — the choice is automatic and applies to both pages. Two things
not to do:

- **Do not "fix" a long query by rounding the geometry** (`geometryPrecision` or similar). Coordinate
  precision is what decides whether a parcel touches a flood zone or a 400-foot rental buffer.
  Shortening the boundary would change the answer the page publishes.
- **Do not raise `maxUrlBytes` past about 2000.** It exists to stay under the service's own ceiling,
  with margin for the proxies in between. Lowering it is safe: it only sends more queries as POST.

The CSP does not change for this — same host, and a form POST needs no preflight.

### What not to change without care

- The `<h1>`/`<h2>`/`<h3>` structure — screen reader users navigate by it.
- The `aria-live` status region — removing it makes results silent.
- `head$.focus()` after a lookup — this is what lands users on their results.
- Anything in the combobox keyboard handling.
- The static "Prefer to ask a person?" section. It is plain HTML on purpose so it survives a
  JavaScript failure. Never move it into rendered content.
