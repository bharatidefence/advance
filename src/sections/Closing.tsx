import { useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { GlassSelect } from "../components/GlassSelect";
import { Reveal } from "../components/Reveal";
import { company, contact } from "../data/content";
import { modules } from "../data/modules";
import styles from "./Closing.module.css";

// Local/dev: VITE_CONTACT_ENDPOINT=/api/contact (proxied to Express on :8787).
// Without it the form opens the visitor's email app with the message pre-filled.
const endpoint = (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined)?.trim() || undefined;

type Status = "idle" | "sending" | "sent" | "error";

const interests = [
  "Full SENTINEL kit",
  ...modules.map((m) => m.name),
  "Other",
] as const;

const INTEREST_SET = new Set<string>(interests);

const LIMITS = {
  name: 120,
  org: 160,
  email: 254,
  phone: 40,
  message: 4000,
} as const;

function clean(value: FormDataEntryValue | null, max: number): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= LIMITS.email;
}

function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = new FormData(form);

    // Honeypot: ignore bot submissions quietly.
    if (clean(raw.get("website"), 200)) return;

    const payload = {
      name: clean(raw.get("name"), LIMITS.name),
      org: clean(raw.get("org"), LIMITS.org),
      email: clean(raw.get("email"), LIMITS.email),
      phone: clean(raw.get("phone"), LIMITS.phone),
      interest: INTEREST_SET.has(String(raw.get("interest") ?? ""))
        ? String(raw.get("interest"))
        : interests[0],
      message: clean(raw.get("message"), LIMITS.message),
    };

    if (!payload.name || !payload.message || !isValidEmail(payload.email)) {
      setStatus("error");
      return;
    }

    if (!endpoint) {
      const subject = `SENTINEL enquiry — ${payload.name}${payload.org ? `, ${payload.org}` : ""}`;
      const body = [
        `Name: ${payload.name}`,
        `Organisation: ${payload.org || "-"}`,
        `Email: ${payload.email}`,
        `Phone: ${payload.phone || "-"}`,
        `Interested in: ${payload.interest}`,
        "",
        payload.message,
      ].join("\n");
      window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(
        subject,
      )}&body=${encodeURIComponent(body)}`;
      setStatus("sent");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        credentials: "omit",
        mode: "cors",
        referrerPolicy: "strict-origin-when-cross-origin",
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} aria-label="Contact form" noValidate={false}>
      <div className={styles.row}>
        <label className={styles.field}>
          <span>Name</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            autoCapitalize="words"
          />
        </label>
        <label className={styles.field}>
          <span>Organisation</span>
          <input name="org" type="text" autoComplete="organization" maxLength={LIMITS.org} />
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          <span>Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            inputMode="email"
          />
        </label>
        <label className={styles.field}>
          <span>Phone (optional)</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={LIMITS.phone}
            inputMode="tel"
          />
        </label>
      </div>

      <GlassSelect label="Interested in" name="interest" options={[...interests]} />

      <label className={styles.field}>
        <span>Message</span>
        <textarea name="message" rows={4} required maxLength={LIMITS.message} />
      </label>

      {/* Honeypot: hidden from people, filled by bots */}
      <input
        className={styles.trap}
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div className={styles.submitRow}>
        <button className={styles.submit} type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Send message"}
          <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        <p className={styles.status} role="status" aria-live="polite">
          {status === "sent" &&
            (endpoint
              ? "Thanks — we'll be in touch shortly."
              : "Your email app should open with the message ready to send.")}
          {status === "error" &&
            `Something went wrong. Please email ${company.email} instead.`}
        </p>
      </div>
    </form>
  );
}

export function Closing({ wide = false }: { wide?: boolean }) {
  return (
    <section id="contact" className={styles.section} aria-label="Contact" data-tone="dark">
      <div className={styles.backdrop} aria-hidden="true">
        <img src="/images/closing-horizon.jpg" alt="" loading="lazy" decoding="async" />
        <div className={styles.wash} />
      </div>
      <div className={`${wide ? "container-wide" : "container"} ${styles.grid}`}>
        <div className={styles.intro}>
          <Reveal>
            <p className="eyebrow">{contact.eyebrow}</p>
            <h2 className={styles.headline}>{contact.headline}</h2>
            <p className={styles.body}>{contact.body}</p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className={styles.ctaRow}>
              <a className={styles.cta} href={`mailto:${company.email}`}>
                {contact.emailLabel}
              </a>
              <a className={styles.ctaGhost} href={`tel:${company.phone.replace(/\s/g, "")}`}>
                {contact.callLabel}
              </a>
            </div>
            <dl className={styles.details}>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${company.email}`}>{company.email}</a>
                </dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={`tel:${company.phone.replace(/\s/g, "")}`}>{company.phone}</a>
                </dd>
              </div>
              <div>
                <dt>Company</dt>
                <dd>
                  <a
                    href={company.parentWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {company.parent}
                  </a>
                </dd>
              </div>
            </dl>
          </Reveal>
        </div>

        <Reveal delay={0.1} className={styles.formWrap}>
          <ContactForm />
        </Reveal>
      </div>
    </section>
  );
}
