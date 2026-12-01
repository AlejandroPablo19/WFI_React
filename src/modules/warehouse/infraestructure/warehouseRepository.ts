import { db } from "@/modules/inventory/infraestructure/firebase";
import {
    addDoc,
    collection,
    deleteField,
    doc,
    getDoc,
    onSnapshot,
    runTransaction,
    type Unsubscribe,
} from "firebase/firestore";
import type { Warehouse, WarehouseFormValues } from "../domain/warehouse";

const WAREHOUSES_COLLECTION = "warehouses";

function parseNonNegativeNumber(value: unknown): number {
	const parsedValue =
		typeof value === "number"
			? value
			: typeof value === "string" && value.trim() !== ""
				? Number(value)
				: Number.NaN;
	return Number.isFinite(parsedValue) && parsedValue >= 0
		? parsedValue
		: Number.NaN;
}

export function toWarehouse(
	id: string,
	data: Record<string, unknown>,
): Warehouse {
	const name =
		typeof data.name === "string" && data.name.trim() !== ""
			? data.name
			: null;
	const capacityUnitValue =
		typeof data.capacityUnit === "string" &&
		data.capacityUnit.trim() !== ""
			? data.capacityUnit
			: data.unit;
	const capacityUnit =
		typeof capacityUnitValue === "string" && capacityUnitValue.trim() !== ""
			? capacityUnitValue.trim()
			: null;
	const location =
		typeof data.location === "string" && data.location.trim() !== ""
			? data.location
			: "Ubicación no especificada";
	const capacity = parseNonNegativeNumber(data.capacity);
	const usedCapacity =
		data.usedCapacity === undefined
			? 0
			: parseNonNegativeNumber(data.usedCapacity);
	const invalidFields: string[] = [];

	if (name === null) {
		invalidFields.push("name");
	}
	if (capacityUnit === null) {
		invalidFields.push("capacityUnit (o unit legado)");
	}
	if (!Number.isFinite(capacity)) {
		invalidFields.push("capacity");
	}
	if (!Number.isFinite(usedCapacity) || usedCapacity > capacity) {
		invalidFields.push("usedCapacity");
	}
	if (invalidFields.length > 0) {
		throw new Error(
			`El documento "${id}" de warehouses tiene campos inválidos: ${invalidFields.join(", ")}.`,
		);
	}
	if (name === null || capacityUnit === null) {
		throw new Error(`El documento "${id}" de warehouses contiene datos inválidos.`);
	}

	return {
		id,
		name,
		location,
		capacity,
		capacityUnit,
		usedCapacity,
	};
}

export function warehouseCapacityUpdate(
	warehouse: Warehouse,
	usedCapacity: number,
) {
	return {
		location: warehouse.location,
		capacity: warehouse.capacity,
		capacityUnit: warehouse.capacityUnit,
		usedCapacity,
		unit: deleteField(),
	};
}

function validateWarehouse(values: WarehouseFormValues): void {
	if (
		!values.name.trim() ||
		!values.location.trim() ||
		!Number.isFinite(values.capacity) ||
		values.capacity < 0 ||
		!values.capacityUnit.trim()
	) {
		throw new Error(
			"Ingresa nombre, ubicación, capacidad no negativa y unidad válidos.",
		);
	}
}

export function subscribeToWarehouses(
	onChange: (warehouses: Warehouse[]) => void,
	onError: (error: unknown) => void,
): Unsubscribe {
	return onSnapshot(
		collection(db, WAREHOUSES_COLLECTION),
		(snapshot) => {
			try {
				onChange(
					snapshot.docs.map((warehouseDocument) =>
						toWarehouse(warehouseDocument.id, warehouseDocument.data()),
					),
				);
			} catch (error) {
				onError(error);
			}
		},
		onError,
	);
}

export async function getWarehouseById(id: string): Promise<Warehouse | null> {
	const warehouseSnapshot = await getDoc(doc(db, WAREHOUSES_COLLECTION, id));
	return warehouseSnapshot.exists()
		? toWarehouse(warehouseSnapshot.id, warehouseSnapshot.data())
		: null;
}

export async function createWarehouse(
	values: WarehouseFormValues,
): Promise<void> {
	validateWarehouse(values);
	await addDoc(collection(db, WAREHOUSES_COLLECTION), {
		name: values.name.trim(),
		location: values.location.trim(),
		capacity: values.capacity,
		capacityUnit: values.capacityUnit.trim(),
		usedCapacity: 0,
	});
}

export async function updateWarehouse(
	id: string,
	values: WarehouseFormValues,
): Promise<void> {
	validateWarehouse(values);
	const warehouseRef = doc(db, WAREHOUSES_COLLECTION, id);

	await runTransaction(db, async (transaction) => {
		const warehouseSnapshot = await transaction.get(warehouseRef);
		if (!warehouseSnapshot.exists()) {
			throw new Error("No se encontró el almacén seleccionado.");
		}

		const warehouse = toWarehouse(warehouseSnapshot.id, warehouseSnapshot.data());
		if (values.capacity < warehouse.usedCapacity) {
			throw new Error(
				`La capacidad no puede ser menor a lo almacenado (${warehouse.usedCapacity} ${warehouse.capacityUnit}).`,
			);
		}
		if (
			warehouse.usedCapacity > 0 &&
			values.capacityUnit.trim() !== warehouse.capacityUnit
		) {
			throw new Error(
				"No puedes cambiar la unidad mientras el almacén tenga existencias.",
			);
		}

		transaction.update(warehouseRef, {
			name: values.name.trim(),
			location: values.location.trim(),
			capacity: values.capacity,
			capacityUnit: values.capacityUnit.trim(),
			usedCapacity: warehouse.usedCapacity,
			unit: deleteField(),
		});
	});
}