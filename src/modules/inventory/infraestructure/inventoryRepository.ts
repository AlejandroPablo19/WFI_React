import type { Warehouse } from "@/modules/warehouse/domain/warehouse";
import {
    toWarehouse,
    warehouseCapacityUpdate,
} from "@/modules/warehouse/infraestructure/warehouseRepository";
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    runTransaction,
    type Transaction,
    type Unsubscribe,
} from "firebase/firestore";
import type { InventoryFormValues, InventoryRecord } from "../domain/inventory";
import type { Fruit } from "../presentation/components/fruit";
import { db } from "./firebase";

const INVENTORY_COLLECTION = "inventory";
const FRUITS_COLLECTION = "fruits";
const WAREHOUSES_COLLECTION = "warehouses";

function sumAmounts(...amounts: number[]): number{
    return Number(amounts.reduce((total, amount) => total + amount, 0).toPrecision(15));
}

function readNonNegativeNumber(value: unknown, field:string): number{
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0){
        throw new Error (`El campo "${field}" debe ser un número no negativo.`);
    }
    return value;
}

function toInventoryRecord(
    id: string,
    data: Record<string, unknown>,
): InventoryRecord {
    const { fruitId, warehouseId, quantity, unit } = data;
    if (
        typeof fruitId !== "string" ||
        typeof warehouseId !== "string" ||
        typeof unit !== "string" ||
        unit.trim() === ""
    ){
        throw new Error(`El documento "${id}" de inventary contiene datos inválidos`);
    }

    return {
        id,
        fruitId,
        warehouseId,
        quantity: readNonNegativeNumber (quantity, "quantity"),
        unit,
    };
}

function toFruit(id: string, data:Record<string, unknown>): Fruit{
    const { name, quantity, unit } = data;
    if (
        typeof name !== "string" ||
        (typeof quantity !== "string" &&
            (typeof quantity !== "number" || !Number.isFinite(quantity))) ||
        typeof unit !== "string" ||
        unit.trim() === ""
    ){
        throw new Error(`El documento "${id}" de fruits contiene datos inválidos`);
    }

    return { id, name, quantity: String (quantity), unit};
}

function validateValues (values: InventoryFormValues): void{
    if (
        !values.fruitId ||
        !values.warehouseId ||
        !Number.isFinite (values.quantity) ||
        values.quantity < 0
    ){
        throw new Error ("Selecciona una fruta y un almacén e ingresa una cantidad válida.");
    }
}

function assertCapacity(
    warehouse: Warehouse,
    nextUsedCapacity: number,
): void {
    if (nextUsedCapacity > warehouse.capacity){
        throw new Error(
            `Capacidad insuficiente en ${warehouse.name}: quedan ${Math.max(
                0,
                warehouse.capacity - warehouse.usedCapacity,
            )} ${warehouse.capacityUnit}.`,
        );
    }
}

async function getSelectedFruitAndWarehouse(
    transaction:Transaction,
    values: InventoryFormValues,    
): Promise <{ fruit: Fruit; warehouse: Warehouse }> {
    const fruitRef = doc(db, FRUITS_COLLECTION, values.fruitId);
    const warehouseRef = doc(db, WAREHOUSES_COLLECTION, values.warehouseId);
    const [fruitSnapshot, warehouseSnapshot] = await Promise.all([
             transaction.get(fruitRef),
             transaction.get(warehouseRef),
    ]);

    if (!fruitSnapshot.exists()){
        throw new Error ("La fruta seleccionada ya no existe.");
    }

    if (!warehouseSnapshot.exists()){
        throw new Error ("El almacén seleccionado ya no existe.");
    }

    const fruit = toFruit(fruitSnapshot.id, fruitSnapshot.data());
    const warehouse = toWarehouse(warehouseSnapshot.id, warehouseSnapshot.data(),
);
if (fruit.unit.trim() !== warehouse.capacityUnit.trim()){
    throw new Error( `La unidad de la fruta (${fruit.unit}) debe coincidir con la del almacén (${warehouse.capacityUnit}).`,        
    );
}
    
    return { fruit, warehouse};
}

