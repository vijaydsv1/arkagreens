import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";

type Block = { heading: string; body: string[] };

function LegalPage({ eyebrow, title, updated, blocks }: { eyebrow: string; title: string; updated: string; blocks: Block[] }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={`Last updated: ${updated}`} />
      <section className="py-16 md:py-24">
        <Container>
          <div className="mx-auto max-w-2xl">
            {blocks.map((b) => (
              <section key={b.heading} className="mb-9">
                <h2 className="font-display text-xl font-semibold text-forest-950">{b.heading}</h2>
                {b.body.map((p) => (
                  <p key={p} className="mt-3 text-base leading-[1.8] text-ink-700">
                    {p}
                  </p>
                ))}
              </section>
            ))}
            <p className="mt-12 text-sm text-ink-500">
              Questions about this page? <Link to="/contact" className="text-forest-900 underline">Contact us</Link>.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}

export function Privacy() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="December 2026"
      blocks={[
        {
          heading: "What we collect",
          body: [
            "When you place an order, create an account, subscribe to our newsletter, send an enquiry or request a subscription, we collect the details you give us, such as your name, email address, phone number and delivery address, and the items you order.",
          ],
        },
        {
          heading: "How we use it",
          body: [
            "We use your information to process and deliver orders, respond to your messages, manage your account, send order updates and, if you opted in, send our newsletter. You can unsubscribe from the newsletter at any time.",
          ],
        },
        {
          heading: "Payments",
          body: [
            "Online payments are handled by Razorpay. We do not store your card, UPI or bank details on our servers.",
          ],
        },
        {
          heading: "Sharing",
          body: [
            "We do not sell your personal information. We share it only with service providers who help us run the business, such as payment and delivery partners, and where the law requires it.",
          ],
        },
        {
          heading: "Your choices",
          body: [
            "You can ask us to access, correct or delete the personal information we hold about you by contacting us using the details on our Contact page.",
          ],
        },
      ]}
    />
  );
}

export function Terms() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      updated="December 2026"
      blocks={[
        {
          heading: "Using this website",
          body: [
            "By using this website and placing an order, you agree to these terms. Please read them together with our Privacy Policy.",
          ],
        },
        {
          heading: "Products and availability",
          body: [
            "Our products are fresh and perishable, so availability can change. We will contact you if an item you ordered is unavailable. Product images are for illustration, and the appearance of fresh produce can vary slightly.",
          ],
        },
        {
          heading: "Pricing and payment",
          body: [
            "Prices are shown in Indian rupees. Delivery charges, if any, are confirmed with you before delivery. You can pay online through Razorpay or submit a pay-later order inquiry, which we confirm with you directly.",
          ],
        },
        {
          heading: "Delivery and quality",
          body: [
            "We aim to deliver fresh products promptly within our delivery area. Delivery times are estimates and may vary by location. If your order arrives damaged or not fresh, please contact us as soon as possible with details so that we can look into it.",
          ],
        },
        {
          heading: "Health information",
          body: [
            "Information on this website is for general education and is not medical advice. Please consult a qualified health professional about your diet, especially if you are pregnant, have a medical condition or take medication.",
          ],
        },
        {
          heading: "Changes",
          body: ["We may update these terms from time to time. The latest version will always be shown on this page."],
        },
      ]}
    />
  );
}
