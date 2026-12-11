import { Leaf, ShieldCheck, Users, Sparkles, BadgeCheck, Quote } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { certifications } from "@/data/content";

// Same verified figures used in the Home hero -- kept in sync rather than
// inventing separate (and unverifiable) numbers for this page.
const aboutStats = [
  { value: "50+", label: "Varieties" },
  { value: "100%", label: "Organic" },
  { value: "24–48h", label: "Delivery" },
  { value: "Lab", label: "Tested Batches" },
];

const whyUs = [
  {
    title: "Organic Certified",
    description: "All our products are grown organically without synthetic pesticides or chemicals",
    icon: Leaf,
  },
  {
    title: "Lab Tested",
    description: "Rigorous lab testing ensures purity, potency, and safety of every batch",
    icon: ShieldCheck,
  },
  {
    title: "Community Focused",
    description: "Supporting local farmers and sustainable agriculture practices",
    icon: Users,
  },
  {
    title: "Nutrient Dense",
    description: "Up to 40x more nutrients than mature plants, harvested at their peak",
    icon: Sparkles,
  },
];

export function About() {
  return (
    <>
      <section className="relative overflow-hidden bg-forest-950 pb-20 pt-36 md:pb-28 md:pt-44">
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.15]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-forest-600/20 blur-3xl" />
        <Container className="relative">
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
            <Reveal>
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-4 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                <span className="eyebrow text-gold-400">Our Story</span>
              </span>
              <h1 className="font-display text-4xl font-semibold leading-tight text-cream md:text-5xl">
                Nature&rsquo;s Mission,{" "}
                <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent">
                  Grown With Care
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-cream/70">
                Arka Greens was founded with a simple mission: to make nutrient-dense superfoods
                accessible to everyone. We believe that nature provides everything we need for
                optimal health.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="grid grid-cols-2 gap-4">
                {aboutStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-cream/10 bg-cream/5 p-6 text-center"
                  >
                    <p className="font-display text-3xl font-semibold text-gold-400">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-xs tracking-wide text-cream/60 uppercase">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-14 md:grid-cols-2">
            <Reveal>
              <SectionHeading eyebrow="Purpose" title="Our Mission" />
              <p className="mt-5 leading-relaxed text-ink-500">
                To provide the freshest, most nutrient-dense microgreens and superfoods, grown
                with care and delivered with integrity.
              </p>
              <p className="mt-4 leading-relaxed text-ink-500">
                We are committed to supporting sustainable agriculture, educating our community
                about nutrition, and empowering individuals to take control of their health
                naturally.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <SectionHeading eyebrow="Direction" title="Our Vision" />
              <p className="mt-5 leading-relaxed text-ink-500">
                A world where everyone has access to fresh, organic superfoods that nourish their
                body and support their wellness journey.
              </p>
              <p className="mt-4 leading-relaxed text-ink-500">
                We envision Arka Greens as a trusted partner in health, recognized for our
                commitment to quality, sustainability, and customer care.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/*
        Founder section — name confirmed (Anusha R.S.), full bio/photo/story
        still pending from the client. Using a monogram placeholder instead
        of a fabricated photo, and brand-voice copy instead of invented
        biographical claims. Swap in the real story once provided.
      */}
      <section className="py-24 md:py-32">
        <Container>
          <SectionHeading
            eyebrow="Leadership"
            title="Meet Our Founder"
            align="center"
            className="mx-auto"
          />
          <Reveal delay={0.1} className="mx-auto mt-14 max-w-4xl">
            <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-forest-900/10 bg-white p-8 shadow-soft md:grid-cols-[0.7fr_1fr] md:p-12">
              <div className="mx-auto flex aspect-square w-full max-w-[14rem] items-center justify-center rounded-2xl bg-forest-900/[0.04]">
                <span className="flex h-28 w-28 items-center justify-center rounded-full bg-forest-900 font-display text-3xl font-semibold text-cream">
                  AR
                </span>
              </div>
              <div>
                <Quote className="h-8 w-8 text-gold-500/40" />
                <p className="mt-4 font-display text-xl font-medium leading-snug text-forest-950 md:text-2xl">
                  &ldquo;Arka Greens started with a simple belief — that everyone deserves access
                  to real, nutrient-dense food. Every tray we grow carries that promise.&rdquo;
                </p>
                <p className="mt-6 font-display text-lg font-semibold text-forest-950">
                  Anusha R.S.
                </p>
                <p className="text-sm text-ink-500">Founder, Arka Greens</p>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="bg-forest-900/[0.04] py-24 md:py-32">
        <Container>
          <SectionHeading
            eyebrow="Why Choose Us"
            title="Why Arka Greens?"
            description="We stand out through our unwavering commitment to quality, freshness, and your health."
            align="center"
            className="mx-auto"
          />
          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyUs.map((w, i) => (
              <Reveal key={w.title} delay={i * 0.1}>
                <Card className="h-full text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-forest-900/8 text-forest-900">
                    <w.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 font-display text-lg font-semibold text-forest-950">
                    {w.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{w.description}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-24 md:py-32">
        <Container>
          <SectionHeading
            eyebrow="Certifications & Quality Standards"
            title="Our commitment to excellence, backed by rigorous testing"
            align="center"
            className="mx-auto"
          />
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            {certifications.map((cert, i) => (
              <Reveal key={cert} delay={i * 0.06}>
                <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-white px-6 py-3 text-sm font-medium text-forest-900 shadow-sm">
                  <BadgeCheck className="h-4 w-4 text-gold-600" />
                  {cert}
                </span>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
