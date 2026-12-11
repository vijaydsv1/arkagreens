import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Dumbbell,
  Eye,
  FlaskConical,
  HeartHandshake,
  Leaf,
  Lightbulb,
  Recycle,
  Target,
  Users,
  Package,
  ShieldCheck,
  Sprout,
  Store,
  Truck,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";
import sproutImg from "@/assets/hero-sprouting.webp";
import { useSiteImages } from "@/lib/siteImages";
import { SubscribeModal } from "@/components/home/SubscribeModal";

/* ───────────── Animated counter ───────────── */
export function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const dur = 1600;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / dur, 1);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);

  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

/* ───────────── Trust strip ───────────── */
const trust = [
  { icon: Leaf, title: "100% Organic", text: "Grown without synthetic chemicals" },
  { icon: FlaskConical, title: "Lab Tested", text: "Every batch verified for purity" },
  { icon: Clock, title: "Fresh Harvest", text: "Grown and cut in small batches" },
  { icon: Truck, title: "Fresh Delivery", text: "Packed carefully, sent promptly" },
];

export function TrustStrip() {
  return (
    <section className="relative z-10 -mt-10">
      <Container>
        <div className="grid grid-cols-2 divide-cream-dark overflow-hidden rounded-2xl border border-forest-900/10 bg-white shadow-soft md:grid-cols-4 md:divide-x">
          {trust.map((t, i) => (
            <Reveal key={t.title} delay={i * 0.07}>
              <div className="flex h-full items-start gap-3 p-5 md:p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-900/8 text-forest-800">
                  <t.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-sm font-semibold text-forest-950">{t.title}</p>
                  <p className="mt-0.5 text-xs leading-snug text-ink-500">{t.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Impact numbers ───────────── */
const impact = [
  { to: 40, suffix: "x", label: "Up to this many more nutrients than mature plants" },
  { to: 50, suffix: "+", label: "Varieties grown & delivered" },
  { to: 100, suffix: "%", label: "Chemical-free cultivation" },
  { to: 48, suffix: "h", label: "Typical delivery window" },
];

export function ImpactNumbers() {
  return (
    <section className="relative overflow-hidden bg-forest-950 py-20">
      <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.12]" />
      <Container className="relative">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-4">
          {impact.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08} className="text-center">
              <p className="bg-gradient-to-b from-gold-300 to-gold-500 bg-clip-text font-display text-5xl font-semibold text-transparent md:text-6xl">
                <Counter to={s.to} suffix={s.suffix} />
              </p>
              <p className="mx-auto mt-3 max-w-[12rem] text-sm leading-snug text-cream/65">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Growth timeline ───────────── */
const stages = [
  { day: "Day 0", title: "Seed & Soak", text: "Premium organic seeds are selected, soaked and sown on clean trays." },
  { day: "Days 1–3", title: "Germination", text: "Roots anchor and shoots stir in a dark, humid, controlled space." },
  { day: "Days 4–7", title: "Light & Growth", text: "Natural light turns pale shoots deep green as nutrients concentrate." },
  { day: "Days 7–14", title: "Harvest", text: "Cut at peak nutrition, then packed and sent to you." },
];

export function GrowthTimeline() {
  return (
    <section className="py-24 md:py-32">
      <Container>
        <SectionHeading
          eyebrow="Seed to Plate"
          title="Fourteen Days from Seed to Superfood"
          description="Every tray follows the same careful rhythm, so what reaches you is as fresh and potent as nature intended."
          align="center"
          className="mx-auto"
        />
        <div className="relative mt-16">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-gold-500/60 to-transparent lg:block" />
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {stages.map((s, i) => (
              <Reveal key={s.day} delay={i * 0.1} className="relative text-center">
                <span className="relative z-10 mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-gold-500 bg-cream font-display text-sm font-semibold text-forest-900">
                  {i + 1}
                </span>
                <p className="eyebrow mt-5">{s.day}</p>
                <h3 className="mt-2 font-display text-xl font-semibold text-forest-950">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-[16rem] text-sm leading-relaxed text-ink-500">{s.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Microgreens vs sprouts ───────────── */
const rows: { label: string; micro: string; sprout: string }[] = [
  { label: "Grown in", micro: "Soil or coco-peat, with light", sprout: "Water only, in the dark" },
  { label: "Harvest time", micro: "7–14 days", sprout: "2–5 days" },
  { label: "Eaten", micro: "Stem and leaves", sprout: "Whole seed, root and shoot" },
  { label: "Flavour", micro: "Intense, fresh, herbaceous", sprout: "Mild and crunchy" },
  { label: "Nutrient density", micro: "Very high — up to 40x in some varieties", sprout: "High" },
];

export function MicroVsSprouts() {
  return (
    <section className="bg-cream-dark/50 py-24 md:py-32">
      <Container>
        <SectionHeading
          eyebrow="Know the Difference"
          title="Microgreens vs Sprouts"
          description="Both are living superfoods, but they grow differently and taste different. Here is how to choose."
          align="center"
          className="mx-auto"
        />
        <Reveal className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-3xl border border-forest-900/10 bg-white shadow-soft">
          <div className="grid grid-cols-[1fr_1.2fr_1.2fr] bg-forest-950 text-cream">
            <div className="p-4 md:p-6" />
            <div className="flex items-center gap-2 p-4 font-display text-base font-semibold text-gold-300 md:p-6 md:text-lg">
              <Leaf className="h-4 w-4" /> Microgreens
            </div>
            <div className="flex items-center gap-2 p-4 font-display text-base font-semibold md:p-6 md:text-lg">
              <Sprout className="h-4 w-4" /> Sprouts
            </div>
          </div>
          {rows.map((r, i) => (
            <div
              key={r.label}
              className={cn(
                "grid grid-cols-[1fr_1.2fr_1.2fr] border-t border-forest-900/8 text-sm",
                i % 2 === 1 && "bg-cream/60",
              )}
            >
              <div className="p-4 font-medium text-forest-900 md:p-6">{r.label}</div>
              <div className="p-4 text-ink-700 md:p-6">{r.micro}</div>
              <div className="p-4 text-ink-500 md:p-6">{r.sprout}</div>
            </div>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}

/* ───────────── Subscription plans ───────────── */
const plans = [
  {
    name: "Weekly Fresh",
    price: "₹280",
    per: "/ month",
    note: "1 pack every week",
    perks: ["4 × 50g microgreen packs", "Pick your varieties each week", "Pause or skip on request", "Delivered to your doorstep"],
    featured: false,
  },
  {
    name: "Family Greens",
    price: "₹560",
    per: "/ month",
    note: "2 packs every week",
    perks: ["8 × 50g microgreen packs", "Mix microgreens & sprouts", "Choose your own varieties", "Delivered to your doorstep"],
    featured: true,
  },
  {
    name: "Business",
    price: "Custom",
    per: "",
    note: "Cafés, restaurants & gyms",
    perks: ["Bulk quantities & pricing", "Fixed delivery schedule", "Dedicated account manager", "Formal quotations & invoices"],
    featured: false,
  },
];

export function SubscriptionPlans() {
  const [active, setActive] = useState<(typeof plans)[number] | null>(null);
  return (
    <section className="py-24 md:py-32">
      <SubscribeModal plan={active} onClose={() => setActive(null)} />
      <Container>
        <SectionHeading
          eyebrow="Subscribe & Save Time"
          title="Fresh Greens, on Repeat"
          description="Pick a rhythm that fits your kitchen. Flexible plans, harvested fresh for every delivery."
          align="center"
          className="mx-auto"
        />
        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
          {plans.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1} className="h-full">
              <div
                className={cn(
                  "relative flex h-full flex-col rounded-3xl p-8 transition-all duration-300",
                  p.featured
                    ? "bg-forest-950 text-cream shadow-soft lg:-my-4 lg:py-12"
                    : "border border-forest-900/10 bg-white hover:-translate-y-1 hover:shadow-soft",
                )}
              >
                {p.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-400 px-4 py-1 text-xs font-semibold text-forest-950">
                    Most Popular
                  </span>
                )}
                <h3 className="font-display text-xl font-semibold">{p.name}</h3>
                <p className={cn("mt-1 text-sm", p.featured ? "text-cream/60" : "text-ink-500")}>{p.note}</p>
                <p className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-semibold">{p.price}</span>
                  <span className={cn("text-sm", p.featured ? "text-cream/60" : "text-ink-500")}>{p.per}</span>
                </p>
                <ul className="mt-7 flex-1 space-y-3">
                  {p.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-3 text-sm">
                      <Check className={cn("mt-0.5 h-4 w-4 shrink-0", p.featured ? "text-gold-400" : "text-forest-600")} />
                      <span className={p.featured ? "text-cream/85" : "text-ink-700"}>{perk}</span>
                    </li>
                  ))}
                </ul>
                {p.name === "Business" ? (
                  <Button href="/contact" className="mt-8" variant="outline">
                    Request a Quote <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={() => setActive(p)}
                    className="mt-8"
                    variant={p.featured ? "accent" : "outline"}
                  >
                    Subscribe Now <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ───────────── How ordering works ───────────── */
const steps = [
  { icon: Package, title: "Choose Your Greens", text: "Browse 50+ varieties or pick a subscription that suits you." },
  { icon: Sprout, title: "We Harvest Fresh", text: "Your greens are cut at peak freshness and packed with care." },
  { icon: Truck, title: "Delivered Fresh", text: "Carefully packed and brought straight to your kitchen." },
];

export function OrderSteps() {
  return (
    <section className="bg-forest-950 py-24 md:py-32">
      <Container>
        <SectionHeading
          eyebrow="How It Works"
          title="Three Simple Steps to Fresher Food"
          tone="light"
          align="center"
          className="mx-auto"
        />
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1}>
              <div className="relative h-full rounded-2xl border border-cream/10 bg-cream/[0.03] p-8 transition-colors hover:border-gold-400/40">
                <span className="absolute right-6 top-4 font-display text-6xl font-semibold text-cream/[0.06]">
                  0{i + 1}
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-400/15 text-gold-400">
                  <s.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-6 font-display text-xl font-semibold text-cream">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cream/65">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Business / bulk ───────────── */
export function BusinessBanner() {
  return (
    <section className="py-24 md:py-32">
      <Container>
        <div className="grid overflow-hidden rounded-3xl border border-forest-900/10 bg-white shadow-soft lg:grid-cols-2">
          <Reveal className="p-8 md:p-14">
            <p className="eyebrow mb-4">For Business</p>
            <h2 className="font-display text-3xl font-semibold leading-tight text-forest-950 md:text-4xl">
              Supplying Chefs, Cafés &amp; Wellness Brands
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-500">
              Consistent quality, reliable schedules and custom volumes for professional kitchens. Tell us what you
              need and we will send a formal quotation.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink-700">
              {["Bulk pricing & fixed delivery days", "Plate-ready greens for professional kitchens", "Formal quotations and invoices"].map(
                (x) => (
                  <li key={x} className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4 text-forest-600" /> {x}
                  </li>
                ),
              )}
            </ul>
            <Button href="/contact" className="mt-9">
              Get a Business Quote <ArrowRight className="h-4 w-4" />
            </Button>
          </Reveal>
          <div className="relative flex min-h-[18rem] items-center justify-center bg-forest-950 p-10">
            <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.15]" />
            <motion.div
              className="relative grid grid-cols-2 gap-4"
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              {[
                { icon: Store, t: "Restaurants" },
                { icon: Leaf, t: "Juice Bars" },
                { icon: Package, t: "Hotels & Catering" },
                { icon: Dumbbell, t: "Gyms & Clinics" },
              ].map((x) => (
                <div
                  key={x.t}
                  className="flex flex-col items-center gap-3 rounded-2xl border border-cream/10 bg-cream/[0.05] px-6 py-7 text-center"
                >
                  <x.icon className="h-6 w-6 text-gold-400" />
                  <span className="text-sm font-medium text-cream">{x.t}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Quiz teaser ───────────── */
export function QuizBanner() {
  return (
    <section className="py-24 md:py-32">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-900 to-forest-950 px-8 py-12 md:px-14 md:py-14">
            <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.12]" />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="eyebrow text-gold-400">Not sure where to start?</p>
                <h2 className="mt-3 font-display text-2xl font-semibold text-cream md:text-3xl">
                  Find the microgreen that suits you
                </h2>
                <p className="mt-3 text-cream/70">
                  Three quick questions about your goals, taste and kitchen. We will suggest the best varieties.
                </p>
              </div>
              <Button href="/find-your-greens" variant="accent" className="shrink-0">
                Take the Quiz <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ───────────── What are microgreens ───────────── */
export function WhatAreMicrogreens() {
  const img = useSiteImages();
  const points = [
    { icon: Sprout, title: "Harvested young", text: "Cut 7–14 days after sowing, when the first true leaves appear." },
    { icon: Leaf, title: "Big flavour, small size", text: "From peppery radish to sweet sunflower, each variety has its own character." },
    { icon: ShieldCheck, title: "Nutrient dense", text: "Some varieties hold up to several times the nutrients of mature leaves, gram for gram." },
  ];
  return (
    <section className="py-24 md:py-32">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow mb-4">The Basics</p>
            <h2 className="font-display text-3xl font-semibold leading-tight text-forest-950 md:text-4xl">
              What Are Microgreens?
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-500">
              Microgreens are the tender young seedlings of vegetables, herbs and grains. Small enough to sit on a
              spoon, they bring vivid colour, fresh flavour and concentrated nutrition to everyday meals.
            </p>
            <ul className="mt-8 space-y-5">
              {points.map((p) => (
                <li key={p.title} className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-900/8 text-forest-800">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-base font-semibold text-forest-950">{p.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-500">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Button href="/about-microgreens" variant="outline" className="mt-9">
              Learn About Microgreens <ArrowRight className="h-4 w-4" />
            </Button>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="relative">
              <img
                src={img("about-microgreens", sproutImg)}
                alt="Fresh sprouts and microgreens in wooden bowls"
                className="h-[26rem] w-full rounded-3xl object-cover shadow-soft md:h-[30rem]"
              />
              <div className="absolute -bottom-6 left-6 rounded-2xl bg-white p-5 shadow-soft">
                <p className="font-display text-2xl font-semibold text-forest-950">7–14 days</p>
                <p className="text-xs text-ink-500">from seed to harvest</p>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Vision & mission ───────────── */
export function VisionMission() {
  const cards = [
    {
      icon: Target,
      label: "Our Mission",
      title: "Fresh, nutrient-dense food made accessible",
      text: "To provide the freshest, most nutrient-dense microgreens and superfoods, grown with care and delivered with integrity.",
    },
    {
      icon: Eye,
      label: "Our Vision",
      title: "A greener, healthier future",
      text: "A world where everyone has access to fresh, organic superfoods that nourish their body and support their wellness journey.",
    },
  ];
  return (
    <section className="pb-24 md:pb-32">
      <Container>
        <div className="grid gap-6 md:grid-cols-2">
          {cards.map((c, i) => (
            <Reveal key={c.label} delay={i * 0.1} className="h-full">
              <div className="relative h-full overflow-hidden rounded-3xl bg-forest-900 p-9 text-cream md:p-12">
                <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.12]" />
                <c.icon className="absolute -right-6 -top-6 h-40 w-40 text-cream/[0.05]" />
                <div className="relative">
                  <p className="eyebrow text-gold-400">{c.label}</p>
                  <h3 className="mt-4 font-display text-2xl font-semibold leading-snug">{c.title}</h3>
                  <p className="mt-4 leading-relaxed text-cream/75">{c.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ───────────── Core values ───────────── */
const values = [
  { icon: Recycle, title: "Sustainability", text: "Careful, resource-conscious growing that respects the environment." },
  { icon: HeartHandshake, title: "Wellness", text: "Fresh food that fits naturally into healthier everyday routines." },
  { icon: Lightbulb, title: "Innovation", text: "Better growing methods and fresh ideas to improve every harvest." },
  { icon: ShieldCheck, title: "Integrity", text: "Honest information and clear, transparent practices." },
  { icon: Users, title: "Community", text: "Supporting local growers, customers and learners around us." },
  { icon: Target, title: "Quality", text: "High standards from sourcing seeds to the moment we pack your order." },
];

export function CoreValues() {
  return (
    <section className="py-24 md:py-32">
      <Container>
        <SectionHeading
          eyebrow="What Drives Us"
          title="Our Core Values"
          description="The principles behind every tray we grow."
          align="center"
          className="mx-auto"
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {values.map((v, i) => (
            <Reveal key={v.title} delay={(i % 3) * 0.08} className="h-full">
              <div className="group h-full rounded-2xl border border-forest-900/8 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/40 hover:shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900/8 text-forest-800 transition-colors group-hover:bg-forest-900 group-hover:text-cream">
                  <v.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-forest-950">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{v.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
