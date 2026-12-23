import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useSupportWhatsApp, whatsappFor } from '../../utils/whatsapp';

type Props = {
  to: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  title?: string;
  role?: string;
  'aria-label'?: string;
  children: React.ReactNode;
};

/**
 * A <Link>, except eSIM and Flight Tickets open a WhatsApp chat with Customer Support 2
 * (when that number is set in Admin → Settings).
 */
export const ServiceLink: React.FC<Props> = ({ to, children, ...rest }) => {
  const number = useSupportWhatsApp();
  const wa = whatsappFor(number, to);
  if (wa) {
    return (
      <a href={wa} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} {...rest}>
      {children}
    </Link>
  );
};

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.21-4.24 9.44-9.44 9.44m8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.33 11.33 0 0 0 5.37 1.36h.01c6.27 0 11.37-5.1 11.37-11.36 0-3.04-1.18-5.89-3.34-8.04" />
  </svg>
);

/**
 * Wraps the eSIM / Flight Tickets pages: when the support WhatsApp number is set, the page
 * becomes a "chat with us on WhatsApp" screen; otherwise the normal page shows.
 */
export const WhatsAppService: React.FC<{ path: string; title: string; icon: React.ElementType; children: React.ReactNode }> = ({ path, title, icon: Icon, children }) => {
  const number = useSupportWhatsApp();
  const wa = whatsappFor(number, path);
  if (!wa) return <>{children}</>;
  return (
    <div className="px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-zinc-200 bg-white px-6 py-12 text-center shadow-sm dark:border-white/5 dark:bg-[#111113]">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand/10 text-brand">
          <Icon className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">{title}</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Our team handles {title.toLowerCase()} on WhatsApp. Tap below to chat with us and we’ll sort it out for you.
        </p>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-[#25D366]/25 active:scale-[0.98]"
        >
          <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
        </a>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
          <MessageCircle className="h-3.5 w-3.5" /> Opens WhatsApp with your request ready to send
        </p>
      </div>
    </div>
  );
};
