# Publishing Next Chess Move on Google Play

The Android app is ready in [app/](app/). It is the same Next Chess Move, packaged with Capacitor, and it works offline: Stockfish and both board readers run on the phone. It adds a **Take a photo of the board** button that opens the camera. Ads come from Google AdMob: one banner at the bottom. Nothing is locked behind an ad.

**Codemagic** builds the app in the cloud, so you don't need Android Studio on your computer.

## What it costs

| What | Cost |
|---|---|
| Google Play developer account | **$25 once** |
| Codemagic | Free: 500 build minutes a month; one Android build takes about 5–10 |
| GitHub, Cloudflare Pages, AdMob | Free |

## Your signing key: keep it safe

The folder [signing/](signing/) holds the app's **upload key** and its password ([signing/KEY-INFO.txt](signing/KEY-INFO.txt)).

- Every update on Google Play must be signed with it. **Back the folder up now**, for example on a USB stick and in your private cloud storage.
- Never share it or upload it anywhere public. It is in `.gitignore`, so GitHub Desktop leaves it out.

## The steps

Do them in this order. Each needs your own account.

### 1. Make the Google Play developer account (start first: verification takes a few days)

1. Go to **play.google.com/console/signup** and sign in with a Google account.
2. Choose **Yourself** (a personal account), pay the **$25**, and complete identity verification. You must be 18 or older.
3. **Important for new personal accounts:** before the app can be public, Google requires a **closed test with at least 12 testers for 14 days in a row**. Start collecting 12 people with Android phones (friends, family, a chess club). Each needs a Gmail address.

### 2. Put the project on GitHub

Codemagic builds from GitHub, and the chess engine's license (GPL-3.0) requires the app's source code to be public. The license is already in [LICENSE](LICENSE).

1. Make a free account at **github.com**.
2. Install **GitHub Desktop** (desktop.github.com) and sign in.
3. **File → Add local repository**, choose this folder (`Documents\Next Chess Move`), and accept the offer to create a repository. Then **Publish repository**, name it `next-chess-move`, and **untick "Keep this code private"**.
4. Put the repository address in [app/static/config.js](app/static/config.js) as `sourceUrl`, for example `"https://github.com/yourname/next-chess-move"`, then **Commit** and **Push**.

### 3. Put the privacy policy online

Google Play requires a public privacy policy link.

1. Fill in the highlighted parts of [site/privacy.html](site/privacy.html): the date, your name and your email (or ask me to).
2. Publish the `site` folder for free on Cloudflare Pages (README, section 1) with the project name `nextchessmove`. Your privacy policy is then at `https://nextchessmove.pages.dev/privacy.html`.

### 4. Build the app on Codemagic

1. Sign up at **codemagic.io** with your GitHub account and add the `next-chess-move` repository. Codemagic finds [codemagic.yaml](codemagic.yaml) by itself.
2. **Team settings → Code signing identities → Android keystores → Add keystore**: upload `signing/next-chess-move-upload.keystore`, set the reference name to **`next_chess_move_keystore`**, and type the password and alias from `KEY-INFO.txt`.
3. Start the workflow **"Android app (.aab for Google Play)"**. When it finishes, download the **`.aab`** file from the build's Artifacts.

### 5. Create the app in Play Console and start the closed test

1. **Create app**: name **Next Chess Move**, language English, **App**, **Free**, accept the declarations.
2. **Test and release → Testing → Closed testing → Create track**. Add your 12+ testers' Gmail addresses (an email list), upload the `.aab`, write "First test version" as release notes, and roll it out.
3. When asked about app signing, keep **Play App Signing** on (Google keeps the final key; you keep the upload key).
4. Send testers the **opt-in link** from the track's Testers tab. They join, install from Play, and keep it installed for **14 days**.

### 6. Fill in the app's store page and policies (during the 14 days)

