import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQS } from '../../data/faqs';

/* Simple FAQ: centred heading, one column of questions split by thin lines. */
export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="questions" className="mt-24 scroll-mt-24 mx-auto max-w-3xl">
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
          Frequently asked questions
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#475569] dark:text-[#A1A1AA]">
          Quick answers about boosting, accounts, virtual numbers and wallet payments.
        </p>
      </div>

      <div className="mt-10 border-t border-[#0F172A]/10 dark:border-white/10">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `faq-panel-${idx}`;
          return (
            <div key={faq.question} className="border-b border-[#0F172A]/10 dark:border-white/10">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer"
              >
                <span
                  className={`text-base font-semibold transition-colors ${
                    isOpen ? 'text-[#2563EB] dark:text-[#93C5FD]' : 'text-[#0F172A] dark:text-white'
                  }`}
                >
                  {faq.question}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </button>

              <div
                id={panelId}
                className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <div className="overflow-hidden">
                  <p className="pb-5 pr-9 text-sm sm:text-[15px] leading-relaxed text-[#475569] dark:text-[#A1A1AA]">{faq.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default FAQ;
