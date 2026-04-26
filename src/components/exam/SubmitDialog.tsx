'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

type DialogAccent = 'emerald' | 'red' | 'amber';

interface SubmitDialogProps {
  icon: LucideIcon;
  iconColor: DialogAccent;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  confirmColor: DialogAccent;
  onConfirm: () => void;
  onCancel: () => void;
}

const iconBg: Record<DialogAccent, string> = {
  emerald: 'bg-emerald-100 text-emerald-600',
  red: 'bg-red-100 text-red-600',
  amber: 'bg-amber-100 text-amber-600',
};

const buttonBg: Record<DialogAccent, string> = {
  emerald: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20',
  red: 'bg-red-600 hover:bg-red-700 shadow-red-600/20',
  amber: 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20',
};

export default function SubmitDialog({
  icon: Icon,
  iconColor,
  title,
  body,
  confirmLabel,
  confirmColor,
  onConfirm,
  onCancel,
}: SubmitDialogProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
        <div className={`w-12 h-12 rounded-xl ${iconBg[iconColor]} flex items-center justify-center mb-4`}>
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
        <div className="mb-6">{body}</div>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 rounded-xl ${buttonBg[confirmColor]} text-white font-bold text-sm transition shadow-md`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}