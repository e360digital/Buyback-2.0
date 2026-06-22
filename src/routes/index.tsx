import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  CreditCard,
  Mail,
  Phone,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import logoAsset from "@/assets/cellularport-logo.png.asset.json";
import giftCardAsset from "@/assets/giftcard-hero.jpg.asset.json";

import { Field, inputClass, selectClass } from "@/components/buyback/Field";
import { PhotoUpload } from "@/components/buyback/PhotoUpload";
import {
  FILE_FIELDS,
  FormState,
  initialFormState,
} from "@/lib/buyback-types";
import { cn } from "@/lib/utils";
import { useScrollReveal } from "@/hooks/use-reveal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CellularPort Buyback — Sell Your Phone for Cash" },
      {
        name: "description",
        content:
          "Get a fast, fair buyback offer from CellularPort's Houston team. Quote your phone in minutes, choose a virtual gift card or physical check, and ship it in safely.",
      },
      { property: "og:title", content: "CellularPort Buyback" },
      {
        property: "og:description",
        content:
          "Sell your phone with the Houston team you trust. Instant quote, secure photo upload, gift card or check payout.",
      },
    ],
  }),
  component: BuybackForm,
});

type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

const STEPS: { key: Step; label: string; short: string }[] = [
  { key: 1, label: "Contact", short: "You" },
  { key: 2, label: "Device", short: "Device" },
  { key: 3, label: "Quote", short: "Quote" },
  { key: 4, label: "Certify", short: "Certify" },
  { key: 5, label: "ID & Photos", short: "Photos" },
  { key: 6, label: "Review", short: "Review" },
];

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY",
];

function BuybackForm() {
  const [step, setStep] = useState<Step>(0);
  useScrollReveal(step);
  const [form, setForm] = useState<FormState>(initialFormState);
  const [quote, setQuote] = useState<{
    amount?: number;
    currency?: string;
    note?: string;
    requires_review?: boolean;
  } | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    reference?: string;
    order_number?: string;
    message?: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("preview") === "confirmation") {
      setForm((p) => ({
        ...p,
        first_name: p.first_name || "Alex",
        last_name: p.last_name || "Doe",
        payout_method: p.payout_method || "virtual_gift_card",
      }));
      setQuote((q) => q ?? { amount: 290, currency: "USD" });
      setConfirmation((c) => c ?? { order_number: "BBC-20260619-D0A16D27" });
      setStep(7);
    }
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((p) => ({ ...p, [key]: value }));

  const go = (n: Step) => {
    setStep(n);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------- Validation ----------
  const stepValid = useMemo(() => {
    switch (step) {
      case 1:
        return !!(
          form.first_name &&
          form.last_name &&
          form.phone &&
          form.email &&
          form.street_address &&
          form.city &&
          form.state &&
          form.zip_code &&
          form.payout_method
        );
      case 2:
        return !!(
          form.device_type &&
          form.brand &&
          form.model &&
          form.storage_size &&
          form.carrier_status &&
          form.condition &&
          form.powers_on &&
          form.screen_cracked &&
          form.body_damage &&
          form.repaired_before
        );
      case 4:
        return (
          form.cert_not_stolen &&
          form.cert_lawful_owner &&
          form.cert_locks_removed &&
          form.cert_data_wiped &&
          form.cert_estimate_subject_to_inspection &&
          form.cert_rejection_or_revision
        );
      case 5:
        return !!(
          form.id_type &&
          form.id_issuer &&
          form.id_name &&
          form.id_front &&
          form.front_device_photo &&
          form.back_device_photo &&
          (form.imei_photo_unavailable || form.imei_photo)
        );
      default:
        return true;
    }
  }, [step, form]);

  // ---------- API calls ----------
  const fetchQuote = async () => {
    setQuoteLoading(true);
    setQuote(null);
    try {
      const res = await fetch("/form/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_type: form.device_type,
          brand: form.brand,
          model: form.model,
          storage_size: form.storage_size,
          carrier_status: form.carrier_status,
          condition: form.condition,
          powers_on: form.powers_on,
          screen_cracked: form.screen_cracked,
          body_damage: form.body_damage,
          repaired_before: form.repaired_before,
        }),
      });
      if (res.ok) {
        setQuote(await res.json());
      } else {
        setQuote({ requires_review: true, note: "Manual review required." });
      }
    } catch {
      setQuote({ requires_review: true, note: "Quote service unavailable — your device will be manually reviewed." });
    } finally {
      setQuoteLoading(false);
    }
  };

  const submitForm = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (FILE_FIELDS.includes(k as keyof FormState)) {
          if (v instanceof File) fd.append(k, v);
        } else if (typeof v === "boolean") {
          fd.append(k, v ? "true" : "false");
        } else if (v != null && v !== "") {
          fd.append(k, String(v));
        }
      });
      const res = await fetch("/form/submit", { method: "POST", body: fd });
      if (!res.ok) throw new Error(`Submission failed (${res.status})`);
      const data = await res.json().catch(() => ({}));
      setConfirmation({
        reference: data.reference || data.reference_number,
        order_number: data.order_number || data.id,
        message: data.message,
      });
      go(7);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- Layout ----------
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      {step === 0 && (
        <Landing
          onStart={(prefill) => {
            if (prefill) setForm((p) => ({ ...p, ...prefill }));
            go(1);
          }}
          onEstimate={async (prefill) => {
            setForm((p) => ({ ...p, ...prefill }));
            // Kick off quote with the prefilled values directly
            try {
              setQuoteLoading(true);
              const res = await fetch("/form/api/quote", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  device_type: prefill.device_type,
                  brand: prefill.brand,
                  model: prefill.model,
                  condition: prefill.condition,
                }),
              });
              if (res.ok) setQuote(await res.json());
              else setQuote({ requires_review: true, note: "Manual review required." });
            } catch {
              setQuote({ requires_review: true, note: "Quote service unavailable — your device will be manually reviewed." });
            } finally {
              setQuoteLoading(false);
            }
            go(3);
          }}
        />
      )}


      {step >= 1 && step <= 6 && (
        <main className="mx-auto w-full max-w-7xl px-4 pb-32 pt-6 sm:pt-10 lg:pb-16">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-10">
            {/* Form column */}
            <div className="min-w-0">
              <StepIndicator current={step} />

              <div className="mt-6 surface-card p-5 sm:p-8">
                {step === 1 && <StepContact form={form} set={set} />}
                {step === 2 && <StepDevice form={form} set={set} />}
                {step === 3 && (
                  <StepQuote
                    form={form}
                    quote={quote}
                    loading={quoteLoading}
                    onFetch={fetchQuote}
                  />
                )}
                {step === 4 && <StepCertify form={form} set={set} />}
                {step === 5 && <StepPhotos form={form} set={set} />}
                {step === 6 && (
                  <StepReview
                    form={form}
                    quote={quote}
                    onEdit={(s) => go(s)}
                    onSubmit={submitForm}
                    submitting={submitting}
                    error={submitError}
                  />
                )}

                {step !== 6 && (
                  <NavButtons
                    step={step}
                    onBack={() => go((step - 1) as Step)}
                    onNext={async () => {
                      if (step === 2) {
                        await fetchQuote();
                      }
                      go((step + 1) as Step);
                    }}
                    canNext={stepValid}
                  />
                )}
              </div>

              <TrustFootnote />
            </div>

            {/* Summary sidebar — laptop / desktop */}
            <aside className="hidden lg:block">
              <div className="lg:sticky lg:top-20">
                <SummaryPanel form={form} quote={quote} step={step} />
              </div>
            </aside>
          </div>

          {/* Sticky mobile nav for steps 1–5 (step 6 has its own submit row) */}
          {step !== 6 && (
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
              <div className="mx-auto grid max-w-3xl grid-cols-[auto_1fr] items-center gap-3">
                <button
                  type="button"
                  onClick={() => go((step - 1) as Step)}
                  disabled={step <= 1}
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-ink disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (step === 2) await fetchQuote();
                    go((step + 1) as Step);
                  }}
                  disabled={!stepValid}
                  className="btn-red inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </main>
      )}



      {step === 7 && confirmation && (
        <Confirmation
          data={confirmation}
          form={form}
          quote={quote}
          onStartOver={() => {
            setForm(initialFormState);
            setQuote(null);
            setConfirmation(null);
            go(0);
          }}
        />
      )}

      <SiteFooter />
    </div>
  );
}

