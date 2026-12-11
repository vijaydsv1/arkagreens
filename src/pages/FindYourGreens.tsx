import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { Button } from "@/components/ui/Button";
import { fetchProducts, type Product } from "@/lib/api";
import { ProductCard } from "@/pages/Products";
import { cn } from "@/lib/utils";

type Answers = { goal?: string; flavor?: string; use?: string };

const questions = [
  {
    key: "goal" as const,
    title: "What do you want from your greens?",
    options: [
      { value: "immunity", label: "Stronger immunity" },
      { value: "energy", label: "Everyday energy" },
      { value: "digest", label: "Gut and digestion" },
      { value: "detox", label: "Detox and cleansing" },
    ],
  },
  {
    key: "flavor" as const,
    title: "Which flavour do you enjoy?",
    options: [
      { value: "mild", label: "Mild and sweet" },
      { value: "peppery", label: "Peppery and bold" },
      { value: "herby", label: "Fresh and herby" },
      { value: "any", label: "Surprise me" },
    ],
  },
  {
    key: "use" as const,
    title: "How will you use them?",
    options: [
      { value: "salad", label: "Salads and bowls" },
      { value: "smoothie", label: "Smoothies and juices" },
      { value: "garnish", label: "Garnish and cooking" },
      { value: "any", label: "A bit of everything" },
    ],
  },
];

// Variety names are matched against the live catalogue, so anything missing
// from the shop is simply skipped.
const byGoal: Record<string, string[]> = {
  immunity: ["Broccoli", "Radish", "Onion", "Roselle", "Garlic"],
  energy: ["Wheatgrass", "Sunflower", "Pea Shoots", "Beetroot", "Chia"],
  digest: ["Fenugreek", "Cabbage", "Kohlrabi", "Mung Bean", "Alfalfa"],
  detox: ["Wheatgrass", "Cilantro", "Arugula", "Cauliflower", "Kale"],
};
const byFlavor: Record<string, string[]> = {
  mild: ["Sunflower", "Pea Shoots", "Lettuce", "Sweet Corn", "Carrot", "Spinach"],
  peppery: ["Radish", "Purple Radish", "Arugula", "Mustard", "Garlic", "Onion"],
  herby: ["Basil", "Cilantro", "Chives", "Celery", "Amaranthus Red"],
};
const byUse: Record<string, string[]> = {
  salad: ["Sunflower", "Pea Shoots", "Radish", "Arugula", "Lettuce"],
  smoothie: ["Wheatgrass", "Spinach", "Kale", "Pea Shoots", "Sweet Corn"],
  garnish: ["Amaranthus Red", "Purple Radish", "Basil", "Chives", "Cilantro"],
};

function recommend(products: Product[], a: Answers) {
  const scores = new Map<string, number>();
  const add = (names: string[] | undefined, weight: number) =>
    names?.forEach((n) => scores.set(n, (scores.get(n) ?? 0) + weight));
  add(a.goal ? byGoal[a.goal] : undefined, 3);
  add(a.flavor ? byFlavor[a.flavor] : undefined, 2);
  add(a.use ? byUse[a.use] : undefined, 1);
  return products
    .filter((p) => p.category !== "kit" && p.stock_quantity > 0 && scores.has(p.name))
    .sort((x, y) => (scores.get(y.name) ?? 0) - (scores.get(x.name) ?? 0))
    .slice(0, 4);
}

export function FindYourGreens() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetchProducts().then(setProducts).catch(() => setProducts([]));
  }, []);

  const done = step >= questions.length;
  const results = useMemo(() => (done ? recommend(products, answers) : []), [done, products, answers]);
  const q = questions[step];

  function pick(value: string) {
    setAnswers((a) => ({ ...a, [q.key]: value }));
    setStep((s) => s + 1);
  }

  return (
    <>
      <PageHero
        eyebrow="Personalised"
        title={<>Find Your Microgreen</>}
        description="Answer three quick questions and we will suggest the varieties that suit you best."
      />
      <section className="py-20 md:py-28">
        <Container>
          <div className="mx-auto max-w-3xl">
            {!done ? (
              <div>
                <div className="mb-8 flex items-center gap-2" aria-label={`Question ${step + 1} of ${questions.length}`}>
                  {questions.map((_, i) => (
                    <span
                      key={i}
                      className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-forest-900" : "bg-forest-900/10")}
                    />
                  ))}
                </div>
                <h2 className="font-display text-2xl font-semibold text-forest-950 md:text-3xl">{q.title}</h2>
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {q.options.map((o) => (
                    <button
                      key={o.value}
                      onClick={() => pick(o.value)}
                      className={cn(
                        "rounded-2xl border bg-white p-6 text-left text-base font-medium text-forest-950 transition-all hover:-translate-y-0.5 hover:border-forest-900 hover:shadow-soft",
                        answers[q.key] === o.value ? "border-forest-900" : "border-forest-900/12",
                      )}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
                {step > 0 && (
                  <button
                    onClick={() => setStep((s) => s - 1)}
                    className="mt-8 inline-flex items-center gap-2 text-sm text-ink-500 hover:text-forest-900"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                )}
              </div>
            ) : (
              <div>
                <p className="eyebrow">Your matches</p>
                <h2 className="mt-3 font-display text-2xl font-semibold text-forest-950 md:text-3xl">
                  Greens picked for you
                </h2>
                {results.length === 0 ? (
                  <p className="mt-6 text-ink-500">
                    We could not load matches right now. Browse the full range instead.
                  </p>
                ) : (
                  <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                    {results.map((p) => (
                      <ProductCard key={p.id} item={p} />
                    ))}
                  </div>
                )}
                <div className="mt-10 flex flex-wrap gap-4">
                  <Button href="/products">
                    Browse All Products <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStep(0);
                      setAnswers({});
                    }}
                  >
                    <RotateCcw className="h-4 w-4" /> Start Over
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
