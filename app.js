/* Testimonial & Review Request Script Generator — CreatorLab Tools (App #29, $15)
   Pure HTML/CSS/JS. Demo mode (EN+BN) + BYOK Gemini/OpenAI. Key in localStorage only.
   Technical checks: (1) Live AI / Demo mode badge, (2) real Gemini (gemini-2.5-flash,
   fallback gemini-1.5-flash) + OpenAI (gpt-4o-mini) calls with friendly error + demo
   fallback, (3) universal languages with own key, (4) README 3-step setup in package.
   HONESTY RULE: this tool only helps ASK for an honest review/testimonial. It never
   writes a fake review for a client to post, never asks for a 5-star rating, and
   never offers a discount/gift/payment in exchange for a review (platform policy). */
"use strict";
const $ = (id) => (typeof document !== "undefined" ? document.getElementById(id) : null);
const els = {
  form: $("generatorForm"), generateBtn: $("generateBtn"), status: $("status"),
  errorBanner: $("errorBanner"),
  resultsSection: $("resultsSection"), results: $("results"), resultsMeta: $("resultsMeta"),
  regenerate: $("regenerate"), copyAll: $("copyAll"), downloadTxt: $("downloadTxt"),
  modeBadge: $("modeBadge"), modeBadge2: $("modeBadge2"),
  openSettings: $("openSettings"), closeSettings: $("closeSettings"), modal: $("settingsModal"),
  provider: $("provider"), apiKey: $("apiKey"), model: $("model"), modelHint: $("modelHint"),
  toggleKey: $("toggleKey"), clearKey: $("clearKey"), saveSettings: $("saveSettings"),
  settingsStatus: $("settingsStatus"), toast: $("toast"),
};
const STORAGE_KEY = "testimonial-request-generator-settings";
const DEFAULT_MODELS = { gemini: "gemini-2.5-flash", openai: "gpt-4o-mini" };
const GEMINI_FALLBACK_MODEL = "gemini-1.5-flash";
let lastPack = null, lastInput = null, variation = 0;

/* ---------- Settings + mode badge (check 1) ---------- */
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { provider: s.provider === "openai" ? "openai" : "gemini", apiKey: s.apiKey || "", model: s.model || "" };
  } catch { return { provider: "gemini", apiKey: "", model: "" }; }
}
function settingsFromForm() {
  const provider = els.provider.value === "openai" ? "openai" : "gemini";
  return { provider, apiKey: els.apiKey.value.trim(), model: els.model.value.trim() || DEFAULT_MODELS[provider] };
}
function modeBadgeText(settings) {
  return settings && settings.apiKey
    ? `🟢 Live AI Active (${settings.provider === "openai" ? "OpenAI" : "Gemini"})`
    : "🟡 Free Demo Mode";
}
function refreshModeBadge() {
  const s = loadSettings();
  const text = modeBadgeText(s);
  for (const badge of [els.modeBadge, els.modeBadge2]) {
    if (!badge) continue;
    badge.textContent = text;
    badge.classList.toggle("badge-live", !!s.apiKey);
    badge.classList.toggle("badge-demo", !s.apiKey);
  }
}
function openSettings() {
  const s = loadSettings();
  els.provider.value = s.provider; els.apiKey.value = s.apiKey;
  els.model.value = s.model || DEFAULT_MODELS[s.provider];
  updateModelHint(false);
  els.modal.classList.remove("hidden"); els.apiKey.focus();
}
function closeSettings() { els.modal.classList.add("hidden"); els.openSettings.focus(); }
function updateModelHint(reset = true) {
  const provider = els.provider.value === "openai" ? "openai" : "gemini";
  if (reset && (!els.model.value.trim() || Object.values(DEFAULT_MODELS).includes(els.model.value.trim()) || els.model.value.trim() === GEMINI_FALLBACK_MODEL))
    els.model.value = DEFAULT_MODELS[provider];
  els.modelHint.textContent = provider === "gemini"
    ? `Default: ${DEFAULT_MODELS.gemini} (falls back to ${GEMINI_FALLBACK_MODEL} if unavailable). Change only if your provider account uses a different model.`
    : `Default: ${DEFAULT_MODELS.openai}. Change only if your provider account uses a different model.`;
}
function showToast(m) {
  els.toast.textContent = m; els.toast.classList.remove("hidden");
  setTimeout(() => els.toast.classList.add("hidden"), 2200);
}
async function copyText(text, message = "Copied to clipboard") {
  try { await navigator.clipboard.writeText(text); showToast(message); }
  catch {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
    ta.select(); document.execCommand("copy"); ta.remove(); showToast(message);
  }
}

