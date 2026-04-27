'use client';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
}

export default function PageHeader({ eyebrow, title, subtitle }: PageHeaderProps) {
  return (
    <>
    <div>
      {eyebrow && (
        <p className="text-xs font-bold text-red-600 uppercase tracking-widest mb-2 flex items-center gap-2">
          <span className="w-6 h-0.5 bg-red-600" /> {eyebrow}
        </p>
      )}
      <h1 className="text-4xl font-bold text-slate-900 tracking-tight leading-tight">{title}</h1>
      <p className="text-base font-normal text-slate-500 mt-2 max-w-2xl">{subtitle}</p>
    </div>
    </>
  );
}