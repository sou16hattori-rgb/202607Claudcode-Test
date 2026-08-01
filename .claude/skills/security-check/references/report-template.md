# Report template

Write `SECURITY-CHECK-RESULTS.md` in the timestamped folder using this structure.
Keep it factual and outcome-focused. Order findings by severity, highest first.

```markdown
# Security Check — <repo/branch or diff description>

- **Date**: <YYYY-MM-DD HH:MM>
- **Scope**: <codebase | changes: base...HEAD | commit <sha>>
- **Revision**: <git sha / "working tree">
- **Reviewer**: Claude (security-check skill)

## Executive summary

<2–4 sentences: what was reviewed, the headline risk, and whether it is safe to
release. Be direct.>

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High     | 0 |
| Medium   | 0 |
| Low      | 0 |

## Findings

### F1 — <short title>

- **Severity**: <Critical | High | Medium | Low>
- **Confidence**: <Confirmed | Likely>
- **Location**: `path/to/file.ext:LINE` (plus related lines)
- **Category**: <e.g. SQL injection, IDOR, hardcoded secret>

**Impact** — <what an attacker gains: RCE, data theft, account takeover, …>

**Exploit scenario** — <concrete steps: attacker sends X to endpoint Y, which
reaches sink Z because input is not validated/escaped/authorized.>

**Preconditions** — <what must be true: authenticated? specific config? network
position? none?>

**Recommendation** — <the outcome to achieve, e.g. "use a parameterized query so
input can never alter the SQL structure", not just "sanitize input". Point at the
exact line to change.>

<repeat for F2, F3, …>

## Verified and dismissed (optional but valued)

<Candidates you investigated and dropped, with one line on why they are NOT
exploitable — e.g. "template output is auto-escaped by the engine". This shows the
review was thorough and builds trust in the findings that remain.>

## Out of scope / not reviewed

<Vendored code, generated files, tests, or areas explicitly excluded.>

## Recommended follow-up controls

<e.g. run `npm audit` / `pip-audit` in CI, add SAST, enable secret scanning.>
```

## Notes for whoever writes the report

- If there are zero findings after a genuine review, keep the summary and severity
  table (all zeros) and say plainly that no exploitable issues were found in scope.
  Do not invent findings to fill the report.
- Every finding needs a real `file:line`. If you can't point to the line, you have
  not verified it — go back to Step 4.
- Recommendations should describe the secure end-state and the specific change, so
  the reader can act without re-deriving the analysis.
