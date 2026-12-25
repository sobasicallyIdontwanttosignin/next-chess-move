// App settings for Next Chess Move (Android). Edit, then run `bash build.sh` and `npx cap sync android` in app/.
window.NEXTMOVE_CONFIG = {
  platform: "app",

  // No paid AI in the app: the board readers, Stockfish and the explanations run on the phone.
  ai: { endpoint: "" },

  // The chess engine, bundled with the app.
  enginePath: "engine/stockfish-17.1-lite-single-03e3232.js",
  // Used only in browsers without WebAssembly, or if the engine above fails to start
  engineFallback: "engine/stockfish.asm.js",

  // Google AdMob. The IDs below are Google's public test units, so the app shows test ads until you
  // replace them with your own from apps.admob.com (see GOOGLE-PLAY.md). Never tap your own real ads.
  admob: {
    enabled: true,
    // Shows test ads. Set to false once your own ad unit IDs are in place, before you submit.
    testMode: true,
    android: {
      banner: "ca-app-pub-3940256099942544/6300978111",
    },
  },

  privacyUrl: "privacy.html",

  // The GPL requires the app's source code to be public. Put your GitHub repository address here.
  sourceUrl: "https://github.com/sobasicallyIdontwanttosignin/next-chess-move",
};
