import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ORDER_COLUMNS } from "./columns";

interface OrderTableSkeletonProps {
  rows?: number;
}

export function OrderTableSkeleton({ rows = 6 }: OrderTableSkeletonProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {ORDER_COLUMNS.map((col) => (
            <TableHead key={col.key}>{col.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: rows }).map((_, i) => (
          <TableRow key={i}>
            {ORDER_COLUMNS.map((col) => (
              <TableCell key={col.key}>
                <Skeleton className="h-4 w-full max-w-32" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
