import React from 'react';

const PAYMENT_METHODS = ['Mobile money', 'Bank transfer', 'Card', 'Crypto'];

export const PaymentPills: React.FC = () => {
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      {PAYMENT_METHODS.map((method) => (
        <span
          key={method}
          className="inline-flex items-center h-[42px] px-4 rounded-full border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] shadow-sm dark:shadow-none text-sm font-semibold text-[#09090B] dark:text-[#E4E4E7] transition-colors duration-300"
        >
          {method}
        </span>
      ))}
    </div>
  );
};

export default PaymentPills;
