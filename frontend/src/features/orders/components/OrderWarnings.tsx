import { AlertCircle } from "lucide-react";
import type { Confidence } from "@order-hub/schemas";
import { Badge } from "@/components/ui/badge";
import { confidenceLabel, confidenceVariant } from "@/lib/format";

interface OrderWarningsProps {
  confidence: Confidence;
  warnings: string[];
}

export function OrderWarnings({ confidence, warnings }: OrderWarningsProps) {
  return (
    <div className="flex flex-col items-end gap-2">
      <Badge variant={confidenceVariant(confidence)}>
        Confiança: {confidenceLabel(confidence)}
      </Badge>
      {warnings.length > 0 ? (
        <ul className="space-y-1 text-right text-xs text-muted-foreground max-w-[16rem]">
          {warnings.map((w) => (
            <li key={w} className="flex items-start gap-1.5 justify-end">
              <span>{w}</span>
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
