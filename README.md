# WarmLink · Winter relief in Bhopal

**Where should the next five blankets go?** Three shelters request 45 blankets. Six collection points have 30. WarmLink helps volunteers reserve a bundle, find a destination and track the handoff until a shelter confirms receipt.

Built by **Syntax Heist** for Winter Hacks 2026 · Blanket Run

## Optional AWS pilot

[Deploy the shared pilot from CloudShell](cloud/README.md). This separate build uses Amplify Hosting, Cognito, HTTP API, Lambda with Cedar, and conditional writes in DynamoDB. The public browser demo below remains available without an account.

## Try it in two minutes

Use **हिन्दी** or **English** in the header to switch languages. The moon and sun buttons switch between dark and light mode. WarmLink starts in English and follows your device’s color setting until you choose a theme. Your browser remembers both choices when local storage is available. You can enter a sample donor alias in either Hindi or English.

Select **Choose your role** on the welcome screen to find **Donor**, **Volunteer** and **Shelter desk**. The **Volunteer** shortcut in the header also opens the demo names and their active pickup counts. These are simulated identities. Use sample aliases only.

Each role has a three-step guide on first use in a tab. Use its shortcut to start a task or choose **Skip to dashboard**. Reopen the guide with **How it works** (the question mark on phones). Use **Switch role** to change roles without clearing the board, or **Continue as** to return to your current task.

Use the header on desktop or the bottom bar on mobile. Select the WarmLink logo to return to the current dashboard. Browser Back and Forward revisit the demo role and page for each navigation step.

1. Choose **Donor** and open **Donate blankets**. Record 10 blankets at MP Nagar. The shortage falls from 15 to five. Save the receipt ID.
2. Choose **Volunteer → Karan**. Under **Pickups**, claim one new bundle bearing that ID. Switch to **Volunteer → Vansh** and open **Pickups → All** to see the reservation.
3. Return to **Karan**, open **My pickups** (**Mine** on mobile) and select **View delivery**. Choose **Picked up**, then **Mark dropped off** and **Confirm drop-off**. The five blankets remain reserved.
4. Choose **Shelter desk** and open **Confirm deliveries** to confirm the bundle. Switch to **Donor → Donation receipts** to see five of ten delivered.
5. Under **Shelter desk → Shelter requests**, set the highlighted shelter’s outstanding request to zero. Check the next destination. A request cannot drop below the quantity awaiting confirmation.

## Follow a delivery

Claiming a pickup opens the bundle’s delivery page. **View route** shows the collection point, shelter and straight-line distance. The locations are fictional. The map does not provide road directions.

The timeline records reservation, pickup, drop-off and shelter confirmation in Indian Standard Time. Older assignments may have missing times. Volunteers can revisit their completed deliveries under **Pickups → Delivered → View timeline**.

Use **Report a problem** on an active delivery to flag a delay or a problem at either location. The shelter desk can open **Review reports** and choose **Mark resolved** without changing the assignment or demand. Confirming receipt also closes an open report. Releasing a reservation or returning a bundle clears its assignment history and report.

## Test a mid-route closure

On the dashboard, click **Run dispatch test** to run two sequential claims and a redirect on a disposable board. For an interactive version, claim B1 under **Pickups**, open **My pickups** and choose **Picked up**. Remember its destination. Under **Shelter desk → Shelter requests**, set that destination to 0 and click Update. B1 stays with its volunteer. Switch back and use **Redirect** on the dashboard. Drop it off from **My pickups**, then confirm under **Shelter desk → Confirm deliveries**. If no shelter needs it, confirm return only after bringing it back. The test suite also sends concurrent HTTP requests to a temporary server.

## Accessibility

Use browser zoom to resize text. WarmLink follows your device’s increased contrast and reduced motion preferences where supported.

- Press Tab at the start of the page to reach **Skip to main content**. Press Enter to move to the current page heading.
- On **Relief map**, choose **List view** to read all shelter temperatures, outstanding unassigned quantities and available blankets by collection point. Select **Map view** to return. Escape closes the full-screen map.
- Pickup and confirmation buttons include the bundle number in their accessible name. When an action removes a button, focus stays with its card, a nearby card or the empty list message.

## Run the shared local version

Install Node.js 22 or 24. In the project folder run

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:3000 in two tabs for a shared board. Keep the server running. If the port is busy, stop the earlier instance before restarting. To reset, stop the server and move state.json outside the project as a backup.

## How AWS fits

WarmLink uses AWS open-source **Cedar** via @cedar-policy/cedar-wasm. The Node server checks rules.cedar before every change. A volunteer can release only their own unsubmitted reservation. Only the shelter desk can confirm a pending bundle at its assigned destination. The application rejects duplicate confirmations and repeated donation receipt IDs.

```mermaid
flowchart TD
  UI[Role dashboard] -->|GET and POST| API[Node HTTP server]
  API --> Check[Validate bundle and request]
  Check --> Policy[Cedar authorization]
  Policy -->|Allow| Save[Persist state.json]
  Policy -->|Deny| Reject[Reject change]
  Save --> UI
  Weather[Open-Meteo estimates] --> UI
  Tiles[Leaflet and OpenStreetMap] --> UI
```

## Allocation and availability

- Each bundle contains five blankets. Unassigned demand equals outstanding requests minus reservations, including pending handoffs. Shortage subtracts available inventory from unassigned demand, floored at zero.
- The interface suggests the coldest shelter with open demand. Larger unmet requests break temperature ties, followed by original order. Distance is approximate straight-line distance. Volunteers can choose another pickup.
- Open-Meteo estimates refresh every 15 minutes. Missing or stale readings trigger labeled samples. Leaflet uses OpenStreetMap tiles. If Leaflet fails to load, numbered coordinates remain selectable.
- When demand falls, pending bundles stay locked. Carried bundles take priority over uncollected reservations, then list order breaks ties. Excess uncollected reservations return to stock. Carried bundles stay with their owner until redirected or physically returned. Reserved includes those awaiting redirection.

## Static demo and limitations

Run `node build-demo.js` after changing the source. The generated docs folder is ready for GitHub Pages on main. The browser runs Cedar WebAssembly against session storage. Each tab is independent. Reset demo clears that tab. Use the Node version for shared reservations.

For the optional browser test, make Playwright available to Node and run `node preferences.smoke.cjs` after building the demo. Set `CHROME_PATH` to the path to Chrome if needed. It checks language and theme preferences, mobile layout, Hindi aliases and all three roles with external requests blocked.

This is a prototype with fictional locations, demo roles and sample stock. Neither version authenticates identities. Browser-side checks demonstrate policy logic only. No cloud deployment, AWS account or cloud keys are required for local use. Production would need authenticated users, shelter membership checks, a transactional database and independent delivery evidence.

## Credits

The local server, GitHub Pages demo and AWS build share the stylesheet, generated blanket photograph and fonts in `docs/assets`. Keep this folder when rebuilding. Anton and DM Sans are distributed with their SIL Open Font Licenses.

[Cedar](https://github.com/cedar-policy/cedar) · [Open-Meteo](https://open-meteo.com/) · [Leaflet](https://leafletjs.com/) · [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