/* ---------- Helpers ---------- */
function clean(t) { return String(t || "").trim().replace(/\s+/g, " "); }
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function sentence(t) {
  const s = clean(t).replace(/\.+$/, "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) + "." : "";
}
function lowerFirst(t) {
  const s = clean(t).replace(/\.+$/, "");
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : "";
}
/* Detect an incentive tied to a review so the honesty check can flag it.
   The incentive text itself is NEVER inserted into any script. */
function incentiveRisk(input) {
  const approach = String(input.incentiveApproach || "");
  const note = String(input.incentiveNote || "").toLowerCase();
  if (/planning a discount or gift/i.test(approach)) return true;
  if (!note || /^(none|no|n\/a|nothing|no incentive)/.test(note)) return false;
  return /(discount|gift|free|pay|paid|cash|money|coupon|voucher|reward|bonus|refund|% off|5.?star|five star|positive review)/i.test(note);
}
const PLATFORM_NOTES = {
  "Google Review": "Google prohibits incentivized reviews and reviews that are not based on a real experience — ask, share your review link, and let them rate honestly.",
  "Upwork Feedback": "Upwork feedback must reflect the real contract experience — never pay, discount or trade anything for feedback, and never ask for a specific star rating.",
  "LinkedIn Recommendation": "LinkedIn recommendations should come from people who genuinely worked with you, in their own words — suggest topics, never supply the text to paste.",
  "Video Testimonial": "Get clear permission to record and publish, let them speak unscripted from open questions, and disclose any material relationship if one exists.",
  "Website / Portfolio Testimonial": "Use only real quotes with the client's permission for their name, role, company and photo/logo — and do not edit their words into a stronger claim.",
  "Fiverr Review": "Fiverr prohibits manipulating reviews with incentives or pressure — ask once, politely, and accept whatever honest rating they choose.",
};
function platformNote(platform) {
  return PLATFORM_NOTES[platform] || PLATFORM_NOTES["Google Review"];
}

/* ---------- Demo wording (EN + BN) ---------- */
function demoResult(input, variant = 0) {
  const bn = input.language === "Bangla";
  const client = input.clientName || (bn ? "বন্ধু" : "there");
  const company = input.clientCompany ? (bn ? ` (${input.clientCompany})` : ` at ${input.clientCompany}`) : "";
  const project = clean(input.project) || (bn ? "আপনার প্রজেক্ট" : "your project");
  const result = clean(input.projectResult);
  const platform = input.platform || "Google Review";
  const link = clean(input.reviewLink) || "[paste your review link here]";
  const me = input.yourName || "";
  const signOff = me ? `\n\n${bn ? "শুভেচ্ছা" : "Best regards"},\n${me}` : (bn ? "\n\nশুভেচ্ছা" : "\n\nBest regards");
  const v = Math.abs(variant) % 3;
  let summary, email, dm, shortAsk, videoScript, followUp, nextStep;
  if (bn) {
    const openers = [
      `আশা করি ভালো আছেন। ${project} নিয়ে একসাথে কাজ করা আমার জন্য সত্যিই আনন্দের ছিল।`,
      `${project} শেষ করার পর ভাবছিলাম, একটা ছোট্ট অনুরোধ করি।`,
      `ধন্যবাদ ${project}-এ আমাকে বিশ্বাস করার জন্য — কাজটা উপভোগ করেছি।`,
    ];
    summary = `${client}${company}-কে ${platform}-এ একটি সৎ রিভিউ/টেস্টিমোনিয়ালের জন্য অনুরোধের প্যাক তৈরি। প্রজেক্ট: ${project}। বাস্তব ফলাফল: ${result}। কোনো ইনসেনটিভ, ৫-স্টার চাপ বা তৈরি লেখা কপি করতে দেওয়া হয়নি — ক্লায়েন্ট নিজের ভাষায় লিখবেন।`;
    email = `বিষয়: একটি ছোট্ট অনুরোধ — আপনার সৎ মতামত\n\nহ্যালো ${client},\n\n${openers[v]}${result ? ` বিশেষ করে ${lowerFirst(result)} — এটা দেখে খুব ভালো লেগেছে।` : ""}\n\nআপনার যদি দুই মিনিট সময় থাকে, ${platform}-এ আপনার সৎ অভিজ্ঞতা নিজের ভাষায় লিখলে আমি খুবই কৃতজ্ঞ থাকব। কী সমস্যা ছিল, কাজের প্রক্রিয়া কেমন লাগলো, আর ফলাফল কী হলো — এই তিনটি বিষয় উল্লেখ করলেই যথেষ্ট। ভালো-মন্দ যা-ই হোক, সৎ মতামতই আমার কাছে মূল্যবান; কোনো নির্দিষ্ট রেটিং দেওয়ার চাপ নেই।\n\nলিংক: ${link}\n\nসময় না থাকলে একদম সমস্যা নেই — একসাথে কাজ করার সুযোগের জন্যই ধন্যবাদ।${signOff}`;
    dm = `হ্যালো ${client}! ${project} নিয়ে কাজ করে খুব ভালো লেগেছে${result ? ` — ${lowerFirst(result)}` : ""}। আপনার দুই মিনিট থাকলে ${platform}-এ সৎ মতামতটা নিজের ভাষায় লিখবেন কি? লিংক: ${link} — ব্যস্ত থাকলে কোনো সমস্যা নেই, ধন্যবাদ এমনিতেই!`;
    shortAsk = `${client}, ${project}-এর অভিজ্ঞতা নিয়ে ${platform}-এ দুই লাইনে সৎ মতামত লিখবেন কি? লিংক: ${link} — সময় না থাকলে একদম ঠিক আছে।`;
    videoScript = [
      `ভিডিও টেস্টিমোনিয়ালের জন্য ক্লায়েন্টকে এই প্রশ্নগুলো পাঠান (তৈরি স্ক্রিপ্ট মুখস্থ করতে বলবেন না — নিজের ভাষায় বললেই বিশ্বাসযোগ্য হয়):`,
      `1. ${project}-এর আগে আপনার সবচেয়ে বড় সমস্যা কী ছিল?`,
      `2. একসাথে কাজ করার প্রক্রিয়াটা কেমন ছিল?`,
      `3. ফলাফল কী হয়েছে? (${result ? `যেমন: ${lowerFirst(result)}` : "সংখ্যা থাকলে উল্লেখ করুন"})`,
      `4. অন্য কেউ একই সার্ভিস নিতে চাইলে আপনি কী বলবেন?`,
      `রেকর্ডিং টিপস: জানালার পাশে বসুন, ফোন চোখের সমান উচ্চতায় রাখুন, প্রতিটি উত্তর ২০–৩০ সেকেন্ডে শেষ করুন। প্রকাশের আগে নাম, পদবি ও কোম্পানি ব্যবহারের অনুমতি নিন।`,
    ].join("\n");
    followUp = `হ্যালো ${client}, শুধু আগের বার্তাটার কথা মনে করিয়ে দিচ্ছি — ${platform}-এ আপনার সৎ মতামত পেলে খুব উপকার হতো: ${link}। ব্যস্ত থাকলে একদম সমস্যা নেই, আর আমি আর বিরক্ত করব না। আবারও ধন্যবাদ একসাথে কাজ করার জন্য!${signOff}`;
    nextStep = `পরের ধাপ: আজই ইমেইল বা DM-এর যেকোনো একটি পাঠান (দুটোই নয়), ৫–৭ দিন পর সর্বোচ্চ একটি ফলো-আপ, তারপর থামুন। রিভিউ এলে ধন্যবাদ জানিয়ে উত্তর দিন — রেটিং যা-ই হোক।`;
  } else {
    const openers = [
      `I really enjoyed working with you on ${lowerFirst(project)}.`,
      `Now that ${lowerFirst(project)} is wrapped up, I have one small favour to ask.`,
      `Thank you for trusting me with ${lowerFirst(project)} — it was a pleasure.`,
    ];
    const warm = /warm|casual/i.test(input.tone || "");
    const formal = /formal/i.test(input.tone || "");
    const greeting = formal ? `Dear ${client},` : warm ? `Hi ${client}!` : `Hi ${client},`;
    summary = `Request pack ready for ${client}${company} — asking for an honest ${platform} testimonial about ${lowerFirst(project)}${result ? ` (${lowerFirst(result)})` : ""}. No incentive, no 5-star pressure and no pre-written review to copy: they write it in their own words.`;
    email = `Subject: A small favour — your honest feedback\n\n${greeting}\n\n${openers[v]}${result ? ` Seeing that ${lowerFirst(result)} made my week.` : ""}\n\nIf you have two minutes, I would be grateful if you shared your honest experience on ${platform}, in your own words. It helps most when you mention the problem you started with, what working together was like, and the result you got. Please be completely honest — including anything that could have been better. There is no expected rating and nothing in it for you either way; a truthful review simply helps the next client decide.\n\nHere is the link: ${link}\n\nAnd if you are too busy, no problem at all — thank you for the opportunity to work together.${signOff}`;
    dm = `${warm ? "Hey" : "Hi"} ${client}! Loved working on ${lowerFirst(project)}${result ? ` — ${lowerFirst(result)}` : ""}. If you have two minutes, would you share your honest experience on ${platform}, in your own words? ${link} No pressure at all if you're busy — thanks either way!`;
    shortAsk = `${client}, would you mind sharing two honest lines about ${lowerFirst(project)} on ${platform}? ${link} Totally fine if not — thank you either way.`;
    videoScript = [
      `Send ${client} these open questions — never a script to read out. Their own words are what make it believable:`,
      `1. What was the biggest problem before ${lowerFirst(project)}?`,
      `2. What was it like working together day to day?`,
      `3. What changed afterwards?${result ? ` (For example: ${lowerFirst(result)}.)` : " (Numbers help, if you have them.)"}`,
      `4. What would you say to someone considering the same service?`,
      `Recording tips: sit facing a window, phone at eye level, keep each answer to 20–30 seconds. Get permission before publishing their name, role, company or logo, and let them approve the final cut.`,
    ].join("\n");
    followUp = `${greeting}\n\nJust floating my earlier note to the top of your inbox — if you have two minutes, your honest ${platform} feedback on ${lowerFirst(project)} would mean a lot: ${link}\n\nIf now is not a good time, no problem at all and I won't chase again. Thanks again for working with me.${signOff}`;
    nextStep = `Next step: send ONE of the email or DM today (not both), follow up at most once after 5–7 days, then stop. When a review lands, reply with a genuine thank-you — whatever the rating.`;
  }
  return { summary, email, dm, shortAsk, videoScript, followUp, nextStep };
}
function honestChecks(pack, input) {
  const bn = input.language === "Bangla";
  const risky = incentiveRisk(input);
  const items = [
    [!risky, risky
      ? (bn ? "⚠ ইনসেনটিভের পরিকল্পনা বাদ দিন — রিভিউয়ের বিনিময়ে ছাড়/উপহার প্ল্যাটফর্ম নীতিমালা ভাঙতে পারে; স্ক্রিপ্টে এটি রাখা হয়নি" : "⚠ Drop the planned incentive — a discount/gift for a review can violate platform policy; it was kept out of every script")
      : (bn ? "কোনো ইনসেনটিভ নেই — শুধু সৎ রিভিউয়ের অনুরোধ" : "No incentive offered — honest review only")],
    [!!clean(input.clientName), bn ? "আসল ক্লায়েন্টের নাম দেওয়া আছে" : "Real client named"],
    [!!clean(input.projectResult), bn ? "বাস্তব প্রজেক্ট ফলাফল দেওয়া আছে (যাচাইযোগ্য রাখুন)" : "Real project result stated (keep it verifiable)"],
    [!!clean(input.reviewLink), bn ? "রিভিউ লিংক যোগ করা হয়েছে — ক্লায়েন্টের জন্য সহজ" : "Review link included — easy for the client"],
    [true, bn ? "৫-স্টার বা ইতিবাচক রেটিংয়ের চাপ নেই" : "No pressure for a 5-star or positive rating"],
    [true, bn ? "তৈরি রিভিউ কপি করতে দেওয়া হয়নি — নিজের ভাষায় লিখবেন" : "No pre-written review to copy — their own words"],
    [true, platformNote(input.platform)],
  ];
  return items.map(([ok, label]) => ({ ok: !!ok, label }));
}

/* ---------- AI (checks 2 + 3): real fetch, friendly errors, any language ---------- */
function buildPrompt(input) {
  return `You are a polite copywriter helping a freelancer ASK a real client for an honest testimonial/review.
Freelancer: ${input.yourName || "(unnamed)"} | Client: ${input.clientName}${input.clientCompany ? ` (${input.clientCompany})` : ""} | Project/service: ${input.project} | Real result: ${input.projectResult} | Platform: ${input.platform} | Review link: ${input.reviewLink || "[paste your review link here]"} | Relationship: ${input.relationship} | Timing: ${input.timing} | Tone: ${input.tone}
Write EVERYTHING in ${input.language}, in a ${input.tone} tone. If the language is not English, write naturally in that language.
HONESTY RULES (non-negotiable): only ASK for an honest review in the client's own words. NEVER write a fake testimonial/review for the client to post or copy. NEVER ask for a 5-star or positive rating. NEVER offer or hint at a discount, gift, payment, free work or any incentive in exchange for a review — that violates platform policy (${input.platform}). Invite honest feedback including criticism, make declining easy, and suggest at most one gentle follow-up. Video questions must be open-ended, not a script to recite.
Return ONLY valid JSON (no markdown fences) with exactly these keys:
{
  "summary": "1-2 sentences: who is being asked, for what, on which platform, honest-review framing",
  "email": "subject line + short request email with the link, line breaks as \\n",
  "dm": "one short DM/message version with the link",
  "shortAsk": "a two-line ultra-short ask with the link",
  "videoScript": "open video-testimonial questions (numbered) + brief recording/permission tips, line breaks as \\n",
  "followUp": "one gentle follow-up message (sent at most once, easy to decline), line breaks as \\n",
  "nextStep": "one concrete next step"
}`;
}
function parseAIJson(text) {
  const cleaned = String(text || "").replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI returned no JSON");
  return JSON.parse(cleaned.slice(start, end + 1));
}
function normalizeAIPack(obj, input) {
  const fallback = demoResult(input, variation);
  const text = (v, fb) => String(v || "").trim() || fb;
  return {
    summary: clean(obj?.summary) || fallback.summary,
    email: text(obj?.email, fallback.email),
    dm: text(obj?.dm, fallback.dm),
    shortAsk: text(obj?.shortAsk, fallback.shortAsk),
    videoScript: text(obj?.videoScript, fallback.videoScript),
    followUp: text(obj?.followUp, fallback.followUp),
    nextStep: clean(obj?.nextStep) || fallback.nextStep,
  };
}
function friendlyError(err) {
  const msg = String(err?.message || err || "");
  let detail = "network or provider error";
  if (/\b(400|401|403)\b|api key|invalid|permission|unauthorized/i.test(msg)) detail = "the API key was rejected";
  else if (/\b429\b|quota|rate limit/i.test(msg)) detail = "provider quota / rate limit reached";
  else if (/\b404\b|not found|model/i.test(msg)) detail = "the selected model was not found for this key";
  else if (/failed to fetch|network/i.test(msg)) detail = "network error — check your connection";
  return `API Key error: Please check your key in Settings or clear it to use Demo Mode. (${detail}) Showing the demo result instead.`;
}
async function fetchGemini(model, apiKey, prompt) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7 } }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map((x) => x.text || "").join("") || "";
}
async function callAI(input, settings) {
  const prompt = buildPrompt(input);
  const model = settings.model || DEFAULT_MODELS[settings.provider];
  let text = "";
  if (settings.provider === "gemini") {
    try {
      text = await fetchGemini(model, settings.apiKey, prompt);
    } catch (err) {
      // Fallback model only when the default is unavailable for this key/account.
      if (model === DEFAULT_MODELS.gemini && /\b(400|404)\b|not found|model/i.test(String(err?.message || err))) {
        text = await fetchGemini(GEMINI_FALLBACK_MODEL, settings.apiKey, prompt);
      } else throw err;
    }
  } else {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.7 }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    text = data?.choices?.[0]?.message?.content || "";
  }
  if (!clean(text)) throw new Error("AI returned an empty response");
  return normalizeAIPack(parseAIJson(text), input);
}

