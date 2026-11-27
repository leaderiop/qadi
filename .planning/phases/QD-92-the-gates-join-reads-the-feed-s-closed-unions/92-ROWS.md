# Rows ledger: the `joinQuestions` describe of `Gates.test.ts`

Every base `it(` title of the describe "joinQuestions: the panel's rows, decided once", with what became of it. The base is
`phase_base`; the head is the rewrite commit's tree. Checked by `node 92-check.mjs rows`, which also checks that the
refusing pin named below is a `test(` title of `Gates.tst.ts` once that file exists (`pins`).

base titles: 12
head titles: 12

| Title | Fate | Note |
| ----- | ---- | ---- |
| an absent registry is Absent, and its instances are one empty constant | input rewritten | `sourcesWith()` builds the empty sources; both assertions unchanged. |
| an empty registry is Empty, not Absent, and its instances are that very array | input rewritten | `RegistryRead.Read({ instances: none })` replaces `gates: none`; assertions unchanged. |
| a registry with guards is Listed, carrying the registry's own array | input rewritten | `RegistryRead.Read({ instances: guards })` replaces `gates: guards`; assertions unchanged. |
| no questions is Unsampled while the poll has not sampled, and Absent once it has | input rewritten | `pollUnsampled` through `joinSourcesOf` replaces the raw `unsampled` flag; assertions unchanged. |
| an empty list of questions is Empty | input rewritten | `supplied: []` replaces `questions: []`; assertion unchanged. |
| pairs each question with the guards asking it, in registry order | input rewritten | Supplied questions plus a `Read` registry; assertions unchanged. |
| a question with no registry is a row asked by nobody | input rewritten | Supplied questions with the `Unwatched` registry; assertion unchanged. |
| a registry that could not be read is Failed with its reason, lists no guard and makes no claim in any row | input rewritten | `RegistryRead.Failed({ reason })` replaces `failed: "boom"`; the base also passed guards beside the failure, a registry read that is both, which the new read cannot say (see the split row); assertions unchanged. |
| a failed read keeps the questions view as it is | input rewritten | `RegistryRead.Failed` with no questions and with `supplied: []`; assertions unchanged. |
| a thunk's failure is stated when no questions are read, before unsampled and absent | input rewritten | `AskedRead.Failed` with the poll sampled and unsampled; assertions unchanged. |
| questions read win over a thunk's failure | input rewritten | `AskedRead.Failed` with nothing, `[]` and a question supplied; assertions unchanged. |
| the two failures are independent | split | The base's combination of a registry read carrying guards and a failure together is not written: `RegistryRead.Failed` has no `instances` field, refused by `Gates.tst.ts: a registry read cannot carry guards and a failure together`. The row now has three cases, the thunk failure alone (guards listed), the registry failure alone, and both. |
