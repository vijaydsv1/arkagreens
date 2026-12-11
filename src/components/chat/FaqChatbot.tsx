import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { findBestFaqMatch } from "@/lib/faqMatch";

type Message = { role: "user" | "bot"; text: string };

const GREETING: Message = {
  role: "bot",
  text: "Hi! I'm the Arka Greens FAQ assistant. Ask me about our products, delivery, or growing microgreens — I'll answer from our FAQ.",
};

const FALLBACK =
  "I don't have an answer for that in our FAQ yet. Check the full FAQ page, or reach out on the Contact page and our team will help directly.";

export function FaqChatbot() {
  const [open, setOpen] = useState(false);
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function handleToggle() {
    setOpen((v) => !v);
    setHasOpenedOnce(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question) return;

    const match = findBestFaqMatch(question);
    const reply: Message = { role: "bot", text: match ? match.faq.answer : FALLBACK };

    setMessages((prev) => [...prev, { role: "user", text: question }, reply]);
    setInput("");
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-[28rem] w-[22rem] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-forest-900/10 bg-white shadow-soft"
          >
            <div className="flex items-center justify-between bg-forest-950 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-400/15 text-gold-400">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-semibold text-cream">Arka Greens</p>
                  <p className="text-[11px] text-cream/60">FAQ Assistant</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="text-cream/70 transition-colors hover:text-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-cream/40 p-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <p
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "rounded-br-sm bg-forest-900 text-cream"
                        : "rounded-bl-sm border border-forest-900/8 bg-white text-ink-700"
                    }`}
                  >
                    {m.text}
                  </p>
                </div>
              ))}
              {messages.length <= 1 && (
                <p className="px-1 text-xs text-ink-500">
                  Try: &ldquo;What are microgreens?&rdquo; or &ldquo;How long does delivery
                  take?&rdquo;
                </p>
              )}
            </div>

            <div className="border-t border-forest-900/8 p-3">
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 rounded-full border border-forest-900/15 bg-white px-4 py-2 text-sm text-forest-950 placeholder-ink-300 outline-none focus:border-gold-500"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-900 text-cream transition-colors hover:bg-forest-800"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <p className="mt-2 text-center text-[11px] text-ink-300">
                Answers come from our{" "}
                <Link to="/faq" className="underline hover:text-forest-900">
                  FAQ page
                </Link>
                .
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!open && !hasOpenedOnce && (
        <motion.span
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1, duration: 0.4 }}
          className="rounded-full bg-white px-4 py-2 text-sm font-medium text-forest-950 shadow-soft"
        >
          Ask me anything
        </motion.span>
      )}

      <motion.button
        onClick={handleToggle}
        aria-label={open ? "Close chat assistant" : "Open chat assistant"}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-forest-900 text-cream shadow-[0_15px_35px_-10px_rgba(14,31,22,0.6)] transition-colors hover:bg-forest-800"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? "close" : "chat"}
            initial={{ opacity: 0, rotate: -45 }}
            animate={{ opacity: 1, rotate: 0 }}
            exit={{ opacity: 0, rotate: 45 }}
            transition={{ duration: 0.15 }}
          >
            {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
