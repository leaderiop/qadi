# Rows ledger: the base titles of the edited test files

Every `describe`, `it` and `test` title that each of the nine edited test files holds at `phase_base`, one row per title in source order (a
`describe` row stands before the titles it holds), each with the fate it has now. `97-check.mjs rows` judges this file against the titles at
`phase_base` and at HEAD, and `rows --close` refuses any fate still `open`. A title written as a call or a template with a substitution
(`title(route)`, `${d.port}: …`) is one call site that the runner expands into many tests; it is listed once, as written.

A row of table one reads `| <file> | <base title> | <fate> | <target or reason> |`, where the fate is one of:

- `open`: the file is unchanged since `phase_base`
- `kept`: the title is in the file at HEAD
- `retargeted`: the title is in the file at HEAD and now asserts the same property over the changed module
- `renamed`: the property is the same and the title changed; the target names the new title
- `moved`: the test lives in another file now; the target names the file and the title as `<file> :: <title>`
- `deleted`: the property is gone or held elsewhere; the target gives the reason and names what holds it now in backticks

The four tables are: one, the base titles with their fates; two, the titles the phase adds (`| File | Added title | Reason |`); three, the
existing rows that table-driven outcomes and skips are cited from (`| Outcome or skip | Cited title | File |`); four, the assertions a title
loses (`| File | Title | Removed assertion | Reason |`).

The ledger rule: the commit that first edits a file sets, in that same commit, the fate of every one of that file's base titles here, and a
title the phase adds to a file, absent at `phase_base`, is listed in table two by the commit that adds it.

The assertion rule: a title that is kept, retargeted, renamed or moved never loses an assertion unless table four names it by file, title and
the exact assertion text, with the reason; `rows` judges that in both directions, so a line still in the title that a row says is gone fails,
and a line gone with no row fails. A deleted title names what holds its property in backticks, and a moved title names its target.

