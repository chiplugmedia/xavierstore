import React, { useEffect } from 'react';
import { setPageTitle, useSiteName, withSiteName } from '../../components/brand/BrandLogo';
import { LegalPageLayout, LegalSection } from '../../components/legal/LegalPageLayout';

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    summary: 'Agreement to platform rules',
    paragraphs: [
      'By creating an account, funding your wallet, or placing any order on Xavierstore, you agree to be bound by these Terms & Conditions and all applicable laws.',
      'If you do not agree with any part of these terms, you must discontinue using our services immediately.',
    ],
  },
  {
    id: 'services',
    title: 'Scope of Services',
    summary: 'SMM, accounts, OTP numbers & VTU',
    paragraphs: [
      'Xavierstore provides automated social media engagement boosts, verified social/email accounts, temporary & rental virtual numbers for SMS verification, and VTU/utility bill payments (airtime, data, electricity, exam pins, and cable TV).',
    ],
    bullets: [
      'Delivery speeds and retention estimates are displayed per service and may vary based on third-party platform updates.',
      'Virtual numbers are strictly for legitimate verification and must not be used for unlawful activity.',
      'VTU & utility transactions are processed immediately upon confirmation.',
    ],
  },
  {
    id: 'accounts',
    title: 'User Accounts & Security',
    summary: 'Your responsibility for credentials',
    paragraphs: [
      'You are responsible for maintaining the confidentiality of your Xavierstore login credentials, API keys, and transaction PINs.',
      'Any activity or order placed through your authenticated session or API key is deemed authorized by you.',
    ],
  },
  {
    id: 'wallet-refunds',
    title: 'Wallet Funding & Refunds',
    summary: 'Automated escrow & balance returns',
    paragraphs: [
      'All orders are paid from your Xavierstore wallet balance. Funds deposited via Mobile Money, Bank Transfer, Card, or Crypto are non-withdrawable once credited, except where required by law.',
      'If an order cannot be fulfilled in full, any undelivered portion is automatically refunded back to your Xavierstore wallet balance.',
    ],
  },
  {
    id: 'prohibited-use',
    title: 'Prohibited Conduct',
    summary: 'Acceptable use policy',
    paragraphs: [
      'You agree not to misuse Xavierstore services, attempt to exploit API endpoints, submit fraudulent chargebacks, or use our platform to distribute spam, malware, or illegal content.',
    ],
    bullets: [
      'Accounts found engaging in chargeback abuse or fraud will be permanently suspended.',
      'We reserve the right to refuse service or cancel orders that violate platform safety rules.',
    ],
  },
  {
    id: 'api-resellers',
    title: 'Developer API & Resellers',
    summary: 'Automated integrations',
    paragraphs: [
      'Resellers using our v2 API must ensure their end-users comply with these Terms. Rate limits, IP allowlists, and daily spend caps are provided to protect your balance.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of Liability',
    summary: 'Service warranties',
    paragraphs: [
      'Xavierstore is not affiliated with Instagram, TikTok, Facebook, YouTube, X, WhatsApp, or Telegram. While we use safe delivery methods, third-party platform policy changes are outside our control.',
    ],
  },
  {
    id: 'changes',
    title: 'Updates to Terms',
    summary: 'Continuous improvements',
    paragraphs: [
      'We may update these Terms & Conditions from time to time. Continued use of Xavierstore after updates take effect constitutes acceptance of the revised terms.',
    ],
  },
];

export function Terms() {
  const site = useSiteName();
  useEffect(() => {
    setPageTitle('Terms & Conditions');
  }, []);

  return (
    <LegalPageLayout
      eyebrow="LEGAL · TERMS OF SERVICE"
      title="Terms &"
      highlightTitle="Conditions"
      subtitle={withSiteName(`Clear, straightforward rules governing your use of Xavierstore's social media growth tools, verified accounts, virtual numbers, and bill payment services.`, site)}
      lastUpdated="December 2026"
      readTime="4 min read"
      sections={JSON.parse(withSiteName(JSON.stringify(TERMS_SECTIONS), site))}
      alternateLink={{ label: 'Read Privacy Policy', to: '/privacy' }}
    />
  );
}

export default Terms;
