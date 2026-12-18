# Katie’s Paris Apartment

An interactive 3D tour of Katie’s apartment in Canal Saint-Martin, Paris.

Serve this directory over HTTP and open index.html. No build step is needed.

Drag to look around, click to move, and select an object to read its story.

## OnlyFangs

Click the cat and choose Yes to see the monthly plans. Checkout is disabled until the backend is configured. The add-ons are listed for display only.

Run `node tests/club.mjs` with Node.js 22.12+ to test membership checks with simulated Stripe responses.

For a hosted deployment, serve the tour assets through the ASSETS binding and route /api/cat/* to dist/server/index.js behind the Sites authentication gateway. The gateway must strip client-supplied identity headers and inject the authenticated visitor ID. Apply drizzle/0000_cat_members.sql to the DB binding. Keep server files, tests and migrations outside the public asset directory.

Configure CAT_CLUB_MODE, STRIPE_SECRET_KEY and the monthly price IDs (STRIPE_PRICE_ID, STRIPE_PLAY_PRICE_ID and STRIPE_PICS_PRICE_ID) on the server. The $9 plan also requires CAT_PAW_PHOTOS, a comma-separated list of HTTPS image URLs. Use test mode first and keep secrets out of Git.
