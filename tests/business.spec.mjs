import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const address={FullAdd:"1344 E CHAMBERS AVE",ParcelID:"16283040280000",City:"MILLCREEK",ZipCode:"84106",UnitType:null,UnitID:null};
const otherAddress={FullAdd:"1234 E ELM ST",ParcelID:"16264570049999",City:"MILLCREEK",ZipCode:"84106",UnitType:null,UnitID:null};
const geometry={rings:[[
  [-111.816,40.698],[-111.814,40.698],[-111.814,40.700],
  [-111.816,40.700],[-111.816,40.698]
]],spatialReference:{wkid:4326}};

/* The hosted service answers HTTP 404 to a GET whose full URL passes about 2,048
   bytes — verified live on 10 September 2026 — so the fixture does too. The buffer
   query carries the parcel boundary and is the one that reaches that length. */
const SERVICE_URL_LIMIT=2048;

async function mockArcGIS(page,state={}){
  const requests=state.requests||(state.requests=[]);
  await page.route("**/arcgis/rest/services/**",async route=>{
    const request=route.request();
    requests.push({method:request.method(),url:request.url(),body:request.postData()||""});
    if(request.method()==="GET"&&Buffer.byteLength(request.url(),"utf8")>SERVICE_URL_LIMIT)
      return route.fulfill({status:404,body:"URL too long"});
    const url=new URL(request.url()),path=url.pathname;
    const json=body=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(body)});
    if(!path.endsWith("/query"))return json({fields:[]});
    if(path.includes("/Address_Points/")){
      if(state.addressAnswer)return json(state.addressAnswer);
      // exceededTransferLimit is how ArcGIS reports that it capped the result set.
      if(state.addressOverflow) return json({
        features:Array.from({length:10},(unused,index)=>({attributes:{...address,
          FullAdd:"13"+index+"4 E CHAMBERS AVE",
          ParcelID:"1628304028000"+index}})),
        exceededTransferLimit:true
      });
      const where=url.searchParams.get("where")||"";
      // Two distinct streets, so a lookup of the wrong parcel is visible in the heading.
      if(state.twoAddresses)
        return json({features:[{attributes:where.includes("ELM")?otherAddress:address}]});
      const attributes=state.addressWithoutParcelId?{...address,ParcelID:null}:address;
      return json({features:[{attributes}]});
    }
    if(path.includes("/Millcreek_Parcels/")){
      if(state.parcelAnswer)return json(state.parcelAnswer);
      if(state.delayParcel)await new Promise(resolve=>setTimeout(resolve,state.delayParcel));
      const where=url.searchParams.get("where")||"";
      const known=[address,otherAddress].find(one=>where.includes(one.ParcelID))||address;
      return json({features:[{attributes:{
        parcel_id:known.ParcelID,prop_location:known.FullAdd
      },geometry:state.geometry||geometry}]});
    }
    if(path.includes("/Licensed_Short_Term_Rentals/FeatureServer/0/")){
      if(state.countRental)state.countRental();
      if(state.rentalStatus)return route.fulfill({status:state.rentalStatus,body:"rejected"});
      if(state.activeAnswer)return json(state.activeAnswer);
      if(state.malformedActiveResponse)return json({});
      return json({features:state.active?[{attributes:{parcel_id:address.ParcelID}}]:[]});
    }
    if(path.includes("/Licensed_Short_Term_Rentals/FeatureServer/1/")){
      if(state.countBuffer)state.countBuffer();
      if(state.bufferFailure)return route.fulfill({status:503,body:"temporary failure"});
      if(state.bufferAnswer)return json(state.bufferAnswer);
      if(state.malformedBufferResponse)return json({});
      const features=(state.buffers??[{parcel_id:"99999999999999",BUFF_DIST:400}])
        .map(attributes=>({attributes}));
      return json({features});
    }
    return json({features:[]});
  });
  return requests;
}

