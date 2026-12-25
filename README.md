# Next Chess Move

The website lives at **nextchessmove.pages.dev** (free on Cloudflare Pages). To publish the Android app on Google Play, follow [GOOGLE-PLAY.md](GOOGLE-PLAY.md).

Find the best chess move from a screenshot, a photo of a real board, or a position you set up by hand.

**Completely free to run by default.** Everything happens in the visitor's browser, so there is no per-use cost:

- **Read board**: small neural networks trained for this app read the board, one for online-game screenshots and one for photos of real boards. Mark the four corners first and the app straightens angled photos. Squares it is unsure about get a red ring; tap one to fix it from the reader's best guesses, and a recognizable starting position is one tap away.
- **Stockfish** finds the best move. **Coach** explains it in plain words, written by the app from what the engine and the rules establish.
- A banner ad under the results, saved games, three board styles, move sounds, keyboard shortcuts, installable on phones.

Optional and paid: an AI photo scanner and AI coach (section 3), off unless you turn them on.

## What's in this folder

| Path | What it is |
|---|---|
| `src/app.html` | The app: markup, styles and code. Edit this. |
| `src/prompts.js` | The prompts for the photo scanner and coach. |
| `src/i18n.js` | Every text of the app in English, Turkish, Spanish, Portuguese, French, German, Italian and Russian. Visitors get their phone's language, or pick one with the globe button. |
| `src/pieces.js`, `src/board-model.js`, `src/photo-model.js` | Piece images and the trained weights of the screenshot reader and the photo reader (generated, don't edit by hand). |
| `src/site-head.html` | The website's `<head>`: title, description, icons. |
| `build.sh` | Builds `site/index.html`, `lib/prompts.js` and `next-move.html` from `src/`. |
| `site/` | The website that gets published. `config.js` holds your settings. |
| `functions/api/ai.js` | The server function for the photo scanner and coach. Holds your API key. |
| `next-move.html` | The single-file version that runs as a Claude artifact (no real ads there). |
| `app/` | The Android app (Capacitor). See GOOGLE-PLAY.md. |
| `codemagic.yaml` | Cloud builds of the Android app on Codemagic. |

After any change in `src/`, run `bash build.sh`, then deploy again (and run the Codemagic build for the app).

## 1. Put the site online (free)

The site runs on **Cloudflare Pages**: free hosting with no visitor limit.

**Easiest way (no tools):** at **dash.cloudflare.com**, open **Workers & Pages → Create → Pages → Upload assets**, name the project `nextchessmove`, drag in the `site` folder and click **Deploy**. The site is then live at `https://nextchessmove.pages.dev`. To update it later, open the project and choose **Create deployment**, then drag in the `site` folder again.

**With the command line** (needed only for the optional paid AI function in section 3):

1. Install [Node.js](https://nodejs.org) (the LTS version).
2. In this folder, run:
   ```bash
   npm install
   ```
   ```bash
   npx wrangler login
   ```
   ```bash
   npm run deploy
   ```
   The first deploy asks for a project name: use `nextchessmove` to get `https://nextchessmove.pages.dev`.
3. Optional, later: connect your own domain, for example **getchessmove.com** (about $10 a year). The site files point to `nextchessmove.pages.dev`; change the addresses in `src/site-head.html`, `site/robots.txt` and `site/sitemap.xml` first:
   1. Buy it at **Cloudflare Registrar** (dashboard → **Domain Registration → Register Domains**), about $10–11 a year at cost. Buying it there puts its DNS on Cloudflare automatically.
   2. Open **Workers & Pages → your project → Custom domains → Set up a custom domain**, enter `getchessmove.com`, and confirm. Cloudflare adds the DNS record and the HTTPS certificate for you; it can take a few minutes.
   3. Add `www.getchessmove.com` the same way, so both addresses work.
   4. Tell Google about the site: add it in **Google Search Console** (search.google.com/search-console) as a *Domain* property, then submit `https://getchessmove.com/sitemap.xml` (or the pages.dev one before that). Showing up in search results takes weeks.
   AdSense approves your own domain far more readily than a `pages.dev` address.

To try it on your computer first: `npm run dev`, then open the address it prints.

## 2. Earn money with Google AdSense

1. Sign up at [adsense.google.com](https://adsense.google.com) and add your site.
2. Put your publisher ID in **`site/config.js`** (`client: "ca-pub-…"`), set `enabled: true`, and deploy. This loads the AdSense script that Google needs to review your site.
3. Edit **`site/ads.txt`** with your publisher ID (AdSense shows the exact line under **Sites**), then deploy.
4. Fill in the highlighted parts of **`site/privacy.html`** (your name, email, date) and deploy. AdSense requires a privacy policy.
5. In AdSense, go to **Privacy & messaging** and create a **European regulations (GDPR) message**. Google then shows a consent banner to visitors in the EEA, UK and Switzerland. This is required to show ads there.
6. Wait for approval. This usually takes from a few days to a few weeks.

### Banner ad

In AdSense → **Ads → By ad unit**, create a **Display ad**, copy the number from its `data-ad-slot="…"`, and paste it into `bannerSlot` in `site/config.js`.

### AdSense rules to keep in mind

- Never click your own ads or ask anyone to click them. That gets accounts closed.
- Nothing in the app is locked behind an ad: the banner is the only ad, and every feature is free to use.

## 3. Optional: the paid AI photo scanner and coach

Skip this to keep the site completely free. These call Anthropic's API, which is billed per use to your account. To turn them on, set `ai: { endpoint: "/api/ai" }` in `site/config.js`, then:

1. Create an API key at [console.anthropic.com](https://console.anthropic.com) → **API keys**.
2. **Set a monthly spend limit** in the Console (**Billing → Limits**) so a traffic spike can't run up your bill.
3. Give the key to your site as a secret (it is never sent to visitors):
   ```bash
   npx wrangler pages secret put ANTHROPIC_API_KEY --project-name next-move
   ```
4. Recommended: limit the function to your own site. In the Cloudflare dashboard, open your project → **Settings → Variables and Secrets** and add `ALLOWED_ORIGIN` = your site address, for example `https://getchessmove.com`.
5. Recommended: add a free **rate limiting rule** for `/api/ai` (Cloudflare dashboard → your domain → **Security → WAF → Rate limiting rules**), for example 20 requests per minute per IP.

The function uses `claude-opus-5-5` by default. To use another model, add a variable `AI_MODEL` (for example `claude-sonnet-5-5`, which costs about half as much). Server-side refusal fallbacks are turned on, so if the model declines a request, Anthropic retries it on a fallback model automatically.

## Costs and earnings (rough estimates)

With the AI off (the default), the site costs $0 to run and every ad view is profit.


| | Per use, approximately |
|---|---|
| Photo scan, `claude-opus-5-5` | $0.03 to $0.09 |
| Photo scan, `claude-sonnet-5-5` | about half of that |
| Coach explanation | $0.01 to $0.03 |
| Banner ad | depends on traffic; often a few dollars per 1,000 page views |
| Hosting, engine, screenshot reader | $0 |

Check your real numbers in the Anthropic Console (usage) and AdSense (estimated earnings) after the first week. If AI scans cost more than the banner brings in, switch `AI_MODEL` to a cheaper model, or rely on the free on-device **Read board** for screenshots and keep the scanner for photos.

## Licenses

- **Move sounds** (`src/sounds.js`): cut from "Keyboard Sound Satisfying" by yzaak on Pixabay, free for commercial use under the Pixabay Content License (no attribution required; the footer credits it anyway). The license doesn't allow selling or sharing the sound on its own, only inside a project like this one.
- **Stockfish**: the site and app run Stockfish 17.1 lite (`site/engine/stockfish-17.1-lite-single-*.js` and `.wasm`, from the `stockfish` npm package 17.1.0), with Stockfish 10 (`site/engine/stockfish.asm.js`) as a backup for browsers without WebAssembly. Both are GPL-3.0. Its license is in `site/engine/LICENSE-stockfish.txt`, and the footer links to its source code, as the license requires.
- **Chess pieces**: the cburnett set, CC BY-SA 3.0 (credited in the footer).
- **chess.js**: BSD-2-Clause, loaded from cdnjs.
- **Three.js** r128 (the 3D board at the top): MIT, loaded from cdnjs on the website and bundled in the app (`app/static/js/three.min.js`).
- **Photo reader base model**: the first stages of MobileNetV3-small with torchvision's pretrained weights (BSD-3-Clause). Those weights were trained on ImageNet, whose terms are written for non-commercial research. Many commercial apps use such weights, but check this if it matters for your use.
- **Photo reader training data**: the chesscog dataset of rendered chess images by Georg Wölflein and Ognjen Arandjelović, CC BY 4.0 ([osf.io/xf3ka](https://osf.io/xf3ka/)), credited in the footer.
- **Real photo training data**: the chess-pieces-mjzgj set from Roboflow 100 (Roboflow Universe), CC BY 4.0 ([universe.roboflow.com/object-detection/chess-pieces-mjzgj](https://universe.roboflow.com/object-detection/chess-pieces-mjzgj)), credited in the footer. Its board corners were found automatically for training.
