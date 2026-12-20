# WarmLink | Syntax Heist

## Short description

WarmLink keeps donated blankets accounted for when volunteers compete for the same pickup or a shelter changes its request mid-trip.

## Project write-up

Imagine a cold evening in Bhopal. Two volunteers see the same collection message. One leaves with five blankets. Then the shelter says it has enough. Who still has the blankets, and where should they go?

WarmLink tracks each five-blanket bundle from donation to confirmed receipt. It suggests the coldest shelter with uncovered demand and shows a nearby pickup. A cancelled reservation returns to stock only if the bundle is still at the collection point. Once collected, the bundle stays with its volunteer, who can redirect it to another shelter or confirm a physical return if the destination closes. A drop-off counts as delivered only after the shelter confirms it.

AWS open-source Cedar checks each action against the selected role, owner, destination and bundle state. In our local Node test two concurrent claims for one bundle produced one success and one conflict. The public WebAssembly demo runs the same policies in one tab. Choose Run dispatch test for a separate, repeatable example.

This is a Bhopal simulation with demo roles, illustrative locations and Open-Meteo estimates with labeled sample fallback. Field impact has yet to be measured.

## Recording plan for the team

Use the rebuilt browser demo in one tab. Reset first. Record at readable zoom, hide notifications and use sample identities. Follow the actual highlighted destination because weather may change it.

| Time | Show | Say |
|---|---|---|
| 0-12s | Initial totals | Three shelters need 45 blankets. We have 30. Two volunteers see the same pickup. What happens if both leave, or the shelter closes halfway there? |
| 12-27s | Run dispatch test, then show the claim rule in rules.cedar | We are Syntax Heist. WarmLink uses AWS open-source Cedar. When Karan reserves a bundle, it is no longer open. Cedar denies the second claim. This replay uses a separate board. |
| 27-42s | Donor, Donate blankets, Team KC, MP Nagar, 10 blankets | Ten blankets become two tracked bundles. Our shortage drops from fifteen to five. |
| 42-57s | Karan, Pickups, B8, Claim pickup, My pickups, Picked up | We rank shelters by temperature and unmet demand. Karan has collected B8. Watch what happens to available stock. |
| 57-78s | Shelter desk, Shelter requests, set B8's destination to zero, Update. Switch to Karan and redirect | Another group has covered this request. We still have only 35 blankets at collection points. The other five stay with Karan, who can take them to the next shelter. |
| 78-96s | My pickups, Mark dropped off, Dashboard, show zero delivered, Shelter desk, Confirm deliveries, Confirm receipt, Donor, Donation receipts | Reporting delivery is different from receiving it. Only the shelter confirmation changes the donor receipt to five of ten delivered. |
| 96-110s | Show npm test output with the concurrent HTTP test | The browser simulates roles in one tab. We also tested two simultaneous requests on our shared Node server. One succeeded and one was rejected. Five blankets, one owner, one confirmed handoff. |

## Final checks

- Use the first four paragraphs under Project write-up for the form. Keep the recording plan private to rehearsal if preferred.
- Confirm team membership before the leader submits. Verify student enrollment through AWS Builder Center for each participant.
- Open the repository, demo and recording signed out. Verify the video has audible narration and runs under three minutes.
- Submit before midnight IST on December 20. Save the confirmation. Check the official event page for any changes.
