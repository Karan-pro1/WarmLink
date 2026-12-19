# WarmLink
Syntax Heist • Winter Hacks 2026 • Blanket Run

Two volunteers see the last bundle. Who picks it up? WarmLink gives one person the reservation, keeps five blankets out of the available count and releases excess reservations if a shelter reduces its request.

## Run locally
Use Node.js 22 or 24. Run `npm ci`, `npm test`, then `npm start`. Open http://127.0.0.1:3000 in two tabs. On Windows run start.cmd. Stop with Ctrl+C. Delete state.json while stopped to reset.

## AWS open-source integration
The server evaluates rules.cedar through @cedar-policy/cedar-wasm on every mutation. Only the assigned volunteer can mark a drop-off or release an unsubmitted bundle. Only Shelter desk can confirm receipt. Only Desk can edit requests. A single Node process checks the latest state and writes the changed snapshot synchronously before accepting another mutation. Tabs refresh every two seconds. No cloud account required.

## Demo script • about 90 seconds
- 0–15s. Introduce a winter collection drive in Bhopal. Explain the three counts. All locations, temperatures and requests are examples.
- 15–35s. Open a second tab as Vansh. Claim MP Nagar as Karan. Watch Vansh lose the claim button. Show rules.cedar and the ownership check. Run npm test to demonstrate duplicate rejection.
- 35–55s. Switch the second tab to Shelter desk. Change Railway shelter to zero. Show the pickup returning to the pool and Lake shelter becoming the next destination.
- 55–75s. Reclaim in the first tab and mark dropped off. Switch to Shelter desk and confirm receipt. Verify delivered rises by five and Lake demand drops by five. Refresh to show persistence.
- 75–90s. Explain that AWS open-source Cedar runs locally without a cloud account. End on the dashboard.

## Scope
Local prototype with simulated identities, no authentication. Never expose publicly as a service. Requests are outstanding blankets in multiples of five up to 500. Temperature takes priority, then uncovered demand and original order. When demand falls, lower collection indexes keep their reservations first. Release applies before the drop-off is reported. Pending handoffs cannot be released or removed by demand edits. The server stores the confirmation time. Prior completed deliveries remain counted without a retrospective confirmation. No tracking of goods in transit.

## Submission copy
WarmLink helps winter relief volunteers decide where the next five blankets should go. It prioritizes the coldest shelter with unmet demand, prevents double claims and reallocates uncollected bundles when requests change. A local Node server evaluates Cedar authorization policies and persists each accepted handoff.

## Donor and coordinator demo
Select Donor and enter a shared demo alias, collection point and 5–50 blankets in groups of five. This records a physical drop-off and immediately creates available bundles. The five latest receipts show delivery progress. Donor aliases are public to all demo users. There are no account credentials or verified identities.

Switch to Karan to claim one of the new bundles at the bottom of the list. Select Mark dropped off. In Shelter desk, check the bundle number and select Confirm receipt. Check Delivery progress. Shelter desk can edit outstanding demand, including reservations, in multiples of five. New drop-offs exclude the initial 30 sample blankets.

The map uses illustrative coordinates in Bhopal. Open-Meteo supplies model estimates refreshed every 15 minutes and sample temperatures take over if unavailable. Among eligible shelters we suggest the coldest, then the largest uncovered request, then original order. Distance is approximate and straight-line. Leaflet and OpenStreetMap supply the online map. If Leaflet fails to load, numbered points provide a coordinate view. The server and Cedar policies work locally.