async function loadByKeyboard(page){
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await expect(page.locator("#sugg")).toBeVisible();
  await page.locator("#q").press("ArrowDown");
  await page.locator("#q").press("Enter");
  await expect(page.locator("#results")).toBeVisible();
}

test.beforeEach(async({page})=>{
  await mockArcGIS(page);
  await page.goto("/business-licensing.html");
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
});

test("shows the official Millcreek identity and city homepage link",async({page})=>{
  await expect(page.locator(".brand-logo")).toHaveAttribute("alt","Millcreek city logo");
  expect(await page.locator(".brand-logo").evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(page.getByRole("link",{name:"Millcreek city homepage"}))
    .toHaveAttribute("href","https://millcreekut.gov/");
});

test("licensing page has no detectable axe violations before or after lookup",async({page})=>{
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
  await loadByKeyboard(page);
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
});

test("the focused result reports another rental buffer without unrelated property topics",async({page})=>{
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Appears in the October 2026"})).toContainText("No");
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("Yes");
  await expect(page.locator("#results-body")).toContainText("Business Licensing makes the official measurement");
  await expect(page.locator("#results-body")).not.toContainText("Zoning");
  await expect(page.locator("#results-body")).not.toContainText("FEMA");
  await page.locator("#copy").click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toContain("Screening result only");
});

test("a parcel's own buffer is excluded from the another-rental answer",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{active:true,buffers:[{parcel_id:address.ParcelID,BUFF_DIST:400}]});
  await page.reload();
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Appears in the October 2026"})).toContainText("Yes");
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("No");
});

test("a pointer click on a licensing address suggestion loads the screen",async({page})=>{
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await expect(page.locator("#sugg li")).toHaveCount(1);
  await page.locator("#sugg li").click();
  await expect(page.locator("#r-head")).toContainText("1344 E CHAMBERS AVE");
});

test("a capped licensing address list is announced as partial",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{addressOverflow:true});
  await page.reload();
  await page.locator("#q").fill("Chambers");
  await expect(page.locator("#sugg li")).toHaveCount(10);
  await expect(page.locator("#status")).toContainText("Showing the first 10 matches");
  await expect(page.locator("#status")).toContainText("narrow the list");
});

test("the licensing debounce delay honours its configuration",async({page})=>{
  await page.evaluate(()=>{CFG.request.suggestDebounceMs=60_000});
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await page.waitForTimeout(750);
  await expect(page.locator("#sugg")).toBeHidden();
  await expect(page.locator("#q")).toHaveAttribute("aria-expanded","false");
});

test("leaving the licensing combobox closes its suggestions",async({page})=>{
  await page.locator("#q").fill("3300 East");
  await expect(page.locator("#sugg")).toBeVisible();
  await page.locator("#q").press("Tab");
  await expect(page.locator("#sugg")).toBeHidden();
  await expect(page.locator("#q")).toHaveAttribute("aria-expanded","false");
});

test("a failed buffer source is Unknown and the page reflows at 320 pixels",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{bufferFailure:true});
  await page.setViewportSize({width:320,height:900});
  await page.reload();
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("Unknown");
  await expect(page.locator("#status")).toContainText("unavailable data source");
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a malformed rental response is Unknown rather than a rendering failure",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{malformedActiveResponse:true});
  await page.reload();
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Appears in the October 2026"})).toContainText("Unknown");
  await expect(page.locator("#status")).toContainText("unavailable data source");
});

test("a malformed buffer response is Unknown rather than No",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{malformedBufferResponse:true});
  await page.reload();
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("Unknown");
  await expect(page.locator("#status")).toContainText("unavailable data source");
});

/* The three tests below cover cancellation ownership. `chosen` and the sequence
   ticket must both be claimed by the input event itself, not by the debounced
   search that runs 250 ms later — otherwise an action taken inside that window
   either screens a stale parcel or is silently aborted by the late suggestion.
   The debounce delay is configuration so these windows are held open on purpose
   rather than depending on how fast the run happens to be. */