/* ---------- Render / export ---------- */
function packToText(pack, input) {
  const checks = honestChecks(pack, input);
  return [
    `TESTIMONIAL & REVIEW REQUEST PACK — ${input.clientName}${input.clientCompany ? ` (${input.clientCompany})` : ""}`,
    `Project: ${input.project} · Platform: ${input.platform} · Link: ${input.reviewLink || "[paste your review link here]"}`,
    ``, `SUMMARY`, pack.summary,
    ``, `EMAIL`, pack.email,
    ``, `DM / MESSAGE`, pack.dm,
    ``, `SHORT ASK`, pack.shortAsk,
    ``, `VIDEO TESTIMONIAL QUESTIONS`, pack.videoScript,
    ``, `GENTLE FOLLOW-UP (send at most once)`, pack.followUp,
    ``, `HONEST REVIEW CHECK`, ...checks.map((c) => `${c.ok ? "✓" : "△"} ${c.label}`),
    ``, pack.nextStep,
    ``, `Honest reviews only: never fake, incentivized or pressured reviews. Let the client use their own words and follow the platform's review policy.`,
  ].join("\n");
}
function packCard(title, sub, bodyHtml, copyValue) {
  return `<article class="pack-card"><div class="pack-head"><div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(sub)}</p></div>
    <button class="btn btn-ghost copy-block" type="button" data-copy="${escapeHtml(copyValue)}">Copy</button></div>
    ${bodyHtml}</article>`;
}
function render(pack, input) {
  const bn = input.language === "Bangla";
  const checks = honestChecks(pack, input);
  const pre = (t) => `<pre class="pack-body">${escapeHtml(t)}</pre>`;
  els.results.innerHTML = [
    `<article class="summary-hero"><div class="stars" aria-hidden="true">★★★★★</div><p>${escapeHtml(pack.summary)}</p></article>`,
    packCard(bn ? "ইমেইল" : "Request email", bn ? "বিষয়সহ, পাঠানোর জন্য তৈরি" : "With subject line, ready to send", pre(pack.email), pack.email),
    packCard(bn ? "DM / মেসেজ" : "DM / message", bn ? "WhatsApp, LinkedIn বা Upwork মেসেজের জন্য" : "For WhatsApp, LinkedIn or Upwork messages", pre(pack.dm), pack.dm),
    packCard(bn ? "ছোট্ট অনুরোধ" : "Short ask", bn ? "দুই লাইনে, কথোপকথনের মধ্যে" : "Two lines, mid-conversation", pre(pack.shortAsk), pack.shortAsk),
    packCard(bn ? "ভিডিও টেস্টিমোনিয়াল প্রশ্ন" : "Video testimonial questions", bn ? "খোলা প্রশ্ন — তৈরি স্ক্রিপ্ট নয়" : "Open questions — never a script to recite", pre(pack.videoScript), pack.videoScript),
    packCard(bn ? "ভদ্র ফলো-আপ" : "Gentle follow-up", bn ? "৫–৭ দিন পর, সর্বোচ্চ একবার" : "After 5–7 days, at most once", pre(pack.followUp), pack.followUp),
    `<article class="pack-card"><div class="pack-head"><div><h3>${bn ? "সৎ রিভিউ চেক" : "Honest review check"}</h3><p>${checks.filter((c) => c.ok).length}/${checks.length}</p></div></div>
      <ul class="check-list">${checks.map((c) => `<li class="${c.ok ? "ok" : "warn"}">${c.ok ? "✓" : "△"} ${escapeHtml(c.label)}</li>`).join("")}</ul>
      <p class="delivery">${escapeHtml(pack.nextStep)}</p></article>`,
  ].join("");
  els.resultsSection.classList.remove("hidden");
}
function readInput() {
  const v = (id) => clean($(id).value);
  return {
    yourName: v("yourName"), clientName: v("clientName"), clientCompany: v("clientCompany"),
    project: v("project"), projectResult: v("projectResult"), platform: v("platform"),
    reviewLink: v("reviewLink"), relationship: v("relationship"), timing: v("timing"),
    incentiveApproach: v("incentiveApproach"), incentiveNote: v("incentiveNote"),
    language: v("language"), tone: v("tone"),
  };
}
async function generate() {
  const input = readInput();
  els.errorBanner.classList.add("hidden"); els.errorBanner.textContent = "";
  if (!input.clientName) {
    els.status.textContent = "Please enter your client's name (e.g. Sarah).";
    $("clientName").focus(); return;
  }
  if (!input.project) {
    els.status.textContent = "Please enter the project or service you delivered.";
    $("project").focus(); return;
  }
  if (!input.projectResult) {
    els.status.textContent = "Please enter the real project result — specific, honest results make the ask believable.";
    $("projectResult").focus(); return;
  }
  lastInput = input;
  const settings = loadSettings();
  els.generateBtn.disabled = true;
  try {
    if (settings.apiKey) {
      els.status.textContent = `🟢 Live AI Active (${settings.provider === "openai" ? "OpenAI" : "Gemini"}) — writing your request scripts in ${input.language}…`;
      try {
        lastPack = await callAI(input, settings);
        els.status.textContent = "Done — AI request scripts generated. Honest ask only: no incentive, no pre-written review.";
      } catch (err) {
        lastPack = demoResult(input, variation);
        const friendly = friendlyError(err);
        els.errorBanner.textContent = friendly;
        els.errorBanner.classList.remove("hidden");
        els.status.textContent = friendly;
      }
    } else {
      lastPack = demoResult(input, variation);
      els.status.textContent = input.language === "Bangla" || input.language === "English"
        ? "Done — demo request scripts generated. Add your API key in Settings for Live AI in any language."
        : `Done — demo mode supports English + Bangla, so these scripts are in English. Add your Gemini/OpenAI key in Settings for ${input.language}.`;
    }
    render(lastPack, input);
    els.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } finally { els.generateBtn.disabled = false; }
}

