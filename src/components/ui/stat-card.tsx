import * as React from "react";
import { Card } from "./card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: "primary" | "emerald" | "amber" | "rose" | "sky";
  className?: string;
}

const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  primary: "bg-primary/10 text-primary",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-700",
  sky: "bg-sky-50 text-sky-700",
};

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = "primary",
  className,
}: StatCardProps) {
  return (
    <Card className={cn("p-5 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
        <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">{value}</p>
        {sublabel && <p className="mt-1 text-[11px] text-muted-foreground truncate">{sublabel}</p>}
      </div>
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", toneClasses[tone])}>
        {icon}
      </div>
    </Card>
  );
}
