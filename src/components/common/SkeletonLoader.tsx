import React from 'react';
import { Loader2 } from 'lucide-react';

/** Full-viewport portal shell loader used while auth session resolves */
export const SessionSkeleton: React.FC = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-[#0B1220] flex flex-col items-center justify-center p-6 transition-colors duration-300">
    <div className="flex flex-col items-center justify-center space-y-4">
      <Loader2 className="w-10 h-10 animate-spin text-brand dark:text-brand" />
      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 tracking-wide">
        Loading Xavierstore...
      </p>
    </div>
  </div>
);

/** Form & profile page loader (Profile, KYC, Settings) */
export const FormPageSkeleton: React.FC<{ cards?: number }> = () => (
  <div className="max-w-4xl mx-auto py-20 flex flex-col items-center justify-center space-y-3">
    <Loader2 className="w-8 h-8 animate-spin text-brand dark:text-brand" />
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading form...</span>
  </div>
);

/** Reusable <tr> loader rows inside existing <tbody> elements */
export const TableRowsSkeleton: React.FC<{ cols?: number; rows?: number }> = ({
  cols = 6,
}) => (
  <tr>
    <td colSpan={cols} className="py-16 text-center">
      <div className="flex flex-col items-center justify-center space-y-2.5">
        <Loader2 className="w-6 h-6 animate-spin text-brand dark:text-brand" />
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading data...</span>
      </div>
    </td>
  </tr>
);

/** Grid of card loader (catalog grids) */
export const CardGridSkeleton: React.FC<{ count?: number; withinGrid?: boolean }> = () => (
  <div className="col-span-full py-16 flex flex-col items-center justify-center space-y-3">
    <Loader2 className="w-8 h-8 animate-spin text-brand dark:text-brand" />
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading...</span>
  </div>
);

/** Stacked feed list loader (Notifications) */
export const ListSkeleton: React.FC<{ count?: number }> = () => (
  <div className="py-16 flex flex-col items-center justify-center space-y-3">
    <Loader2 className="w-8 h-8 animate-spin text-brand dark:text-brand" />
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading notifications...</span>
  </div>
);

/** Admin Overview telemetry loader */
export const AdminOverviewSkeleton: React.FC = () => (
  <div className="py-24 flex flex-col items-center justify-center space-y-3">
    <Loader2 className="w-9 h-9 animate-spin text-brand dark:text-brand" />
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading overview...</span>
  </div>
);

/** Manager & Assistant Overview loader */
export const OperationsOverviewSkeleton: React.FC = () => (
  <div className="py-24 flex flex-col items-center justify-center space-y-3">
    <Loader2 className="w-9 h-9 animate-spin text-brand dark:text-brand" />
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading operations...</span>
  </div>
);

/** Inline compact spinner for balance/metric numbers */
export const InlineSkeleton: React.FC<{ className?: string }> = () => (
  <span className="inline-flex items-center text-slate-400 dark:text-slate-500 align-middle">
    <Loader2 className="w-3.5 h-3.5 animate-spin" />
  </span>
);