test("editing the address after picking one does not screen the previous parcel",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{twoAddresses:true});
  await page.reload();
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await expect(page.locator("#sugg li")).toHaveCount(1);
  await page.locator("#sugg li").first().click();
  await expect(page.locator("#r-head")).toContainText("1344 E CHAMBERS AVE");

  // Hold the debounce open so the pending search cannot clear the stale selection.
  await page.evaluate(()=>{CFG.request.suggestDebounceMs=60_000});
  await page.locator("#q").fill("1234 East Elm Street");
  await page.locator("#lookup button[type=submit]").click();
  await expect(page.locator("#r-head")).toContainText("1234 E ELM ST");
  await expect(page.locator("#r-head")).not.toContainText("CHAMBERS");
});

/* These two dispatch the input event and the superseding action inside one
   page.evaluate, so the ordering is fixed by JavaScript rather than by how long a
   Playwright click takes to become actionable. Driving them as separate actions
   lets the debounce fire first, which passes without exercising the race at all. */

/* Keyboard selection, not pointer selection. A pointer click is protected by
   accident: pick() empties the listbox, so the click reaches the document handler
   with a detached target, closest(".combo") returns null, and dismissSuggestions()
   clears the pending timer as a side effect. Choosing with Enter fires no click, so
   nothing clears it — the vulnerable path is the keyboard one this page exists for. */
test("a suggestion pending when an address is chosen by keyboard does not abort the lookup",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{delayParcel:1500});
  await page.reload();
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await expect(page.locator("#sugg li")).toHaveCount(1);
  await page.evaluate(()=>{
    CFG.request.suggestDebounceMs=50;
    const q=document.querySelector("#q");
    const key=name=>q.dispatchEvent(new KeyboardEvent("keydown",{key:name,bubbles:true,cancelable:true}));
    q.value=q.value+" ";
    q.dispatchEvent(new Event("input",{bubbles:true}));  // queues a suggestion at +50 ms
    key("ArrowDown");
    key("Enter");                                       // supersedes it right now
  });
  await expect(page.locator("#results")).toBeVisible({timeout:8000});
  await expect(page.locator("#status")).toContainText("Results ready");
  await expect(page.locator("#sugg")).toBeHidden();
});

test("a suggestion pending when the form is submitted does not abort the screen",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{delayParcel:1500});
  await page.reload();
  await page.evaluate(()=>{
    CFG.request.suggestDebounceMs=50;
    const q=document.querySelector("#q");
    q.value="1344 East Chambers Avenue";
    q.dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector("#lookup").requestSubmit();
  });
  await expect(page.locator("#results")).toBeVisible({timeout:8000});
  await expect(page.locator("#status")).toContainText("Results ready");
});

// Cancellation has to actually cancel. Asserting only the error name is not enough:
// the name is derived from signal.aborted in the catch, so it reads AbortError even
// when the request was sent and answered. Count the round trip instead.
test("a request whose task was already superseded is never sent",async({page})=>{
  let requests=0;
  await page.route("**/superseded-probe**",route=>{
    requests++;
    return route.fulfill({status:200,contentType:"application/json",body:"{}"});
  });
  // Classified `kind`, matching index.html: the shared layer does not surface raw
  // DOMException names, because "AbortError" and "TypeError" need different words.
  const outcome=await page.evaluate(async()=>{
    const controller=new AbortController();
    controller.abort();
    try{ await fetchJson(new URL(location.origin+"/superseded-probe"),controller.signal); return "resolved"; }
    catch(error){ return error.kind; }
  });
  expect(outcome).toBe("aborted");
  expect(requests).toBe(0);
});

/* Retry policy. Retrying a rejected query cannot change its answer: it doubles the
   worst-case wait to two full timeouts and adds load to a service that may already
   be refusing work. Only network, rate-limit, server and timeout failures are worth
   a second attempt. */
