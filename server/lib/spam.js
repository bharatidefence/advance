const PHRASES = [
  "viagra",
  "cialis",
  "casino",
  "lottery",
  "crypto",
  "bitcoin",
  "forex",
  "seo service",
  "backlink",
  "guest post",
  "click here",
  "buy now",
  "work from home",
  "make money",
  "loan offer",
  "weight loss",
  "telegram @",
  "whatsapp me",
  "investment opportunity",
  "double your",
  "nigerian",
  "prize winner",
  "free followers",
];

const DISPOSABLE = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "10minutemail.com",
  "yopmail.com",
  "trashmail.com",
]);

export function detectSpam({ name = "", email = "", phone = "", organisation = "", message = "" }) {
  const reasons = [];
  let score = 0;
  const text = `${name} ${organisation} ${message}`.toLowerCase();
  const links = (String(message).match(/https?:\/\/|www\./gi) || []).length;

  if (links >= 3) {
    score += 3;
    reasons.push("too many links");
  } else if (links >= 1) {
    score += 1;
  }

  for (const phrase of PHRASES) {
    if (text.includes(phrase)) {
      score += 2;
      reasons.push(`spam phrase: ${phrase}`);
    }
  }

  const domain = String(email).split("@")[1]?.toLowerCase() || "";
  if (DISPOSABLE.has(domain)) {
    score += 3;
    reasons.push("disposable email");
  }

  if (/[а-яё]/i.test(text) && !/[a-z]/i.test(text)) {
    score += 1;
  }

  if (phone && phone.replace(/[^\d]/g, "").length > 0 && phone.replace(/[^\d]/g, "").length < 7) {
    score += 1;
    reasons.push("odd phone");
  }

  return { spam: score >= 4, score, reasons };
}
