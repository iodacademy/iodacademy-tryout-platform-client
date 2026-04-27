export default function StatsBlock({ config, theme }: any) {
  const items = config.items || [];
  
  return (
    <section className="py-12 md:py-16 bg-white border-y border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {config.title && (
          <div className="text-center mb-8 md:mb-10">
            <h2 className="text-xl md:text-2xl lg:text-3xl font-black text-slate-800">{config.title}</h2>
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 text-center">
          {items.map((stat: any, i: number) => (
            <div key={i} className="flex flex-col items-center">
              <span className={`text-3xl md:text-4xl lg:text-5xl font-black ${theme.primaryText} mb-1 md:mb-2`}>{stat.value}</span>
              <span className="text-[10px] md:text-sm font-bold text-slate-500 uppercase tracking-widest">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
