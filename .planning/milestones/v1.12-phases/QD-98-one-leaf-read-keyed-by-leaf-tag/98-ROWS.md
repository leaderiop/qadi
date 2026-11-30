# Rows ledger: the base titles of the edited test files

Every title that each of the eleven ledger files holds at `phase_base`, one row per title in source order (a `describe` row stands before
the titles it holds), each with the fate it has now. A title is a `describe`, `it` or `test` call, and in the acceptance step file a step
pattern (`Given`, `When`, `Then`, `And`, `But`). `98-check.mjs rows` judges this file against the titles at `phase_base` and at HEAD, in both
directions, and `rows --close` refuses a fate still `open` in a file that changed since `phase_base`. A title written as a call or as a
template with a substitution (`row.name`, `${tag}: …`) is one call site that the runner expands into several tests; it is listed once, as
written.

The eleven files are the three edited by a static plan and the eight a keyed landing is predicted to edit:

- `packages/core/test/PortAccess.tst.ts` (the call-type pins)
- `packages/http/test/QadiHttpError.test.ts` (the name rows)
- `packages/core/test/SinkCodec.test.ts` (the fix's refused-on-decode payload)
- `packages/core/test/PortAccess.test.ts`, `packages/core/test/PortFacts.characterisation.test.ts`, `packages/core/test/PortRemote.test.ts`,
  `packages/core/test/LeafRowAgreement.test.ts`, `packages/core/test/DecisionHistory.test.ts`, `packages/core/test/SignatureHistory.test.ts`,
  `packages/core/test/Evaluate.test.ts` and `features/features/port-calls/port-calls.steps.test.ts` (predicted for the keyed read)

A file not in table one gets its base-title block in the commit that first edits it, read from `phase_base` with
`node <D>98-check.mjs rows --inventory <file>`. A file of table one that is never edited keeps every fate `open` and stays byte-identical to
`phase_base`.

A row of table one reads `| <file> | <base title> | <fate> | <target or reason> |`, where the fate is one of:

- `open`: the file is unchanged since `phase_base`
- `kept`: the title is in the file at HEAD
- `retargeted`: the title is in the file at HEAD and asserts the same property over the changed module
- `renamed`: the property is the same and the title changed; the target names the new title
- `moved`: the test lives in another file; the target names the file and the title as `<file> :: <title>`
- `deleted`: the property is gone or held elsewhere; the target gives the reason and names what holds it in backticks

The four tables are: one, the base titles with their fates; two, the titles the phase adds (`| File | Added title | Reason |`); three, the
existing rows that table-driven outcomes and skips are cited from (`| Outcome or skip | Cited title | File |`); four, the assertions a title
loses (`| File | Title | Removed assertion | Reason |`).

The ledger rule: every commit that edits a title-bearing test file sets, in that same commit, the fate of each base title it changes here,
and lists each title it adds, absent at `phase_base`, in table two.

The assertion rule: a title that is kept, retargeted, renamed or moved never loses an assertion unless table four names it by file, title and
the exact assertion text, with the reason; `rows` judges that in both directions, so a line still in the title that a row says is gone fails,
and a line gone with no row fails. A move of an assertion is never a weakening.

The literal rule: a `kept` or `open` title keeps every literal expectation its body held at `phase_base`. A row whose literal expectation
changes value, not shape, is reported to the owner and not edited, with one exception: the `{ _tag: "MissingResourceId" }` payload of
`SinkCodec.test.ts`'s title `a decode refuses an error payload missing a field its tag requires` moves, in the fix commit, to a row that
round-trips a `MissingResourceId` without a relation. That is the one changed expectation the judges allow.

Cross-check at `phase_base`, measured in plan 05: the runners' own counts against this inventory. A runner counts tests, not `describe`
calls. It expands a table-driven call site into one test per row, and runs every test inside a `describe` built in a loop once per pass of
that loop. The vitest counts are `pnpm exec vitest list --staticParse=false`. vitest's default `list` parses statically, and here it reads
every call whose name starts with `test`, such as `testLayer(subjectWith({}))`, as a test, so it is not the runner's count (see the plan 05
summary).

- `PortAccess.tst.ts`: 10 titles (10 `test`), 13 assertions; tstyche ran 10 tests and 13 assertions, in both passes
- `QadiHttpError.test.ts`: 29 titles (7 `describe`, 22 `it`), 45 assertions; vitest ran 55 tests: the 19 calls with fixed text and the 12
  tags each of the three `${tag}: …` call sites expands into (36)
- `SinkCodec.test.ts`: 171 titles (30 `describe`, 141 `it`), 235 assertions; vitest ran 171 tests: the 136 calls with fixed text, and the 35
  that five call sites expand into. Those are `${name}: the v2 bytes decode to the record that was encoded` (8), `name` (7),
  `version: ${JSON.stringify(version)}` (6), `${name} is UnsupportedVersion, version undefined` (6) and
  `${name}: today's ordered keys, none undefined` (8). `every version in the read set decodes: ${version}` expands into one test
- `PortAccess.test.ts`: 32 titles (9 `describe`, 23 `it`), 75 assertions; vitest ran 69 tests: the 17 calls that run once, the three
  `row.name` expands into, the four `${name} at ${scope} scope` expands into, and the four calls inside the `describe(d.port)` and
  `describe(row.name)` loops, which run nine times each (36), one of them a `${how}` template that runs twice per pass (9 more)
- `PortFacts.characterisation.test.ts`: 35 titles (6 `describe`, 29 `it`), 38 assertions; vitest ran 72 tests: the 28 titled calls and the
  44 routes that the one call site `title(route)` expands into
- `PortRemote.test.ts`: 52 titles (11 `describe`, 41 `it`), 76 assertions; vitest ran 90 tests: the 29 calls outside the `d.port`
  describe, the 11 inside it once for each of the five ports (55), and the six that the one template call site expands into
- `LeafRowAgreement.test.ts`: 9 titles (2 `describe`, 7 `it`), 17 assertions; vitest ran 7 tests
- `DecisionHistory.test.ts`: 33 titles (11 `describe`, 22 `it`), 63 assertions; vitest ran 22 tests
- `SignatureHistory.test.ts`: 45 titles (12 `describe`, 33 `it`), 78 assertions; vitest ran 33 tests
- `Evaluate.test.ts`: 237 titles (22 `describe`, 215 `it`), 483 assertions; vitest ran 225 tests: the 213 calls with fixed text, and the
  12 that two call sites expand into: `${name} evaluates at exactly maxDepth and fails one level deeper` (9) and
  `a 100k-deep ${name} chain evaluates with maxDepth: Infinity, not a defect` (3)
- `port-calls.steps.test.ts`: 29 titles (11 `Given`, 4 `When`, 14 `Then`), 26 assertions. The acceptance runner counts scenarios, not
  step patterns: `pnpm --filter @qadi/features exec vitest list --staticParse=false` lists the 12 scenarios of `port-calls.feature`, whose
  59 steps match these 29 patterns. So there is no per-title count to match, and the file has no `describe`, `it` or `test` call

Totals: 682 titles and 1149 assertions in eleven files.

## Base titles

