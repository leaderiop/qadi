---
"@qadi/audit": patch
---

No export changes. The audit package's two package-private modules that existed only to avoid an import cycle are folded into the modules that own their concepts: the record of rows the codec made into the row's module, and the unwritten row into the write outcome's module.
