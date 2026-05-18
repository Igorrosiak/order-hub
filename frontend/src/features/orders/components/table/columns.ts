export type SortableColumn =
  | "id"
  | "cliente"
  | "itens"
  | "data_entrega"
  | "createdAt";

export interface ColumnDef {
  key: string;
  label: string;
  sortable: boolean;
  sortKey?: SortableColumn;
  align?: "left" | "right" | "center";
}

export const ORDER_COLUMNS: ColumnDef[] = [
  { key: "id", label: "ID", sortable: true, sortKey: "id" },
  { key: "cliente", label: "Cliente", sortable: true, sortKey: "cliente" },
  { key: "itens", label: "Itens", sortable: true, sortKey: "itens", align: "right" },
  {
    key: "data_entrega",
    label: "Entrega",
    sortable: true,
    sortKey: "data_entrega",
  },
  { key: "status", label: "Status", sortable: false },
  { key: "confidence", label: "Confiança", sortable: false },
  { key: "createdAt", label: "Criado em", sortable: true, sortKey: "createdAt" },
];
