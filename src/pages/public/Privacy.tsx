import React, { useEffect } from 'react';
import { setPageTitle, useSiteName, withSiteName } from '../../components/brand/BrandLogo';
import { LegalPageLayout, LegalSection } from '../../components/legal/LegalPageLayout';

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'overview',
    title: 'Privacy Commitment',
    summary: 'Zero password policy',
    paragraphs: [
      'At Xavierstore, your privacy comes first. We never ask for your social media passwords — only the public link or username needed to deliver your order.',
      'This Privacy Policy explains what information we collect, how we use it, and how we protect your data.',
    ],
  },
  {
    id: 'data-collected',
    title: 'Information We Collect',
    summary: 'Minimal data required to operate',
    paragraphs: [
      'We collect only the information necessary to create your account, process wallet funding, and fulfill your orders:',
    ],
    bullets: [
      'Account details: name, username, email address, and phone number.',
      'Order metadata: target links, service IDs, quantities, and delivery status.',
      'Payment references: transaction IDs from our payment processors (we do not store full card numbers).',
      'Device & security logs: IP address and browser session data for fraud prevention.',
    ],
  },
  {
    id: 'how-we-use',
    title: 'How We Use Your Data',
    summary: 'Service delivery & security',
    paragraphs: [
      'Your information is used strictly to operate Xavierstore, deliver your boosts, accounts, OTPs, and VTU/bill payments, send order/verification notifications, and prevent unauthorized access.',
    ],
  },
  {
    id: 'data-sharing',
    title: 'Data Sharing & Third Parties',
    summary: 'We never sell your data',
    paragraphs: [
      'We do not sell, rent, or trade your personal information with marketers or third parties.',
      'Only the minimum order parameters (such as a public post link or phone service code) are transmitted to fulfillment providers and payment gateways to complete your request.',
    ],
  },
  {
    id: 'security',
    title: 'Security & Encryption',
    summary: 'Protecting your wallet & identity',
    paragraphs: [
      'All traffic between your browser and Xavierstore is encrypted via TLS/HTTPS. Passwords are hashed using industry-standard algorithms, and optional biometric/passkey login is supported for enhanced security.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies & Local Storage',
    summary: 'Session & theme preferences',
    paragraphs: [
      'We use essential cookies and local storage to keep you signed in, remember your light/dark theme preference, and protect against automated abuse.',
    ],
  },
  {
    id: 'retention',
    title: 'Data Retention & Deletion',
    summary: 'Full control over your account',
    paragraphs: [
      'You may request account deletion at any time via our Account Deletion page or by contacting support. Upon verification, your personal profile data is permanently removed except where retention is required for financial compliance.',
    ],
  },
  {
    id: 'contact-privacy',
    title: 'Contact Privacy Team',
    summary: 'Questions or data requests',
    paragraphs: [
      'If you have any questions regarding this Privacy Policy or wish to exercise your data rights, please contact our support team through the Contact page.',
    ],
  },
];

export function Privacy() {
  const site = useSiteName();
  useEffect(() => {
    setPageTitle('Privacy Policy');
  }, []);

  return (
    <LegalPageLayout
      eyebrow="LEGAL · DATA GOVERNANCE"
      title="Privacy"
      highlightTitle="Policy"
      subtitle={withSiteName('How Xavierstore collects, protects, and respects your personal information across all social growth, virtual number, and bill payment services.', site)}
      lastUpdated="December 2026"
      readTime="4 min read"
      sections={JSON.parse(withSiteName(JSON.stringify(PRIVACY_SECTIONS), site))}
      alternateLink={{ label: 'Read Terms & Conditions', to: '/terms' }}
    />
  );
}

export default Privacy;