export function subscribeToInventory(
    onChange : (records: InventoryRecord[]) => void,
    onError: (error: unknown) => void,
): Unsubscribe{
    return onSnapshot(
        collection(db, INVENTORY_COLLECTION),
        (snapshot) =>{
            try{
                onChange(
                    snapshot.docs.map((inventoryDocument)=> 
                    toInventoryRecord(inventoryDocument.id, inventoryDocument.data())
                ),
            );
            } catch (error){
                onError(error);
            }
        },
        onError,
    );
}

export async function getInventoryRecordById(
	id: string,
): Promise<InventoryRecord | null> {
	const recordSnapshot = await getDoc(doc(db, INVENTORY_COLLECTION, id));
	return recordSnapshot.exists()
		? toInventoryRecord(recordSnapshot.id, recordSnapshot.data())
		: null;
}

export async function createInventoryRecord(
	values: InventoryFormValues,
): Promise<void> {
	validateValues(values);
	const recordRef = doc(collection(db, INVENTORY_COLLECTION));

	await runTransaction(db, async (transaction) => {
		const { fruit, warehouse } = await getSelectedFruitAndWarehouse(
			transaction,
			values,
		);
		const nextUsedCapacity = sumAmounts(warehouse.usedCapacity, values.quantity);
		assertCapacity(warehouse, nextUsedCapacity);
		transaction.update(
			doc(db, WAREHOUSES_COLLECTION, warehouse.id),
			warehouseCapacityUpdate(warehouse, nextUsedCapacity),
		);
		transaction.set(recordRef, {
			fruitId: fruit.id,
			warehouseId: warehouse.id,
			quantity: values.quantity,
			unit: fruit.unit,
		});
	});
}

export async function updateInventoryRecord(
	id: string,
	values: InventoryFormValues,
): Promise<void> {
	validateValues(values);
	const recordRef = doc(db, INVENTORY_COLLECTION, id);
	const nextFruitRef = doc(db, FRUITS_COLLECTION, values.fruitId);
	const nextWarehouseRef = doc(
		db,
		WAREHOUSES_COLLECTION,
		values.warehouseId,
	);

	await runTransaction(db, async (transaction) => {
		const recordSnapshot = await transaction.get(recordRef);
		if (!recordSnapshot.exists()) {
			throw new Error("El registro de inventario ya no existe.");
		}
		const previousRecord = toInventoryRecord(
			recordSnapshot.id,
			recordSnapshot.data(),
		);

		const previousWarehouseRef = doc(
			db,
			WAREHOUSES_COLLECTION,
			previousRecord.warehouseId,
		);
		const warehouseRefs =
			previousRecord.warehouseId === values.warehouseId
				? [nextWarehouseRef]
				: [previousWarehouseRef, nextWarehouseRef];
		const snapshots = await Promise.all(
			warehouseRefs.map((warehouseRef) => transaction.get(warehouseRef)),
		);
		const fruitSnapshot = await transaction.get(nextFruitRef);
		if (!fruitSnapshot.exists()) {
			throw new Error("La fruta seleccionada ya no existe.");
		}
		const fruit = toFruit(fruitSnapshot.id, fruitSnapshot.data());
		const warehouses = snapshots.map((snapshot) => {
			if (!snapshot.exists()) {
				throw new Error("El almacén seleccionado ya no existe.");
			}
			return toWarehouse(snapshot.id, snapshot.data());
		});
		const nextWarehouse = warehouses.find(
			(warehouse) => warehouse.id === values.warehouseId,
		);
		const previousWarehouse = warehouses.find(
			(warehouse) => warehouse.id === previousRecord.warehouseId,
		);
		if (!nextWarehouse || !previousWarehouse) {
			throw new Error("No se pudo validar la capacidad de los almacenes.");
		}
		if (fruit.unit.trim() !== nextWarehouse.capacityUnit.trim()) {
			throw new Error(
				`La unidad de la fruta (${fruit.unit}) debe coincidir con la del almacén (${nextWarehouse.capacityUnit}).`,
			);
		}

		if (previousWarehouse.id === nextWarehouse.id) {
			const nextUsedCapacity = sumAmounts(
				previousWarehouse.usedCapacity,
				-previousRecord.quantity,
				values.quantity,
			);
			if (nextUsedCapacity < 0) {
				throw new Error("Las existencias del almacén no son consistentes.");
			}
			assertCapacity(nextWarehouse, nextUsedCapacity);
			transaction.update(
				nextWarehouseRef,
				warehouseCapacityUpdate(nextWarehouse, nextUsedCapacity),
			);
		} else {
			const previousUsedCapacity = sumAmounts(
				previousWarehouse.usedCapacity,
				-previousRecord.quantity,
			);
			if (previousUsedCapacity < 0) {
				throw new Error("Las existencias del almacén no son consistentes.");
			}
			const nextUsedCapacity = sumAmounts(
				nextWarehouse.usedCapacity,
				values.quantity,
			);
			assertCapacity(
				nextWarehouse,
				nextUsedCapacity,
			);
			transaction.update(
				previousWarehouseRef,
				warehouseCapacityUpdate(previousWarehouse, previousUsedCapacity),
			);
			transaction.update(
				nextWarehouseRef,
				warehouseCapacityUpdate(nextWarehouse, nextUsedCapacity),
			);
		}

		transaction.update(recordRef, {
			fruitId: fruit.id,
			warehouseId: nextWarehouse.id,
			quantity: values.quantity,
			unit: fruit.unit,
		});
	});
}

