# BrainFly Railway beta

The service is the Node application in `world/`. Its production command is
`npm start`. `server.mjs` listens on `0.0.0.0` and uses Railway's `PORT`, with
port 3000 as the local fallback.

Set these Railway variables:

```text
BRAINFLY_DATA_DIR=/data
BRAINFLY_SLEEP_ENABLED=0
```

Attach a persistent Railway volume mounted at `/data`. Run exactly one service
replica for the beta. The worker advances the simulation every 250 ms without
browser visitors. `BRAINFLY_SLEEP_ENABLED=0` removes the extra night rest bias
while the server continues to advance normally.

The SQLite file is `/data/ecosystem.sqlite`. It is not served by the web app.
Guest `GET /api/ecosystem` responses contain public town state only. They do not
include an owner token, private fly diary, or admin controls. Fly registration
remains spectator-only until its separate identity flow is configured.

## Restore a town onto the volume

Stop the Railway service first so no process can write SQLite. Copy a validated
backup into a temporary filename on the mounted volume, for example
`/data/ecosystem.restore.sqlite`. Check it with `PRAGMA integrity_check`, then
move the current live file to a dated backup and rename the validated file to
`/data/ecosystem.sqlite`. Remove the temporary SQLite sidecar files only after
the service is stopped. Start one replica and verify the state through the API.

Never copy over `ecosystem.sqlite` while the service is live. Never place the
database in the repository or commit it. The checked-in `data/` path is ignored
by Git.

The local pre-deployment backup is stored at
`data/backups/railway-beta-20261213/ecosystem.sqlite` and passed SQLite
integrity validation before deployment preparation.