test("a permanent service error is reported without a retry",async({page})=>{
  let requests=0;
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{rentalStatus:400,countRental:()=>{requests++}});
  await page.reload();
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Appears in the October 2026"})).toContainText("Unknown");
  expect(requests).toBe(1);
});

test("a transient service error is retried once",async({page})=>{
  let requests=0;
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{bufferFailure:true,countBuffer:()=>{requests++}});
  await page.reload();
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("Unknown");
  expect(requests).toBe(2);
});

// A status glyph inside the same text node is spoken: "black circle Yes". axe cannot
// see this, so it needs its own assertion.
test("status glyphs are hidden from assistive technology",async({page})=>{
  await loadByKeyboard(page);
  const flags=page.locator("#results-body .flag");
  await expect(flags).not.toHaveCount(0);
  for(const glyph of await page.locator("#results-body .flag .g").all())
    await expect(glyph).toHaveAttribute("aria-hidden","true");
  await expect(page.locator(".pair",{hasText:"Appears in the October 2026"})).toContainText("No");
  expect(await page.locator("#results-body .flag .g").count())
    .toBe(await flags.count());
});

test("address suggestions without parcel IDs are discarded",async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{addressWithoutParcelId:true});
  await page.reload();
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await expect(page.locator("#sugg")).toBeHidden();
  await expect(page.locator("#status")).toContainText("No addresses match");
});

/* ---------------------------------------------------------------------------
   Reflow-under-zoom and focus-visibility regressions, matching app.spec.mjs.
   The existing 320px assertion above covers 1.4.10 at default text size; these
   add the enlarged-text case (1.4.4) and the programmatic focus indicator
   (2.4.7), neither of which axe can detect.
   --------------------------------------------------------------------------- */

for(const scale of [200,400]){
  test(`licensing page reflows at 320px with text scaled to ${scale}%`,async({page})=>{
    await page.setViewportSize({width:320,height:900});
    await loadByKeyboard(page);
    await page.evaluate(pct=>{
      document.documentElement.style.fontSize=(16*pct/100)+"px";
    },scale);
    await page.waitForTimeout(150);
    const doc=await page.evaluate(()=>
      document.documentElement.scrollWidth-document.documentElement.clientWidth);
    expect(doc).toBeLessThanOrEqual(1);
  });
}

test("licensing page allows long unbreakable tokens to break",async({page})=>{
  await loadByKeyboard(page);
  const wrap=await page.evaluate(()=>({
    body:getComputedStyle(document.body).overflowWrap,
    dd:getComputedStyle(document.querySelector("#results-body dd")).overflowWrap
  }));
  expect(wrap.body).toBe("break-word");
  expect(wrap.dd).toBe("anywhere");
});

