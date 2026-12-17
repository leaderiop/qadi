---
"@qadi/cli": patch
---

Three refusals end with the fix, as BEH-QD-1047 requires (ADR-QD-249): a redirect refuses with `refused <status>: the server redirected; the CLI does not follow redirects with credentials; pass the URL the redirect leads to`, a `QADI_HEADERS` line that is not `Name: value` with `; write the line as Name: value, or delete it`, and a `--header` that is not `Name: value` with `; pass it as --header 'Name: value'`. The exit codes are unchanged; a script that matches the old sentences needs the new text. The README's examples no longer put a credential on a command line: they read it with `read -rs QADI_TOKEN && export QADI_TOKEN`.
