---
"@qadi/core": patch
---

A leaf's answer is now judged in one step that both `evaluate` and `toPredicate` translate, so whether a denial is established or could not be established is decided once and no leaf can drop it. The one exception is a resource-attribute column in `toPredicate`, whose fold is its own per-row formula; the golden holds it in step with `evaluate`. No export, type, decision, reason, mark or predicate changes.
