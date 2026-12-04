---
"@qadi/react": minor
---

**Breaking.** A gate holding a server-rendered seed reads `Pending` while its subject changes, where it read `Rechecking`: the seed was decided for the previous subject, so it is dropped to a first ask until the new subject has its own answer. Every other settled result still reads `Rechecking` while the change is pending.

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
