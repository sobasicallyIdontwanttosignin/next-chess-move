// Website settings for Next Chess Move (nextchessmove.pages.dev). Edit, then redeploy (see README.md).
window.NEXTMOVE_CONFIG = {
  // Optional paid AI for the photo scanner and coach (billed per use to your Anthropic account).
  // Off by default, so the site costs nothing to run: the board reader, Stockfish and the
  // explanations all run free in the visitor's browser. To turn the AI on, set this to "/api/ai"
  // and set the ANTHROPIC_API_KEY secret in Cloudflare (see README.md).
  ai: { endpoint: "" },

  // The chess engine, served from this site: Stockfish 17.1 lite (WebAssembly, about 7 MB, loaded once).
  enginePath: "engine/stockfish-17.1-lite-single-03e3232.js",
  // Used only in browsers without WebAssembly, or if the engine above fails to start
  engineFallback: "engine/stockfish.asm.js",

  ads: {
    // Turn on once Google AdSense has approved your site.
    enabled: false,
    // Your AdSense publisher ID, from AdSense > Account > Account information.
    client: "ca-pub-0000000000000000",
    // A display ad unit shown under the results. Create one in AdSense > Ads > By ad unit
    // and paste its data-ad-slot number here. Leave "" for no banner.
    bannerSlot: "",
    // Shows Google's test ads instead of real ones. Set to false once AdSense has approved the site.
    testMode: true,
  },

  privacyUrl: "privacy.html",
};
