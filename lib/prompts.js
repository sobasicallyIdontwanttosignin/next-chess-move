// Prompt templates, shared by the page (artifact build) and the server function (website build).
// build.sh inlines this file into the page and copies it to lib/prompts.js with an export line.

function scanPrompt(p) {
  const colorName = p.color === "b" ? "Black" : "White";
  const srcHint = p.src === "photo"
    ? "This is a PHOTO of a physical chess board, possibly taken at an angle, with perspective distortion and shadows. Locate the 8x8 grid carefully and match each piece to its square by where its BASE stands, not where its top appears. Distinguish white and black pieces by their color. Tell kings (cross on top) from queens (crown/coronet), and bishops (slit mitre) from pawns (small round head)."
    : "This is a SCREENSHOT of an online chess game (for example chess.com or lichess). Ignore highlighted last-move squares, arrows, move lists, clocks and other interface parts.";
  const cropHint = p.cropped ? "\nThe image has been cropped by the player so it shows just the board, edge to edge." : "";
  return `You are reading a chess position from an image so a chess engine can analyze it.
${srcHint}${cropHint}
The player using this tool plays ${colorName}. If the image has coordinate labels (a-h, 1-8) on the board edge, use them to decide orientation. Otherwise assume ${colorName}'s pieces started at the bottom of the image (on screenshots the player's own side is normally at the bottom); check this against where the kings and pawns are.

Work square by square, rank by rank. Then reply with only this JSON:
{"ranks": [8 strings], "bottom": "white" | "black", "confidence": "high" | "medium" | "low", "notes": "short note on any squares you were unsure about, or empty"}

"ranks" lists the board from White's point of view: ranks[0] is rank 8 and ranks[7] is rank 1, each string has exactly 8 characters for files a to h. Use K Q R B N P for white pieces, k q r b n p for black pieces, and . for an empty square. This order is required even when Black is at the bottom of the image.
"bottom" is which side's home rank appears at the bottom of the image.
Example of the starting position: {"ranks":["rnbqkbnr","pppppppp","........","........","........","........","PPPPPPPP","RNBQKBNR"],"bottom":"white","confidence":"high","notes":""}`;
}

function explainPrompt(p) {
  const colorName = p.color === "b" ? "Black" : "White";
  const line = (p.line || []).join(" ");
  const alts = (p.alts || []).join(", ");
  const facts = (p.facts || []).map((x) => "- " + x).join("\n");
  return `You are a friendly chess coach talking to a casual player who plays ${colorName}. Explain why the engine's best move is good.

Position (FEN): ${p.fen}
White pieces: ${p.white}
Black pieces: ${p.black}
It is ${colorName}'s turn.

Engine's best move: ${p.line?.[0] || ""}. Evaluation from ${colorName}'s side: ${p.evalText} (${p.evalDesc})
Engine's expected line, starting with ${colorName}'s move and alternating sides: ${line}
${alts ? `Other moves the engine considered: ${alts}` : ""}

Facts checked by a chess program (reliable):
${facts}

Write 3 to 5 short sentences in plain language: what the move does, what idea or threat it creates or stops, and what to watch for next. Base every concrete claim on the facts and the engine line above. If they show no tactic, explain the general idea (development, king safety, center control, piece activity, pawn structure) instead of inventing one. Mention moves in notation like ${p.line?.[0] || "Nf3"} but say in words what they do. No headings, no bullet points, no preamble.`;
}

export { scanPrompt, explainPrompt };
