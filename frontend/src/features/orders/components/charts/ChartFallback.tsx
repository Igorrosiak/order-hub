import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Fallback usado enquanto o chunk dos charts (recharts ~80KB gz) baixa.
 * Mantém a altura do ChartCard pra evitar layout shift.
 */
export function ChartFallback({ height = 280 }: { height?: number }) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3 space-y-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent style={{ height }} className="pt-0">
        <Skeleton className="h-full w-full" />
      </CardContent>
    </Card>
  );
}