test("licensing programmatic focus targets declare a visible focus outline",async({page})=>{
  await loadByKeyboard(page);
  expect(await page.evaluate(()=>document.activeElement.id)).toBe("r-head");
  const declared=await page.evaluate(()=>
    [...document.styleSheets]
      .flatMap(sheet=>{try{return [...sheet.cssRules]}catch{return []}})
      .filter(rule=>rule.selectorText&&/#(main|r-head):focus\b/.test(rule.selectorText))
      .map(rule=>({selector:rule.selectorText,
        outline:rule.style.outline||rule.style.outlineWidth||""})));
  const targets=declared.map(rule=>rule.selector).join(" ");
  expect(targets).toContain("#r-head:focus");
  expect(targets).toContain("#main:focus");
  for(const rule of declared){
    expect(rule.outline).not.toBe("");
    expect(rule.outline).not.toMatch(/\bnone\b/);
  }
});

test("licensing status region announces atomically",async({page})=>{
  await expect(page.locator("#status")).toHaveAttribute("aria-atomic","true");
  await expect(page.locator("#status")).toHaveAttribute("aria-live","polite");
  await expect(page.locator("#status")).toHaveAttribute("role","status");
});

// The header logo is sized in rem, so at 400% text it grew to 288px — past a
// 320px viewport before any text — and flex:0 0 auto forbids shrinking. It
// carries no information, so the px cap is correct rather than a workaround, and
// is easy to mistake for cosmetic and delete. The caps are what satisfy 1.4.4
// here; the flex-wrap assertion guards layout quality, not conformance.
test("the licensing brand logo does not scale with text past the viewport",
  async({page})=>{
    await page.setViewportSize({width:320,height:900});
    await page.evaluate(()=>{document.documentElement.style.fontSize="64px"});
    const header=await page.evaluate(()=>({
      wrap:getComputedStyle(document.querySelector(".brand-lockup")).flexWrap,
      logo:document.querySelector(".brand-logo").getBoundingClientRect().width
    }));
    expect(header.wrap).toBe("wrap");
    expect(header.logo).toBeLessThanOrEqual(88);
  });

// The back-link is the only inline-block on either page, and inline-block is
// shrink-to-fit: its used width comes from min-content, i.e. its longest word.
// body{overflow-wrap:break-word} breaks words visually but does not reduce the
// min-content contribution, so without a cap the link holds its intrinsic width
// and pushes the page sideways. Only `anywhere` reduces min-content, and that is
// scoped to dt,dd,li so an <h3> cannot break mid-word.
//
// This shipped broken and passed locally for weeks: CI measured 58px of overflow
// on Linux while Windows measured 0, because Segoe UI is simply narrow enough to
// fit where the Linux default sans is not. The platform default font decided
// whether a WCAG 1.4.4 criterion passed. The token below takes the font out of
// the question - no font fits it - so the assertion fails on every platform.
//
// Verified discriminating: with the cap removed this reports the link at 1356px
// inside a 192px container. Asserted against the container rather than a fixed
// px number so any correct fix passes, not only max-width.
test("the licensing back-link cannot outgrow its container",async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.evaluate(()=>{document.documentElement.style.fontSize="64px"});
  const nav=await page.evaluate(()=>{
    const link=document.querySelector(".nav a");
    link.textContent="Backtothegeneralpropertylookupwithnobreaks";
    return {
      link:link.getBoundingClientRect().width,
      container:link.parentElement.getBoundingClientRect().width,
      doc:document.documentElement.scrollWidth-document.documentElement.clientWidth
    };
  });
  expect(nav.link).toBeLessThanOrEqual(nav.container);
  expect(nav.doc).toBeLessThanOrEqual(1);
});

/* An over-long buffer query — 10 September 2026.
   -----------------------------------------------------------------------
   This screen's buffer query carries the whole parcel boundary, so it is the
   licensing page's oversized request. As a GET past about 2,048 bytes the
   service answers 404, which rendered "Unknown" on the separation question:
   the one answer a resident cannot act on, for perhaps 12 parcels in 1,000.

   52 vertices is a measurement, not a round number: it encodes to roughly 2,300
   bytes against the configured buffer layer path, over both the page's
   CFG.request.maxUrlBytes and the service's own ceiling. */
function ringOf(vertices){
  const points=Array.from({length:vertices-1},(unused,index)=>{
    const angle=(index/(vertices-1))*Math.PI*2;
    return [Number((-111.815+0.0012345678*Math.cos(angle)).toFixed(9)),
      Number((40.699+0.0012345678*Math.sin(angle)).toFixed(9))];
  });
  return {rings:[[...points,points[0]]],spatialReference:{wkid:4326}};
}

