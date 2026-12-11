import type { ReactNode } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/Container";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-forest-950 pb-20 pt-36 md:pb-28 md:pt-44">
      <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.15]" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-forest-600/20 blur-3xl" />
      <Container className="relative">
        <Reveal>
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-4 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            <span className="eyebrow text-gold-400">{eyebrow}</span>
          </span>
          <h1 className="max-w-2xl font-display text-4xl font-semibold leading-tight text-cream md:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-cream/70">{description}</p>
          )}
          {children}
        </Reveal>
      </Container>
    </section>
  );
}
