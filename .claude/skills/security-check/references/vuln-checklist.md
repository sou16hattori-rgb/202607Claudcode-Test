# Vulnerability checklist & grep patterns

Cover these classes during a scan. The grep patterns are starting points to locate
candidate sinks — every hit still has to be verified by reading the code path
(Step 4 in SKILL.md). Language-specific patterns are examples; adapt to the stack.

## Injection

- **SQL / NoSQL**: string-built queries with untrusted input.
  - `Grep`: `(execute|query|raw|createQuery)\(.*(\+|\$\{|%s|f").*`, `\.find\(\{.*req\.`
  - Safe if parameterized / prepared / ORM-bound. Flag string concatenation.
- **Command injection**: shelling out with user input.
  - `Grep`: `(exec|execSync|spawn|system|popen|os\.system|subprocess).*(\+|\$\{|req\.|input)`
  - `shell=True` in Python subprocess with interpolated args is a red flag.
- **Code injection**: `eval`, `Function(`, `pickle.loads`, `yaml.load` (unsafe),
  `vm.runInContext`, dynamic `require`/`import` on user input.
- **Template injection (SSTI)**: user input rendered as a template, not as data.

## Cross-site scripting (XSS)

- `Grep`: `dangerouslySetInnerHTML`, `innerHTML\s*=`, `document.write`, `v-html`,
  `render_template_string`, `| safe`, `mark_safe`, `Html(`
- Verify output encoding/escaping at the sink for the correct context (HTML, attr,
  JS, URL).

## Authentication & access control

- **Missing authorization**: an endpoint/mutation that changes or reads data
  without checking the caller is allowed. Look for handlers lacking an authz guard.
- **IDOR**: object looked up by a client-supplied id with no ownership check.
  - `Grep`: `findById\(req\.|params\.id`, `WHERE id = ` with no user/tenant scope.
- **Auth bypass**: weak session/JWT handling — `alg: none`, unverified signatures,
  secrets compared non-constant-time, missing expiry.
- **Privilege escalation**: role/permission set from client-controlled input.

## SSRF & request forgery

- `Grep`: `(fetch|axios|requests\.get|http\.get|urlopen|curl)\(.*(req\.|input|url)`
- Untrusted URL passed to a server-side fetch without an allow-list; watch for
  internal metadata endpoints (169.254.169.254) and redirect following.

## Path traversal & file handling

- `Grep`: `(open|readFile|sendFile|createReadStream|path\.join)\(.*(req\.|params|input)`
- Untrusted filename joined into a path without normalization / base-dir check.
- Unrestricted file upload (type, size, destination, execution).

## Deserialization

- `pickle`, `yaml.load`, `Marshal.load`, `readObject`, `unserialize`, `JSON.parse`
  followed by trusting the shape. Untrusted serialized data → object graph.

## Secrets (dedicated pass — always run)

- `Grep` (case-insensitive): `(api[_-]?key|secret|token|password|passwd|pwd|private[_-]?key|access[_-]?key)\s*[:=]`
- Provider patterns: `AKIA[0-9A-Z]{16}` (AWS), `ghp_[0-9A-Za-z]{36}` (GitHub),
  `sk-[A-Za-z0-9]{20,}` (many APIs), `-----BEGIN.*PRIVATE KEY-----`, `xox[baprs]-` (Slack).
- Check tracked files and git history intent (`.env` committed, config files).
  A real hardcoded credential in a public-bound repo is High/Critical.

## Cryptography

- Weak/broken algorithms: `md5`, `sha1` for passwords, `DES`, `RC4`, `ECB` mode.
- Hardcoded IV/salt, `Math.random()` for tokens, missing HMAC, no password hashing
  (bcrypt/scrypt/argon2 expected).

## Web app hardening

- Missing CSRF protection on state-changing forms.
- Overly permissive CORS (`Access-Control-Allow-Origin: *` with credentials).
- Open redirect: `redirect(req.query.next)` without validation.
- Verbose error messages / stack traces leaking internals.
- Missing security headers (CSP, HSTS) when relevant to the app type.

## Dependencies & supply chain

- Known-vulnerable or unpinned dependencies; lockfile drift.
- Install/build scripts that run untrusted code; typosquatted package names.
- If a manifest is present, note obviously outdated/risky deps (deep audit is a
  separate tool like `npm audit` / `pip-audit` — recommend running it).

## What to deprioritize

Tests, fixtures, generated code, vendored/third-party directories, and code with no
path from untrusted input. Note them as out of scope rather than reporting low-value
noise.