Under **Grow → Store presence → Main store listing**:
- **App name**: Next Chess Move
- **Short description** (80 characters max), for example: *Snap a chess board or screenshot and get the best move for your color.*
- **Full description**: ask me for a draft.
- **App icon**: [app/store/play-icon-512.png](app/store/play-icon-512.png)
- **Feature graphic**: [app/store/play-feature-graphic.png](app/store/play-feature-graphic.png)
- **Phone screenshots**: at least 2. Ask me and I'll make them.

Under **Policy → App content**:
- **Privacy policy**: your link from step 3.
- **Ads**: **Yes, my app contains ads.**
- **App access**: all functionality is available without special access.
- **Content rating**: fill in the questionnaire (category: utility or game; no violence or other content). Expect "Everyone".
- **Target audience**: choose **13 and older**. Choosing younger ages brings in Google's Families rules for ads.
- **Advertising ID**: **Yes**, used for **Advertising or marketing** (AdMob uses it).
- **Data safety**, because of AdMob:
  - Data is collected and **shared** with third parties: **Yes**. Encrypted in transit: **Yes**. Users can request deletion: **No** (you store nothing yourself).
  - **Location → Approximate location**: collected, shared; purpose Advertising or marketing.
  - **App activity → App interactions**: collected, shared; purposes Advertising or marketing, Analytics.
  - **App info and performance → Crash logs and Diagnostics**: collected, shared; purpose Analytics.
  - **Device or other IDs**: collected, shared; purposes Advertising or marketing, Analytics, Fraud prevention.
  - Google's guide to these answers: support.google.com/admob/answer/11702007. Follow it if it differs.
  - Photos you take are read on the phone and never sent anywhere, so **Photos and videos are not collected**.

### 7. Switch on real ads (AdMob)

1. Sign up at **admob.google.com** and add an app: platform Android, name Next Chess Move. If it is already on Play (even in testing), search for it; otherwise choose "not listed yet".
2. Copy the **App ID** (contains `~`) and create one ad unit: **Banner**. Copy its ID (contains `/`).
3. Put them in:
   - [app/android/app/src/main/res/values/strings.xml](app/android/app/src/main/res/values/strings.xml): the `admob_app_id` value.
   - [app/static/config.js](app/static/config.js): `android.banner`, and set `testMode: false`.
4. In AdMob → **Privacy & messaging**, create a **GDPR message** for the app. The app already asks for consent where it's required.
5. Run `bash build.sh`, then Commit, Push and run the Codemagic workflow again. Upload the new `.aab` to the closed test.

Never tap your own real ads; Google bans accounts for that. Keep `testMode: true` in builds you use for testing.

### 8. Go public

After 14 days with 12+ testers, Play Console unlocks **Apply for production**. Answer its short questions about the test, then create a **Production** release with the latest `.aab` and send it for review. Reviews usually take a few days. If Google asks questions or rejects something, send it to me and I'll help.

## Updating the app later

1. Change things in `src/` (or ask me to), then run `bash build.sh`.
2. Commit and push, then run the Codemagic workflow. The version code goes up by itself.
3. Upload the new `.aab` in Play Console and roll it out.

To change the version name shown in the store (for example 1.1), edit `versionName` in [app/android/app/build.gradle](app/android/app/build.gradle).

## How the app project is put together

| Path | What it is |
|---|---|
| `app/static/config.js` | App settings: AdMob IDs, test mode, source link |
| `app/static/fonts`, `app/static/js` | Fonts and chess.js, bundled so the app works offline |
| `app/www` | Generated by `bash build.sh` from `src/` (don't edit) |
| `app/android` | The native Android project (Capacitor) |
| `app/assets` | Source images for the icon and splash screen; `npm run assets` in `app/` regenerates every size |
| `app/store` | Images for the Play Store page |
| `signing/` | Your private upload key (not uploaded to GitHub) |
| `codemagic.yaml` | The cloud build settings |

Fonts: Crimson Pro, Source Sans 3 and IBM Plex Mono, SIL Open Font License 1.1.
