// Cloudflare Pages Function: POST /api/ai
// Runs the photo scanner ("scan") and the coach ("explain") with your Anthropic API key.
// The key lives in the ANTHROPIC_API_KEY secret and never reaches the browser.
// Prompts are built here from small, validated fields, so the endpoint can't be used as a general chatbot.
import Anthropic from "@anthropic-ai/sdk";
import { scanPrompt, explainPrompt } from "../../lib/prompts.js";

const DEFAULT_MODEL = "claude-opus-5-5";
// Models that accept the server-side refusal fallback in its "default" form
const FALLBACK_MODELS = ["claude-opus-5-5", "claude-opus-5", "claude-fable-5-1", "claude-sonnet-5-5"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_CHARS = 6_000_000; // about 4.5 MB of image data

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const text = (v, max) => String(v ?? "").slice(0, max);
const list = (v, maxItems, maxLen) => (Array.isArray(v) ? v.slice(0, maxItems).map((x) => text(x, maxLen)) : []);

function buildRequest(body) {
  const color = body.color === "b" ? "b" : "w";
  if (body.task === "scan") {
    const mediaType = IMAGE_TYPES.includes(body.mediaType) ? body.mediaType : null;
    const image = typeof body.image === "string" && /^[A-Za-z0-9+/=]+$/.test(body.image) ? body.image : null;
    if (!mediaType || !image || image.length > MAX_IMAGE_CHARS) return null;
    const prompt = scanPrompt({ color, src: body.src === "photo" ? "photo" : "online", cropped: !!body.cropped });
    return {
      effort: "medium",
      maxTokens: 16000,
      content: [
        { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
        { type: "text", text: prompt },
      ],
    };
  }
  if (body.task === "explain") {
    const fen = text(body.fen, 100);
    if (!/^[1-8KQRBNPkqrbnp/]+ [wb] [KQkq-]+ [-a-h1-8]+ \d+ \d+$/.test(fen)) return null;
    const prompt = explainPrompt({
      color, fen,
      white: text(body.white, 200), black: text(body.black, 200),
      line: list(body.line, 8, 10), evalText: text(body.evalText, 10), evalDesc: text(body.evalDesc, 80),
      alts: list(body.alts, 4, 30), facts: list(body.facts, 8, 300),
    });
    return { effort: "low", maxTokens: 8000, content: prompt };
  }
  return null;
}

// Reads the scan reply as JSON: the whole reply, else the text from the first "{" to the last "}"
function parseBoard(reply) {
  try { return JSON.parse(reply); } catch {}
  const a = reply.indexOf("{"), b = reply.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(reply.slice(a, b + 1)); } catch {} }
  return null;
}

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY) return json({ error: "not_configured" }, 503);
  // Only answer requests from your own site when ALLOWED_ORIGIN is set (for example https://nextmove.pages.dev)
  if (env.ALLOWED_ORIGIN && request.headers.get("origin") !== env.ALLOWED_ORIGIN) return json({ error: "forbidden" }, 403);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const req = buildRequest(body || {});
  if (!req) return json({ error: "bad_request" }, 400);

  const model = env.AI_MODEL || DEFAULT_MODEL;
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const params = {
    model,
    max_tokens: req.maxTokens,
    output_config: { effort: req.effort },
    messages: [{ role: "user", content: req.content }],
  };
  if (FALLBACK_MODELS.includes(model)) {
    params.betas = ["server-side-fallback-2026-07-01"];
    params.fallbacks = "default";
  }

  try {
    const res = await client.beta.messages.create(params);
    if (res.stop_reason === "refusal") return json({ error: "refused" });
    const reply = res.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    if (body.task === "scan") {
      const result = parseBoard(reply);
      return result ? json({ result }) : json({ error: "invalid_json" });
    }
    return reply ? json({ text: reply }) : json({ error: "upstream_error" }, 502);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "rate_limited" }, 429);
    if (e instanceof Anthropic.BadRequestError) return json({ error: "image_rejected" }, 400);
    if (e instanceof Anthropic.APIError) return json({ error: "upstream_error" }, 502);
    return json({ error: "upstream_error" }, 500);
  }
}
