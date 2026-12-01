export interface InventoryRecord {
    id: string;
    fruitId: string;
    warehouseId: string;
    quantity: number;
    unit: string;
}

export type InventoryFormValues = Omit<InventoryRecord, "id" | "unit">;