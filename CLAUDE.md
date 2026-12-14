<!-- arc:generated facts=0cb12d086ef35043 template=1 -->

<!-- arc:generated:start section=commands hash=20a09224c835 -->
# Commands
- Setup (runs on every sync): `(cd apps/api && npm ci) && (cd apps/web && npm ci) && (cd apps/worker && npm ci)`
- Test: `(cd apps/api && npm test) && (cd apps/worker && npm test) && (cd apps/web && npm test)`
- Quick check while working: `(cd apps/api && npm run devloop) && (cd apps/worker && npm run typecheck && npm test) && (cd apps/web && npm run devloop)`
- Build: `(cd apps/api && npm run build) && (cd apps/worker && npm run build) && (cd apps/web && npm run build)`
<!-- arc:generated:end -->

<!-- arc:generated:start section=definition-of-done hash=8dc705717711 -->
# Definition of done
- `(cd apps/api && npm run devloop) && (cd apps/worker && npm run typecheck && npm test) && (cd apps/web && npm run devloop)` and `(cd apps/api && npm test) && (cd apps/worker && npm test) && (cd apps/web && npm test)` pass.
<!-- arc:generated:end -->

# Conventions
<!-- Only rules that differ from the default, each a sentence a reviewer can check. -->
- Web UI styling uses Tailwind CSS in `apps/web` and follows `apps/web/design/UI-GUIDELINES.md`.
- Each app manages its own dependencies with npm; install inside `apps/api`, `apps/web` and `apps/worker`, not at the repo root.

# Gotchas
<!-- Misleading code, generated files, env vars, steps that must run in order. -->
- `docs/decisions/ADR-INDEX.md` is listed as the ADR index but is not present in the repo; don't cite it as existing.
- Okta, Amazon SES, PostgreSQL and the biometric attendance systems are external services with no directory here; code in this repo can't exercise them directly.

<!-- arc:generated:start section=pointers hash=d46b0120faf8 -->
# Pointers
- Commands and components: `.arc/config/setup.yaml`
- UI guidelines: `apps/web/design/UI-GUIDELINES.md`
<!-- arc:generated:end -->
