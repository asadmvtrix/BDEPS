# Contributing to BDEPS

## Workflow

1. Pick or create an issue (use the templates in `.github/ISSUE_TEMPLATE/`). Put the **trace IDs** in the title or body (`O3`, `C5`, `SC2` ...), see `docs/plan/TRACEABILITY_MATRIX.md`.
2. Branch from `main`: `feat/<area>-<short-name>`, `fix/<area>-<short-name>`, `docs/<short-name>`. Areas: `contracts`, `web`, `infra`, `tests`.
3. Commit often, small commits.
4. Open a PR to `main`. **Nobody merges their own PR.** One review is required (see the review pairing in the development plan §4).
5. Merge after CI is green. Merge at least every 2–3 days; no long-lived branches.

## Commit message format

```
type(scope): short message [IDs]
```

- `type`: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`
- `scope`: `contracts`, `web`, `infra`, `tests`, `docs`
- Example: `feat(contracts): reject duplicate hash [O5][C5]`

## Definition of Done

- [ ] Works on `main` from a fresh clone
- [ ] Tests added or updated and passing
- [ ] Lint/format clean (ESLint, Prettier, Solhint)
- [ ] Docs, ABI or ARCHITECTURE updated if affected
- [ ] Trace ID present in the PR
- [ ] No secrets, private keys or real personal data committed

## Decisions

If you change anything the proposal fixes (stack, scope, contract interface after the P2 freeze), write an ADR in `docs/decisions/` (copy `ADR-0000-template.md`) and add a line to the Deviation Log in the development plan.

## Code style

- JavaScript/React: ESLint + Prettier (config added in P0). Functional components and hooks.
- Solidity: 0.8.x, Solhint, NatSpec comments on every external function, custom errors preferred over require strings.
- Service code (`web/src/services/`) holds all blockchain/IPFS/hash logic. React components never call ethers or IPFS directly.
- Contracts have **no** update/delete functions for evidence or custody history.

## Syncthing and Git

Git is the source of truth for code. The folder is also shared through Syncthing, so:

- Never sync `node_modules`, `artifacts`, `cache`, `dist`, IPFS repo data (see `.stignore`).
- Initialize the Git repository **once**, on one machine, then clone it elsewhere. Avoid having `.git` replicated by Syncthing between machines.
