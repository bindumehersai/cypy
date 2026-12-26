import { Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LinkCheckResult, RiskLevel } from "@/tools/checkLink";

const LEVELS: Record<RiskLevel, { label: string; className: string }> = {
  high: { label: "High risk", className: "bg-red-100 text-red-800" },
  medium: { label: "Medium risk", className: "bg-amber-100 text-amber-800" },
  low: { label: "No warning signs found", className: "bg-green-100 text-green-800" },
  invalid: { label: "Could not check", className: "bg-gray-100 text-gray-800" },
};

const LinkCheckCard = ({ result }: { result: LinkCheckResult }) => {
  const level = LEVELS[result.riskLevel];

  return (
    <div className="rounded-md border bg-card p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Link2 size={14} className="shrink-0" />
        <span className="font-mono break-all">{result.hostname ?? result.url}</span>
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", level.className)}>
          {level.label}
        </span>
      </div>
      {result.signals.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          {result.signals.map((signal) => (
            <li key={signal}>{signal}</li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LinkCheckCard;
