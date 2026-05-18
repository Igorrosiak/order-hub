import type { Confidence } from "@order-hub/schemas";
import { Badge } from "@/components/ui/badge";
import { confidenceLabel, confidenceVariant } from "@/lib/format";

interface ConfidenceBadgeProps {
  confidence: Confidence;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  return (
    <Badge variant={confidenceVariant(confidence)}>
      {confidenceLabel(confidence)}
    </Badge>
  );
}
