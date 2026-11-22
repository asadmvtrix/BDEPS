# infra/ipfs/

- `bin/` — Kubo binary downloaded by `npm run ipfs:install` (git- and sync-ignored).
- `repo/` — node data created by `npm run ipfs:setup` (git- and sync-ignored).

Configuration applied by `infra/scripts/ipfs.mjs setup`:

| Setting | Value | Why |
|---|---|---|
| API | `127.0.0.1:5001` | Local only |
| Gateway | `127.0.0.1:8080` | Local only |
| Bootstrap peers | none, daemon runs `--offline` | Private, team-controlled node (proposal: keep the node private) |
| CORS | `http://localhost:5173`, `http://127.0.0.1:5173` | Browser uploads from the web app; other origins get 403 |

A second node / pinning (optional unit OF6) will enable networking between two private nodes.