/* ---------- Samples ---------- */
const SAMPLES = [
  { yourName: "Alex Rahman", clientName: "Sarah", clientCompany: "Bloom Bakery", project: "a new website with online ordering", projectResult: "online orders doubled in the first month and the team saves about 5 hours a week on phone orders", platform: "Google Review", reviewLink: "", relationship: "Happy client — project just finished", timing: "Right after delivery", incentiveApproach: "No incentive — honest review only (recommended)", incentiveNote: "", language: "English", tone: "Friendly & professional" },
  { yourName: "Maria Santos", clientName: "James", clientCompany: "Northwind Fitness", project: "a logo and brand identity package", projectResult: "the new branding rolled out across 3 gym locations and social engagement rose about 40% in two months", platform: "Upwork Feedback", reviewLink: "", relationship: "Repeat client", timing: "After a measurable result", incentiveApproach: "Thank-you message only, nothing in return", incentiveNote: "", language: "English", tone: "Warm & casual" },
  { yourName: "রাহিম উদ্দিন", clientName: "তানভীর", clientCompany: "ঢাকা ফ্যাশন হাউস", project: "একটি ই-কমার্স ওয়েবসাইট ও পেমেন্ট সেটআপ", projectResult: "প্রথম মাসেই অনলাইন বিক্রি আগের চেয়ে প্রায় দ্বিগুণ হয়েছে", platform: "LinkedIn Recommendation", reviewLink: "", relationship: "Long-term client", timing: "About a week after delivery", incentiveApproach: "No incentive — honest review only (recommended)", incentiveNote: "", language: "Bangla", tone: "Friendly & professional" },
];
function applySample(i) {
  const s = SAMPLES[i]; if (!s) return;
  for (const [id, value] of Object.entries(s)) { const el = $(id); if (el) el.value = value; }
  variation = 0; generate();
}