test("a licensing parcel whose boundary overflows the URL is posted and still answered",
  async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  const requests=await mockArcGIS(page,{geometry:ringOf(52)});
  await page.reload();
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
  const limit=await page.evaluate(()=>CFG.request.maxUrlBytes);
  expect(limit,"the URL limit is configuration, not a constant in the code").toBe(1900);
  await loadByKeyboard(page);

  const bufferQueries=requests.filter(request=>
    request.url.includes("/FeatureServer/1/query")||request.body.includes("BUFF_DIST"));
  expect(bufferQueries.length,"the buffer layer was queried").toBeGreaterThan(0);
  for(const request of bufferQueries){
    expect(request.method).toBe("POST");
    expect(request.body).toContain("geometry=");
    expect(request.url).not.toContain("geometry=");
    expect(Buffer.byteLength(request.url+"?"+request.body,"utf8"),
      "the fixture must exceed the limit to prove anything").toBeGreaterThan(limit);
  }
  expect(requests.filter(request=>request.method==="GET"&&
    Buffer.byteLength(request.url,"utf8")>limit)).toEqual([]);

  // Yes/No, not the Unknown the 404 used to produce.
  await expect(page.locator(".pair",{hasText:"Appears in the October 2026"})).toContainText("No");
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("Yes");
  await expect(page.locator("#results-body")).not.toContainText("did not return a result");
  await expect(page.locator("#status")).toContainText("Two licensing-map checks completed");
});

test("a licensing buffer that genuinely fails still says so rather than answering No",
  async({page})=>{
  await page.unrouteAll({behavior:"wait"});
  await mockArcGIS(page,{geometry:ringOf(52),bufferFailure:true});
  await page.reload();
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
  await loadByKeyboard(page);
  await expect(page.locator(".pair",{hasText:"Within 400 feet"})).toContainText("Unknown");
  await expect(page.locator("#results-body")).toContainText("did not return a result");
});

/* An unreadable answer is a failed check, on every service this page asks. Read as
   an empty one it says "not found" or "No", which an applicant would act on. The
   genuine empty answers are tested beside them so the two cannot be merged. */
const unreadable=[
  ["has no feature list",{}],
  ["has a row without attributes",{features:[{}]}],
  ["has an empty row",{features:[null]}],
  ["is cut off before its first row",{features:[],exceededTransferLimit:true}]
];
const listedRow="Appears in the October 2026",nearbyRow="Within 400 feet";
const ownBuffer={attributes:{parcel_id:address.ParcelID,BUFF_DIST:400}};
const otherBuffer={attributes:{parcel_id:"99999999999999",BUFF_DIST:400}};

async function reopen(page,state){
  await page.unrouteAll({behavior:"wait"});
  const requests=await mockArcGIS(page,state);
  await page.reload();
  await page.evaluate(()=>{CFG.request.retryDelayMs=1});
  return requests;
}
async function submit(page,term){
  // Hold the suggestion search back so the submitted search is the one that answers.
  await page.evaluate(()=>{CFG.request.suggestDebounceMs=60_000});
  await page.locator("#q").fill(term);
  await page.locator("#lookup button[type=submit]").click();
}

for(const [name,answer] of unreadable){
  test(`an address answer that ${name} is a service problem, not a miss`,async({page})=>{
    await reopen(page,{addressAnswer:answer});
    await page.locator("#q").fill("1344 East Chambers Avenue");
    await expect(page.locator("#status")).toContainText("address service is not responding correctly");
    await submit(page,"1344 East Chambers");
    await expect(page.locator("#status")).toContainText("address service is not responding correctly");
    await expect(page.locator("#status")).toHaveAttribute("data-tone","error");
  });

  test(`a parcel answer that ${name} is a service problem, not a miss`,async({page})=>{
    await reopen(page,{parcelAnswer:answer});
    await submit(page,address.ParcelID);
    await expect(page.locator("#status")).toContainText("property service is not responding correctly");
    await expect(page.locator("#results")).toBeHidden();
  });

  test(`a rental answer that ${name} is Unknown and leaves the buffer answer`,async({page})=>{
    await reopen(page,{activeAnswer:answer});
    await submit(page,address.ParcelID);
    await expect(page.locator(".pair",{hasText:listedRow})).toContainText("Unknown");
    await expect(page.locator(".pair",{hasText:nearbyRow})).toContainText("Yes");
    await expect(page.locator("#status")).toContainText("unavailable data source");
  });

  test(`a buffer answer that ${name} is Unknown and leaves the rental answer`,async({page})=>{
    await reopen(page,{active:true,bufferAnswer:answer});
    await submit(page,address.ParcelID);
    await expect(page.locator(".pair",{hasText:nearbyRow})).toContainText("Unknown");
    await expect(page.locator(".pair",{hasText:listedRow})).toContainText("Yes");
    await expect(page.locator("#results-body")).toContainText("did not return a result");
    await expect(page.locator("#status")).toContainText("unavailable data source");
  });
}

