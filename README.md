# Katie’s Paris Apartment

**[Knock on the door and explore ↗](https://katies-paris-apartment.persistentmoose.chatgpt.site/)** · [Connect on LinkedIn ↗](https://www.linkedin.com/in/katiemleee/)

I work in tech operations and program management in New York. I started this project with no coding experience and a question I wanted to answer for myself. Could I take an idea all the way to a working product with AI as my coding partner?

I recreated the apartment where I spent a few months near Canal Saint-Martin in Paris. It doubles as my portfolio. The laptop tells you what I do for work, the soup tells you what I cook, and the neighbor’s cat has a subscription business.

[![The living room with Paris rooftops through the windows, a piano, and a breakfast table](docs/images/living-room.jpg)](https://katies-paris-apartment.persistentmoose.chatgpt.site/)

## Why I built it

I wanted visiting my portfolio to feel a little like coming over to my apartment. The things I leave lying around are conversation starters. You can go straight to my work history, or you can put on a record and get distracted by the cat.

## What I built

Drag to look around and click to walk. Five objects and one very opinionated cat open stories about work, food, cooking, reading, exercise, and the cat. A room menu gives you shortcuts, and a story counter helps you find anything you missed.

| The kitchen | OnlyFangs |
| --- | --- |
| ![A recipe note opens beside the pot of soup](docs/images/kitchen.jpg) | ![OnlyFangs with three monthly plans and checkout disabled](docs/images/onlyfangs.jpg) |
| Click the pot to read about my kitchen experiments and find a recipe. | Click the cat, then say yes when asked if you’d like to pet them. |

**OnlyFangs** started as a joke and became a way to explore subscription design. I mapped out what each monthly plan unlocks, how to check a returning visitor’s access, and what happens when a subscription lapses. The $1, $5, and $9 plans are visible. **Live checkout is off.** The membership checks have been tested with simulated Stripe responses. Add-ons are menu ideas only.

## How I worked with AI

I owned the concept, wrote the stories, directed the visual design, and tested each iteration. I used OpenAI Codex to write and revise the JavaScript and Three.js code, investigate bugs, and run checks. My most useful input was often a screenshot, the exact sequence of clicks that got me there, and a description of what I expected to happen.

### The bookshelf that pointed at a wall

I originally put the reading story on the bookshelf. From some angles, visitors couldn’t see it. I tried adding a directional arrow, but turning the camera just a little could make it look like the books were inside a wall.

| First attempt | Shipped version |
| --- | --- |
| ![An early Books arrow appears over a blank wall beside the dining table](docs/images/early-books.jpg) | ![The Book marker points to three books on the table to the left of the laptop](docs/images/dining-table.jpg) |

I moved three books onto the dining table beside the laptop and attached the story to the stack. That gave visitors a visible target and put two ways to get to know me in the same view.

### Two more decisions I made while testing

- **Walking to the kitchen.** A click could take me almost nose-to-nose with the painting by the bike. Halving every step helped there, but made crossing the living room tedious. I switched to shorter steps near obstacles and routed kitchen trips through the doorway. That gave me a simple test route. Approach the painting, turn around, and try to reach the kitchen.
- **Reading beside the cat.** The first close-up cut abruptly away from the visitor’s viewpoint. I kept the camera in place and asked for a slight turn as the cat sits down. The cat blinks and tilts its head while you read, then wanders off when you close the note.

## What I learned

My operations habits carried over surprisingly well. I could turn a vague feeling that movement was off into a repeatable test, change one thing, and check what broke elsewhere. The bookshelf taught me something else I’ll use again. Before spending another round fixing an arrow, ask whether the object belongs somewhere else.

## What’s next

I want to watch first-time visitors explore without hints and see which stories they miss. For OnlyFangs, the next milestone is testing signup, cancellation, and return visits in a Stripe sandbox before enabling real payments.

<details>
<summary><strong>Run the tour and test memberships locally</strong></summary>

Serve this directory over HTTP and open `index.html`. No build step is needed. For example, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/). This static preview does not run the membership backend.

Run `node tests/club.mjs` with Node.js 22.12+ to test membership checks with simulated Stripe responses.

For a hosted deployment, serve the tour assets through the ASSETS binding and route /api/cat/* to dist/server/index.js behind the Sites authentication gateway. The gateway must strip client-supplied identity headers and inject the authenticated visitor ID. Apply drizzle/0000_cat_members.sql to the DB binding. Keep server files, tests and migrations outside the public asset directory.

Configure CAT_CLUB_MODE, STRIPE_SECRET_KEY and the monthly price IDs (STRIPE_PRICE_ID, STRIPE_PLAY_PRICE_ID and STRIPE_PICS_PRICE_ID) on the server. The $9 plan also requires CAT_PAW_PHOTOS, a comma-separated list of HTTPS image URLs. Use test mode first and keep secrets out of Git.

</details>
