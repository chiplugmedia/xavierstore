import { Wallet, Rocket, Smartphone, User, Package, HelpCircle } from 'lucide-react';

/* Shared support data: used by the Support page and the chat widget. */

export const CATEGORIES = [
  { id: 'order', label: 'An order', icon: Package },
  { id: 'deposit', label: 'Deposit / wallet', icon: Wallet },
  { id: 'boost', label: 'Boost', icon: Rocket },
  { id: 'number', label: 'Numbers', icon: Smartphone },
  { id: 'account', label: 'My account', icon: User },
  { id: 'other', label: 'Something else', icon: HelpCircle },
] as const;

export const PRIORITIES = [
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'Urgent' },
] as const;

export const FAQ_GROUPS = ['All', 'Wallet', 'Boost', 'Accounts', 'Numbers', 'Security'] as const;
export type FaqGroup = (typeof FAQ_GROUPS)[number];

export const FAQS: { group: Exclude<FaqGroup, 'All'>; q: string; a: string }[] = [
  {
    group: 'Wallet',
    q: 'How do I add money to my wallet?',
    a: 'Go to Add Funds and transfer to your personal bank account number shown there. Your wallet is credited automatically once the bank confirms the transfer — usually within a few minutes.',
  },
  {
    group: 'Wallet',
    q: 'I sent money but my wallet was not credited.',
    a: 'Bank transfers can sometimes take up to 30 minutes. If it has been longer, submit a ticket under “Deposit / wallet” with the amount, the time you sent it and the sending bank. Never send your PIN or password.',
  },
  {
    group: 'Wallet',
    q: 'Can I withdraw my wallet balance?',
    a: 'Wallet funds are for buying services on the platform. If you have a special case, open a ticket and our team will review it.',
  },
  {
    group: 'Boost',
    q: 'How long does a boost order take to start?',
    a: 'Most boost orders start within minutes, but some services take a few hours depending on the amount ordered. You can follow progress in Orders.',
  },
  {
    group: 'Boost',
    q: 'Why did my Instagram followers order not complete?',
    a: 'Before ordering Instagram followers, turn off «Flag for review»: Settings and activity → Follow and invite friends → turn off «Flag for review». Also make sure the account is public and the link is correct.',
  },
  {
    group: 'Boost',
    q: 'What happens if an order is only partly delivered?',
    a: 'If a boost order can only be partly delivered, the undelivered part is refunded to your wallet automatically.',
  },
  {
    group: 'Accounts',
    q: 'Where do I find the login details of an account I bought?',
    a: 'Open Orders and tap the account order. The login details are shown there and you can copy them. Change the password and recovery details as soon as you log in.',
  },
  {
    group: 'Accounts',
    q: 'The account I bought does not work.',
    a: 'Submit a ticket under “An order” within 24 hours and include the order reference. Do not change anything on the account before our team checks it.',
  },
  {
    group: 'Numbers',
    q: 'How do virtual numbers work?',
    a: 'Pick a country and an app, get a number, then enter it on the app’s sign-up screen. The SMS code appears on the Buy Number page. Each number is valid for 20 minutes.',
  },
  {
    group: 'Numbers',
    q: 'I did not receive the SMS code. Will I be charged?',
    a: 'No. You can cancel after 2 minutes for an instant refund, or wait — if no code arrives within 20 minutes the money goes back to your wallet automatically.',
  },
  {
    group: 'Numbers',
    q: 'Can I use the same number again later?',
    a: 'No. Numbers are for one-time verification only and stop working after the code is received or the time runs out.',
  },
  {
    group: 'Security',
    q: 'How do I keep my account safe?',
    a: 'Set a transaction PIN, use a strong password and turn on Biometrics in Security Settings. Our team will never ask for your password, PIN or OTP.',
  },
  {
    group: 'Security',
    q: 'I forgot my transaction PIN.',
    a: 'Go to Security Settings → Transaction PIN to reset it. If you can’t, submit a ticket under “My account”.',
  },
];