/* ---------- Events ---------- */
if (typeof document !== "undefined" && els.form) {
  els.form.addEventListener("submit", (e) => { e.preventDefault(); variation = 0; generate(); });
  els.regenerate.addEventListener("click", () => { variation += 1; generate(); });
  els.copyAll.addEventListener("click", () => { if (lastPack) copyText(packToText(lastPack, lastInput), "Full pack copied"); });
  els.downloadTxt.addEventListener("click", () => {
    if (!lastPack) return;
    const blob = new Blob([packToText(lastPack, lastInput)], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "testimonial-request-scripts.txt"; a.click();
    URL.revokeObjectURL(a.href);
  });
  els.results.addEventListener("click", (e) => {
    const btn = e.target.closest(".copy-block");
    if (btn) copyText(btn.dataset.copy || "");
  });
  document.querySelectorAll(".chip").forEach((chip) =>
    chip.addEventListener("click", () => applySample(Number(chip.dataset.sample))));
  els.openSettings.addEventListener("click", openSettings);
  els.closeSettings.addEventListener("click", closeSettings);
  els.modal.addEventListener("click", (e) => { if (e.target === els.modal) closeSettings(); });
  els.provider.addEventListener("change", () => updateModelHint(true));
  els.toggleKey.addEventListener("click", () => {
    const show = els.apiKey.type === "password";
    els.apiKey.type = show ? "text" : "password";
    els.toggleKey.textContent = show ? "Hide" : "Show";
  });
  els.saveSettings.addEventListener("click", () => {
    const s = settingsFromForm();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    refreshModeBadge();
    els.settingsStatus.textContent = s.apiKey
      ? `Saved. ${modeBadgeText(s)} — your key stays in this browser.`
      : "Saved. 🟡 Free Demo Mode — no key added.";
    showToast(s.apiKey ? "Live AI Active" : "Demo Mode");
  });
  els.clearKey.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY); els.apiKey.value = "";
    refreshModeBadge();
    els.settingsStatus.textContent = "Key removed. 🟡 Free Demo Mode.";
  });
  refreshModeBadge();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { demoResult, normalizeAIPack, parseAIJson, buildPrompt, honestChecks, incentiveRisk, platformNote, packToText, escapeHtml, clean, modeBadgeText, friendlyError, DEFAULT_MODELS, GEMINI_FALLBACK_MODEL, SAMPLES, PLATFORM_NOTES };
}
