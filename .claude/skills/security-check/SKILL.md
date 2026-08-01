---
name: security-check
description: >-
  Run a pre-release security review of this codebase — a self-contained port of
  Anthropic's official `claude-security` plugin (github.com/anthropics/claude-plugins-official)
  that runs entirely inside the session with no external daemon. Use this whenever
  the user wants a security check before publishing/releasing/shipping, asks to
  "scan for vulnerabilities", "review this diff/PR/branch for security issues",
  "look for secrets or exploitable bugs", or mentions a required pre-release
  security gate. Trigger even when the user doesn't say the word "skill" — any
  request to audit code for security before going public should use this.
allowed-tools:
  - Read
  - Grep
  - Glob
  - Bash
  - AskUserQuestion
  - Write
---

# Security Check

A pre-release security review that runs entirely inside this session. It maps the
attack surface, hunts for exploitable vulnerabilities, **challenges every candidate
finding before reporting it**, and writes a severity-rated report you can act on.

This is a self-contained port of Anthropic's official `claude-security` plugin. The
original plugin drives dedicated verifier/patch agents and Python scoring scripts;
here the same discipline is carried out inline, so it works in any session without
the plugin installed.

## Core principle: only report what survives verification

The single most important rule. A finding reaches the report **only after you have
tried to disprove it** by reading the actual code path, not your memory of it. For
each candidate, ask: is there a concrete, attacker-reachable path from untrusted
input to the dangerous sink? If you cannot demonstrate that path, mark it a false
positive and drop it. Never let a finding claim more confidence than the code
evidence earned. A short list of real, exploitable issues is far more valuable than
a long list of speculative ones — false positives destroy trust in the whole report.

## Step 1 — Pick the scope

Ask the user (with `AskUserQuestion` if unclear) which mode they want:

- **Scan changes** (default for pre-release on a feature branch): review only the
  diff. Get it with `git diff <base>...HEAD`, `git diff --staged`, or a single
  commit. Fastest; best for "check before I merge/publish".
- **Scan codebase**: review the whole repository (or a named subdirectory). Use for
  a first-ever audit or a major release.

Then gauge **effort** from the size of the target — a 20-line diff gets close
reading of every line; a large repo focuses on attacker-reachable entry points
(request handlers, auth, deserialization, file/network/DB access, subprocess/eval,
templating) and deprioritizes tests, vendored code, and generated files.

## Step 2 — Map the attack surface

Before hunting, build a quick mental model:
- What are the trust boundaries? Where does untrusted input enter (HTTP params,
  query strings, form bodies, headers, cookies, file uploads, env, CLI args,
  webhooks, message queues, third-party API responses)?
- Where does it flow to a dangerous sink? (DB queries, shell/`exec`/`eval`, file
  paths, template rendering, redirects, deserialization, HTML output.)
- What is this app's crown jewels? (auth tokens, PII, payment data, admin actions.)

Use `Glob` and `Grep` to locate entry points and sinks quickly.

## Step 3 — Hunt

Look for the categories in `references/vuln-checklist.md`. Read that file for the
full list and the grep patterns to find each class. At minimum cover: injection
(SQL/NoSQL/command/template), XSS, auth & access-control gaps (IDOR, missing
authz), SSRF, path traversal, unsafe deserialization, secrets in code, weak
crypto, and dependency/supply-chain risks.

Always run a **dedicated secrets pass** — committed API keys, tokens, private keys,
and passwords are common and high-impact. See the checklist for patterns.

## Step 4 — Verify each candidate (the gate)

For every candidate finding, before it goes in the report:
1. Open the actual code and trace the full path from untrusted source to sink.
2. Check for mitigations already in place (parameterized queries, escaping,
   validation, authz checks, allow-lists). If the path is already defended, drop it.
3. State the concrete exploit scenario and preconditions. If you can't, it's not a
   finding.
4. Assign **severity** and **confidence** honestly (see rubric below).

## Step 5 — Write the report

Write to a timestamped folder so results are self-contained and diffable:

```bash
mkdir -p "SECURITY-CHECK-$(date +%Y%m%d-%H%M%S)"
```

Produce **`SECURITY-CHECK-RESULTS.md`** inside it using the template in
`references/report-template.md`. Each finding gets: title, severity, confidence,
location (`file:line`), impact, exploit scenario, preconditions, and an
outcome-focused recommendation. Start with an executive summary and a severity
tally. If there are zero findings after a genuine review, say so plainly — a clean
report is a valid result.

Do **not** apply fixes as part of the scan. Report first; offer to patch the
findings the user chooses afterward, and re-verify any patch you write.

## Severity & confidence rubric

**Severity** — impact if exploited:
- `Critical` — remote code execution, auth bypass, mass data exfiltration.
- `High` — significant data exposure/tampering, privilege escalation.
- `Medium` — limited-scope exposure, needs preconditions or authenticated access.
- `Low` — hardening / defense-in-depth; not directly exploitable.

**Confidence** — how sure you are it's real and reachable:
- `Confirmed` — you traced the full exploitable path in the code.
- `Likely` — path is probable but one link is unverified.
- `Speculative` — do not report unless you note the specific unknown; prefer to
  verify instead.

## Notes

- Reads are safe; the scan never modifies source. The only writes are the report
  folder and any patch the user explicitly asks for afterward.
- Results are non-deterministic — a second pass may surface different findings.
  This is a review aid, not a guarantee of completeness; encourage the user to keep
  their other controls (dependency scanning, SAST in CI, code review).