// =========================================================================
// Header / Footer
// =========================================================================
function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur supports-[backdrop-filter]:bg-card/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <a href="/" className="flex min-w-0 items-center gap-2.5">
          <img
            src={logoAsset.url}
            alt="CellularPort"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-display text-base font-bold tracking-tight text-ink">
              CellularPort
            </div>
            <div className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
              Buyback
            </div>
          </div>
        </a>
        <a
          href="tel:8324759896"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-ink hover:border-primary hover:text-primary"
        >
          <Phone className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">(832) 475-9896</span>
          <span className="sm:hidden">Call</span>
        </a>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>© {new Date().getFullYear()} CellularPort Buyback · Houston, TX</div>
        <div>Do not mail stolen, locked, financed, or blacklisted devices.</div>
      </div>
    </footer>
  );
}

// =========================================================================
// Landing
// =========================================================================
type LandingPrefill = Partial<Pick<FormState, "device_type" | "brand" | "model" | "condition" | "zip_code">>;

function Landing({
  onStart,
  onEstimate,
}: {
  onStart: (prefill?: LandingPrefill) => void;
  onEstimate: (prefill: LandingPrefill) => void | Promise<void>;
}) {
  return (
    <>
      <LandingHero onStart={onStart} />
      <FeatureStrip />
      <WhatWeBuyCategories />
      <HowItWorks />
      <WhyChooseUs />
      <QuoteStarter onStart={onStart} onEstimate={onEstimate} />
      <ContactSection />
      <FAQSection />
      <FinalCta onStart={onStart} />
    </>
  );
}

// ----- Hero (centered, navy gradient) ----------------------------------------
function LandingHero({ onStart }: { onStart: (prefill?: LandingPrefill) => void }) {
  return (
    <section className="hero-bg relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(237,28,36,0.25),transparent_60%)]" />
      <div className="relative mx-auto max-w-5xl px-4 pb-20 pt-16 text-center text-primary-foreground sm:pb-24 sm:pt-20">
        <span className="chip border border-primary/40 bg-primary/10 text-white" data-reveal>
          Any Condition · Instant Gift Card
        </span>
        <h1
          className="mx-auto mt-6 max-w-4xl font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight sm:text-[3.25rem] lg:text-[3.75rem]"
          data-reveal
          style={{ ["--reveal-delay" as string]: "120ms" }}
        >
          We Buy <span className="text-primary">Any Condition</span> Phone or Device.
        </h1>
        <p
          className="mx-auto mt-5 max-w-2xl text-base text-white/80 sm:text-lg"
          data-reveal
          style={{ ["--reveal-delay" as string]: "240ms" }}
        >
          Cracked, water-damaged, won't power on, broken screen — we buy any physical condition device.
          Our <span className="font-semibold text-white">proprietary grading software</span> evaluates
          your device and locks in your quote. Once it's checked in, get paid your way —
          a <span className="font-semibold text-white">check in the mail</span> or an
          <span className="font-semibold text-white"> instant Visa gift card</span>.
        </p>
        <div
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          data-reveal
          style={{ ["--reveal-delay" as string]: "360ms" }}
        >
          <button
            onClick={() => onStart()}
            className="btn-red inline-flex h-12 items-center justify-center gap-2 rounded-full px-8 text-sm font-bold uppercase tracking-wider"
          >
            Get a Quote Today <ArrowRight className="h-4 w-4" />
          </button>
          <a
            href="#what-we-buy"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/30 px-8 text-sm font-bold uppercase tracking-wider text-white hover:bg-white/10"
          >
            See What We Buy ↓
          </a>
        </div>
      </div>
    </section>
  );
}

