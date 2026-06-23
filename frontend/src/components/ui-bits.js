// Shared small UI helpers for GreenGuide pages
export function PageHeader({ eyebrow, title, subtitle, icon: Icon }) {
  return (
    <div className="mb-8 sm:mb-12 animate-float-up">
      {eyebrow && (
        <div className="flex items-center gap-2 mb-3">
          {Icon && <Icon className="h-4 w-4 text-accent" strokeWidth={1.5} />}
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">{eyebrow}</span>
        </div>
      )}
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-foreground tracking-tight leading-tight">{title}</h1>
      {subtitle && <p className="mt-3 text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">{subtitle}</p>}
    </div>
  );
}

export function HealthBadge({ status }) {
  const map = {
    Healthy: "bg-chart-1/15 text-chart-1",
    "Mild Issues": "bg-chart-2/20 text-chart-5",
    "Needs Attention": "bg-accent/20 text-accent",
    Critical: "bg-destructive/15 text-destructive",
    Low: "bg-chart-1/15 text-chart-1",
    Moderate: "bg-accent/20 text-accent",
    High: "bg-destructive/15 text-destructive",
  };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${map[status] || "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
}
