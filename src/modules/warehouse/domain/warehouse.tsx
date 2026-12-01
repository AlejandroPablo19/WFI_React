export interface Warehouse {
    id: string;
    name: string;
    location: string;
    capacity: number;
    capacityUnit: string;
    usedCapacity: number;
}

    export type WarehouseFormValues = Omit<Warehouse, "id" | "usedCapacity">;