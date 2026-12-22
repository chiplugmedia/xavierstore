export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    question: 'Is it safe for my account?',
    answer:
      'Yes. We never ask for your password—only the public link to your post or profile. Delivery is paced to look natural and keep your account safe.',
  },
  {
    question: 'How fast does it arrive?',
    answer:
      'Most orders begin within a few minutes after checkout and complete automatically. You can track live progress anytime in My orders.',
  },
  {
    question: "What if my order isn't delivered?",
    answer:
      'If an order cannot be completed in full, any undelivered portion is automatically refunded to your account balance with no extra steps required.',
  },
  {
    question: 'How do I pay?',
    answer:
      'You can fund your wallet using Mobile money, Bank transfer, Card, or Crypto. Your balance updates immediately so you can place orders right away.',
  },
];
