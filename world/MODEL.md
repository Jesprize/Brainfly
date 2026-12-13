# BrainFly ecosystem

Run Node 24 with npm ci, npm run build, and npm start. The Next.js process serves one shared habitat. A worker thread advances it four times a second even with no viewers. Use one server per data directory and a persistent volume at BRAINFLY_DATA_DIR. SQLite stores registration and world state together on registration, checkpoints every five seconds, and saves at graceful termination. A stopped host pauses simulation time.

Registration issues a random HTTP-only browser credential. Only its hash is stored. GET /api/ecosystem accepts no fly selector and returns individual state only for the matching credential. Guest ownership uses the browser credential. Configure BRAINFLY_MAIL_KEY and BRAINFLY_MAIL_FROM for Resend delivery from a verified sender. A successful one-time email challenge issues an account session and supports recovery on another browser.

## Anatomy and simulation

The FlyWire v783 proofread connectivity table is distributed under CC BY 4.0 by the FlyWire consortium. The included 48-cell AVLP_R extract retains directed edges, counts and a simplified acetylcholine-minus-GABA estimate. scripts/extract-flywire.py documents selection from the first four record batches. Root IDs retain integer precision as strings. Source file MD5 f48f972d262323a102aed49af1396b8a. https://doi.org/10.5281/zenodo.10676866

Brian2 provides clock-driven spiking models and a Python runtime. snnTorch provides PyTorch-based spiking networks and gradient training. Both are useful for offline experiments. For the small continuously running Next.js habitat we chose a sparse JavaScript rate integrator to share the background worker and avoid a second inference service. https://github.com/brian-team/brian2 · https://github.com/jeshraghian/snntorch

ecosystem/neural.mjs integrates modeled rates using measured directed connectivity. The assignment of external sensory drive to cells and readout to actions is experimental. The inspector displays simulated rates in [0,1], one per included root ID. The original MaleCNS extract remains separately identifiable in the repository.

ecosystem/life.mjs implements experimental metabolism, mortality, bounded episodic memory, recognition, reinforcement, offspring traits and resource competition. These are artificial-life hypotheses. A spatial grid bounds neighbor searches and the live population is capped at 96. The frontend interpolates server motion. House usage figures are simulated. Real Delhi solar times use SunCalc and weather readings come from Open-Meteo. Initial buildings share the recorded founding time of this habitat.

The orchard sails use wind speed at 10 metres from Open-Meteo. River highlights follow the current with a wind-driven surface component. Pond highlights follow the reported wind direction. A model breeze is used when fresh observations are unavailable. Calm measured wind stops the sails.

The dam uses simulated baseline inflow of 29 L/s, a 1.25 m head, and 62% conversion efficiency. Rainfall raises inflow gradually. The worker integrates generated watt-hours, supplies the active lighting load first, and accounts for surplus and shortfall. Streetlights draw 32 W and connected building lights draw 12 W each at night. These figures describe the miniature ecosystem.

Walking uses a clearance grid derived from the same oriented buildings and tree planting coordinates as the renderer. The grid leaves passages at doors and reuses destination fields. Water away from bridges triggers flight. The two-legged walk and sunlight-driven vitamin reserve are fictional traits of these residents. New Delhi solar and lunar positions are astronomical estimates. Snow particles are enabled only for fresh snowfall weather codes. Individual curiosity modulates night rest pressure.

Mayor’s Hall administers a persistent land register. Each grant supplies four resting places when the living population exceeds current capacity, up to the finite reserve on the eastern edge. The mayor is a public civic character. The private activity graph displays the measured edges of the FlyWire extract and the owner’s current simulated node rates in a schematic layout.

## Civilization expansion

Existing residents keep their adult stage during migration. New offspring inherit bounded traits, consume parental energy and food provisions, and develop through egg, feeding larva and pupa before entering the adult decision loop. Stage durations and the illness and reward variables are experimental abstractions.

A migrated economy keeps all opening balances and receives a one-time treasury reserve of 12,000 coins. Earnings, taxes, purchases, grants, estates and bills transfer between accounts. SQLite commits transfers, events, census samples and the current world checkpoint in one transaction. Historical charts start with the first measured census. They sample every 240 ticks. A recorded census can be inspected from the Civilization panel.

Run `npm test` for regression checks. Run `npm run experiment -- --seed 18 --ticks 2400 --population 6 --rain 0 --reserve 12000` for a reproducible, isolated aggregate trial. Optional integer flags include temperature, mutation percentage, learning percentage and tax interval. Each invocation runs in a fresh process without opening the production database. Production ownership and authentication always use cryptographic randomness.
