import { Router } from "express";
import { query } from "../db.js";
import { limited } from "../lib/limit.js";
import { detectSpam } from "../lib/spam.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INTERESTS = new Set([
  "Full SENTINEL kit",
  "Drive-by-Wire",
  "Vehicle Health Monitoring",
  "360° Situational Awareness",
  "NSVT Remote Weapon Control",
  "ISR Drone",
  "Other",
]);

function clip(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

router.post("/", async (req, res) => {
  // Honeypot — pretend success for bots.
  if (clip(req.body?.website, 200) || clip(req.body?.hp_field, 200)) {
    res.json({ ok: true });
    return;
  }

  const key = String(req.ip || req.socket?.remoteAddress || "unknown");
  if (limited(`contact:${key}`, 5, 10 * 60 * 1000)) {
    res.status(429).json({ error: "Please wait a few minutes before sending another message." });
    return;
  }

  const name = clip(req.body?.name, 120);
  const email = clip(req.body?.email, 254);
  const phone = clip(req.body?.phone, 40);
  const organisation = clip(req.body?.org ?? req.body?.organisation, 160);
  const interest = INTERESTS.has(String(req.body?.interest ?? ""))
    ? String(req.body.interest)
    : "Full SENTINEL kit";
  const message = clip(req.body?.message, 4000);

  if (!name || !emailPattern.test(email) || message.length < 10) {
    res.status(400).json({ error: "Enter your name, a valid email, and a message (at least 10 characters)." });
    return;
  }
  if (phone && phone.replace(/[^\d]/g, "").length < 7) {
    res.status(400).json({ error: "Enter a valid phone number or leave it blank." });
    return;
  }

  const verdict = detectSpam({ name, email, phone, organisation, message });

  try {
    await query(
      `INSERT INTO contact_messages
         (name, email, phone, organisation, interest, message, is_spam, spam_score, spam_reasons, spam_checked)
       VALUES
         (:name, :email, :phone, :organisation, :interest, :message, :spam, :score, :reasons, 1)`,
      {
        name,
        email,
        phone,
        organisation,
        interest,
        message,
        spam: verdict.spam ? 1 : 0,
        score: verdict.score,
        reasons: verdict.reasons.join(" · ").slice(0, 500),
      },
    );
    res.json({ ok: true });
  } catch (err) {
    console.error("[contact]", err);
    res.status(500).json({ error: "Could not save your message. Email info@bharatidefence.com instead." });
  }
});

router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "bharati-advance-contact" });
});

export default router;
