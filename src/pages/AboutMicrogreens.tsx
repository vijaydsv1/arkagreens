import { Sprout, Clock, Package, Sparkles, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { keyNutrients } from "@/data/content";
import { categoryGuides } from "@/data/products";

const guide = categoryGuides.microgreen;

export function AboutMicrogreens() {
  return (
    <>
      <PageHero
        eyebrow="Know Your Food"
        title={
          <>
            About{" "}
            <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent">
              Microgreens
            </span>
          </>
        }
        description="Young, tender, and nutrient-dense — microgreens are one of the most concentrated sources of nutrition you can grow."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[1fr_0.9fr] lg:items-center">
            <Reveal>
              <SectionHeading eyebrow="The Basics" title="What Are Microgreens?" />
              <p className="mt-5 text-lg leading-relaxed text-ink-500">{guide.description}</p>
              <p className="mt-4 leading-relaxed text-ink-500">
                Harvested just {guide.harvestWindow.toLowerCase()} — well before the plant
                matures — microgreens capture a burst of concentrated vitamins, minerals, and
                enzymes in every tiny leaf.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-forest-900/8 bg-white p-6">
                  <Sparkles className="h-5 w-5 text-gold-600" />
                  <p className="mt-4 font-display text-2xl font-semibold text-forest-950">40x</p>
                  <p className="mt-1 text-xs tracking-wide text-ink-500 uppercase">
                    More Nutrients Than Mature Plants
                  </p>
                </div>
                <div className="rounded-2xl border border-forest-900/8 bg-white p-6">
                  <Clock className="h-5 w-5 text-gold-600" />
                  <p className="mt-4 font-display text-2xl font-semibold text-forest-950">
                    {guide.harvestWindow}
                  </p>
                  <p className="mt-1 text-xs tracking-wide text-ink-500 uppercase">
                    Harvest Window
                  </p>
                </div>
                <div className="col-span-2 rounded-2xl border border-forest-900/8 bg-white p-6">
                  <Package className="h-5 w-5 text-gold-600" />
                  <p className="mt-4 font-display text-2xl font-semibold text-forest-950">
                    {guide.shelfLife}
                  </p>
                  <p className="mt-1 text-xs tracking-wide text-ink-500 uppercase">Shelf Life</p>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="bg-forest-900/[0.04] py-24 md:py-32">
        <Container>
          <SectionHeading
            eyebrow="Know the Difference"
            title="Microgreens vs. Sprouts"
            align="center"
            className="mx-auto"
          />
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="h-full">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900/8 text-forest-900">
                <Sprout className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-forest-950">
                Microgreens
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{guide.description}</p>
            </Card>
            <Card className="h-full">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900/8 text-forest-900">
                <Sprout className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-forest-950">Sprouts</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">
                {categoryGuides.sprout.description}
              </p>
            </Card>
          </div>
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed text-ink-500">
            Microgreens are grown in soil and harvested with their first true leaves, while
            sprouts are grown in water and eaten whole, including the root. Both are
            nutrient-dense — they just get there differently.
          </p>
        </Container>
      </section>

      <section className="py-24 md:py-32">
        <Container>
          <SectionHeading
            eyebrow="Packed With Nutrition"
            title="What's Inside Every Leaf"
            align="center"
            className="mx-auto"
          />
          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {keyNutrients.map((n, i) => (
              <Reveal key={n.name} delay={Math.min(i * 0.05, 0.3)}>
                <div className="rounded-xl border border-forest-900/8 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/30 hover:shadow-soft">
                  <h4 className="font-display font-semibold text-forest-950">{n.name}</h4>
                  <p className="mt-2 text-sm text-ink-500">{n.benefit}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-24 md:pb-32">
        <Container>
          <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-2xl border border-gold-500/30 bg-white p-8 text-center md:p-12">
            <h3 className="font-display text-2xl font-semibold text-forest-950">
              Ready to Taste the Difference?
            </h3>
            <p className="max-w-xl text-ink-500">
              Explore our full range of microgreens, or see exactly how we grow them from seed to
              harvest.
            </p>
            <div className="mt-2 flex flex-col gap-4 sm:flex-row">
              <Button href="/products">
                Explore Our Varieties <ArrowRight className="h-4 w-4" />
              </Button>
              <Button href="/how-it-works" variant="outline">
                See How It's Grown
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