export async function adjustInventoryQuantity(
	id: string,
	delta: number,
): Promise<void> {
	if (!Number.isFinite(delta) || delta === 0) {
		throw new Error("El ajuste de cantidad debe ser un número válido distinto de cero.");
	}
	const recordRef = doc(db, INVENTORY_COLLECTION, id);

	await runTransaction(db, async (transaction) => {
		const recordSnapshot = await transaction.get(recordRef);
		if (!recordSnapshot.exists()) {
			throw new Error("El registro de inventario ya no existe.");
		}
		const record = toInventoryRecord(recordSnapshot.id, recordSnapshot.data());
		const warehouseRef = doc(
			db,
			WAREHOUSES_COLLECTION,
			record.warehouseId,
		);
		const warehouseSnapshot = await transaction.get(warehouseRef);
		if (!warehouseSnapshot.exists()) {
			throw new Error("El almacén relacionado ya no existe.");
		}
		const warehouse = toWarehouse(
			warehouseSnapshot.id,
			warehouseSnapshot.data(),
		);
		if (warehouse.capacityUnit.trim() !== record.unit.trim()) {
			throw new Error(
				`La unidad del almacén (${warehouse.capacityUnit}) no coincide con la existencia (${record.unit}).`,
			);
		}
		const nextQuantity = sumAmounts(record.quantity, delta);
		if (nextQuantity < 0) {
			throw new Error("La existencia no puede ser negativa.");
		}
		if (warehouse.usedCapacity < record.quantity) {
			throw new Error("Las existencias del almacén no son consistentes.");
		}
		const nextUsedCapacity = sumAmounts(warehouse.usedCapacity, delta);
		assertCapacity(warehouse, nextUsedCapacity);

		transaction.update(recordRef, { quantity: nextQuantity });
		transaction.update(
			warehouseRef,
			warehouseCapacityUpdate(warehouse, nextUsedCapacity),
		);
	});
}

export async function deleteInventoryRecord(id: string): Promise<void> {
	const recordRef = doc(db, INVENTORY_COLLECTION, id);

	await runTransaction(db, async (transaction) => {
		const recordSnapshot = await transaction.get(recordRef);
		if (!recordSnapshot.exists()) {
			return;
		}
		const record = toInventoryRecord(recordSnapshot.id, recordSnapshot.data());
		const warehouseRef = doc(
			db,
			WAREHOUSES_COLLECTION,
			record.warehouseId,
		);
		const warehouseSnapshot = await transaction.get(warehouseRef);
		if (!warehouseSnapshot.exists()) {
			throw new Error("El almacén relacionado ya no existe.");
		}
		const warehouse = toWarehouse(
			warehouseSnapshot.id,
			warehouseSnapshot.data(),
		);
		const nextUsedCapacity = sumAmounts(warehouse.usedCapacity, -record.quantity);
		if (nextUsedCapacity < 0) {
			throw new Error("Las existencias del almacén no son consistentes.");
		}

		transaction.update(
			warehouseRef,
			warehouseCapacityUpdate(warehouse, nextUsedCapacity),
		);
		transaction.delete(recordRef);
	});
}