Cross-check at `phase_base` (the runners' own counts against this inventory), measured in plan 05: a runner counts tests, not `describe`
calls, and expands a table-driven call site into one test per row.

- `DecisionHistory.test.ts`: 33 titles (11 `describe`, 22 `it`), 63 assertions; vitest ran 22 tests
- `SignatureHistory.test.ts`: 45 titles (12 `describe`, 33 `it`), 78 assertions; vitest ran 33 tests
- `LeafNeeds.test.ts`: 31 titles (8 `describe`, 23 `it`), 77 assertions; vitest ran 23 tests
- `PortFacts.characterisation.test.ts`: 35 titles (6 `describe`, 29 `it`), 38 assertions; vitest ran 72 tests: the 28 titled `it` calls and the
  44 routes the one call site `title(route)` expands into
- `PortRemote.test.ts`: 52 titles (11 `describe`, 41 `it`), 76 assertions; vitest ran 90 tests: the 29 `it` calls outside the `d.port` describe, the
  11 inside it once for each of the five ports (55), and the 6 the one template call site expands into
- `surface.test.ts`: 2 titles (1 `describe`, 1 `it`), 1 assertion; vitest ran 1 test
- `DecisionHistory.tst.ts`: 1 title, 2 assertions; tstyche ran 1 test and 2 assertions, in both passes
- `SignatureHistory.tst.ts`: 1 title, 2 assertions; tstyche ran 1 test and 2 assertions, in both passes
- `LeafNeeds.tst.ts`: 10 titles, 31 assertions; tstyche ran 10 tests and 31 assertions, in both passes

Totals: 210 titles and 368 assertions in nine files. The first reader missed the three call sites that carry no fixed text (`title(route)`, the template, and `describe(d.port, …)`), which is
why a runner count differed; the reader now lists such a call site once, as written (210 titles and 368 assertions, where the first reading
gave 207 and 355).

## Base titles

| File | Base title | Fate | Target or reason |
| ---- | ---------- | ---- | ---------------- |
| DecisionHistory.test.ts | DecisionHistory | kept | |
| DecisionHistory.test.ts | DecisionHistoryUnknown | kept | |
| DecisionHistory.test.ts | says Unknown regardless of what's asked | kept | |
| DecisionHistory.test.ts | decisionHistoryFromEvents | kept | |
| DecisionHistory.test.ts | Acted for an exact (subject, event, resource) match | kept | |
| DecisionHistory.test.ts | NotActed — closed world, not Unknown — for anything unlisted | kept | |
| DecisionHistory.test.ts | Acted for 'ever, at all' (resourceId undefined) when any matching event exists | kept | |
| DecisionHistory.test.ts | collision-immune: a subject/event split that would collide under a space-joined key does not | kept | |
| DecisionHistory.test.ts | decisionHistoryPort's wire | kept | |
| DecisionHistory.test.ts | writes an Any-scoped question with no resourceId key, rather than refusing it | kept | |
| DecisionHistory.test.ts | a history read whose request or fixture row the key refuses | kept | |
| DecisionHistory.test.ts | a subject whose id is a symbol fails as DecisionHistoryUnavailable, never answering NotActed | kept | |
| DecisionHistory.test.ts | an event that is a symbol fails with no event and the refusal as its cause, never answering NotActed | kept | |
| DecisionHistory.test.ts | a fixture row whose subject id is a symbol fails every read, never answering NotActed | kept | |
| DecisionHistory.test.ts | a fixture row whose event cannot be read fails every read, never throwing | kept | |
| DecisionHistory.test.ts | actedAnswerFromEvents | renamed | actedOutcomeFromEvents |
| DecisionHistory.test.ts | answers as askActed over the fixture layer does, on every case of the product | retargeted | |
| DecisionHistory.test.ts | a site whose subject id is a symbol fails as the read does, with the refusal and never NotActed | retargeted | |
| DecisionHistory.test.ts | an event row whose subject id is a symbol fails as the read does, with the refusal and never NotActed | retargeted | |
| DecisionHistory.test.ts | a refused event fails as the read does, with no event and never NotActed | retargeted | |
| DecisionHistory.test.ts | a history fixture whose rows or site cannot be read | kept | |
| DecisionHistory.test.ts | a fixture row that cannot be read fails every read, naming the field and what was thrown | retargeted | |
| DecisionHistory.test.ts | a site subject that cannot be read fails the judgement with the leaf's event, naming the site | retargeted | |
| DecisionHistory.test.ts | a resource id that throws fails a Resource leaf, which an Any leaf never reads | retargeted | |
| DecisionHistory.test.ts | a history fixture whose list of rows cannot be read | kept | |
| DecisionHistory.test.ts | a list that cannot be read fails every read, naming the list and what was thrown | retargeted | |
| DecisionHistory.test.ts | a history fixture holding an object whose class name is not text | kept | |
| DecisionHistory.test.ts | a row and a site fail with a sentence that names the class generically | retargeted | |
| DecisionHistory.test.ts | a history store that fails on an event the key admits | kept | |
| DecisionHistory.test.ts | the error has no event and the cause is the store's own | kept | |
| DecisionHistory.test.ts | a history row with one field that cannot be read | kept | |
| DecisionHistory.test.ts | a row whose subjectId cannot be read is refused naming subjectId | kept | |
| DecisionHistory.test.ts | a row whose resourceId cannot be read is refused naming resourceId | kept | |
| SignatureHistory.test.ts | SignatureHistory | kept | |
| SignatureHistory.test.ts | a HasSignature leaf asks the signature port for its own records, naming no one (ADR-QD-114, ARCH-70) | kept | |
| SignatureHistory.test.ts | SignatureHistoryNone | kept | |
| SignatureHistory.test.ts | returns no signatures regardless of what's asked — fail-closed default | kept | |
| SignatureHistory.test.ts | a wired implementation | kept | |
| SignatureHistory.test.ts | resource-scoped and subject-global queries are one method, not two | kept | |
| SignatureHistory.test.ts | a lookup failure is a typed SignatureHistoryUnavailable, distinct from an empty answer | kept | |
| SignatureHistory.test.ts | signatureHistoryFromSignatures | kept | |
| SignatureHistory.test.ts | a resource-scoped query sees only rows stored with that resourceId | kept | |
| SignatureHistory.test.ts | a subject-global query sees only rows stored with no resourceId | kept | |
| SignatureHistory.test.ts | an unlisted subject answers empty, closed-world | kept | |
| SignatureHistory.test.ts | signedAt defaults to 0 when omitted, and is kept when given | kept | |
| SignatureHistory.test.ts | keeps signerRole, algorithm and keyId when given, and leaves each out when omitted | kept | |
| SignatureHistory.test.ts | collision-immune: a subject/resource split that would collide under a colon-joined key does not | kept | |
| SignatureHistory.test.ts | each colliding-looking pair answers only its own row | kept | |
| SignatureHistory.test.ts | a query carrying the asker's requirement reads the pair's rows: the grouping is requirement-free | kept | |
| SignatureHistory.test.ts | a request with no key would fail the read with the port's own error, never answer an empty list | kept | |
| SignatureHistory.test.ts | an untyped fixture entry with an unkeyable subject fails every read, never an empty list | kept | |
| SignatureHistory.test.ts | returns a fresh array per query, not the layer's own internal reference | kept | |
| SignatureHistory.test.ts | signatureHistoryPort's wire | kept | |
| SignatureHistory.test.ts | writes a subject-global question with no resourceId key, rather than refusing it | kept | |
| SignatureHistory.test.ts | a signature read whose request the key refuses | kept | |
| SignatureHistory.test.ts | fails as SignatureHistoryUnavailable with no subject id and the refusal as its cause, never dying | kept | |
| SignatureHistory.test.ts | signatureAnswerFromSignatures | renamed | signatureOutcomeFromSignatures |
| SignatureHistory.test.ts | answers as askSignature over the fixture layer does, on every case of the product | retargeted | |
| SignatureHistory.test.ts | a refused fixture row fails as the read does, with the refusal and never matched: false | renamed | a refused fixture row fails as the read does, with the refusal and never NoneOnFile |
| SignatureHistory.test.ts | at a Resource site with no id, the missing id is answered before any row is read | retargeted | |
| SignatureHistory.test.ts | a refused query key fails as the read does, with no subject id and never matched: false | renamed | a refused query key fails as the read does, with no subject id and never NoneOnFile |
| SignatureHistory.test.ts | a signature fixture whose rows or site cannot be read | kept | |
| SignatureHistory.test.ts | a fixture row that cannot be read fails every read, naming the field and what was thrown | retargeted | |
| SignatureHistory.test.ts | a site subject that cannot be read fails the judgement with no subject id, naming the site | retargeted | |
| SignatureHistory.test.ts | a resource id that throws fails a Resource leaf, which an Any leaf never reads | retargeted | |
| SignatureHistory.test.ts | a signature fixture whose list of rows cannot be read | kept | |
| SignatureHistory.test.ts | a list that cannot be read fails every read, naming the list and what was thrown | retargeted | |
| SignatureHistory.test.ts | a signature fixture holding an object whose class name is not text | kept | |
| SignatureHistory.test.ts | a row and a site fail with a sentence that names the class generically | retargeted | |
| SignatureHistory.test.ts | a signature store that fails on a subject id the key admits | kept | |
| SignatureHistory.test.ts | the error has no subject id and the cause is the store's own | kept | |
| SignatureHistory.test.ts | a signature row with one field that cannot be read | kept | |
| SignatureHistory.test.ts | a row whose subjectId cannot be read is refused naming subjectId | kept | |
| SignatureHistory.test.ts | a row whose resourceId cannot be read is refused naming resourceId | kept | |
| SignatureHistory.test.ts | a row whose signerRole cannot be read is refused naming signerRole | kept | |
| SignatureHistory.test.ts | a row whose signedAt cannot be read is refused naming signedAt | kept | |
| SignatureHistory.test.ts | a row whose algorithm cannot be read is refused naming algorithm | kept | |
| SignatureHistory.test.ts | a row whose keyId cannot be read is refused naming keyId | kept | |
| LeafNeeds.test.ts | LEAF_NEEDS | kept | |
| LeafNeeds.test.ts | has one row per leaf tag (a missing row is TS2741, an extra one TS2353) | kept | |
| LeafNeeds.test.ts | keeps rows equal in content as separate keyed rows | kept | |
| LeafNeeds.test.ts | absenceOf | kept | |
| LeafNeeds.test.ts | says what the oracle says for every leaf, action and resource | kept | |
| LeafNeeds.test.ts | gives no absence for a leaf that needs nothing, and none when both inputs are supplied | kept | |
| LeafNeeds.test.ts | never reports a Resource absence when the resource is supplied (toPredicate's view) | kept | |
| LeafNeeds.test.ts | reports the leaf's own input before what its matcher references | kept | |
| LeafNeeds.test.ts | asks for exactly the inputs its own read and its matcher reference | kept | |
| LeafNeeds.test.ts | a scoped read requires an id exactly where its leaf's row says | kept | |
| LeafNeeds.test.ts | a read is refused for a missing id exactly when its row and scope ask for one | kept | |
| LeafNeeds.test.ts | a ByScope leaf's judgement refuses exactly when its read does | kept | |
| LeafNeeds.test.ts | the leaf tags that ask about one resource are exactly four | kept | |
| LeafNeeds.test.ts | errorOf | kept | |
| LeafNeeds.test.ts | turns an absence into its error | kept | |
| LeafNeeds.test.ts | the port-free judgements | kept | |
| LeafNeeds.test.ts | holdsRole | kept | |
| LeafNeeds.test.ts | holdsPermission | kept | |
| LeafNeeds.test.ts | holdsAction | kept | |
| LeafNeeds.test.ts | evaluate and toPredicate agree where both apply (D-11) | kept | |
| LeafNeeds.test.ts | a HasAction deny keeps its reason, and compiles to False | kept | |
| LeafNeeds.test.ts | an allow is a True constant and a deny a False one, and an absence is the same | kept | |
| LeafNeeds.test.ts | LEAF_VERDICTS | kept | |
| LeafNeeds.test.ts | has one row per leaf tag (a missing row is TS2741, an extra one TS2353) | kept | |
| LeafNeeds.test.ts | gives the two acted rows opposite polarities, and Unknown is never Held (ADR-QD-020) | kept | |
| LeafNeeds.test.ts | answers a relationship, a custom predicate and a signature | retargeted | |
| LeafNeeds.test.ts | answers a role, a permission and an action from the subject and the request | kept | |
| LeafNeeds.test.ts | gives the two attribute rows the matcher's own verdict (D-04) | kept | |
| LeafNeeds.test.ts | isHeld is true for Held only, and agrees with holds over the five verdicts | kept | |
| LeafNeeds.test.ts | the barrel | kept | |
| LeafNeeds.test.ts | does not export the table, the check or the judgements (ADR-QD-099) | retargeted | |
| PortFacts.characterisation.test.ts | each port states its own facts | kept | |
| PortFacts.characterisation.test.ts | AttributeResolver states its facts | kept | |
| PortFacts.characterisation.test.ts | DecisionHistory states its facts | kept | |
| PortFacts.characterisation.test.ts | RelationshipResolver states its facts | kept | |
| PortFacts.characterisation.test.ts | CustomPredicate states its facts | kept | |
| PortFacts.characterisation.test.ts | SignatureHistory states its facts | kept | |
| PortFacts.characterisation.test.ts | the registry lists the ports in one order | kept | |
| PortFacts.characterisation.test.ts | forEveryPort visits the five ports in registry order | kept | |
| PortFacts.characterisation.test.ts | tabulatePorts keys its rows in registry order | kept | |
| PortFacts.characterisation.test.ts | each port metric preregisters its words | kept | |
| PortFacts.characterisation.test.ts | portCallsTotal preregisters the five ports, in order | kept | |
| PortFacts.characterisation.test.ts | portRetriesTotal preregisters the five ports, in order | kept | |
| PortFacts.characterisation.test.ts | portTimeoutsTotal preregisters the five ports, in order | kept | |
| PortFacts.characterisation.test.ts | servedPortCallsTotal preregisters the five ports, in order | kept | |
| PortFacts.characterisation.test.ts | predicatePortCallsTotal preregisters the two ports toPredicate reads, in order | kept | |
| PortFacts.characterisation.test.ts | each port's question and answer travel as one fixed text | kept | |
| PortFacts.characterisation.test.ts | AttributeResolver's question | kept | |
| PortFacts.characterisation.test.ts | AttributeResolver's answer | kept | |
| PortFacts.characterisation.test.ts | DecisionHistory's question | kept | |
| PortFacts.characterisation.test.ts | DecisionHistory's answer | kept | |
| PortFacts.characterisation.test.ts | RelationshipResolver's question | kept | |
| PortFacts.characterisation.test.ts | RelationshipResolver's answer | kept | |
| PortFacts.characterisation.test.ts | CustomPredicate's question | kept | |
| PortFacts.characterisation.test.ts | CustomPredicate's answer | kept | |
| PortFacts.characterisation.test.ts | SignatureHistory's question | kept | |
| PortFacts.characterisation.test.ts | SignatureHistory's answer | kept | |
| PortFacts.characterisation.test.ts | a host answers one fixed question per port | kept | |
| PortFacts.characterisation.test.ts | AttributeResolver answers a served attribute | kept | |
| PortFacts.characterisation.test.ts | DecisionHistory answers a served event | kept | |
| PortFacts.characterisation.test.ts | RelationshipResolver answers a served relation | kept | |
| PortFacts.characterisation.test.ts | CustomPredicate answers a served predicate | kept | |
| PortFacts.characterisation.test.ts | SignatureHistory answers once its records are opted in | kept | |
| PortFacts.characterisation.test.ts | servingFor declares what one policy per port asks | kept | |
| PortFacts.characterisation.test.ts | a scoped read at every site | kept | |
| PortFacts.characterisation.test.ts | title(route) | kept | |
| PortRemote.test.ts | d.port | kept | |
| PortRemote.test.ts | an answer round-trips | kept | |
| PortRemote.test.ts | the port's own facet names the one name an allowlist admits | kept | |
| PortRemote.test.ts | the shape is named for what it is | kept | |
| PortRemote.test.ts | an outage reaches the asker as the port's own error, with no server cause | kept | |
| PortRemote.test.ts | a store that dies is an outage, never a defect | kept | |
| PortRemote.test.ts | a store that throws is answered Unavailable, never a defect | kept | |
| PortRemote.test.ts | a question about another subject is refused, not answered | kept | |
| PortRemote.test.ts | a question outside the declaration is refused | kept | |
| PortRemote.test.ts | a malformed body is refused by the serving half, never thrown | kept | |
| PortRemote.test.ts | a transport failure is the port's error carrying it | kept | |
| PortRemote.test.ts | a reply that is not a reply is undecodable | kept | |
| PortRemote.test.ts | a remote port (ADR-QD-107) | kept | |
| PortRemote.test.ts | an attribute with no JSON form is refused as unencodable | kept | |
| PortRemote.test.ts | a question the serving half receives names the session's subject, not the body's | kept | |
| PortRemote.test.ts | a declaration is admitted through the port's facet (SERV-02) | kept | |
| PortRemote.test.ts | a required attribute list declared empty admits nothing, not even inherited names | kept | |
| PortRemote.test.ts | a required predicate list declared empty admits nothing | kept | |
| PortRemote.test.ts | a required attribute list that is missing or not a list serves nothing | kept | |
| PortRemote.test.ts | a required predicate list that is missing or not a list serves nothing | kept | |
| PortRemote.test.ts | an open port with no list admits any name | kept | |
| PortRemote.test.ts | a signature question asked remotely (PORT-04) | kept | |
| PortRemote.test.ts | leaves a local and a served span equal apart from the interpreter | retargeted | |
| PortRemote.test.ts | says a requirement that matches nothing on file did not match, on both spans | retargeted | |
| PortRemote.test.ts | a malformed signature answer from a store is never a defect (WR-01) | kept | |
| PortRemote.test.ts | a served read fails with the port's typed error | kept | |
| PortRemote.test.ts | a local read fails with the port's typed error | kept | |
| PortRemote.test.ts | answerRemotely replies Unavailable and does not die | kept | |
| PortRemote.test.ts | the signature question carries the asker's requirement (D-03) | kept | |
| PortRemote.test.ts | meaning and signerRole survive encode, decode and args | kept | |
| PortRemote.test.ts | their absence survives the round trip, and an old question still decodes | kept | |
| PortRemote.test.ts | an excess property is still refused | kept | |
| PortRemote.test.ts | a requirement that is not a string is refused | kept | |
| PortRemote.test.ts | an outage on the answering side fails the asker's evaluation | kept | |
| PortRemote.test.ts | not(hasRelationship) is a failure, not a grant | kept | |
| PortRemote.test.ts | hasRelationship is a failure, not a denial | kept | |
| PortRemote.test.ts | hasNotActed is a failure, not a grant | kept | |
| PortRemote.test.ts | hasActed is a failure, not a denial | kept | |
| PortRemote.test.ts | an attribute read is a failure | kept | |
| PortRemote.test.ts | a genuine Unknown still crosses as an answer | kept | |
| PortRemote.test.ts | hasRelationship under a serving RelationshipResolverNever is a denial | kept | |
| PortRemote.test.ts | servingFor | kept | |
| PortRemote.test.ts | collects exactly the names the policies ask about | kept | |
| PortRemote.test.ts | serves the signature port only when a policy asks it | kept | |
| PortRemote.test.ts | admits every question evaluate asks a port, for any generated policy | kept | |
| PortRemote.test.ts | a served name is what a leaf's request asks (ARCH-70) | kept | |
| PortRemote.test.ts | ${d.port}: ${tag} asks the same name at every site, and servingFor serves it | kept | |
| PortRemote.test.ts | is stated for every tag a port reads | kept | |
| PortRemote.test.ts | serving facets (SERV-02) | kept | |
| PortRemote.test.ts | names each port-reading leaf under exactly one port, and no other policy tag | kept | |
| PortRemote.test.ts | states each port's allowlist word | kept | |
| PortRemote.test.ts | declares what it admits: declare and admitted agree, per port | kept | |
| surface.test.ts | @qadi/core's root | kept | |
| surface.test.ts | exports exactly these runtime values | kept | |
| DecisionHistory.tst.ts | actedAnswerFromEvents answers Acted or NotActed, or fails as the history read fails | renamed | actedOutcomeFromEvents answers Held or NotPerformed, or fails as the history read fails |
| SignatureHistory.tst.ts | signatureAnswerFromSignatures answers a SignatureAnswer or exactly its two failures | renamed | signatureOutcomeFromSignatures answers a SignatureOutcome or exactly its two failures |
| LeafNeeds.tst.ts | own is the classification of the variant's tag | kept | |
| LeafNeeds.tst.ts | matcher is true exactly for a variant that carries one | kept | |
| LeafNeeds.tst.ts | resourceId is the classification of the variant's tag | kept | |
| LeafNeeds.tst.ts | a row that disagrees with its leaf is refused | kept | |
| LeafNeeds.tst.ts | every row of the table is its leaf's | kept | |
| LeafNeeds.tst.ts | a leaf no classification names has no row | kept | |
| LeafNeeds.tst.ts | the two acted rows have one type, and an acted row cannot answer NotHeld | kept | |
| LeafNeeds.tst.ts | an attribute row returns a verdict, not a boolean | kept | |
| LeafNeeds.tst.ts | a tag that is not a leaf has no row | kept | |
| LeafNeeds.tst.ts | a record missing a row is refused, and the record is one | kept | |

## Added titles

| File | Added title | Reason |
| ---- | ----------- | ------ |

`rows` reads a table-two row only for one of the nine edited files, so the titles of the two characterisation files, which are new
files and no edited one, are listed here as plain lines and judged by `base-pins-held`, which reads them from the commit that created
each file. `LeafRowAgreement.test.ts` (added by the `test(97-09)` commit that pins the signature and acted rows):

- a signature leaf's outcome is the same through the port read, the fixture judgement and the span
- every signature row reads as its literal outcome through the port, the fixture judgement and the span
- an empty list is none on file and an unmatched one none matching, through each reader
- a resource-scoped signature leaf at a site with no id fails with the missing id and leaves no matched value
- the span says matched exactly when the signature row holds
- an acted leaf's outcome is the same through the port read, the fixture judgement and the span
- every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it
- a store that cannot say is Unknown for both polarities and both scopes, through the port and the span
- a resource-scoped acted leaf at a site with no id fails with the missing id and leaves no answer, whatever the store would say

## Cited rows

| Outcome or skip | Cited title | File |
| --------------- | ----------- | ---- |
| held: a signature already on file offers no remedy | stays silent about a signature the fixtures already hold | Remedies.test.ts |
| held: an event already listed offers no remedy | stays silent about an edge or event the fixtures already list | Remedies.test.ts |
| none on file: the remedy names the signature to add | offers the signature the policy names, built from its node | Remedies.test.ts |
| none on file: the remedy applies as the row the port answers from | applies a signature remedy as the row the port answers from | Remedies.test.ts |
| none matching: the remedy names the signature to add | offers a signature when the fixtures hold a different one | Remedies.test.ts |
| not performed: the remedy names the event on the resource | offers an edge and an event, keyed to the resource in the check | Remedies.test.ts |
| not performed: the remedy names the event beside a different one on file | offers an edge or event when the fixtures list a different one | Remedies.test.ts |
| held: hasNotActed proposes nothing, its remedy is a removal | proposes nothing for hasNotActed, whose remedy is a removal | Remedies.test.ts |
| MissingResourceId: a signature leaf names no resource id | declines a resource-scoped signature when the check names no resource id | Remedies.test.ts |
| MissingResourceId: an event leaf names no resource id | declines an edge or an event when the check names no resource id | Remedies.test.ts |
| MissingResourceId: a non-string resource id is absent | treats a non-string resource id as absent | Remedies.test.ts |
| unreadable: a signature row the port cannot key, against core's refusal | a fixture row it cannot key is skipped with its refusal and offered no row, while core fails the read | RemedySignatureConformance.test.ts |
| unreadable: an event row the history port cannot key, against core's refusal | a fixture row it cannot key is skipped with its refusal and offered no row, while core fails the read | RemedyActedConformance.test.ts |
| unreadable: a signature or event row whose getter throws | a row whose getter throws is skipped, naming the field and what was thrown | RemedyTotality.test.ts |
| unreadable: a signature or event row that is a throwing proxy | a row that is a throwing proxy is skipped, naming the field and the throw | RemedyTotality.test.ts |
| unreadable: a list of rows that is a revoked proxy | a list that is a revoked proxy is skipped, naming the list and the throw | RemedyTotality.test.ts |

## Removed assertions

| File | Title | Removed assertion | Reason |
| ---- | ----- | ----------------- | ------ |
| LeafNeeds.test.ts | answers a relationship, a custom predicate and a signature | `assert.strictEqual(LEAF_VERDICTS.HasSignature({ matched: true, onFile: 0 }), "Held")` | a matched answer with nothing on file has no list: the row's argument is the signature list, and an empty list never matches |