| File | Base title | Fate | Target or reason |
| ---- | ---------- | ---- | ---------------- |
| `packages/core/test/PortAccess.tst.ts` | a signature read cannot be called with loose strings | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | a signature read is called with its leaf and the resource | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | a relationship read cannot be called with loose strings | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | a relationship read is called with its leaf and the resource | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | an acted read cannot be called with loose strings | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | an acted read takes the interpreter first, then either acted leaf and the resource | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | an attribute read cannot be called with loose strings | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | an attribute read takes the interpreter first, then its leaf | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | a custom read cannot be called with loose strings | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/core/test/PortAccess.tst.ts` | a custom read is called with its leaf and the resource | retargeted | the same pins over `readLeaf`, through `paramsOf(readLeaf)`, mapped as `98-check.mjs typing --variant` maps them |
| `packages/http/test/QadiHttpError.test.ts` | toResponse | kept | |
| `packages/http/test/QadiHttpError.test.ts` | maps every EnforcementError tag to its documented status code | kept | |
| `packages/http/test/QadiHttpError.test.ts` | answers an EnforcementError with an empty body, and logs nothing | kept | |
| `packages/http/test/QadiHttpError.test.ts` | answers SubjectExtractionFailed with its tag-only JSON 502, and never the reason | kept | |
| `packages/http/test/QadiHttpError.test.ts` | classifyHttpEnforcementFailure | kept | |
| `packages/http/test/QadiHttpError.test.ts` | agrees with every wire entry's class, and calls an extraction failure an outage | kept | |
| `packages/http/test/QadiHttpError.test.ts` | logDenial | kept | |
| `packages/http/test/QadiHttpError.test.ts` | logs an AccessDenied's stable code, subject and reason, exactly | kept | |
| `packages/http/test/QadiHttpError.test.ts` | logs an UndischargedObligation's stable code, subject and every obligation id, comma-joined | kept | |
| `packages/http/test/QadiHttpError.test.ts` | the redacted *Response schemas | kept | |
| `packages/http/test/QadiHttpError.test.ts` | RelationshipResolveErrorResponse encodes the tag and the safe fields, never `cause` | kept | |
| `packages/http/test/QadiHttpError.test.ts` | DecisionHistoryUnavailableResponse encodes the tag and `event`, never `cause` | kept | |
| `packages/http/test/QadiHttpError.test.ts` | CustomPredicateErrorResponse encodes the tag and `name`, never `reason` | kept | |
| `packages/http/test/QadiHttpError.test.ts` | SignatureHistoryUnavailableResponse encodes the tag, subjectId and resourceId, never `cause` | kept | |
| `packages/http/test/QadiHttpError.test.ts` | AttributeResolveErrorResponse encodes the tag and `attribute`, never `cause` | kept | |
| `packages/http/test/QadiHttpError.test.ts` | the two routing shapes | kept | |
| `packages/http/test/QadiHttpError.test.ts` | answer the same status for every tag | kept | |
| `packages/http/test/QadiHttpError.test.ts` | ENFORCEMENT_ERROR_WIRE | kept | |
| `packages/http/test/QadiHttpError.test.ts` | ${tag}: status, annotation and class all agree | kept | |
| `packages/http/test/QadiHttpError.test.ts` | holds exactly the twelve tags, in the declared OpenAPI order | kept | |
| `packages/http/test/QadiHttpError.test.ts` | each entry's class is what classifyEnforcementError says for its real error | kept | |
| `packages/http/test/QadiHttpError.test.ts` | ${tag}: projecting then encoding leaks none of the sensitive values | kept | |
| `packages/http/test/QadiHttpError.test.ts` | SignatureHistoryUnavailable's projection carries resourceId only when the error had one | kept | |
| `packages/http/test/QadiHttpError.test.ts` | the DecisionHistoryUnavailable projection and body carry its event | kept | |
| `packages/http/test/QadiHttpError.test.ts` | the SignatureHistoryUnavailable projection and response body carry no subject id when the error has none | kept | |
| `packages/http/test/QadiHttpError.test.ts` | the DecisionHistoryUnavailable projection and response body carry no event when the error has none | kept | |
| `packages/http/test/QadiHttpError.test.ts` | the projection of a real AccessDenied drops the trace before the encoder | kept | |
| `packages/http/test/QadiHttpError.test.ts` | every HttpApi wire schema encodes only its declared fields | kept | |
| `packages/http/test/QadiHttpError.test.ts` | ${tag}: exact key set, and none of the sensitive values | kept | |
| `packages/core/test/SinkCodec.test.ts` | a record survives the wire | kept | |
| `packages/core/test/SinkCodec.test.ts` | an allow round-trips through validation | kept | |
| `packages/core/test/SinkCodec.test.ts` | a path-shaped, wildcarded field spec round-trips opaquely | kept | |
| `packages/core/test/SinkCodec.test.ts` | a denial keeps its reason | kept | |
| `packages/core/test/SinkCodec.test.ts` | an obligation record round-trips | kept | |
| `packages/core/test/SinkCodec.test.ts` | a nested policy and trace survive | kept | |
| `packages/core/test/SinkCodec.test.ts` | optional fields normalise | kept | |
| `packages/core/test/SinkCodec.test.ts` | an explicitly-undefined optional arrives absent, and reads the same | kept | |
| `packages/core/test/SinkCodec.test.ts` | every error variant crosses, and its stable code is derivable from _tag | kept | |
| `packages/core/test/SinkCodec.test.ts` | each one round-trips to the same tag and fields | kept | |
| `packages/core/test/SinkCodec.test.ts` | an Error cause survives round-trip recognizably, via Schema.Defect | kept | |
| `packages/core/test/SinkCodec.test.ts` | a cause that cannot be JSON-represented does not take the record down | kept | |
| `packages/core/test/SinkCodec.test.ts` | every literal the wire admits is exercised | kept | |
| `packages/core/test/SinkCodec.test.ts` | each cache outcome round-trips | kept | |
| `packages/core/test/SinkCodec.test.ts` | each obligation outcome round-trips | kept | |
| `packages/core/test/SinkCodec.test.ts` | an absent optional is absent from the JSON text, not written as undefined or null | kept | |
| `packages/core/test/SinkCodec.test.ts` | an absent MissingAction expectation is absent on the JSON wire | kept | |
| `packages/core/test/SinkCodec.test.ts` | a present MissingAction expectation is carried onto the JSON wire | kept | |
| `packages/core/test/SinkCodec.test.ts` | the wire is untrusted | kept | |
| `packages/core/test/SinkCodec.test.ts` | a malformed payload fails rather than half-building a record | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown tag is refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | a pre-0.10 Decision record with no subjectId is UnsupportedVersion, never given a sentinel subject | kept | |
| `packages/core/test/SinkCodec.test.ts` | a policy that is not a policy is refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | a decode refuses an error payload missing a field its tag requires | retargeted | its `{ _tag: "MissingResourceId" }` payload moves to `a MissingResourceId with no relation round-trips without one`, because `relation` is optional |
| `packages/core/test/SinkCodec.test.ts` | a Deny arriving with no reason is refused, not given an invented one | kept | |
| `packages/core/test/SinkCodec.test.ts` | an Allow carrying a reason is refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | the wire's recursive positions are depth-bounded before Schema recurses | kept | |
| `packages/core/test/SinkCodec.test.ts` | a policy nested past MAX_DECODE_DEPTH fails typed, naming the bound | kept | |
| `packages/core/test/SinkCodec.test.ts` | a trace nested past MAX_DECODE_DEPTH fails typed, naming the bound | kept | |
| `packages/core/test/SinkCodec.test.ts` | a policy nested well within the bound still decodes | kept | |
| `packages/core/test/SinkCodec.test.ts` | an extreme depth (60,000) fails through the Effect channel, never as a defect | kept | |
| `packages/core/test/SinkCodec.test.ts` | decodeSinkRecord rejects an excess property inside its embedded Policy, matching Policy.ts | kept | |
| `packages/core/test/SinkCodec.test.ts` | a typo'd field inside the embedded policy is a decode failure, not a silent drop | kept | |
| `packages/core/test/SinkCodec.test.ts` | the positive control: the same embedded policy with no excess key still decodes | kept | |
| `packages/core/test/SinkCodec.test.ts` | decodeSinkRecord ignores an unknown envelope key and refuses one anywhere nested | kept | |
| `packages/core/test/SinkCodec.test.ts` | a record with an unknown top-level key decodes, to the record without it (a newer sender) | kept | |
| `packages/core/test/SinkCodec.test.ts` | an obligation record with an unknown top-level key decodes | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown key inside the decision is still refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown key inside the error is still refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown key inside the embedded policy is still refused, beside an ignored envelope key | kept | |
| `packages/core/test/SinkCodec.test.ts` | an array is not an envelope: refused, never projected into an empty record | kept | |
| `packages/core/test/SinkCodec.test.ts` | a stored `at` of 1e400 or -1e400 (which JSON.parse reads as ±Infinity) is Malformed: the inbound twin of wireHazard's NonFinite | kept | |
| `packages/core/test/SinkCodec.test.ts` | an in-memory record with `at: NaN` is Malformed | kept | |
| `packages/core/test/SinkCodec.test.ts` | encodeSinkRecord — the outbound operation (ARCH-09) | kept | |
| `packages/core/test/SinkCodec.test.ts` | a resolver cause crosses through Schema.Defect(), never refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | an Error cause becomes {name, message} | kept | |
| `packages/core/test/SinkCodec.test.ts` | a cyclic cause is accepted with the cycle dropped | kept | |
| `packages/core/test/SinkCodec.test.ts` | a BigInt cause becomes "10n" | kept | |
| `packages/core/test/SinkCodec.test.ts` | NaN in a cause becomes null | kept | |
| `packages/core/test/SinkCodec.test.ts` | the HTTP-client error becomes {name, message} | kept | |
| `packages/core/test/SinkCodec.test.ts` | a value that would not round-trip is refused, with its path | kept | |
| `packages/core/test/SinkCodec.test.ts` | a cyclic resource is Circular where the repeat is met | kept | |
| `packages/core/test/SinkCodec.test.ts` | a Set in the resource is Opaque Set | kept | |
| `packages/core/test/SinkCodec.test.ts` | a Map, a RegExp, binary data, a Promise and a boxed primitive are each Opaque, by kind | kept | |
| `packages/core/test/SinkCodec.test.ts` | a HasCustom.params holding a BigInt is Unrepresentable bigint under [policy, params] | kept | |
| `packages/core/test/SinkCodec.test.ts` | a function and a symbol are Unrepresentable, by kind | kept | |
| `packages/core/test/SinkCodec.test.ts` | an object with an enumerable symbol key is Unrepresentable symbol — JSON drops the key | kept | |
| `packages/core/test/SinkCodec.test.ts` | NaN and the infinities in the resource are NonFinite | kept | |
| `packages/core/test/SinkCodec.test.ts` | an invalid Date is NonFinite | kept | |
| `packages/core/test/SinkCodec.test.ts` | an undefined array element is Unrepresentable undefined-element | kept | |
| `packages/core/test/SinkCodec.test.ts` | a URL is Opaque CustomToJSON | kept | |
| `packages/core/test/SinkCodec.test.ts` | an Error inside the resource is Opaque Error | kept | |
| `packages/core/test/SinkCodec.test.ts` | any other built-in is Opaque OtherBuiltIn | kept | |
| `packages/core/test/SinkCodec.test.ts` | a throwing getter is EncodeFailed, never a throw | kept | |
| `packages/core/test/SinkCodec.test.ts` | a thrown value that cannot even be described is still EncodeFailed, never a throw | kept | |
| `packages/core/test/SinkCodec.test.ts` | a thrown Error whose message is not a string is EncodeFailed with its string form | kept | |
| `packages/core/test/SinkCodec.test.ts` | the refusal names the record it refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | what is accepted | kept | |
| `packages/core/test/SinkCodec.test.ts` | an undefined property arrives with the key absent | kept | |
| `packages/core/test/SinkCodec.test.ts` | a valid Date arrives as its ISO string | kept | |
| `packages/core/test/SinkCodec.test.ts` | a shared, non-cyclic child reached twice is accepted | kept | |
| `packages/core/test/SinkCodec.test.ts` | every finite number is accepted, zero and negatives included | kept | |
| `packages/core/test/SinkCodec.test.ts` | a HasCustom.params that is itself JSON-safe is accepted | kept | |
| `packages/core/test/SinkCodec.test.ts` | an ObligationRecord is accepted as it is | kept | |
| `packages/core/test/SinkCodec.test.ts` | depth is bounded by what a receiver accepts, and the encode cannot overflow | kept | |
| `packages/core/test/SinkCodec.test.ts` | a 5,000-deep policy is TooDeep at [policy], with no throw | kept | |
| `packages/core/test/SinkCodec.test.ts` | a cyclic policy is Circular at [policy] | kept | |
| `packages/core/test/SinkCodec.test.ts` | a hand-built 300-deep trace is TooDeep at [outcome, decision, trace] | kept | |
| `packages/core/test/SinkCodec.test.ts` | an allOf×130 record — one a receiver refuses — is TooDeep | kept | |
| `packages/core/test/SinkCodec.test.ts` | an allOf×90 record succeeds | kept | |
| `packages/core/test/SinkCodec.test.ts` | a deep resource is TooDeep at the first value past the bound | kept | |
| `packages/core/test/SinkCodec.test.ts` | a policy exactly MAX_DECODE_DEPTH deep is TooDeep at the path one past the bound | kept | |
| `packages/core/test/SinkCodec.test.ts` | a trace exactly MAX_DECODE_DEPTH deep is TooDeep at the path one past the bound | kept | |
| `packages/core/test/SinkCodec.test.ts` | properties | kept | |
| `packages/core/test/SinkCodec.test.ts` | totality: encodeSinkRecord never throws, over hostile resources, params and causes (INV-QD-097) | kept | |
| `packages/core/test/SinkCodec.test.ts` | agreement: a resource is TooDeep exactly when the receiver's depth guard would refuse the wire | kept | |
| `packages/core/test/SinkCodec.test.ts` | decodeSinkRecord — the inbound operation (ARCH-09) | kept | |
| `packages/core/test/SinkCodec.test.ts` | each reason | kept | |
| `packages/core/test/SinkCodec.test.ts` | text that does not parse is NotJson | kept | |
| `packages/core/test/SinkCodec.test.ts` | a 60,000-deep input is TooDeep, naming the bound, and nothing throws | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown tag is Malformed | kept | |
| `packages/core/test/SinkCodec.test.ts` | an input that is not an object is Malformed, not a version question | kept | |
| `packages/core/test/SinkCodec.test.ts` | an object naming no version is UnsupportedVersion, with version undefined | kept | |
| `packages/core/test/SinkCodec.test.ts` | a typo'd field inside the embedded policy is Malformed, not a silent drop (CCR-QD-139) | kept | |
| `packages/core/test/SinkCodec.test.ts` | a refusal is a SinkRecordNotDecodable with its own stable code | kept | |
| `packages/core/test/SinkCodec.test.ts` | the value form agrees with the text form | kept | |
| `packages/core/test/SinkCodec.test.ts` | what the receiver keeps doing | kept | |
| `packages/core/test/SinkCodec.test.ts` | a pre-0.10 Decision record with no subjectId is UnsupportedVersion, never given a sentinel subject | kept | |
| `packages/core/test/SinkCodec.test.ts` | a Deny with no reason is refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | an Allow carrying a reason is refused | kept | |
| `packages/core/test/SinkCodec.test.ts` | a record naming no outcome is refused, not given an invented error (ticket 96) | kept | |
| `packages/core/test/SinkCodec.test.ts` | a pre-0.10 record naming both outcomes is refused, not silently given one (ticket 155) | kept | |
| `packages/core/test/SinkCodec.test.ts` | an Error cause comes back as an Error carrying its message | kept | |
| `packages/core/test/SinkCodec.test.ts` | properties | kept | |
| `packages/core/test/SinkCodec.test.ts` | round trip: whatever encodeSinkRecordString emits, decodeSinkRecordString rebuilds, up to the named normalisations (INV-QD-096) | kept | |
| `packages/core/test/SinkCodec.test.ts` | every record shape round-trips (ARCH-71) | kept | |
| `packages/core/test/SinkCodec.test.ts` | an optional key is present after the trip exactly when it held a value, and every envelope key survives | kept | |
| `packages/core/test/SinkCodec.test.ts` | one version: any record's pre-0.10 bytes are UnsupportedVersion, never upgraded into a record | kept | |
| `packages/core/test/SinkCodec.test.ts` | totality: decodeSinkRecordString never throws, over any string (INV-QD-097) | kept | |
| `packages/core/test/SinkCodec.test.ts` | totality: decodeSinkRecord never throws, over any JSON value (INV-QD-097) | kept | |
| `packages/core/test/SinkCodec.test.ts` | v2 bytes: the writer writes the version-2 goldens | kept | |
| `packages/core/test/SinkCodec.test.ts` | a decided record | kept | |
| `packages/core/test/SinkCodec.test.ts` | a Failed record | kept | |
| `packages/core/test/SinkCodec.test.ts` | a Failed record whose resolver cause is an Error | kept | |
| `packages/core/test/SinkCodec.test.ts` | an obligation record | kept | |
| `packages/core/test/SinkCodec.test.ts` | an obligation record carrying subjectId, action and resourceId | kept | |
| `packages/core/test/SinkCodec.test.ts` | a decision carrying resource, action and cache | kept | |
| `packages/core/test/SinkCodec.test.ts` | decodeSinkRecord reads wire version 2, and only it | kept | |
| `packages/core/test/SinkCodec.test.ts` | ${name}: the v2 bytes decode to the record that was encoded | kept | |
| `packages/core/test/SinkCodec.test.ts` | a row written before the identity keys decodes with them absent, and re-encodes byte-identically | kept | |
| `packages/core/test/SinkCodec.test.ts` | an obligation row's identity keys survive a round trip as typed values | kept | |
| `packages/core/test/SinkCodec.test.ts` | a v2 record with an unknown top-level key decodes; a stray pre-0.10 `decided` beside `outcome` is one | kept | |
| `packages/core/test/SinkCodec.test.ts` | a malformed v2 outcome is Malformed | kept | |
| `packages/core/test/SinkCodec.test.ts` | name | kept | |
| `packages/core/test/SinkCodec.test.ts` | no subjectId: required in version 2 | kept | |
| `packages/core/test/SinkCodec.test.ts` | any other version, or none, is UnsupportedVersion, naming what was sent and what is read | kept | |
| `packages/core/test/SinkCodec.test.ts` | version: ${JSON.stringify(version)} | kept | |
| `packages/core/test/SinkCodec.test.ts` | no version key at all: version undefined | kept | |
| `packages/core/test/SinkCodec.test.ts` | the supported version is 2, alone | kept | |
| `packages/core/test/SinkCodec.test.ts` | the read set, written out: supported is [2], and version 2 decodes | kept | |
| `packages/core/test/SinkCodec.test.ts` | no version key: supported is [2], written out | kept | |
| `packages/core/test/SinkCodec.test.ts` | version 1: supported is [2], written out | kept | |
| `packages/core/test/SinkCodec.test.ts` | version 3: supported is [2], written out | kept | |
| `packages/core/test/SinkCodec.test.ts` | the string 2: supported is [2], written out | kept | |
| `packages/core/test/SinkCodec.test.ts` | version 2, written out, decodes | kept | |
| `packages/core/test/SinkCodec.test.ts` | every version in the read set decodes: ${version} | kept | |
| `packages/core/test/SinkCodec.test.ts` | pre-0.10 bytes (wire version 1) are refused whole, never upgraded (0.11.0) | kept | |
| `packages/core/test/SinkCodec.test.ts` | ${name} is UnsupportedVersion, version undefined | kept | |
| `packages/core/test/SinkCodec.test.ts` | the same record labelled version 1 is UnsupportedVersion, version 1 | kept | |
| `packages/core/test/SinkCodec.test.ts` | property: a v2 record naming no outcome, a malformed one, or an unknown nested key never decodes, and never throws (INV-QD-098) | kept | |
| `packages/core/test/SinkCodec.test.ts` | the stored-record envelope (ARCH-11 D-11-e) | kept | |
| `packages/core/test/SinkCodec.test.ts` | a decision, a failure and an obligation record round-trip with three labels | kept | |
| `packages/core/test/SinkCodec.test.ts` | the rebuilt record keeps its class, and a failure's cause is preserved | kept | |
| `packages/core/test/SinkCodec.test.ts` | the environment is the producer's and survives unchanged, whatever it says | kept | |
| `packages/core/test/SinkCodec.test.ts` | pins the encoded envelope | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown top-level envelope key is ignored, as on the record (ADR-QD-096 D-15-c) | kept | |
| `packages/core/test/SinkCodec.test.ts` | an envelope with a bad environment or no record is Malformed | kept | |
| `packages/core/test/SinkCodec.test.ts` | each envelope refusal names its own reason | kept | |
| `packages/core/test/SinkCodec.test.ts` | a record the envelope carries is decoded by decodeSinkRecord's rules | kept | |
| `packages/core/test/SinkCodec.test.ts` | a bare record — what a server older than 0.10 sends — is refused as Malformed, never stamped | kept | |
| `packages/core/test/SinkCodec.test.ts` | a non-JSON-safe resource is refused, not thrown | kept | |
| `packages/core/test/SinkCodec.test.ts` | a backlog served through the envelope decodes element by element | kept | |
| `packages/core/test/SinkCodec.test.ts` | ARCH-71: the encoded value keeps today's keys | kept | |
| `packages/core/test/SinkCodec.test.ts` | ${name}: today's ordered keys, none undefined | kept | |
| `packages/core/test/SinkCodec.test.ts` | the Malformed message decodeSinkRecord gives, written out | kept | |
| `packages/core/test/SinkCodec.test.ts` | at is Infinity | kept | |
| `packages/core/test/SinkCodec.test.ts` | at is NaN | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown decision _tag | kept | |
| `packages/core/test/SinkCodec.test.ts` | a subjectId that is not a string | kept | |
| `packages/core/test/SinkCodec.test.ts` | no outcome | kept | |
| `packages/core/test/SinkCodec.test.ts` | a stray second outcome | kept | |
| `packages/core/test/SinkCodec.test.ts` | a typo inside the embedded policy | kept | |
| `packages/core/test/SinkCodec.test.ts` | decodeSinkRecordWithJson: the record and its JSON form from one decode | kept | |
| `packages/core/test/SinkCodec.test.ts` | each version-2 golden reads to its record and to its own text | kept | |
| `packages/core/test/SinkCodec.test.ts` | an unknown envelope key is absent from the JSON form | kept | |
| `packages/core/test/SinkCodec.test.ts` | a record whose keys are reversed gives its JSON form in schema order | kept | |
| `packages/core/test/SinkCodec.test.ts` | an explicit undefined optional field keeps its key | kept | |
| `packages/core/test/SinkCodec.test.ts` | it refuses exactly what decodeSinkRecord refuses | kept | |
| `packages/core/test/SinkCodec.test.ts` | an error member a refused request could not fill stays absent across the wire | kept | |
| `packages/core/test/SinkCodec.test.ts` | a SignatureHistoryUnavailable with no subject id round-trips without one | kept | |
| `packages/core/test/SinkCodec.test.ts` | a DecisionHistoryUnavailable with no event round-trips without one | kept | |
| `packages/core/test/PortAccess.test.ts` | catchPortDefect | kept | |
| `packages/core/test/PortAccess.test.ts` | a typed failure passes through as the same instance | kept | |
| `packages/core/test/PortAccess.test.ts` | a defect becomes the typed error carrying it | kept | |
| `packages/core/test/PortAccess.test.ts` | a synchronous throw becomes the typed error | kept | |
| `packages/core/test/PortAccess.test.ts` | an interruption is never converted | kept | |
| `packages/core/test/PortAccess.test.ts` | a cause with both a Fail and a Die passes through unchanged | kept | |
| `packages/core/test/PortAccess.test.ts` | a cause with a Die and an Interrupt is converted | kept | |
| `packages/core/test/PortAccess.test.ts` | a success is untouched | kept | |
| `packages/core/test/PortAccess.test.ts` | a read's defect error is its port description's | kept | |
| `packages/core/test/PortAccess.test.ts` | AttributeResolver | moved | `packages/core/test/PortAccess.test.ts :: a read's defect error is its port description's` |
| `packages/core/test/PortAccess.test.ts` | DecisionHistory | moved | `packages/core/test/PortAccess.test.ts :: a read's defect error is its port description's` |
| `packages/core/test/PortAccess.test.ts` | RelationshipResolver | moved | `packages/core/test/PortAccess.test.ts :: a read's defect error is its port description's` |
| `packages/core/test/PortAccess.test.ts` | CustomPredicate, whose reason is still the rendered cause | moved | `packages/core/test/PortAccess.test.ts :: a read's defect error is its port description's` |
| `packages/core/test/PortAccess.test.ts` | SignatureHistory | moved | `packages/core/test/PortAccess.test.ts :: a read's defect error is its port description's` |
| `packages/core/test/PortAccess.test.ts` | a read is one body, locally and served (ARCH-47) | kept | |
| `packages/core/test/PortAccess.test.ts` | a signature question leaves equal local and served spans, apart from the interpreter | kept | |
| `packages/core/test/PortAccess.test.ts` | the signature answer keys are the struct's, and onFile is recorded on neither span | kept | |
| `packages/core/test/PortAccess.test.ts` | a served read whose store throws is the port's typed error, never a defect | kept | |
| `packages/core/test/PortAccess.test.ts` | a local read equals a served read, port by port (ARCH-47) | kept | |
| `packages/core/test/PortAccess.test.ts` | d.port | kept | |
| `packages/core/test/PortAccess.test.ts` | row.name | kept | |
| `packages/core/test/PortAccess.test.ts` | leaves equal spans, apart from the interpreter, when answered | kept | |
| `packages/core/test/PortAccess.test.ts` | a store that fails is the port's typed error on both, with the same question | kept | |
| `packages/core/test/PortAccess.test.ts` | a store that ${how} is the port's typed error on both, never a defect | kept | |
| `packages/core/test/PortAccess.test.ts` | counts once in the asker's own metric and never in the served one | kept | |
| `packages/core/test/PortAccess.test.ts` | a missing resource id still leaves its question on the span (D-07) | kept | |
| `packages/core/test/PortAccess.test.ts` | row.name | kept | |
| `packages/core/test/PortAccess.test.ts` | a scoped read reaches its port only with the id its leaf's scope calls for (INV-QD-288) | kept | |
| `packages/core/test/PortAccess.test.ts` | ${name} at ${scope} scope | kept | |
| `packages/core/test/PortAccess.test.ts` | readAttribute consults the resolver only for a key the subject does not own | kept | |
| `packages/core/test/PortAccess.test.ts` | an own key, even one holding undefined, never reaches the resolver | kept | |
| `packages/core/test/PortAccess.test.ts` | a missing key and an inherited name each reach the resolver once | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | each port states its own facts | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | AttributeResolver states its facts | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | DecisionHistory states its facts | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | RelationshipResolver states its facts | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | CustomPredicate states its facts | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | SignatureHistory states its facts | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | the registry lists the ports in one order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | forEveryPort visits the five ports in registry order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | tabulatePorts keys its rows in registry order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | each port metric preregisters its words | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | portCallsTotal preregisters the five ports, in order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | portRetriesTotal preregisters the five ports, in order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | portTimeoutsTotal preregisters the five ports, in order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | servedPortCallsTotal preregisters the five ports, in order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | predicatePortCallsTotal preregisters the two ports toPredicate reads, in order | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | each port's question and answer travel as one fixed text | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | AttributeResolver's question | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | AttributeResolver's answer | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | DecisionHistory's question | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | DecisionHistory's answer | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | RelationshipResolver's question | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | RelationshipResolver's answer | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | CustomPredicate's question | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | CustomPredicate's answer | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | SignatureHistory's question | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | SignatureHistory's answer | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | a host answers one fixed question per port | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | AttributeResolver answers a served attribute | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | DecisionHistory answers a served event | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | RelationshipResolver answers a served relation | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | CustomPredicate answers a served predicate | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | SignatureHistory answers once its records are opted in | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | servingFor declares what one policy per port asks | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | a scoped read at every site | kept | |
| `packages/core/test/PortFacts.characterisation.test.ts` | title(route) | kept | |
| `packages/core/test/PortRemote.test.ts` | d.port | kept | |
| `packages/core/test/PortRemote.test.ts` | an answer round-trips | kept | |
| `packages/core/test/PortRemote.test.ts` | the port's own facet names the one name an allowlist admits | kept | |
| `packages/core/test/PortRemote.test.ts` | the shape is named for what it is | kept | |
| `packages/core/test/PortRemote.test.ts` | an outage reaches the asker as the port's own error, with no server cause | kept | |
| `packages/core/test/PortRemote.test.ts` | a store that dies is an outage, never a defect | kept | |
| `packages/core/test/PortRemote.test.ts` | a store that throws is answered Unavailable, never a defect | kept | |
| `packages/core/test/PortRemote.test.ts` | a question about another subject is refused, not answered | kept | |
| `packages/core/test/PortRemote.test.ts` | a question outside the declaration is refused | kept | |
| `packages/core/test/PortRemote.test.ts` | a malformed body is refused by the serving half, never thrown | kept | |
| `packages/core/test/PortRemote.test.ts` | a transport failure is the port's error carrying it | kept | |
| `packages/core/test/PortRemote.test.ts` | a reply that is not a reply is undecodable | kept | |
| `packages/core/test/PortRemote.test.ts` | a remote port (ADR-QD-107) | kept | |
| `packages/core/test/PortRemote.test.ts` | an attribute with no JSON form is refused as unencodable | kept | |
| `packages/core/test/PortRemote.test.ts` | a question the serving half receives names the session's subject, not the body's | kept | |
| `packages/core/test/PortRemote.test.ts` | a declaration is admitted through the port's facet (SERV-02) | kept | |
| `packages/core/test/PortRemote.test.ts` | a required attribute list declared empty admits nothing, not even inherited names | kept | |
| `packages/core/test/PortRemote.test.ts` | a required predicate list declared empty admits nothing | kept | |
| `packages/core/test/PortRemote.test.ts` | a required attribute list that is missing or not a list serves nothing | kept | |
| `packages/core/test/PortRemote.test.ts` | a required predicate list that is missing or not a list serves nothing | kept | |
| `packages/core/test/PortRemote.test.ts` | an open port with no list admits any name | kept | |
| `packages/core/test/PortRemote.test.ts` | a signature question asked remotely (PORT-04) | kept | |
| `packages/core/test/PortRemote.test.ts` | leaves a local and a served span equal apart from the interpreter | kept | |
| `packages/core/test/PortRemote.test.ts` | says a requirement that matches nothing on file did not match, on both spans | kept | |
| `packages/core/test/PortRemote.test.ts` | a malformed signature answer from a store is never a defect (WR-01) | kept | |
| `packages/core/test/PortRemote.test.ts` | a served read fails with the port's typed error | kept | |
| `packages/core/test/PortRemote.test.ts` | a local read fails with the port's typed error | kept | |
| `packages/core/test/PortRemote.test.ts` | answerRemotely replies Unavailable and does not die | kept | |
| `packages/core/test/PortRemote.test.ts` | the signature question carries the asker's requirement (D-03) | kept | |
| `packages/core/test/PortRemote.test.ts` | meaning and signerRole survive encode, decode and args | kept | |
| `packages/core/test/PortRemote.test.ts` | their absence survives the round trip, and an old question still decodes | kept | |
| `packages/core/test/PortRemote.test.ts` | an excess property is still refused | kept | |
| `packages/core/test/PortRemote.test.ts` | a requirement that is not a string is refused | kept | |
| `packages/core/test/PortRemote.test.ts` | an outage on the answering side fails the asker's evaluation | kept | |
| `packages/core/test/PortRemote.test.ts` | not(hasRelationship) is a failure, not a grant | kept | |
| `packages/core/test/PortRemote.test.ts` | hasRelationship is a failure, not a denial | kept | |
| `packages/core/test/PortRemote.test.ts` | hasNotActed is a failure, not a grant | kept | |
| `packages/core/test/PortRemote.test.ts` | hasActed is a failure, not a denial | kept | |
| `packages/core/test/PortRemote.test.ts` | an attribute read is a failure | kept | |
| `packages/core/test/PortRemote.test.ts` | a genuine Unknown still crosses as an answer | kept | |
| `packages/core/test/PortRemote.test.ts` | hasRelationship under a serving RelationshipResolverNever is a denial | kept | |
| `packages/core/test/PortRemote.test.ts` | servingFor | kept | |
| `packages/core/test/PortRemote.test.ts` | collects exactly the names the policies ask about | kept | |
| `packages/core/test/PortRemote.test.ts` | serves the signature port only when a policy asks it | kept | |
| `packages/core/test/PortRemote.test.ts` | admits every question evaluate asks a port, for any generated policy | kept | |
| `packages/core/test/PortRemote.test.ts` | a served name is what a leaf's request asks (ARCH-70) | kept | |
| `packages/core/test/PortRemote.test.ts` | ${d.port}: ${tag} asks the same name at every site, and servingFor serves it | kept | |
| `packages/core/test/PortRemote.test.ts` | is stated for every tag a port reads | kept | |
| `packages/core/test/PortRemote.test.ts` | serving facets (SERV-02) | kept | |
| `packages/core/test/PortRemote.test.ts` | names each port-reading leaf under exactly one port, and no other policy tag | kept | |
| `packages/core/test/PortRemote.test.ts` | states each port's allowlist word | kept | |
| `packages/core/test/PortRemote.test.ts` | declares what it admits: declare and admitted agree, per port | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | a signature leaf's outcome is the same through the port read, the fixture judgement and the span | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | every signature row reads as its literal outcome through the port, the fixture judgement and the span | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | an empty list is none on file and an unmatched one none matching, through each reader | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | a resource-scoped signature leaf at a site with no id fails with the missing id and leaves no matched value | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | the span says matched exactly when the signature row holds | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | an acted leaf's outcome is the same through the port read, the fixture judgement and the span | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | a store that cannot say is Unknown for both polarities and both scopes, through the port and the span | kept | |
| `packages/core/test/LeafRowAgreement.test.ts` | a resource-scoped acted leaf at a site with no id fails with the missing id and leaves no answer, whatever the store would say | kept | |
| `packages/core/test/DecisionHistory.test.ts` | DecisionHistory | kept | |
| `packages/core/test/DecisionHistory.test.ts` | DecisionHistoryUnknown | kept | |
| `packages/core/test/DecisionHistory.test.ts` | says Unknown regardless of what's asked | kept | |
| `packages/core/test/DecisionHistory.test.ts` | decisionHistoryFromEvents | kept | |
| `packages/core/test/DecisionHistory.test.ts` | Acted for an exact (subject, event, resource) match | kept | |
| `packages/core/test/DecisionHistory.test.ts` | NotActed — closed world, not Unknown — for anything unlisted | kept | |
| `packages/core/test/DecisionHistory.test.ts` | Acted for 'ever, at all' (resourceId undefined) when any matching event exists | kept | |
| `packages/core/test/DecisionHistory.test.ts` | collision-immune: a subject/event split that would collide under a space-joined key does not | kept | |
| `packages/core/test/DecisionHistory.test.ts` | decisionHistoryPort's wire | kept | |
| `packages/core/test/DecisionHistory.test.ts` | writes an Any-scoped question with no resourceId key, rather than refusing it | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a history read whose request or fixture row the key refuses | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a subject whose id is a symbol fails as DecisionHistoryUnavailable, never answering NotActed | kept | |
| `packages/core/test/DecisionHistory.test.ts` | an event that is a symbol fails with no event and the refusal as its cause, never answering NotActed | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a fixture row whose subject id is a symbol fails every read, never answering NotActed | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a fixture row whose event cannot be read fails every read, never throwing | kept | |
| `packages/core/test/DecisionHistory.test.ts` | actedOutcomeFromEvents | kept | |
| `packages/core/test/DecisionHistory.test.ts` | answers as askActed over the fixture layer does, on every case of the product | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a site whose subject id is a symbol fails as the read does, with the refusal and never NotActed | kept | |
| `packages/core/test/DecisionHistory.test.ts` | an event row whose subject id is a symbol fails as the read does, with the refusal and never NotActed | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a refused event fails as the read does, with no event and never NotActed | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a history fixture whose rows or site cannot be read | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a fixture row that cannot be read fails every read, naming the field and what was thrown | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a site subject that cannot be read fails the judgement with the leaf's event, naming the site | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a resource id that throws fails a Resource leaf, which an Any leaf never reads | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a history fixture whose list of rows cannot be read | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a list that cannot be read fails every read, naming the list and what was thrown | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a history fixture holding an object whose class name is not text | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a row and a site fail with a sentence that names the class generically | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a history store that fails on an event the key admits | kept | |
| `packages/core/test/DecisionHistory.test.ts` | the error has no event and the cause is the store's own | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a history row with one field that cannot be read | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a row whose subjectId cannot be read is refused naming subjectId | kept | |
| `packages/core/test/DecisionHistory.test.ts` | a row whose resourceId cannot be read is refused naming resourceId | kept | |
| `packages/core/test/SignatureHistory.test.ts` | SignatureHistory | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a HasSignature leaf asks the signature port for its own records, naming no one (ADR-QD-114, ARCH-70) | kept | |
| `packages/core/test/SignatureHistory.test.ts` | SignatureHistoryNone | kept | |
| `packages/core/test/SignatureHistory.test.ts` | returns no signatures regardless of what's asked — fail-closed default | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a wired implementation | kept | |
| `packages/core/test/SignatureHistory.test.ts` | resource-scoped and subject-global queries are one method, not two | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a lookup failure is a typed SignatureHistoryUnavailable, distinct from an empty answer | kept | |
| `packages/core/test/SignatureHistory.test.ts` | signatureHistoryFromSignatures | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a resource-scoped query sees only rows stored with that resourceId | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a subject-global query sees only rows stored with no resourceId | kept | |
| `packages/core/test/SignatureHistory.test.ts` | an unlisted subject answers empty, closed-world | kept | |
| `packages/core/test/SignatureHistory.test.ts` | signedAt defaults to 0 when omitted, and is kept when given | kept | |
| `packages/core/test/SignatureHistory.test.ts` | keeps signerRole, algorithm and keyId when given, and leaves each out when omitted | kept | |
| `packages/core/test/SignatureHistory.test.ts` | collision-immune: a subject/resource split that would collide under a colon-joined key does not | kept | |
| `packages/core/test/SignatureHistory.test.ts` | each colliding-looking pair answers only its own row | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a query carrying the asker's requirement reads the pair's rows: the grouping is requirement-free | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a request with no key would fail the read with the port's own error, never answer an empty list | kept | |
| `packages/core/test/SignatureHistory.test.ts` | an untyped fixture entry with an unkeyable subject fails every read, never an empty list | kept | |
| `packages/core/test/SignatureHistory.test.ts` | returns a fresh array per query, not the layer's own internal reference | kept | |
| `packages/core/test/SignatureHistory.test.ts` | signatureHistoryPort's wire | kept | |
| `packages/core/test/SignatureHistory.test.ts` | writes a subject-global question with no resourceId key, rather than refusing it | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a signature read whose request the key refuses | kept | |
| `packages/core/test/SignatureHistory.test.ts` | fails as SignatureHistoryUnavailable with no subject id and the refusal as its cause, never dying | kept | |
| `packages/core/test/SignatureHistory.test.ts` | signatureOutcomeFromSignatures | kept | |
| `packages/core/test/SignatureHistory.test.ts` | answers as askSignature over the fixture layer does, on every case of the product | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a refused fixture row fails as the read does, with the refusal and never NoneOnFile | kept | |
| `packages/core/test/SignatureHistory.test.ts` | at a Resource site with no id, the missing id is answered before any row is read | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a refused query key fails as the read does, with no subject id and never NoneOnFile | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a signature fixture whose rows or site cannot be read | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a fixture row that cannot be read fails every read, naming the field and what was thrown | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a site subject that cannot be read fails the judgement with no subject id, naming the site | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a resource id that throws fails a Resource leaf, which an Any leaf never reads | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a signature fixture whose list of rows cannot be read | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a list that cannot be read fails every read, naming the list and what was thrown | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a signature fixture holding an object whose class name is not text | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row and a site fail with a sentence that names the class generically | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a signature store that fails on a subject id the key admits | kept | |
| `packages/core/test/SignatureHistory.test.ts` | the error has no subject id and the cause is the store's own | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a signature row with one field that cannot be read | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row whose subjectId cannot be read is refused naming subjectId | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row whose resourceId cannot be read is refused naming resourceId | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row whose signerRole cannot be read is refused naming signerRole | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row whose signedAt cannot be read is refused naming signedAt | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row whose algorithm cannot be read is refused naming algorithm | kept | |
| `packages/core/test/SignatureHistory.test.ts` | a row whose keyId cannot be read is refused naming keyId | kept | |
| `packages/core/test/Evaluate.test.ts` | leaf policies | open | |
| `packages/core/test/Evaluate.test.ts` | HasPermission allows when the key is present, with an empty trace | open | |
| `packages/core/test/Evaluate.test.ts` | HasPermission denies with a reason naming the key, and an empty trace | open | |
| `packages/core/test/Evaluate.test.ts` | HasRole matches inherited role names | open | |
| `packages/core/test/Evaluate.test.ts` | HasAttribute reads from the subject without a resolver | open | |
| `packages/core/test/Evaluate.test.ts` | HasAttribute denies with a reason naming the attribute | open | |
| `packages/core/test/Evaluate.test.ts` | AN ABSENT ATTRIBUTE SAYS SO, rather than 'did not match' | open | |
| `packages/core/test/Evaluate.test.ts` | A Neq DENIAL SAYS THE VALUE MATCHED, not 'did not match' | open | |
| `packages/core/test/Evaluate.test.ts` | the Neq mirror holds for a resource attribute too | open | |
| `packages/core/test/Evaluate.test.ts` | a Neq DENIAL WITH AN UNRESOLVED REFERENCE does not claim a match (INV-QD-029) | open | |
| `packages/core/test/Evaluate.test.ts` | a Neq NESTED under someMatch reads the generic sentence, not the excluded-value one | open | |
| `packages/core/test/Evaluate.test.ts` | a Neq ALLOW is unaffected — only the denial sentence changed | open | |
| `packages/core/test/Evaluate.test.ts` | an absent resource attribute says so too | open | |
| `packages/core/test/Evaluate.test.ts` | An Eq against an unresolved reference says so, not 'did not match' | open | |
| `packages/core/test/Evaluate.test.ts` | A Dominates against an unresolved reference says so too | open | |
| `packages/core/test/Evaluate.test.ts` | A non-finite or wrong-typed value is named incomparable | open | |
| `packages/core/test/Evaluate.test.ts` | a composite over an unresolved reference still reads 'did not match' | open | |
| `packages/core/test/Evaluate.test.ts` | A PRESENT-BUT-UNDEFINED VALUE IS STILL 'has no value' | open | |
| `packages/core/test/Evaluate.test.ts` | a matcher referencing action() allows once an action is supplied | open | |
| `packages/core/test/Evaluate.test.ts` | a HasAttribute matcher referencing the resource fails, rather than denies, without one | open | |
| `packages/core/test/Evaluate.test.ts` | a HasAttribute matcher referencing the resource allows once one is supplied | open | |
| `packages/core/test/Evaluate.test.ts` | HasResourceAttribute matches against the resource | open | |
| `packages/core/test/Evaluate.test.ts` | HasResourceAttribute denies with a reason naming the attribute | open | |
| `packages/core/test/Evaluate.test.ts` | HasResourceAttribute does not resolve an inherited prototype member | open | |
| `packages/core/test/Evaluate.test.ts` | HasResourceAttribute fails when no resource is in context | open | |
| `packages/core/test/Evaluate.test.ts` | HasRelationship consults the resolver | open | |
| `packages/core/test/Evaluate.test.ts` | HasRelationship denies when the edge is absent | open | |
| `packages/core/test/Evaluate.test.ts` | AN UNWIRED RESOLVER NAMES ITSELF rather than the missing edge | open | |
| `packages/core/test/Evaluate.test.ts` | A WIRED RESOLVER answering Unknown gets the same sentence, not a false wiring claim | open | |
| `packages/core/test/Evaluate.test.ts` | a hostile depth is clamped before it reaches the resolver as traversal fuel | open | |
| `packages/core/test/Evaluate.test.ts` | HasRelationship fails without resource.id, naming the relation | open | |
| `packages/core/test/Evaluate.test.ts` | HasRelationship fails when there is no resource at all | open | |
| `packages/core/test/Evaluate.test.ts` | the default relationship resolver fails closed | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature allows when a matching signature is on file | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature never compares signedAt to the clock — an ancient signature matches identically to a fresh one (INV-QD-057) | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature matches signerRole when specified, and denies when it doesn't | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature denies, naming the subject, when no signatures are on file at all | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature denies, naming the meaning, when signatures exist but none match | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature's denial names the signer role it required and says it was a HasSignature one | open | |
| `packages/core/test/Evaluate.test.ts` | HasCustom's denial is a HasCustom one in the trace | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature scope: 'Any' matches a subject-global signature with no resource | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature fails without resource.id, naming the meaning | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature fails when there is no resource at all | open | |
| `packages/core/test/Evaluate.test.ts` | HasSignature propagates a wired-but-unreachable store as a typed failure | open | |
| `packages/core/test/Evaluate.test.ts` | the default signature history fails closed | open | |
| `packages/core/test/Evaluate.test.ts` | HasCustom denies when no registry is wired | open | |
| `packages/core/test/Evaluate.test.ts` | HasCustom allows when the registered predicate answers true | open | |
| `packages/core/test/Evaluate.test.ts` | HasCustom denies, naming the predicate, when it answers false | open | |
| `packages/core/test/Evaluate.test.ts` | HasCustom fails, rather than denies, when the name is unregistered in a populated table | open | |
| `packages/core/test/Evaluate.test.ts` | composites | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf denies if any child denies | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf allows when every child allows | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf allows if any child allows | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf denies when every child denies, with the last child's reason | open | |
| `packages/core/test/Evaluate.test.ts` | an AnyOf with no children denies with the generic fallback reason | open | |
| `packages/core/test/Evaluate.test.ts` | Not inverts a denial into an allow, keeping the child in its trace | open | |
| `packages/core/test/Evaluate.test.ts` | Not inverts an allow into a denial, keeping the child in its trace | open | |
| `packages/core/test/Evaluate.test.ts` | Labeled surfaces its label in the trace, and keeps the child | open | |
| `packages/core/test/Evaluate.test.ts` | rejects a tree deeper than maxDepth, carrying the configured limit | open | |
| `packages/core/test/Evaluate.test.ts` | ${name} evaluates at exactly maxDepth and fails one level deeper | open | |
| `packages/core/test/Evaluate.test.ts` | short-circuiting | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/First stops at the first allowing child | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf stops at the first denying child | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/Union evaluates every child by design | open | |
| `packages/core/test/Evaluate.test.ts` | attribute resolution errors propagate rather than denying | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/First performs no relationship lookup once a child allows | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf performs no relationship lookup once a child denies | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/Union performs every relationship lookup by design | open | |
| `packages/core/test/Evaluate.test.ts` | relationship resolution errors propagate rather than denying | open | |
| `packages/core/test/Evaluate.test.ts` | field visibility | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf/Intersection keeps only fields every child allows | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/Union merges the fields of all allowing children | open | |
| `packages/core/test/Evaluate.test.ts` | a strategy outside the union grants no fields (CM-07) | open | |
| `packages/core/test/Evaluate.test.ts` | an anyOf whose strategy names an Object.prototype member grants no fields (C3) | open | |
| `packages/core/test/Evaluate.test.ts` | an unrestricted child means all fields | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf honours an explicit Intersection instead of downgrading | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf/Intersection merges path-shaped fields through mergeFields unchanged | open | |
| `packages/core/test/Evaluate.test.ts` | Not carries no field visibility of its own | open | |
| `packages/core/test/Evaluate.test.ts` | decision metadata | open | |
| `packages/core/test/Evaluate.test.ts` | identifiers come from the service, so they are deterministic | open | |
| `packages/core/test/Evaluate.test.ts` | the decision carries the subject id and a duration | open | |
| `packages/core/test/Evaluate.test.ts` | the trace records children of a composite | open | |
| `packages/core/test/Evaluate.test.ts` | durationMillis is the clock's actual elapsed time, not a sum | open | |
| `packages/core/test/Evaluate.test.ts` | decides correctly with no DecisionCache wired, exercising every field the cache key would otherwise carry | open | |
| `packages/core/test/Evaluate.test.ts` | subject identity references | open | |
| `packages/core/test/Evaluate.test.ts` | allows when the resource attribute equals the subject id | open | |
| `packages/core/test/Evaluate.test.ts` | denies when the resource belongs to someone else | open | |
| `packages/core/test/Evaluate.test.ts` | leaves subject("id") meaning the attribute named id | open | |
| `packages/core/test/Evaluate.test.ts` | the action dimension | open | |
| `packages/core/test/Evaluate.test.ts` | HasAction allows when the caller is performing it | open | |
| `packages/core/test/Evaluate.test.ts` | HasAction denies a different action, naming both | open | |
| `packages/core/test/Evaluate.test.ts` | holding the permission is not performing the action | open | |
| `packages/core/test/Evaluate.test.ts` | an absent action is an error, not a denial | open | |
| `packages/core/test/Evaluate.test.ts` | a matcher may compare the action against subject data | open | |
| `packages/core/test/Evaluate.test.ts` | action() resolves inside a matcher | open | |
| `packages/core/test/Evaluate.test.ts` | a matcher referencing action() without one fails rather than denying | open | |
| `packages/core/test/Evaluate.test.ts` | a missing resource wins over a missing action on HasResourceAttribute | open | |
| `packages/core/test/Evaluate.test.ts` | the same rule holds for a subject attribute matcher | open | |
| `packages/core/test/Evaluate.test.ts` | the action reaches every depth of the tree | open | |
| `packages/core/test/Evaluate.test.ts` | subject, resource and action references all resolve correctly through Not/Rules/Labeled | open | |
| `packages/core/test/Evaluate.test.ts` | read-down and write-up are expressible in one stored policy | open | |
| `packages/core/test/Evaluate.test.ts` | an unevaluated action branch is still not consulted | open | |
| `packages/core/test/Evaluate.test.ts` | the label lattice | open | |
| `packages/core/test/Evaluate.test.ts` | reads down, refuses to read up | open | |
| `packages/core/test/Evaluate.test.ts` | writes up, refuses to write down | open | |
| `packages/core/test/Evaluate.test.ts` | refuses across incomparable compartments, where a scalar would allow | open | |
| `packages/core/test/Evaluate.test.ts` | a broader clearance reads a narrower document at the same level | open | |
| `packages/core/test/Evaluate.test.ts` | the whole rule survives a round trip through JSON | open | |
| `packages/core/test/Evaluate.test.ts` | a subject with no clearance is denied, not errored | open | |
| `packages/core/test/Evaluate.test.ts` | dominates without an action still fails rather than denying | open | |
| `packages/core/test/Evaluate.test.ts` | the integrity lattice | open | |
| `packages/core/test/Evaluate.test.ts` | the dual: the same two labels reverse both answers | open | |
| `packages/core/test/Evaluate.test.ts` | dominance is reflexive, so acting at your own level is permitted | open | |
| `packages/core/test/Evaluate.test.ts` | incomparable compartments refuse a write a scalar would allow | open | |
| `packages/core/test/Evaluate.test.ts` | the whole rule survives a round trip through JSON | open | |
| `packages/core/test/Evaluate.test.ts` | a lowered mark refuses the write an intact one allows | open | |
| `packages/core/test/Evaluate.test.ts` | a static attribute shadows the mark, and the refusal becomes a grant | open | |
| `packages/core/test/Evaluate.test.ts` | decision history | open | |
| `packages/core/test/Evaluate.test.ts` | hasActed allows when the event is recorded | open | |
| `packages/core/test/Evaluate.test.ts` | hasActed denies with a reason naming the event, when it was not | open | |
| `packages/core/test/Evaluate.test.ts` | hasNotActed denies when the event is recorded | open | |
| `packages/core/test/Evaluate.test.ts` | hasNotActed allows when a closed store says it did not happen | open | |
| `packages/core/test/Evaluate.test.ts` | BOTH polarities deny under an unwired port | open | |
| `packages/core/test/Evaluate.test.ts` | hasNotActed is NOT not(hasActed) — the difference is a grant | open | |
| `packages/core/test/Evaluate.test.ts` | scope Any asks without a resource and needs none | open | |
| `packages/core/test/Evaluate.test.ts` | scope Any strips resourceId from the query even when a resource IS present | open | |
| `packages/core/test/Evaluate.test.ts` | scope Resource without resource.id is an error, not a denial | open | |
| `packages/core/test/Evaluate.test.ts` | an unreachable store is an error, not a denial | open | |
| `packages/core/test/Evaluate.test.ts` | an unevaluated history branch performs no lookup | open | |
| `packages/core/test/Evaluate.test.ts` | a history policy survives a round trip | open | |
| `packages/core/test/Evaluate.test.ts` | Chinese Wall is expressible without a bespoke port | open | |
| `packages/core/test/Evaluate.test.ts` | an unwired port seals every wall rather than opening it | open | |
| `packages/core/test/Evaluate.test.ts` | separation of duty as a control | open | |
| `packages/core/test/Evaluate.test.ts` | a subject holding both conflicting roles is refused | open | |
| `packages/core/test/Evaluate.test.ts` | the refusal is attributable to the branch, and the reason is not | open | |
| `packages/core/test/Evaluate.test.ts` | holding one role of the pair is not a conflict | open | |
| `packages/core/test/Evaluate.test.ts` | nobody approves what they raised | open | |
| `packages/core/test/Evaluate.test.ts` | an absent raisedBy GRANTS self-approval, and exists() closes it | open | |
| `packages/core/test/Evaluate.test.ts` | task-based access control | open | |
| `packages/core/test/Evaluate.test.ts` | a spent approval is refused, and nothing else changed | open | |
| `packages/core/test/Evaluate.test.ts` | the role gate spares both the resolver and the port | open | |
| `packages/core/test/Evaluate.test.ts` | rule tables | open | |
| `packages/core/test/Evaluate.test.ts` | denies with 'no rule applied' when no rule's condition holds | open | |
| `packages/core/test/Evaluate.test.ts` | an empty rule table denies with 'no rule applied' | open | |
| `packages/core/test/Evaluate.test.ts` | denies naming the deciding row under DenyOverrides | open | |
| `packages/core/test/Evaluate.test.ts` | allows naming the deciding row | open | |
| `packages/core/test/Evaluate.test.ts` | obligations | open | |
| `packages/core/test/Evaluate.test.ts` | an allow carries the obligation attached to it | open | |
| `packages/core/test/Evaluate.test.ts` | a denial carries none — it permits nothing, so it conditions nothing | open | |
| `packages/core/test/Evaluate.test.ts` | an evaluation with no obligation reports an empty set, not undefined | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf unions every child's obligations | open | |
| `packages/core/test/Evaluate.test.ts` | the same obligation reached twice appears once | open | |
| `packages/core/test/Evaluate.test.ts` | two duties sharing an id but not their attributes both survive | open | |
| `packages/core/test/Evaluate.test.ts` | AllOf that denies carries none | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/First takes the winning branch's obligations only | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf/Union takes every allowing branch's obligations | open | |
| `packages/core/test/Evaluate.test.ts` | Not carries no obligation in either direction | open | |
| `packages/core/test/Evaluate.test.ts` | a negated obligation is discarded from the decision but kept in the trace | open | |
| `packages/core/test/Evaluate.test.ts` | Labeled passes its child's obligations through | open | |
| `packages/core/test/Evaluate.test.ts` | Obliged passes its child's field visibility through | open | |
| `packages/core/test/Evaluate.test.ts` | an obligation survives a round trip through JSON | open | |
| `packages/core/test/Evaluate.test.ts` | an unevaluated obliged branch performs no lookup | open | |
| `packages/core/test/Evaluate.test.ts` | observability | open | |
| `packages/core/test/Evaluate.test.ts` | an allow annotates qadi.evaluate with the whole decision | open | |
| `packages/core/test/Evaluate.test.ts` | a denial is reported as Deny, not as an absent span | open | |
| `packages/core/test/Evaluate.test.ts` | a failed evaluation annotates qadi.evaluate with its question and error tag | open | |
| `packages/core/test/Evaluate.test.ts` | an interrupted evaluation carries its question and no outcome | open | |
| `packages/core/test/Evaluate.test.ts` | a defected evaluation carries its question and no outcome | open | |
| `packages/core/test/Evaluate.test.ts` | a cache hit's span carries its question and outcome, and its record says hit | open | |
| `packages/core/test/Evaluate.test.ts` | the action appears on the span only when one was supplied | open | |
| `packages/core/test/Evaluate.test.ts` | an evaluation with no action carries no action attribute | open | |
| `packages/core/test/Evaluate.test.ts` | obligations are reported on the span, by id, only when present | open | |
| `packages/core/test/Evaluate.test.ts` | an evaluation owing nothing carries no obligations attribute | open | |
| `packages/core/test/Evaluate.test.ts` | combinators no longer emit their own spans beneath the evaluation | open | |
| `packages/core/test/Evaluate.test.ts` | a policy driving allOf/anyOf/rules reconstructs fully from the trace alone, with no per-combinator span | open | |
| `packages/core/test/Evaluate.test.ts` | an attribute the subject carries emits no span | open | |
| `packages/core/test/Evaluate.test.ts` | a resolved attribute names itself and says a value came back | open | |
| `packages/core/test/Evaluate.test.ts` | a retried read records its attempts on the port span | open | |
| `packages/core/test/Evaluate.test.ts` | a resource id that is not a string never reaches a span | open | |
| `packages/core/test/Evaluate.test.ts` | an attribute the resolver does not have says so, without inventing one | open | |
| `packages/core/test/Evaluate.test.ts` | a resolver that fails still leaves a span saying what it was asked | open | |
| `packages/core/test/Evaluate.test.ts` | a short-circuited attribute branch emits no span | open | |
| `packages/core/test/Evaluate.test.ts` | qadi.acted names the question, and omits a resource it did not ask about | open | |
| `packages/core/test/Evaluate.test.ts` | a resource-scoped qadi.acted carries the resource it asked about | open | |
| `packages/core/test/Evaluate.test.ts` | a resource-scoped qadi.acted with no resource id reports no resource | open | |
| `packages/core/test/Evaluate.test.ts` | qadi.hasRelationship omits a depth the policy did not set | open | |
| `packages/core/test/Evaluate.test.ts` | a depth the policy did set is carried | open | |
| `packages/core/test/Evaluate.test.ts` | a missing resource id leaves a span naming the relation | open | |
| `packages/core/test/Evaluate.test.ts` | qadi.hasCustom names the predicate, the subject and the interpreter, and records the answer | open | |
| `packages/core/test/Evaluate.test.ts` | a resource-scoped qadi.hasSignature carries the signer role and the resource it asked about | open | |
| `packages/core/test/Evaluate.test.ts` | a resource-scoped qadi.hasSignature with no resource id still names what it asked | open | |
| `packages/core/test/Evaluate.test.ts` | an Any-scoped qadi.hasSignature names no resource and no signer role it was not asked about | open | |
| `packages/core/test/Evaluate.test.ts` | a signature with the right meaning and the wrong signer role does not match | open | |
| `packages/core/test/Evaluate.test.ts` | a resolved attribute's value never reaches any span | open | |
| `packages/core/test/Evaluate.test.ts` | a failed evaluation still ends its span | open | |
| `packages/core/test/Evaluate.test.ts` | qadi_decisions_total / qadi_denials_by_policy_tag_total | open | |
| `packages/core/test/Evaluate.test.ts` | tags an allow and a deny under separate outcome series | open | |
| `packages/core/test/Evaluate.test.ts` | does not count a failed evaluation as either outcome | open | |
| `packages/core/test/Evaluate.test.ts` | records the top-level policy's tag in the frequency | open | |
| `packages/core/test/Evaluate.test.ts` | an allow adds nothing to the denial frequency | open | |
| `packages/core/test/Evaluate.test.ts` | qadi_evaluation_duration_millis | open | |
| `packages/core/test/Evaluate.test.ts` | records one observation per evaluate call, allow or deny alike | open | |
| `packages/core/test/Evaluate.test.ts` | does not record a sample for a failed evaluation | open | |
| `packages/core/test/Evaluate.test.ts` | qadi.evaluate Debug log on denial | open | |
| `packages/core/test/Evaluate.test.ts` | logs the policy tag, subject and reason | open | |
| `packages/core/test/Evaluate.test.ts` | an allow logs nothing | open | |
| `packages/core/test/Evaluate.test.ts` | concurrent evaluation | open | |
| `packages/core/test/Evaluate.test.ts` | the decision and the whole trace are identical either way | open | |
| `packages/core/test/Evaluate.test.ts` | concurrency performs MORE lookups, or it is doing nothing | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf: concurrency performs MORE lookups, or it is doing nothing | open | |
| `packages/core/test/Evaluate.test.ts` | Rules: concurrency performs MORE lookups, or it is doing nothing | open | |
| `packages/core/test/Evaluate.test.ts` | an allowing anyOf under First keeps the first branch's fields | open | |
| `packages/core/test/Evaluate.test.ts` | the deciding rule is selected by index, not by arrival | open | |
| `packages/core/test/Evaluate.test.ts` | a nested tree agrees at every depth | open | |
| `packages/core/test/Evaluate.test.ts` | BEH-QD-134: a failure before any decisive child still fails, matching sequential | open | |
| `packages/core/test/Evaluate.test.ts` | BEH-QD-134: a failure past the decisive index is discarded, matching sequential (CCR-QD-152) | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf: a failure before any decisive child still fails, matching sequential | open | |
| `packages/core/test/Evaluate.test.ts` | AnyOf: a failure past the decisive allowing index is discarded, matching sequential | open | |
| `packages/core/test/Evaluate.test.ts` | PROPERTY: both paths agree on every generated tree | open | |
| `packages/core/test/Evaluate.test.ts` | PROPERTY: sequential and concurrent agree on decision or failure, by declaration order (CCR-QD-152) | open | |
| `packages/core/test/Evaluate.test.ts` | port defects become typed errors | open | |
| `packages/core/test/Evaluate.test.ts` | a dying AttributeResolver surfaces as AttributeResolveError | open | |
| `packages/core/test/Evaluate.test.ts` | a dying DecisionHistory surfaces as DecisionHistoryUnavailable | open | |
| `packages/core/test/Evaluate.test.ts` | a dying RelationshipResolver surfaces as RelationshipResolveError | open | |
| `packages/core/test/Evaluate.test.ts` | a dying CustomPredicate surfaces as CustomPredicateError | open | |
| `packages/core/test/Evaluate.test.ts` | a CustomPredicate that dies with a value whose toString and message cannot be read surfaces as CustomPredicateError | open | |
| `packages/core/test/Evaluate.test.ts` | a dying SignatureHistory surfaces as SignatureHistoryUnavailable | open | |
| `packages/core/test/Evaluate.test.ts` | a port's own typed failure is not re-wrapped as a second layer | open | |
| `packages/core/test/Evaluate.test.ts` | Effect.retry sees a typed, retryable failure even when the port dies | open | |
| `packages/core/test/Evaluate.test.ts` | Effect.retry exhausts and still surfaces the typed error, not the defect | open | |
| `packages/core/test/Evaluate.test.ts` | nesting depth is a property of the policy (ARCH-02 D-02-e, D-02-g) | open | |
| `packages/core/test/Evaluate.test.ts` | PolicyTooDeep is reported identically for subjects with different roles | open | |
| `packages/core/test/Evaluate.test.ts` | a 100k-deep matcher fails with PolicyTooDeep, not a defect (ARCH-02 D-02-f) | open | |
| `packages/core/test/Evaluate.test.ts` | matcher nesting counts toward maxDepth exactly | open | |
| `packages/core/test/Evaluate.test.ts` | a 100k-deep ${name} chain evaluates with maxDepth: Infinity, not a defect | open | |
| `packages/core/test/Evaluate.test.ts` | a ref path that names an inherited member reads as absent | open | |
| `packages/core/test/Evaluate.test.ts` | ResourceRef and SubjectRef paths read own keys only | open | |
| `features/features/port-calls/port-calls.steps.test.ts` | a subject {string} carrying no attributes | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a subject {string} carrying {string} as {int} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a subject {string} holding the role {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a resolver answering {string} with {int} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a resolver answering {string} with the secret {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a resolver that has no attributes at all | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a resolver that is down | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | a resolver that dies unexpectedly | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | an edge making {string} the {string} of {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the host has wired its own tracer | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the collector keeps only {int} call | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the {string} policy is evaluated under a collector | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the {string} policy is compiled to a predicate under a collector | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the {string} policy is evaluated under a collector against {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the {string} policy is evaluated under a collector against a resource with no id | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | one AttributeResolver call is recorded | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call was made by the {string} interpreter | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | one RelationshipResolver call is recorded | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | no port calls are recorded | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call names the attribute {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call names the subject {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call reports that a value came back | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call reports that no value came back | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call reports no answer at all | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | that call reports the answer {string} | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | no span carries the secret | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the host's tracer saw the evaluation span | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | the log reports {int} dropped | kept | |
| `features/features/port-calls/port-calls.steps.test.ts` | evaluation fails with an AttributeResolveError, not a defect | kept | |

## Added titles

| File | Added title | Reason |
| ---- | ----------- | ------ |
| `packages/core/test/PortAccess.tst.ts` | a signature read admits no translator | the signature read takes no interpreter, so a leading `"toPredicate"` is refused |
| `packages/core/test/PortAccess.tst.ts` | a relationship read admits no translator | the relationship read takes no interpreter, so a leading `"toPredicate"` is refused |
| `packages/core/test/PortAccess.tst.ts` | a custom read admits no translator | the custom read takes no interpreter, so a leading `"toPredicate"` is refused |
| `packages/core/test/PortAccess.tst.ts` | an acted read of an Any-scoped leaf cannot fail for a missing resource id | the `AnyActedLeaf` overload's result, which `Params<typeof askActed>` cannot read |
| `packages/core/test/PortAccess.tst.ts` | an acted read of either scope can fail for a missing resource id | the general acted call's result, `MissingResourceId` in its error channel |
| `packages/core/test/PortAccess.tst.ts` | an attribute read answers the value and fails only as its resolver does | `readAttribute`'s result type, unpinned at the base |
| `packages/core/test/PortAccess.tst.ts` | a relationship read answers the relation and can fail for a missing resource id | the relationship read's result type |
| `packages/core/test/PortAccess.tst.ts` | a custom read answers a boolean and cannot fail for a missing resource id | the custom read's result type |
| `packages/core/test/PortAccess.tst.ts` | a signature read answers the signatures and can fail for a missing resource id | the signature read's result type |
| `packages/core/test/MissingResourceName.test.ts` | a scoped read and its judgement, under each kind of leaf name | the literal table of what a scoped read, its judgement and `evaluate` do with each kind of leaf name |
| `packages/core/test/MissingResourceName.test.ts` | ${caseWords(row)} ${outcomeWords(row.expect)} | each row green at the base, one test per row of the literal table |
| `packages/core/test/MissingResourceName.test.ts` | ${caseWords(row)} fails typed with a MissingResourceId without a relation | each row red at the base: a name that is not a string, at `Resource` scope with no usable id, fails typed with no `relation` |
| `packages/http/test/QadiHttpError.test.ts` | a MissingResourceId body decodes to the error without a relation | red at the base: the response body without `relation` decodes to a `MissingResourceId` without one |
| `packages/core/test/SinkCodec.test.ts` | a MissingResourceId with no relation round-trips without one | the refused-on-decode payload `{ _tag: "MissingResourceId" }`, moved: a `MissingResourceId` with no relation encodes and decodes without one |
| `packages/core/test/PortAccess.test.ts` | row.title | the leaf-tag table `rows` of `a read's defect error is its port description's`: one test per port-reading leaf tag, each row keeping its base title and its literals, read through `readLeaf` |

## Cited rows

| Outcome or skip | Cited title | File |
| --------------- | ----------- | ---- |

## Removed assertions

| File | Title | Removed assertion | Reason |
| ---- | ----- | ----------------- | ------ |
