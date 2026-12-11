import {
  ShieldCheck,
  Droplets,
  Zap,
  HeartPulse,
  Brain,
  Sparkles,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { keyNutrients } from "@/data/content";
import benefitsBg from "@/assets/benefits-bg.webp";

const benefitCategories = [
  {
    icon: ShieldCheck,
    title: "Immunity Support",
    description:
      "Rich in vitamins C and A and in antioxidants that contribute to a healthy immune system as part of a balanced diet.",
    details: ["Vitamin C for normal immune function", "Antioxidants for immune protection", "Plant enzymes found naturally in fresh greens"],
  },
  {
    icon: Droplets,
    title: "Detoxification",
    description: "Fresh, fibre-rich greens that fit well into a clean, balanced eating routine.",
    details: ["Chlorophyll-rich leafy greens", "Enzymes for digestive support", "Fibre for a healthy digestive routine"],
  },
  {
    icon: Zap,
    title: "Energy & Vitality",
    description: "Experience sustained energy without crashes. Rich in B vitamins and minerals for natural vitality.",
    details: ["B-complex vitamins for energy", "Iron for oxygen transport", "Magnesium for muscle function"],
  },
  {
    icon: HeartPulse,
    title: "Heart Health",
    description: "Nutrient-rich greens that suit a heart-friendly diet, with potassium and minerals.",
    details: ["Potassium, an essential mineral", "Omega-3 fatty acids", "Antioxidants from plant foods"],
  },
  {
    icon: Brain,
    title: "Cognitive Function",
    description: "Nutrients such as folate and minerals that support normal mental performance.",
    details: ["Folate for neural health", "Antioxidants from fresh greens", "Minerals for normal nervous system function"],
  },
  {
    icon: Sparkles,
    title: "Skin & Hair Health",
    description: "Vitamins and minerals that contribute to the maintenance of normal skin and hair.",
    details: ["Vitamin A for skin renewal", "Vitamin C for normal collagen formation", "Minerals for hair strength"],
  },
];

const consumptionTips = [
  "Consume fresh for maximum enzyme activity",
  "Add to salads, smoothies, or eat as garnish",
  "Start with small quantities and increase gradually",
  "Avoid overcooking to preserve nutrients",
];

const generalTips = [
  "Wash thoroughly before consumption",
  "Store in cool, dry place for freshness",
  "Consume in moderation for best results",
  "Consult healthcare provider if on medications",
];

export function Benefits() {
  return (
    <>
      <PageHero
        eyebrow="Nutritional Powerhouses"
        title={
          <>
            Health{" "}
            <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent">
              Benefits
            </span>
          </>
        }
        description="Discover how Arka Greens superfoods can support your everyday wellness. Each product is a natural source of nutrition."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {benefitCategories.map((b, i) => (
              <Reveal key={b.title} delay={Math.min(i * 0.06, 0.3)}>
                <Card className="h-full">
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-forest-900/8 text-forest-900">
                    <b.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 font-display text-lg font-semibold text-forest-950">
                    {b.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{b.description}</p>
                  <ul className="mt-5 space-y-2 border-t border-forest-900/8 pt-5">
                    {b.details.map((d) => (
                      <li key={d} className="flex items-start gap-2 text-xs text-ink-500">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-gold-500" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </Card>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="relative overflow-hidden py-24 md:py-32">
        <div className="absolute inset-0">
          <img src={benefitsBg} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-cream/93" />
        </div>
        <Container className="relative">
          <SectionHeading
            eyebrow="Nutritional Powerhouses"
            title="Key Nutrients Found in Our Products"
            align="center"
            className="mx-auto"
          />
          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {keyNutrients.map((n, i) => (
              <Reveal key={n.name} delay={Math.min(i * 0.05, 0.3)}>
                <div className="rounded-xl border border-forest-900/8 bg-white p-6">
                  <h4 className="font-display font-semibold text-forest-950">{n.name}</h4>
                  <p className="mt-2 text-sm text-ink-500">{n.benefit}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-forest-950 py-24 md:py-32">
        <Container>
          <SectionHeading
            eyebrow="How to Maximize Benefits"
            title="Consumption Tips"
            align="center"
            tone="light"
            className="mx-auto"
          />
          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2">
            {[consumptionTips, generalTips].map((group, gi) => (
              <Reveal key={gi} delay={gi * 0.1}>
                <ul className="space-y-4 rounded-2xl border border-cream/10 bg-cream/5 p-8">
                  {group.map((tip) => (
                    <li key={tip} className="flex items-start gap-3 text-cream/80">
                      <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400 text-[10px] font-bold text-forest-950">
                        &#10003;
                      </span>
                      <span className="text-sm leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
          <p className="mx-auto mt-12 max-w-3xl text-center text-xs leading-relaxed text-cream/50">
            This information is for general wellness and education only. It is not medical advice and is not
            intended to diagnose, treat or prevent any condition. Please consult a qualified health professional
            about your diet, especially if you are pregnant, have a medical condition or take medication.
          </p>
        </Container>
      </section>
    </>
  );
}
