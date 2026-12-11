import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow && (
        <span
          className={cn(
            "mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5",
            tone === "dark" ? "border-forest-900/10 bg-forest-900/[0.04]" : "border-cream/15 bg-cream/5",
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
          <span className={cn("eyebrow", tone === "light" && "text-gold-300")}>{eyebrow}</span>
        </span>
      )}
      <h2
        className={cn(
          "text-3xl md:text-4xl font-semibold leading-tight",
          tone === "dark" ? "text-forest-950" : "text-cream",
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-5 text-base md:text-lg leading-relaxed",
            tone === "dark" ? "text-ink-500" : "text-cream/75",
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
