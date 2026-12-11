// The three in-person workshop tiers are admin-managed and DB-backed now
// (see backend/app/models.py Workshop, fetched via fetchWorkshops() in
// src/pages/Workshops.tsx) -- only the online session and the static
// supporting content below remain here.

export const onlineWorkshop = {
  name: "Live Online Session",
  duration: "1–2 Hours",
  tagline: "A condensed theory and practical walkthrough, live online — seed sourcing, growing conditions, and harvesting covered start to end.",
  topics: [
    "Live theory session with Q&A",
    "Practical demo: seed to harvest",
    "Growing conditions and setup guidance",
    "Recording shared after the session",
  ],
};

export const whyAttend = [
  {
    title: "Hands-On Training",
    description: "Real practice growing, harvesting, and packaging microgreens — not just slides.",
  },
  {
    title: "Business Strategy Included",
    description: "Beyond growing: pricing, packaging, and selling into restaurants, cafés, and local markets.",
  },
  {
    title: "Low-Investment to Start",
    description: "Microgreens are one of the most accessible ways to begin a sustainable growing venture at home.",
  },
  {
    title: "Advanced Techniques",
    description: "Explore hydroponic cultivation, organic growing methods, and space-efficient urban setups.",
  },
];

export const learningSteps = [
  {
    title: "Understanding Microgreens",
    description: "The science behind microgreens, their nutrition, and the varieties in highest demand.",
  },
  {
    title: "Setting Up Your Grow Space",
    description: "Soil-based and hydroponic methods, trays, growing medium, and lighting for indoor or outdoor setups.",
  },
  {
    title: "Harvesting, Packaging & Storage",
    description: "When and how to harvest for peak freshness, and how to package and store for quality.",
  },
  {
    title: "Selling What You Grow",
    description: "Identifying buyers — restaurants, cafés, gyms, dietitians — and pricing, branding, and marketing basics.",
  },
  {
    title: "Scaling Up",
    description: "What's involved in moving from a home setup to commercial-scale, multi-variety production.",
  },
];

export const audiences = [
  "Home growers & hobby gardeners",
  "Aspiring entrepreneurs",
  "Career changers",
  "College students",
  "Corporate teams",
  "Chefs & restaurant owners",
  "Nutritionists & dietitians",
  "Fitness & wellness professionals",
  "Homemakers",
  "Retirees",
];

export const workshopFaqs = [
  {
    question: "Do I need prior farming experience?",
    answer:
      "No — the Beginner level assumes no prior experience and starts from the fundamentals. Intermediate and Advanced build on that foundation.",
  },
  {
    question: "Where can I sell microgreens after learning to grow them?",
    answer:
      "Common channels include restaurants and cafés, organic grocery stores, juice bars, fitness centers, and direct-to-consumer subscriptions — covered in the Grow & Sell and Business Blueprint levels.",
  },
  {
    question: "Can I attend online instead of in person?",
    answer:
      "Yes — alongside the in-person multi-day tiers in Bangalore, we offer a condensed 1–2 hour live online session covering the same seed-to-harvest fundamentals.",
  },
  {
    question: "Do you run workshops for companies, colleges, or groups?",
    answer:
      "Yes — we tailor sessions for corporate teams, college groups, and institutions of any size. Reach out via the Contact page to plan one.",
  },
];
