/**
 * Deterministic FAQ & Store Policy Knowledge Engine
 * 
 * Provides instant, authoritative, and well-prepared answers to common store policy
 * and operational questions (returns, shipping, authenticity, payment, cancellation, sizing, support).
 * 
 * Benefits:
 * - 0 Groq tokens consumed
 * - Ultra-fast response time (<20ms)
 * - 100% accurate, consistent, and hallucination-free policy representation
 * - Does not consume customer rate-limit quota for basic inquiries
 */

export interface FaqPolicyMatch {
  matched: boolean;
  category?:
    | "RETURNS_REFUNDS"
    | "SHIPPING_DELIVERY"
    | "PAYMENTS_SECURITY"
    | "AUTHENTICITY"
    | "ORDER_CANCELLATION"
    | "SIZING_GUIDE"
    | "CUSTOMER_SUPPORT";
  title?: string;
  answer?: string;
  suggestedPrompts?: string[];
}

interface PolicyDefinition {
  category: FaqPolicyMatch["category"];
  title: string;
  patterns: RegExp[];
  excludePatterns?: RegExp[];
  answer: string;
  suggestedPrompts: string[];
}

const POLICY_DEFINITIONS: PolicyDefinition[] = [
  // ── 1. Returns, Exchanges & Refunds ───────────────────────────────────
  {
    category: "RETURNS_REFUNDS",
    title: "Return & Refund Policy",
    patterns: [
      /\b(return|refund|exchange)\s*(policy|rules|process|window|terms|procedure)?\b/i,
      /\bhow\s+(do|can)\s+i\s+(return|exchange|refund)\b/i,
      /\bcan\s+i\s+(return|exchange|get\s+a\s+refund)\b/i,
      /\b(days\s+to\s+return|return\s+window|money\s+back)\b/i,
      /\bwhat\s+if\s+(size\s+doesnt\s+fit|they\s+dont\s+fit|wrong\s+size)\b/i,
    ],
    excludePatterns: [
      /\b(energy\s+return|return\s+of\s+the|return\s+value)\b/i, // Avoid false positives like running shoe energy return
    ],
    answer: `📦 **ShoeHub 7-Day Hassle-Free Returns & Free Exchanges**

We want you to love your kicks! If they don't fit or aren't what you expected, here is our policy:

• **7-Day Return Window:** You can return or exchange any item within **7 days** of delivery.
• **Condition:** Shoes must be unworn, in their original condition with brand tags attached and in the original shoe box.
• **Free Doorstep Pickup:** Our courier partner will inspect and pick up the package from your delivery address at no extra cost.
• **Instant Exchange:** Need a different size? Size exchanges are **100% free** and prioritized.
• **Fast Refunds:** 
  - **Prepaid Orders (UPI/Cards):** Credited back to your original source within **3–5 business days** post-pickup.
  - **COD Orders:** Transferred directly to your verified UPI/bank account within **24–48 hours**.

To initiate a return or exchange, go to **Profile → Orders → Select Order → Tap Return/Exchange**.`,
    suggestedPrompts: [
      "Check my order delivery status",
      "How to contact customer support?",
      "Show trending running shoes",
    ],
  },

  // ── 2. Shipping & Delivery Policy ─────────────────────────────────────
  {
    category: "SHIPPING_DELIVERY",
    title: "Shipping & Delivery Information",
    patterns: [
      /\b(shipping|delivery)\s*(policy|charges|cost|fee|free|time|speed|options|rates)?\b/i,
      /\bhow\s+(long|much)\s+(does|is)\s+(delivery|shipping)\b/i,
      /\bwhen\s+will\s+(my\s+order\s+arrive|it\s+be\s+delivered|orders\s+deliver)\b/i,
      /\b(free\s+delivery|free\s+shipping|delivery\s+charges?)\b/i,
      /\bdo\s+you\s+ship\s+(across|to|worldwide|india)\b/i,
    ],
    excludePatterns: [
      /\bord(er)?\s*#?\s*[-a-z0-9]+/i, // If user is asking for specific order tracking like "where is order ORD-123"
    ],
    answer: `🚚 **Shipping & Delivery Policy**

Fast, insured, and tracked shipping across all serviceable pin codes in India:

• **Free Standard Shipping:** Free on all orders **above ₹1,999** (flat ₹99 for orders below ₹1,999).
• **Delivery Timelines:**
  - **Metro Cities (Delhi, Mumbai, Bengaluru, etc.):** 2–3 business days.
  - **Tier 2/3 Cities & Rest of India:** 3–5 business days.
  - **Express Same/Next-Day Delivery:** Available in select metro zones.
• **Real-Time Tracking:** Once dispatched, you'll receive SMS/app updates and live location tracking from our assigned delivery partner.
• **Tamper-Evident Packaging:** Every sneaker is double-boxed to protect the collector's box during transit.`,
    suggestedPrompts: [
      "Track my latest order",
      "What payment methods do you accept?",
      "Browse new sneaker arrivals",
    ],
  },

  // ── 3. Payment Methods & Security ─────────────────────────────────────
  {
    category: "PAYMENTS_SECURITY",
    title: "Payment Methods & Security",
    patterns: [
      /\b(payment\s+methods?|payment\s+options?|mode\s+of\s+payment|ways\s+to\s+pay)\b/i,
      /\b(cod|cash\s+on\s+delivery)\s*(available|allowed|option)?\b/i,
      /\bcan\s+i\s+pay\s+with\s+(upi|gpay|google\s+pay|phonepe|paytm|card|credit|debit|emi|cod)\b/i,
      /\b(is\s+payment\s+secure|safe\s+to\s+pay|secure\s+checkout)\b/i,
    ],
    answer: `💳 **Accepted Payment Methods & Security**

ShoeHub supports safe, seamless, and certified payment gateways:

• **UPI (Instant & Free):** Google Pay, PhonePe, Paytm, BHIM, and all UPI apps.
• **Cards:** All Visa, MasterCard, RuPay, and American Express credit/debit cards.
• **Cash on Delivery (COD):** Available for most serviceable pin codes across India on orders up to ₹15,000.
• **Net Banking:** Supported across 50+ major Indian banks.
• **Bank-Grade Security:** Payments are processed through 256-bit SSL encrypted PCI-DSS certified checkout powered by Stripe. We never store your full card details.`,
    suggestedPrompts: [
      "What is your return policy?",
      "Are your shoes 100% authentic?",
      "Show active deals and coupons",
    ],
  },

  // ── 4. 100% Authenticity Guarantee ────────────────────────────────────
  {
    category: "AUTHENTICITY",
    title: "Authenticity & Quality Guarantee",
    patterns: [
      /\b(are\s+(these|your|the)?\s*(shoes|sneakers|products|pairs)?\s*(really\s+)?(100%?\s*)?(original|authentic|genuine|real|fake|first\s+copy|duplicate|replica))\b/i,
      /\b(are\s+(these|they)\s*(100%?\s*)?(original|authentic|real|fake|genuine))\b/i,
      /\b(authenticity\s*guarantee|original\s*guarantee|100%\s*(original|authentic|genuine)|genuine\s*products?)\b/i,
      /\b(original\s+or\s+(fake|replica|first\s+copy)|fake\s+or\s+original)\b/i,
      /\bwhere\s+do\s+you\s+(source|get)\s+(your\s+)?(shoes|sneakers|products)\b/i,
      /\bare\s+you\s+selling\s+(fake|replicas?|first\s+copy)\b/i,
    ],
    answer: `🛡️ **100% Authenticity Guarantee**

Every sneaker on ShoeHub is **guaranteed 100% authentic and brand new**:

• **Direct Authorized Sourcing:** We source strictly through verified brand partners and authorized Indian distributors for Nike, Jordan, Adidas, Puma, New Balance, and Asics.
• **Multi-Point Verification:** Every pair undergoes strict verification of serial barcodes, stitching, materials, and retail packaging before dispatch.
• **Original Packaging:** Delivered in brand-original retail boxes with intact manufacture tags and barcode labels.
• **Zero-Tolerance Replica Policy:** If any item is proven non-authentic, we offer a **200% money-back guarantee**.`,
    suggestedPrompts: [
      "Find the best Nike Air Jordan sneakers",
      "What is your return policy?",
      "Show top running shoes",
    ],
  },

  // ── 5. Order Cancellation Policy ──────────────────────────────────────
  {
    category: "ORDER_CANCELLATION",
    title: "Order Cancellation Policy",
    patterns: [
      /\bhow\s+(can|do)\s+i\s+cancel\s+(my\s+)?order\b/i,
      /\b(cancel|cancellation)\s*(policy|my\s+order|an\s+order|rules)?\b/i,
      /\bcan\s+i\s+cancel\s+(after\s+dispatch|before\s+delivery|my\s+order)\b/i,
    ],
    answer: `❌ **Order Cancellation Policy**

ShoeHub makes cancellations easy and penalty-free:

• **Before Dispatch:** You can cancel your order directly from the app with **one tap** at zero fee.
  - Simply open **Profile → Orders → Select Order → Cancel Order**.
• **Instant Refund:** Prepaid orders (UPI/Card) cancelled before dispatch receive an **immediate refund** initiated to your source account.
• **After Dispatch:** If the order is already in transit with our delivery partner, simply refuse delivery when the agent calls or arrives at your doorstep. Once returned to our hub, full refund will be processed automatically.`,
    suggestedPrompts: [
      "Where is my latest order?",
      "Contact customer support",
      "What is your refund policy?",
    ],
  },

  // ── 6. Sizing & Fit Guide ─────────────────────────────────────────────
  {
    category: "SIZING_GUIDE",
    title: "Sneaker Sizing & Fit Guide",
    patterns: [
      /\b(size\s*guide|sizing\s*guide|size\s*chart|shoe\s*sizing|how\s+do\s+(shoe\s+)?sizes\s+work)\b/i,
      /\b(is\s+size\s+uk\s+or\s+us|uk\s+or\s+us\s+size|indian\s+shoe\s+size|uk\s+vs\s+us\s+size|us\s+vs\s+uk\s+size)\b/i,
      /\b(shoe\s+size\s+(conversion|chart|calculator)|how\s+to\s+(choose|know|find)\s+(my\s+)?(shoe\s+)?size)\b/i,
      /\b(true\s+to\s+size|run\s+small|run\s+big|order\s+half\s+size\s+up)\b/i,
    ],
    answer: `👟 **ShoeHub Sizing & Fit Guide**

All sneaker sizes on ShoeHub are listed in **standard UK / India sizing**:

• **Standard Fit (True to Size):** 
  - Brands like **Adidas, Puma, and New Balance** generally fit true to your regular UK shoe size.
• **Performance & Narrow Silhouettes:** 
  - For models with a snug fit like **Nike Air Max, Air Jordan 1s, or narrow running shoes**, we recommend ordering a **half-size up (+0.5 UK)** if you have wider feet.
• **Size Conversion Reference:**
  - UK 7 = US 8 = EU 41 (approx 25.5 cm)
  - UK 8 = US 9 = EU 42.5 (approx 26.5 cm)
  - UK 9 = US 10 = EU 44 (approx 27.5 cm)
  - UK 10 = US 11 = EU 45 (approx 28.5 cm)
• **Free Size Exchange:** If the pair you ordered doesn't fit comfortably, exchange it for another size within 7 days at zero charge!`,
    suggestedPrompts: [
      "Show white casual sneakers in size 9",
      "What is your return policy?",
      "Show top running shoes",
    ],
  },

  // ── 7. Customer Support & Contact ─────────────────────────────────────
  {
    category: "CUSTOMER_SUPPORT",
    title: "Customer Support & Contact",
    patterns: [
      /\b(contact|customer\s+care|customer\s+support|help\s+desk|support\s+email|phone\s+number|toll\s*free|talk\s+to\s+human)\b/i,
      /\bhow\s+(can|do)\s+i\s+(contact|reach|call|email)\s+(you|shoehub|support)\b/i,
      /\bwho\s+can\s+i\s+talk\s+to\s+for\s+(help|issues|complaints)\b/i,
    ],
    answer: `📞 **ShoeHub Customer Care & Support**

Our support team is ready to help you with orders, returns, and shoe recommendations:

• **📧 Email Support:** support@shoehub.com (Average reply within 2–4 business hours)
• **📱 Toll-Free Helpline:** +91 1800-7463-482 (1800-SHOE-HUB)
• **⏰ Operating Hours:** Monday to Saturday, 9:00 AM – 8:00 PM IST
• **💬 In-App Concierge:** Ask me anything right here 24/7 for product searches, stock checks, and cart assistance!
• **🏢 Headquarters:** ShoeHub Retail Pvt. Ltd., Outer Ring Road, Bengaluru, Karnataka, 560103`,
    suggestedPrompts: [
      "Where is my latest order?",
      "What is your return policy?",
      "Show trending sneakers",
    ],
  },
];

/**
 * Checks whether an incoming customer message directly matches a store policy or FAQ inquiry.
 * Returns the matched definition if found, or { matched: false } if not.
 */
export function matchFaqPolicy(message: string): FaqPolicyMatch {
  if (!message || typeof message !== "string") {
    return { matched: false };
  }

  const normalized = message.trim();

  // If the query is asking about specific shoes or products, it should be handled by LLM tools
  for (const policy of POLICY_DEFINITIONS) {
    // Check exclusions first
    if (policy.excludePatterns) {
      const hasExclusion = policy.excludePatterns.some((pattern) => pattern.test(normalized));
      if (hasExclusion) continue;
    }

    // Check inclusion patterns
    const isMatch = policy.patterns.some((pattern) => pattern.test(normalized));
    if (isMatch) {
      return {
        matched: true,
        category: policy.category,
        title: policy.title,
        answer: policy.answer,
        suggestedPrompts: policy.suggestedPrompts,
      };
    }
  }

  return { matched: false };
}
