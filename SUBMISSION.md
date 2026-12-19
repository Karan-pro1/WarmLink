# WarmLink | Syntax Heist

## Short description

WarmLink helps winter relief volunteers decide where to send the next bundle of blankets and shows donors when a shelter confirms delivery.

## Project write-up

On a cold evening in Bhopal, two volunteers can set out for the same donation while another shelter waits. WarmLink gives donors, volunteers and shelter coordinators one shared dispatch board.

A donor records blankets already at a collection point. WarmLink groups them into five-blanket bundles, ranks shelters using estimated temperature and uncovered demand, and suggests a nearby pickup. If a shelter revises its request, surplus reservations return to the pool. Bundles already awaiting confirmation stay protected.

Our key decision was to separate drop-off from receipt. A volunteer reports the handoff. The shelter confirms it. Until then, the donor sees a pending status and the delivered count stays unchanged.

We use AWS open-source Cedar to evaluate each action against the current reservation, destination and role. The Node prototype supports shared local tabs. An isolated browser demo runs the same policies through WebAssembly. Locations and identities are simulated. Open-Meteo supplies weather estimates with a labeled fallback.

## Optional narration for the 77-second walkthrough

**0–14 seconds** — Imagine three shelters asking for 45 blankets. Volunteers have just 30. Where should the next five go? We’re Syntax Heist, and we built WarmLink to answer that question.

**14–28 seconds** — A donor records ten blankets at MP Nagar. The shortage falls to five. WarmLink suggests the coldest shelter with an open request, then finds the nearest available collection point.

**28–42 seconds** — Karan claims bundle B8. When Vansh opens the board, he can see that it’s taken. Our Cedar rules check who owns the reservation before allowing a drop-off.

**42–56 seconds** — Watch the delivered count. Even after Karan reports the drop-off, it stays at zero. The shelter checks the bundle number and confirms receipt. Now it moves to five.

**56–70 seconds** — The donor can track both bundles on one receipt. When Railway shelter closes its request, WarmLink redirects the next pickup to Lake shelter.

**70–77 seconds** — The same AWS open-source Cedar rules run on our local server and in this browser demo.