// ----- Light trust strip -----------------------------------------------------
function FeatureStrip() {
  const items = [
    { icon: ShieldCheck, t: "Trusted Since Day One" },
    { icon: CreditCard, t: "Same-Day Payment" },
    { icon: Sparkles, t: "Thousands Served" },
    { icon: CheckCircle2, t: "Fair & Transparent Pricing" },
  ];
  return (
    <div className="border-b border-border bg-muted/40">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-4 px-4 py-5 sm:grid-cols-4 sm:py-6">
        {items.map((it) => (
          <div key={it.t} className="flex items-center justify-center gap-2.5 text-center">
            <it.icon className="h-5 w-5 shrink-0 text-primary" />
            <span className="text-sm font-semibold text-ink">{it.t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ----- What We Buy (icon tile grid) ------------------------------------------
function WhatWeBuyCategories() {
  const cats = [
    { e: "📱", t: "iPhone Used", d: "All models, all carriers" },
    { e: "📦", t: "New in Box", d: "Sealed & factory fresh" },
    { e: "🔧", t: "Parts / iC", d: "Screens, boards & components" },
    { e: "⌚", t: "Apple Watch", d: "Series 1 through Ultra" },
    { e: "🔒", t: "MDM Locked", d: "Corporate & school devices" },
    { e: "🤖", t: "Samsung", d: "Galaxy S, Note, Fold & more" },
    { e: "💻", t: "MacBooks", d: "Air, Pro — all generations" },
    { e: "🖥️", t: "iPad Used", d: "Mini, Air, Pro & standard" },
    { e: "🔵", t: "Google Pixel", d: "All Pixel generations" },
    { e: "📡", t: "MISC Devices", d: "Other phones & accessories" },
  ];
  return (
    <section id="what-we-buy" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4">
        <header className="text-center" data-reveal>
          <div className="chip mx-auto bg-primary/10 text-primary">What We Buy</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            We Accept All Major Brands &amp; Conditions
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground sm:text-lg">
            From pristine new-in-box to parts-only devices — we buy it all at competitive prices.
          </p>
        </header>
        <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {cats.map((c, i) => (
            <li
              key={c.t}
              data-reveal
              style={{ ["--reveal-delay" as string]: `${i * 60}ms` }}
              className="surface-card flex flex-col items-center p-5 text-center transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-elevated)]"
            >
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-muted text-2xl">
                <span aria-hidden>{c.e}</span>
              </div>
              <div className="mt-4 font-display text-base font-bold text-ink">{c.t}</div>
              <p className="mt-1 text-xs text-muted-foreground">{c.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ----- Quote starter (its own clean section) --------------------------------
function QuoteStarter({
  onStart,
  onEstimate,
}: {
  onStart: (prefill?: LandingPrefill) => void;
  onEstimate: (prefill: LandingPrefill) => void | Promise<void>;
}) {
  const [starter, setStarter] = useState<LandingPrefill>({
    device_type: "",
    brand: "",
    model: "",
    condition: "",
    zip_code: "",
  });
  const setS = <K extends keyof LandingPrefill>(k: K, v: LandingPrefill[K]) =>
    setStarter((p) => ({ ...p, [k]: v }));
  const canEstimate = !!(starter.device_type && starter.brand && starter.model && starter.condition);

  return (
    <section id="estimate" className="bg-muted/40 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4">
        <header className="text-center" data-reveal>
          <div className="chip mx-auto bg-primary/10 text-primary">Free estimate</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Get a fast quote in seconds
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Tell us about your device. We'll show a ballpark — final offer is confirmed after inspection.
          </p>
        </header>

        <div className="surface-card mt-8 overflow-hidden" data-reveal style={{ ["--reveal-delay" as string]: "150ms" }}>
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6">
            <Field label="Device type" required>
              <select className={selectClass} value={starter.device_type} onChange={(e) => setS("device_type", e.target.value)}>
                <option value="">Select</option>
                <option>Phone</option><option>Tablet</option><option>Smartwatch</option><option>Other device</option>
              </select>
            </Field>
            <Field label="Brand" required>
              <select className={selectClass} value={starter.brand} onChange={(e) => setS("brand", e.target.value)}>
                <option value="">Select</option>
                <option>Apple</option><option>Samsung</option><option>Google</option><option>Motorola</option><option>OnePlus</option><option>Other</option>
              </select>
            </Field>
            <Field label="Model" required className="sm:col-span-2">
              <input className={inputClass} value={starter.model} onChange={(e) => setS("model", e.target.value)} placeholder="iPhone 15 Pro Max" />
            </Field>
            <Field label="Condition" required>
              <select className={selectClass} value={starter.condition} onChange={(e) => setS("condition", e.target.value)}>
                <option value="">Select</option>
                {["New / sealed","Excellent","Good","Fair","Damaged","Not working"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="ZIP / postal code">
              <input className={inputClass} inputMode="numeric" value={starter.zip_code} onChange={(e) => setS("zip_code", e.target.value)} placeholder="77036" />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-2 border-t border-border bg-card px-5 py-4 sm:grid-cols-[1fr_auto] sm:px-6">
            <button
              type="button"
              disabled={!canEstimate}
              onClick={() => onEstimate(starter)}
              className="btn-red inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold uppercase tracking-wider disabled:opacity-50"
            >
              Check estimate <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onStart(starter)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-ink hover:border-ink"
            >
              Full request
            </button>
          </div>
          <div className="flex items-start gap-2 border-t border-border bg-muted/30 px-5 py-3 text-xs text-muted-foreground sm:px-6">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            <span>Estimates are not final. Final offer is confirmed after inspection.</span>
          </div>
        </div>
      </div>
    </section>
  );
}

// ----- Sections --------------------------------------------------------------
function SectionShell({
  eyebrow, title, description, children, tone = "light",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: "light" | "muted";
}) {
  return (
    <section className={cn("py-14 sm:py-20", tone === "muted" && "bg-muted/40")}>
      <div className="mx-auto max-w-7xl px-4">
        <header className="max-w-2xl" data-reveal>
          <div className="chip bg-primary/10 text-primary">{eyebrow}</div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
          {description && <p className="mt-3 text-base text-muted-foreground sm:text-lg">{description}</p>}
        </header>
        <div className="mt-8 sm:mt-10" data-reveal style={{ ["--reveal-delay" as string]: "120ms" }}>
          {children}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: 1,
      t: "Bring Your Device",
      d: "Drop by our Houston location at 7100 Harwin Dr., or give us a call first for a quick quote over the phone.",
    },
    {
      n: 2,
      t: "Get an Instant Quote",
      d: "Our team inspects your device on the spot and offers you a fair, competitive price — no waiting, no games.",
    },
    {
      n: 3,
      t: "Walk Out with Cash",
      d: "Accept the offer and get paid immediately. Same-day payment, every time. Bulk sellers welcome.",
    },
  ];
  return (
    <SectionShell
      eyebrow="The Process"
      title="Sell Your Device in 3 Simple Steps"
      description="Walk in with your device. Walk out with cash. It really is that simple."
    >
      <ol className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {steps.map((s) => (
          <li
            key={s.n}
            className="surface-card relative flex flex-col gap-3 overflow-hidden p-7 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]"
          >
            <div className="absolute right-4 top-3 font-display text-7xl font-black leading-none text-primary/10">
              {s.n}
            </div>
            <div className="grid h-12 w-12 place-items-center rounded-full bg-primary text-lg font-black text-primary-foreground shadow-[0_8px_24px_-8px_rgba(237,28,36,0.5)]">
              {s.n}
            </div>
            <div className="mt-2 font-display text-xl font-bold text-ink">{s.t}</div>
            <p className="text-sm leading-relaxed text-muted-foreground">{s.d}</p>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}

function WhyChooseUs() {
  const items = [
    { e: "💰", t: "Best Prices in Houston", d: "We monitor market rates daily so you always get a competitive offer — we want your business back." },
    { e: "⚡", t: "Instant, Same-Day Payment", d: "No waiting for PayPal to clear or checks to arrive. Cash in hand before you leave our store." },
    { e: "📦", t: "Bulk Buying Welcome", d: "Sell one phone or a hundred. We work with individuals, businesses, repair shops, and carriers." },
    { e: "🤝", t: "No-Nonsense Process", d: "No hidden deductions, no bait-and-switch pricing. What we quote is what you get, guaranteed." },
    { e: "🛡️", t: "All Conditions Accepted", d: "Cracked, water-damaged, MDM locked, or parts-only? We'll make an offer on it." },
    { e: "📍", t: "Conveniently Located", d: "Easy walk-in access at 7100 Harwin Dr., Ste A — right in the heart of Houston's tech corridor." },
  ];
  return (
    <SectionShell
      eyebrow="Why Choose Us"
      title="Houston's Most Trusted Buyback Partner"
      description="We've built our reputation on honest prices, fast payments, and treating every seller right."
      tone="muted"
    >
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <li
            key={it.t}
            className="surface-card flex flex-col gap-3 p-6 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-elevated)]"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-muted text-2xl">
              <span aria-hidden>{it.e}</span>
            </div>
            <div className="font-display text-lg font-bold text-ink">{it.t}</div>
            <p className="text-sm leading-relaxed text-muted-foreground">{it.d}</p>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function ContactSection() {
  const cards = [
    {
      e: "📞",
      label: "Phone",
      value: "(832) 475-9896",
      href: "tel:8324759896",
    },
    {
      e: "✉️",
      label: "Email",
      value: "sales@buybackcellphones.com",
      href: "mailto:sales@buybackcellphones.com",
    },
    {
      e: "📍",
      label: "Location",
      value: "7100 Harwin Dr. Ste A\nHouston, TX 77036",
    },
    {
      e: "🕐",
      label: "Business Hours",
      value: "Mon – Fri: 9 AM – 6 PM\nSat: 10 AM – 4 PM",
    },
  ];
  return (
    <SectionShell
      eyebrow="Contact Us"
      title="We'd Love to Hear From You"
      description="Whether you have one phone or a hundred, we're ready to buy. Reach out any way you prefer."
    >
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <li
            key={c.label}
            className="surface-card flex flex-col gap-3 p-6 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-elevated)]"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-muted text-2xl">
              <span aria-hidden>{c.e}</span>
            </div>
            <div className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              {c.label}
            </div>
            {c.href ? (
              <a
                href={c.href}
                className="font-display text-base font-bold leading-snug text-ink hover:text-primary"
              >
                {c.value}
              </a>
            ) : (
              <div className="whitespace-pre-line font-display text-base font-bold leading-snug text-ink">
                {c.value}
              </div>
            )}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function FAQSection() {
  const groups: { group: string; faqs: { q: string; a: string }[] }[] = [
    {
      group: "Getting Started",
      faqs: [
        {
          q: "How do I sell my phone to BuyBack CellPhones?",
          a: "Simply walk into our Houston store at 7100 Harwin Dr., Ste A with your device. Our team will inspect it and give you an instant quote. If you accept, you get paid on the spot — same day, every time. You can also call us at (832) 475-9896 for a preliminary estimate before visiting.",
        },
        {
          q: "Do I need an appointment?",
          a: "No appointment necessary for walk-ins. Just stop by during business hours (Mon–Fri 9 AM–6 PM, Sat 10 AM–4 PM). For large bulk lots of 20+ devices, calling ahead helps us prepare and serve you faster.",
        },
        {
          q: "Can I get a quote over the phone or email first?",
          a: "Yes! Call us at (832) 475-9896 or email sales@buybackcellphones.com with your device model, storage size, carrier, and condition. We'll give you a ballpark estimate. Final pricing is confirmed after physical inspection at our store.",
        },
      ],
    },
    {
      group: "Devices & Conditions",
      faqs: [
        {
          q: "What devices do you buy?",
          a: "We buy a wide range of devices including: Used iPhones (all models), New-in-Box phones, Parts / iC components, Apple Watches, MDM Locked devices, Samsung Galaxy phones, MacBooks, Used iPads, Google Pixels, and miscellaneous mobile devices. When in doubt, just ask!",
        },
        {
          q: "Do you buy cracked or damaged phones?",
          a: "Yes, we do. Cracked screens, damaged back glass, water damage, non-functional devices — we'll make an offer based on parts value. The condition will affect the price, but we never turn away a device without at least taking a look.",
        },
        {
          q: "Do you accept MDM locked or activation locked devices?",
          a: "Yes, MDM (Mobile Device Management) locked devices are one of our specialty categories. We also evaluate iCloud Activation Lock situations on a case-by-case basis. Contact us with details and we'll let you know what we can offer.",
        },
        {
          q: "Do you buy carrier-locked phones?",
          a: "We primarily focus on unlocked devices, which receive the best prices. We do evaluate carrier-locked phones as well — contact us with the specific model and carrier and we'll let you know if we can make an offer.",
        },
      ],
    },
    {
      group: "Pricing & Payment",
      faqs: [
        {
          q: "How do you determine the price you offer?",
          a: "Our pricing is based on current market resale values, device model and generation, storage capacity, carrier/unlock status, cosmetic condition (cracks, scratches), and functionality. We track market prices daily to keep our offers competitive.",
        },
        {
          q: "How and when do I get paid?",
          a: "Payment is made the same day, on the spot, as soon as you accept our offer. We offer cash and can discuss other payment arrangements for bulk transactions. There are no delays, no waiting periods — you walk out paid.",
        },
        {
          q: "Are there any hidden fees or deductions?",
          a: "Absolutely not. The price we quote you is the price you receive. We believe in transparent, no-nonsense transactions. If the final inspection matches what you described, you get exactly what we quoted.",
        },
      ],
    },
    {
      group: "Bulk & Business Sales",
      faqs: [
        {
          q: "Do you buy in bulk?",
          a: "Yes! Bulk buying is one of our strengths. We work with repair shops, carriers, corporations, schools, and resellers. Whether you have 10 phones or 1,000, we can handle it. For large lots, please contact us in advance so we can prepare accordingly.",
        },
        {
          q: "Can businesses set up a recurring selling arrangement?",
          a: "Absolutely. We partner with businesses that regularly have trade-in or surplus inventory. Contact our sales team at sales@buybackcellphones.com to discuss a business account and preferred pricing structure.",
        },
      ],
    },
    {
      group: "Before You Sell",
      faqs: [
        {
          q: "Should I erase my phone before selling?",
          a: "Yes, we strongly recommend performing a factory reset and removing your iCloud/Google account before bringing in your device. Go to Settings → General → Transfer or Reset iPhone → Erase All Content. This protects your personal data and speeds up the transaction.",
        },
        {
          q: "Do I need the original box or accessories?",
          a: "Not required, but having the original box, charger, and accessories in good condition can positively affect your offer — especially for \"New in Box\" category devices where the box and accessories are part of the value.",
        },
      ],
    },
  ];
  return (
    <SectionShell
      eyebrow="FAQ"
      title="Frequently Asked Questions"
      description="Everything you need to know about selling your devices to us."
      tone="muted"
    >
      <div className="space-y-10">
        {groups.map((g) => (
          <div key={g.group}>
            <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              {g.group}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {g.faqs.map((f, i) => (
                <details
                  key={f.q}
                  className="surface-card group p-5 [&[open]>summary>span:last-child]:rotate-45"
                  {...(g.group === "Getting Started" && i === 0 ? { open: true } : {})}
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                    <span className="font-display text-base font-bold text-ink sm:text-lg">{f.q}</span>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary transition-transform">
                      <Plus className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

function FinalCta({ onStart: _onStart }: { onStart: (prefill?: LandingPrefill) => void }) {
  return (
    <section className="hero-bg relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(237,28,36,0.35),transparent_55%)]" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 text-primary-foreground sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div className="order-2 text-center lg:order-1 lg:text-left">
          <span
            className="chip border border-primary/40 bg-primary/10 text-white"
            data-reveal
          >
            Any condition. Any carrier.
          </span>
          <h2
            className="mt-5 font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl"
            data-reveal
            style={{ ["--reveal-delay" as string]: "120ms" }}
          >
            We buy <span className="text-primary">any condition</span> phone or device.
          </h2>
          <p
            className="mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg lg:mx-0"
            data-reveal
            style={{ ["--reveal-delay" as string]: "240ms" }}
          >
            Cracked, water-damaged, won't power on, or factory sealed — we'll
            make you an offer. Get paid by virtual gift card the same day, or by
            check in the mail.
          </p>
          <ul
            className="mx-auto mt-6 grid max-w-md grid-cols-1 gap-2 text-left text-sm text-white/85 sm:grid-cols-2 lg:mx-0"
            data-reveal
            style={{ ["--reveal-delay" as string]: "360ms" }}
          >
            {[
              "Cracked screens welcome",
              "Won't power on? Still buying",
              "iCloud / MDM unlocked",
              "Parts & boards accepted",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="order-1 lg:order-2"
          data-reveal
          style={{ ["--reveal-delay" as string]: "180ms" }}
        >
          <div className="relative mx-auto aspect-[4/3] w-full max-w-xl">
            <div className="absolute inset-0 -z-10 rounded-[2.5rem] bg-primary/30 blur-3xl" />
            <img
              src={giftCardAsset.url}
              alt="CellularPort virtual gift card"
              width={1280}
              height={960}
              loading="lazy"
              className="h-full w-full rounded-[2rem] object-cover shadow-[var(--shadow-elevated)] ring-1 ring-white/10"
            />
          </div>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <p
          className="mx-auto max-w-7xl px-4 py-5 text-center text-xs uppercase tracking-[0.2em] text-white/60 sm:text-sm"
          data-reveal
        >
          <span className="text-primary">★</span> We do not buy iCloud-locked, MDM-locked, or blacklisted devices.
        </p>
      </div>
    </section>
  );
}



// =========================================================================
// Step indicator
// =========================================================================
function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="surface-card overflow-hidden p-3">
      <ol className="grid grid-cols-6 gap-1">
        {STEPS.map((s) => {
          const active = current === s.key;
          const done = current > s.key;
          return (
            <li key={s.key} className="flex min-w-0 flex-col items-center gap-1.5">
              <div
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  done && "bg-success text-success-foreground",
                  active && "bg-primary text-primary-foreground ring-4 ring-primary/15",
                  !active && !done && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : s.key}
              </div>
              <span
                className={cn(
                  "truncate text-[10px] font-semibold uppercase tracking-wider",
                  active ? "text-primary" : done ? "text-ink" : "text-muted-foreground",
                )}
              >
                {s.short}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <header className="mb-6">
      <div className="chip bg-primary/10 text-primary">{eyebrow}</div>
      <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">{description}</p>
      )}
    </header>
  );
}

function NavButtons({
  step,
  onBack,
  onNext,
  canNext,
}: {
  step: Step;
  onBack: () => void;
  onNext: () => void;
  canNext: boolean;
}) {
  return (
    <div className="mt-8 grid grid-cols-[auto_1fr] items-center gap-3 border-t border-border pt-5 sm:flex sm:justify-between">
      <button
        type="button"
        onClick={onBack}
        disabled={step <= 1}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-ink disabled:opacity-40 hover:border-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={!canNext}
        className="btn-red inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50"
      >
        Continue <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

// =========================================================================
// Step 1 — Contact
// =========================================================================
function StepContact({
  form,
  set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}) {
  return (
    <div>
      <SectionHeader
        eyebrow="Step 1 · Your details"
        title="How can we reach you?"
        description="We use these to send your reference number, payout, and any review questions."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="First name" required>
          <input className={inputClass} value={form.first_name} onChange={(e) => set("first_name", e.target.value)} autoComplete="given-name" />
        </Field>
        <Field label="Last name" required>
          <input className={inputClass} value={form.last_name} onChange={(e) => set("last_name", e.target.value)} autoComplete="family-name" />
        </Field>
        <Field label="Phone" required>
          <input className={inputClass} type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" placeholder="(832) 555-0199" />
        </Field>
        <Field label="Email" required>
          <input className={inputClass} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Field label="Street address" required className="sm:col-span-2">
          <input className={inputClass} value={form.street_address} onChange={(e) => set("street_address", e.target.value)} autoComplete="street-address" />
        </Field>
        <Field label="City" required>
          <input className={inputClass} value={form.city} onChange={(e) => set("city", e.target.value)} autoComplete="address-level2" />
        </Field>
        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <Field label="State" required>
            <select className={selectClass} value={form.state} onChange={(e) => set("state", e.target.value)}>
              <option value="">—</option>
              {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="ZIP" required>
            <input className={inputClass} inputMode="numeric" value={form.zip_code} onChange={(e) => set("zip_code", e.target.value)} autoComplete="postal-code" />
          </Field>
        </div>
      </div>

      <div className="mt-8">
        <div className="mb-3 text-sm font-semibold text-ink">
          Preferred payout method <span className="text-primary">*</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PayoutChoice
            selected={form.payout_method === "virtual_gift_card"}
            onSelect={() => set("payout_method", "virtual_gift_card")}
            icon={<Mail className="h-5 w-5" />}
            title="Virtual gift card"
            desc="Emailed instantly once the device order is processed."
            badge="Fastest"
          />
          <PayoutChoice
            selected={form.payout_method === "physical_check"}
            onSelect={() => set("payout_method", "physical_check")}
            icon={<CreditCard className="h-5 w-5" />}
            title="Physical check"
            desc="Mailed to your address — 5–10 business days after processing."
          />
        </div>
      </div>
    </div>
  );
}

function PayoutChoice({
  selected, onSelect, icon, title, desc, badge,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "group relative flex items-start gap-3 rounded-xl border-2 bg-card p-4 text-left transition-all",
        selected ? "border-primary bg-primary/5 shadow-[0_8px_24px_-12px_oklch(0.58_0.22_27/0.4)]" : "border-border hover:border-ink/30",
      )}
    >
      <div className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
        selected ? "bg-primary text-primary-foreground" : "bg-muted text-ink",
      )}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div className="truncate font-semibold text-ink">{title}</div>
          {badge && <span className="chip bg-success/10 text-success">{badge}</span>}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      </div>
      <div className={cn(
        "absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors",
        selected ? "border-primary bg-primary" : "border-border",
      )}>
        {selected && <CheckCircle2 className="h-3.5 w-3.5 text-primary-foreground" />}
      </div>
    </button>
  );
}

// =========================================================================
// Step 2 — Device
// =========================================================================
function StepDevice({
  form, set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}) {
  const YNU = ["Yes", "No", "Unknown"];
  return (
    <div>
      <SectionHeader
        eyebrow="Step 2 · Your device"
        title="Tell us what you're selling"
        description="The more accurate this is, the closer the estimate will be to the final offer."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Device type" required>
          <select className={selectClass} value={form.device_type} onChange={(e) => set("device_type", e.target.value)}>
            <option value="">Select</option>
            <option>Phone</option><option>Tablet</option><option>Smartwatch</option><option>Other device</option>
          </select>
        </Field>
        <Field label="Brand" required>
          <input className={inputClass} value={form.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Apple, Samsung, Google…" />
        </Field>
        <Field label="Model" required className="sm:col-span-2">
          <input className={inputClass} value={form.model} onChange={(e) => set("model", e.target.value)} placeholder="iPhone 15 Pro Max" />
        </Field>
        <Field label="Storage size" required>
          <select className={selectClass} value={form.storage_size} onChange={(e) => set("storage_size", e.target.value)}>
            <option value="">Select</option>
            {["32GB","64GB","128GB","256GB","512GB","1TB","2TB","Other"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Carrier / unlocked" required>
          <select className={selectClass} value={form.carrier_status} onChange={(e) => set("carrier_status", e.target.value)}>
            <option value="">Select</option>
            {["Unlocked","AT&T","T-Mobile","Verizon","Other carrier","Unknown"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Overall condition" required className="sm:col-span-2">
          <select className={selectClass} value={form.condition} onChange={(e) => set("condition", e.target.value)}>
            <option value="">Select</option>
            {["New / sealed","Excellent","Good","Fair","Damaged","Not working"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {([
          ["powers_on","Does it power on?"],
          ["screen_cracked","Is the screen cracked?"],
          ["body_damage","Any body damage?"],
          ["repaired_before","Repaired before?"],
        ] as const).map(([k,label]) => (
          <Field key={k} label={label} required>
            <select className={selectClass} value={form[k] as string} onChange={(e) => set(k, e.target.value)}>
              <option value="">Select</option>
              {YNU.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// Step 3 — Quote preview
// =========================================================================
function StepQuote({
  form, quote, loading, onFetch,
}: {
  form: FormState;
  quote: { amount?: number; currency?: string; note?: string; requires_review?: boolean } | null;
  loading: boolean;
  onFetch: () => void;
}) {
  const amount = quote?.amount;
  const currency = quote?.currency || "USD";
  return (
    <div>
      <SectionHeader
        eyebrow="Step 3 · Estimated offer"
        title="Your preliminary quote"
        description="This estimate is based on what you told us. It's confirmed by our team after a hands-on inspection."
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card to-muted/40">
        <div className="border-b border-border bg-card/60 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {form.brand} {form.model} · {form.storage_size} · {form.condition}
        </div>
        <div className="flex flex-col items-center px-5 py-10 text-center">
          {loading ? (
            <div className="flex items-center gap-3 text-muted-foreground">
              <div className="h-3 w-3 animate-pulse rounded-full bg-primary" />
              Calculating your estimate…
            </div>
          ) : quote?.requires_review || amount == null ? (
            <>
              <div className="font-display text-2xl font-bold text-ink">Manual review required</div>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                {quote?.note || "Our team will review your device details and reach out with a custom offer."}
              </p>
            </>
          ) : (
            <>
              <div className="chip bg-success/10 text-success">Estimated offer</div>
              <div className="mt-3 font-display text-6xl font-bold tracking-tight text-ink">
                {new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)}
              </div>
              {quote?.note && (
                <p className="mt-3 max-w-md text-sm text-muted-foreground">{quote.note}</p>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onFetch}
            className="mt-6 text-xs font-semibold uppercase tracking-wider text-primary hover:underline"
          >
            Re-run estimate
          </button>
        </div>
      </div>

      <ul className="mt-5 space-y-2 text-xs text-muted-foreground">
        <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Final payout confirmed after CellularPort inspection.</li>
        <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Locked, blacklisted, or financed devices may be rejected.</li>
      </ul>
    </div>
  );
}

// =========================================================================
// Step 4 — Certifications
// =========================================================================
function StepCertify({
  form, set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}) {
  const items: { key: keyof FormState; label: string }[] = [
    { key: "cert_not_stolen", label: "I certify that this device is not stolen." },
    { key: "cert_lawful_owner", label: "I am the lawful owner or authorized seller of this device." },
    { key: "cert_locks_removed", label: "iCloud / Find My, Activation Lock, Samsung / Google account locks have been removed (if applicable)." },
    { key: "cert_data_wiped", label: "All personal data has been wiped from the device before mailing." },
    { key: "cert_estimate_subject_to_inspection", label: "I understand the buyback price shown is an estimate and the final amount may change after inspection." },
    { key: "cert_rejection_or_revision", label: "CellularPort Buyback may reject or revise the quote if the device is locked, lost/stolen, damaged differently, or doesn't match my submission." },
  ];
  return (
    <div>
      <SectionHeader
        eyebrow="Step 4 · Ownership & status"
        title="Quick certifications"
        description="Confirm the device is yours to sell and ready for inspection."
      />
      <ul className="space-y-2.5">
        {items.map((it) => (
          <li key={it.key}>
            <label className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors",
              form[it.key] ? "border-primary bg-primary/5" : "border-border bg-card hover:border-ink/20",
            )}>
              <input
                type="checkbox"
                className="sr-only"
                checked={!!form[it.key]}
                onChange={(e) => set(it.key, e.target.checked as never)}
              />
              <span className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                form[it.key] ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
              )}>
                {form[it.key] && <CheckCircle2 className="h-3.5 w-3.5" />}
              </span>
              <span className="text-sm leading-relaxed text-ink">{it.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

// =========================================================================
// Step 5 — ID & Photos
// =========================================================================
function StepPhotos({
  form, set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}) {
  const needsBack = form.id_type === "Driver's license" || form.id_type === "State ID";
  return (
    <div className="space-y-10">
      <div>
        <SectionHeader
          eyebrow="Step 5a · Seller ID"
          title="Verify your identity"
          description="ID photos are kept private and only visible to the CellularPort review team."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="ID type" required>
            <select className={selectClass} value={form.id_type} onChange={(e) => set("id_type", e.target.value)}>
              <option value="">Select</option>
              <option>Driver's license</option><option>State ID</option><option>Passport</option>
            </select>
          </Field>
          <Field label="Issuing state / country" required>
            <input className={inputClass} value={form.id_issuer} onChange={(e) => set("id_issuer", e.target.value)} placeholder="TX, CA, USA…" />
          </Field>
          <Field label="Name on ID" required className="sm:col-span-2">
            <input className={inputClass} value={form.id_name} onChange={(e) => set("id_name", e.target.value)} />
          </Field>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PhotoUpload label="ID front" hint="Flat, all corners visible, no glare." required value={form.id_front} onChange={(f) => set("id_front", f)} />
          <PhotoUpload label="ID back" hint={needsBack ? "Required for driver's license or state ID." : "Optional for passports."} required={needsBack} value={form.id_back} onChange={(f) => set("id_back", f)} />
        </div>
      </div>

      <div>
        <SectionHeader
          eyebrow="Step 5b · Device photos"
          title="Show us the device"
          description="Use a bright surface. Capture the front, back, powered-on screen, and any damage clearly."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PhotoUpload label="Front of device" required value={form.front_device_photo} onChange={(f) => set("front_device_photo", f)} />
          <PhotoUpload label="Back of device" required value={form.back_device_photo} onChange={(f) => set("back_device_photo", f)} />
          <PhotoUpload label="Powered-on screen" hint="Required if device powers on." value={form.powered_on_photo} onChange={(f) => set("powered_on_photo", f)} />
          <div className="space-y-2">
            <PhotoUpload
              label="IMEI / serial / settings"
              required={!form.imei_photo_unavailable}
              value={form.imei_photo}
              onChange={(f) => set("imei_photo", f)}
            />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={form.imei_photo_unavailable} onChange={(e) => set("imei_photo_unavailable", e.target.checked)} />
              IMEI photo is not available
            </label>
          </div>
          <PhotoUpload label="Screen damage close-up" value={form.screen_damage_photo} onChange={(f) => set("screen_damage_photo", f)} />
          <PhotoUpload label="Body damage close-up" value={form.body_damage_photo} onChange={(f) => set("body_damage_photo", f)} />
          <PhotoUpload label="Camera lens close-up" value={form.camera_lens_photo} onChange={(f) => set("camera_lens_photo", f)} />
          <PhotoUpload label="Accessories included" value={form.accessories_photo} onChange={(f) => set("accessories_photo", f)} />
          <PhotoUpload label="Original box" value={form.box_photo} onChange={(f) => set("box_photo", f)} />
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// Step 6 — Review
// =========================================================================
function StepReview({
  form, quote, onEdit, onSubmit, submitting, error,
}: {
  form: FormState;
  quote: { amount?: number; currency?: string; requires_review?: boolean } | null;
  onEdit: (s: Step) => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const photoCount = FILE_FIELDS.filter((k) => form[k] instanceof File).length;
  const amount = quote?.amount;
  const currency = quote?.currency || "USD";

  return (
    <div>
      <SectionHeader
        eyebrow="Step 6 · Review & submit"
        title="One last look"
        description="Confirm everything below. ID images stay private and are only visible to our review team."
      />

      <div className="space-y-3">
        <ReviewCard title="Contact & payout" onEdit={() => onEdit(1)}>
          <div className="grid gap-2 sm:grid-cols-2">
            <KV k="Name" v={`${form.first_name} ${form.last_name}`} />
            <KV k="Phone" v={form.phone} />
            <KV k="Email" v={form.email} />
            <KV k="Address" v={`${form.street_address}, ${form.city}, ${form.state} ${form.zip_code}`} />
            <KV k="Payout" v={form.payout_method === "virtual_gift_card" ? "Virtual gift card" : "Physical check"} />
          </div>
        </ReviewCard>

        <ReviewCard title="Device" onEdit={() => onEdit(2)}>
          <div className="grid gap-2 sm:grid-cols-2">
            <KV k="Type" v={form.device_type} />
            <KV k="Brand" v={form.brand} />
            <KV k="Model" v={form.model} />
            <KV k="Storage" v={form.storage_size} />
            <KV k="Carrier" v={form.carrier_status} />
            <KV k="Condition" v={form.condition} />
            <KV k="Powers on" v={form.powers_on} />
            <KV k="Screen cracked" v={form.screen_cracked} />
            <KV k="Body damage" v={form.body_damage} />
            <KV k="Repaired before" v={form.repaired_before} />
          </div>
        </ReviewCard>

        <ReviewCard title="Estimated offer" onEdit={() => onEdit(3)}>
          <div className="flex items-baseline gap-3">
            {amount != null && !quote?.requires_review ? (
              <span className="font-display text-3xl font-bold text-ink">
                {new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)}
              </span>
            ) : (
              <span className="font-display text-xl font-bold text-ink">Manual review</span>
            )}
            <span className="text-xs text-muted-foreground">Final offer confirmed after inspection.</span>
          </div>
        </ReviewCard>

        <ReviewCard title="ID & photos" onEdit={() => onEdit(5)}>
          <div className="grid gap-2 sm:grid-cols-2">
            <KV k="ID type" v={form.id_type} />
            <KV k="Issuer" v={form.id_issuer} />
            <KV k="Name on ID" v={form.id_name} />
            <KV k="Photos uploaded" v={`${photoCount} of 11`} />
          </div>
        </ReviewCard>
      </div>

      {error && (
        <div className="mt-5 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mt-7 grid grid-cols-[auto_1fr] items-center gap-3 border-t border-border pt-5 sm:flex sm:justify-between">
        <button
          type="button"
          onClick={() => onEdit(5)}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-ink hover:border-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="btn-red inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold uppercase tracking-wider disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit buyback request"}
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function ReviewCard({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <header className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h3 className="truncate font-display text-base font-bold text-ink">{title}</h3>
        <button onClick={onEdit} className="text-xs font-semibold uppercase tracking-wider text-primary hover:underline">
          Edit
        </button>
      </header>
      {children}
    </section>
  );
}

function KV({ k, v }: { k: string; v?: string }) {
  return (
    <div className="min-w-0 text-sm">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{k}</div>
      <div className="truncate font-medium text-ink">{v || "—"}</div>
    </div>
  );
}

function TrustFootnote() {
  return (
    <p className="mt-6 px-2 text-center text-xs text-muted-foreground">
      <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-success" />
      Your information is reviewed by the CellularPort Houston team only.
    </p>
  );
}

// =========================================================================
// Confirmation
// =========================================================================
function Confirmation({
  data, form, quote, onStartOver,
}: {
  data: { reference?: string; order_number?: string; message?: string };
  form: FormState;
  quote: { amount?: number; currency?: string; requires_review?: boolean } | null;
  onStartOver: () => void;
}) {
  const ref = data.order_number || data.reference || `CP-${Date.now().toString().slice(-6)}`;
  const copyRef = () => navigator.clipboard?.writeText(ref);

  const formattedAmount = quote?.amount != null && !quote.requires_review
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: quote.currency || "USD", maximumFractionDigits: 0 }).format(quote.amount)
    : null;

  return (
    <main className="relative mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      {/* Ambient glow */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(circle_at_50%_0%,rgba(0,40,94,0.10),transparent_70%)]" />

      <div className="surface-card overflow-hidden">
        {/* Hero band */}
        <div className="hero-bg relative overflow-hidden px-6 py-12 text-center text-primary-foreground sm:px-10 sm:py-14">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(237,28,36,0.28),transparent_55%)]" />
          <div className="relative">
            <div className="chip mx-auto bg-white/10 text-white/90 ring-1 ring-inset ring-white/20 backdrop-blur">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Submission received
            </div>
            <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight sm:text-[2.5rem]">
              Thanks {form.first_name || "—"}, your buyback is in.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-white/75 sm:text-base">
              Our Harwin Drive team will review your submission and email next steps shortly.
            </p>
          </div>
        </div>

        {/* Reference + quote */}
        <div className="border-b border-border bg-muted/30 px-5 py-6 sm:px-10 sm:py-8">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
                Reference number
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  {ref}
                </span>
                <button
                  onClick={copyRef}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-primary hover:text-primary"
                  aria-label="Copy reference"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {formattedAmount && (
              <div className="rounded-2xl border border-primary/20 bg-card px-5 py-3 text-left sm:text-right">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
                  Estimated offer
                </div>
                <div className="mt-0.5 font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                  {formattedAmount}
                </div>
              </div>
            )}
            {!formattedAmount && quote?.requires_review && (
              <div className="rounded-2xl border border-border bg-card px-5 py-3 text-left sm:text-right">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
                  Status
                </div>
                <div className="mt-0.5 font-display text-lg font-bold tracking-tight text-ink">
                  Manual review
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Next steps */}
        <div className="px-5 py-8 sm:px-10 sm:py-10">
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
            What happens next
          </div>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { i: Truck, t: "Pack it safely", d: "Bubble wrap, snug box, no loose accessories." },
              { i: Shield, t: "Remove locks", d: "iCloud / Find My, Samsung & Google accounts." },
              { i: Mail, t: "Mail to Harwin Drive", d: "Address & instructions are in your email." },
            ].map((s, idx) => (
              <li
                key={s.t}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_32px_-16px_rgba(0,23,59,0.25)]"
              >
                <div className="absolute right-3 top-2 font-display text-4xl font-black text-primary/10">
                  {idx + 1}
                </div>
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.i className="h-4.5 w-4.5" />
                </div>
                <div className="mt-3 text-sm font-bold text-ink">{s.t}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.d}</div>
              </li>
            ))}
          </ol>

          {/* Close-window callout */}
          <div className="mt-7 flex items-start gap-3 rounded-2xl border border-success/25 bg-success/5 px-5 py-4">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div className="text-sm">
              <div className="font-semibold text-ink">You can close this window.</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                A confirmation email with your reference number and mailing instructions is on its way.
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="tel:8324759896"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
            >
              <Phone className="h-4 w-4" /> (832) 475-9896
            </a>
            <button
              onClick={onStartOver}
              className="btn-red inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5"
            >
              Submit another device
            </button>
          </div>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Questions? Reply to your confirmation email or call our Houston team during business hours.
      </p>
    </main>
  );
}

// =========================================================================
// Summary panel (laptop / desktop sticky sidebar)
// =========================================================================
function SummaryPanel({
  form,
  quote,
  step,
}: {
  form: FormState;
  quote: { amount?: number; currency?: string; requires_review?: boolean; note?: string } | null;
  step: Step;
}) {
  const photoChecklist: { key: keyof FormState; label: string; required: boolean }[] = [
    { key: "id_front", label: "ID front", required: true },
    { key: "id_back", label: "ID back", required: form.id_type === "Driver's license" || form.id_type === "State ID" },
    { key: "front_device_photo", label: "Front of device", required: true },
    { key: "back_device_photo", label: "Back of device", required: true },
    { key: "powered_on_photo", label: "Powered-on screen", required: false },
    { key: "imei_photo", label: "IMEI / serial", required: !form.imei_photo_unavailable },
    { key: "screen_damage_photo", label: "Screen damage", required: false },
    { key: "body_damage_photo", label: "Body damage", required: false },
    { key: "camera_lens_photo", label: "Camera lens", required: false },
    { key: "accessories_photo", label: "Accessories", required: false },
    { key: "box_photo", label: "Original box", required: false },
  ];

  const deviceLine = [form.brand, form.model].filter(Boolean).join(" ").trim();
  const deviceMeta = [form.storage_size, form.carrier_status, form.condition].filter(Boolean).join(" · ");
  const amount = quote?.amount;
  const currency = quote?.currency || "USD";

  return (
    <div className="space-y-4">
      {/* Quote card */}
      <section className="surface-card overflow-hidden">
        <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          Order summary
        </div>
        <div className="px-5 py-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Estimated offer
          </div>
          <div className="mt-1 font-display text-4xl font-bold tracking-tight text-ink">
            {quote && amount != null && !quote.requires_review
              ? new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)
              : quote?.requires_review
                ? "Manual review"
                : "—"}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {step < 3
              ? "Quote appears after you tell us about the device."
              : "Final offer confirmed after CellularPort inspection."}
          </p>
        </div>

        <div className="border-t border-border bg-card px-5 py-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Device
          </div>
          <div className="mt-1 truncate font-semibold text-ink">
            {deviceLine || <span className="text-muted-foreground">Not selected</span>}
          </div>
          {deviceMeta && (
            <div className="mt-0.5 truncate text-xs text-muted-foreground">{deviceMeta}</div>
          )}
        </div>

        <div className="border-t border-border bg-card px-5 py-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Payout method
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-ink">
            {form.payout_method === "virtual_gift_card" ? (
              <><Mail className="h-4 w-4 text-primary" /> Virtual gift card</>
            ) : form.payout_method === "physical_check" ? (
              <><CreditCard className="h-4 w-4 text-primary" /> Physical check</>
            ) : (
              <span className="text-muted-foreground">Not selected</span>
            )}
          </div>
        </div>

        {(form.first_name || form.email) && (
          <div className="border-t border-border bg-card px-5 py-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Seller
            </div>
            <div className="mt-1 truncate text-sm font-semibold text-ink">
              {[form.first_name, form.last_name].filter(Boolean).join(" ") || "—"}
            </div>
            {form.email && (
              <div className="mt-0.5 truncate text-xs text-muted-foreground">{form.email}</div>
            )}
          </div>
        )}
      </section>

      {/* Upload checklist */}
      <section className="surface-card p-5">
        <div className="flex items-baseline justify-between">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Upload checklist
          </div>
          <div className="text-xs font-semibold text-ink">
            {photoChecklist.filter((p) => form[p.key] instanceof File).length}/{photoChecklist.length}
          </div>
        </div>
        <ul className="mt-3 space-y-1.5">
          {photoChecklist.map((p) => {
            const done = form[p.key] instanceof File;
            return (
              <li key={p.key} className="flex items-center gap-2 text-xs">
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                    done
                      ? "bg-success text-success-foreground"
                      : p.required
                        ? "border border-primary/40 bg-primary/5"
                        : "border border-border bg-muted",
                  )}
                >
                  {done && <CheckCircle2 className="h-3 w-3" />}
                </span>
                <span className={cn("truncate", done ? "text-ink" : "text-muted-foreground")}>
                  {p.label}
                </span>
                {p.required && !done && (
                  <span className="ml-auto shrink-0 text-[10px] font-bold uppercase tracking-wider text-primary">
                    Required
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Trust / legal */}
      <section className="surface-card space-y-3 p-5 text-xs text-muted-foreground">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <span>Reviewed by the CellularPort Houston team — ID and photos stay private.</span>
        </div>
        <div className="flex items-start gap-2">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Estimates aren't final. Locked, blacklisted, or financed devices may be rejected after inspection.
          </span>
        </div>
        <a
          href="tel:8324759896"
          className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 font-semibold text-ink hover:border-primary hover:text-primary"
        >
          <Phone className="h-3.5 w-3.5" /> Need help? (832) 475-9896
        </a>
      </section>
    </div>
  );
}