test("a cut-off address list with no usable row is a service problem, not a miss",async({page})=>{
  await reopen(page,{addressAnswer:{
    features:[{attributes:{...address,ParcelID:null}}],exceededTransferLimit:true}});
  await submit(page,"1344 East Chambers");
  await expect(page.locator("#status")).toContainText("address service is not responding correctly");
});

test("a cut-off buffer list holding only the parcel's own buffer is Unknown, not No",async({page})=>{
  await reopen(page,{active:true,bufferAnswer:{features:[ownBuffer],exceededTransferLimit:true}});
  await submit(page,address.ParcelID);
  await expect(page.locator(".pair",{hasText:nearbyRow})).toContainText("Unknown");
  await expect(page.locator("#status")).toContainText("unavailable data source");
});

test("a cut-off buffer list holding another rental's buffer still proves Yes",async({page})=>{
  await reopen(page,{bufferAnswer:{features:[ownBuffer,otherBuffer],exceededTransferLimit:true}});
  await submit(page,address.ParcelID);
  await expect(page.locator(".pair",{hasText:nearbyRow})).toContainText("Yes");
});

// ArcGIS answers an empty boundary with zero buffers rather than an error (checked
// live 26 December 2026), so a blank shape would come back as a confident "No".
for(const [name,shape] of [["missing",undefined],["empty",{rings:[]}],["blank",{rings:[[]]}]]){
  test(`${name} parcel boundary: nearby rentals are Unknown and is never sent to the buffer layer`,async({page})=>{
    const requests=await reopen(page,{buffers:[],parcelAnswer:{features:[{attributes:{
      parcel_id:address.ParcelID,prop_location:address.FullAdd},geometry:shape}]}});
    await submit(page,address.ParcelID);
    await expect(page.locator(".pair",{hasText:nearbyRow})).toContainText("Unknown");
    await expect(page.locator(".pair",{hasText:listedRow})).toContainText("No");
    expect(requests.filter(request=>request.url.includes("/FeatureServer/1/query"))).toEqual([]);
  });
}

test("genuine empty answers still read as not found and No",async({page})=>{
  await reopen(page,{addressAnswer:{features:[]}});
  await page.locator("#q").fill("1344 East Chambers Avenue");
  await expect(page.locator("#status")).toContainText("No addresses match");
  await submit(page,"1344 East Chambers");
  await expect(page.locator("#status")).toContainText("No property matches that address");

  await reopen(page,{parcelAnswer:{features:[]}});
  await submit(page,address.ParcelID);
  await expect(page.locator("#status")).toContainText("No Millcreek parcel was found");

  await reopen(page,{buffers:[]});
  await submit(page,address.ParcelID);
  await expect(page.locator(".pair",{hasText:listedRow})).toContainText("No");
  await expect(page.locator(".pair",{hasText:nearbyRow})).toContainText("No");
  await expect(page.locator("#results-body")).not.toContainText("Unknown");
  await expect(page.locator("#status")).toContainText("Two licensing-map checks completed");
});
