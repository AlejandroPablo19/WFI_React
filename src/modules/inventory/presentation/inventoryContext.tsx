import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type PropsWithChildren,
} from "react";
import type { Warehouse, WarehouseFormValues } from "@/modules/warehouse/domain/warehouse";
import {
	createWarehouse as createWarehouseInBackend,
	subscribeToWarehouses,
	updateWarehouse as updateWarehouseInBackend,
} from "@/modules/warehouse/infraestructure/warehouseRepository";
import type { InventoryFormValues, InventoryRecord } from "../domain/inventory";
import {
	adjustInventoryQuantity as adjustInventoryQuantityInBackend,
	createInventoryRecord as createInventoryRecordInBackend,
	deleteInventoryRecord as deleteInventoryRecordInBackend,
	subscribeToInventory,
	updateInventoryRecord as updateInventoryRecordInBackend,
} from "../infraestructure/inventoryRepository";
import {
	createFruit as createFruitInBackend,
	deleteFruit as deleteFruitInBackend,
	subscribeToFruits,
	updateFruit as updateFruitInBackend,
} from "../infraestructure/fruitRepository";
import type { Fruit, FruitFormValues } from "./components/fruit";

interface InventoryContextValue {
	records: InventoryRecord[];
	fruits: Fruit[];
	warehouses: Warehouse[];
	isLoading: boolean;
	error: string | null;
	refresh: () => void;
	createInventoryRecord: (values: InventoryFormValues) => Promise<void>;
	updateInventoryRecord: (
		id: string,
		values: InventoryFormValues,
	) => Promise<void>;
	deleteInventoryRecord: (id: string) => Promise<void>;
	adjustInventoryQuantity: (id: string, delta: number) => Promise<void>;
	createFruit: (values: FruitFormValues) => Promise<void>;
	updateFruit: (id: string, values: FruitFormValues) => Promise<void>;
	deleteFruit: (id: string) => Promise<void>;
	createWarehouse: (values: WarehouseFormValues) => Promise<void>;
	updateWarehouse: (id: string, values: WarehouseFormValues) => Promise<void>;
}

const InventoryContext = createContext<InventoryContextValue | undefined>(
	undefined,
);

function getErrorMessage(error: unknown): string {
	return error instanceof Error
		? error.message
		: "Ocurrió un error al sincronizar el inventario.";
}

export function InventoryProvider({ children }: PropsWithChildren) {
	const [records, setRecords] = useState<InventoryRecord[]>([]);
	const [fruits, setFruits] = useState<Fruit[]>([]);
	const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [subscriptionAttempt, setSubscriptionAttempt] = useState(0);

	useEffect(() => {
		const loadedSources = new Set<string>();
		const failedSources = new Set<string>();
		const markSourceLoaded = (source: string) => {
			loadedSources.add(source);
			failedSources.delete(source);
			if (loadedSources.size === 3 && failedSources.size === 0) {
				setIsLoading(false);
				setError(null);
			}
		};
		const handleSubscriptionError = (source: string) => (loadError: unknown) => {
			failedSources.add(source);
			console.error(
				`No se pudo sincronizar ${source} con Firestore.`,
				loadError,
			);
			setError(getErrorMessage(loadError));
			setIsLoading(false);
		};

		const unsubscribeInventory = subscribeToInventory((items) => {
			setRecords(items);
			markSourceLoaded("inventory");
		}, handleSubscriptionError("inventory"));
		const unsubscribeFruits = subscribeToFruits((items) => {
			setFruits(items);
			markSourceLoaded("fruits");
		}, handleSubscriptionError("fruits"));
		const unsubscribeWarehouses = subscribeToWarehouses((items) => {
			setWarehouses(items);
			markSourceLoaded("warehouses");
		}, handleSubscriptionError("warehouses"));

		return () => {
			unsubscribeInventory();
			unsubscribeFruits();
			unsubscribeWarehouses();
		};
	}, [subscriptionAttempt]);

	const refresh = useCallback(() => {
		setIsLoading(true);
		setError(null);
		setSubscriptionAttempt((attempt) => attempt + 1);
	}, []);

	const createInventoryRecord = useCallback(
		(values: InventoryFormValues) => createInventoryRecordInBackend(values),
		[],
	);
	const updateInventoryRecord = useCallback(
		(id: string, values: InventoryFormValues) =>
			updateInventoryRecordInBackend(id, values),
		[],
	);
	const deleteInventoryRecord = useCallback(
		(id: string) => deleteInventoryRecordInBackend(id),
		[],
	);
	const adjustInventoryQuantity = useCallback(
		(id: string, delta: number) =>
			adjustInventoryQuantityInBackend(id, delta),
		[],
	);
	const createFruit = useCallback(
		(values: FruitFormValues) => createFruitInBackend(values),
		[],
	);
	const updateFruit = useCallback(
		(id: string, values: FruitFormValues) =>
			updateFruitInBackend(id, values),
		[],
	);
	const deleteFruit = useCallback(
		(id: string) => deleteFruitInBackend(id),
		[],
	);
	const createWarehouse = useCallback(
		(values: WarehouseFormValues) => createWarehouseInBackend(values),
		[],
	);
	const updateWarehouse = useCallback(
		(id: string, values: WarehouseFormValues) =>
			updateWarehouseInBackend(id, values),
		[],
	);

	const value = useMemo(
		() => ({
			records,
			fruits,
			warehouses,
			isLoading,
			error,
			refresh,
			createInventoryRecord,
			updateInventoryRecord,
			deleteInventoryRecord,
			adjustInventoryQuantity,
			createFruit,
			updateFruit,
			deleteFruit,
			createWarehouse,
			updateWarehouse,
		}),
		[
			records,
			fruits,
			warehouses,
			isLoading,
			error,
			refresh,
			createInventoryRecord,
			updateInventoryRecord,
			deleteInventoryRecord,
			adjustInventoryQuantity,
			createFruit,
			updateFruit,
			deleteFruit,
			createWarehouse,
			updateWarehouse,
		],
	);

	return (
		<InventoryContext.Provider value={value}>
			{children}
		</InventoryContext.Provider>
	);
}

export function useInventoryContext(): InventoryContextValue {
	const context = useContext(InventoryContext);
	if (!context) {
		throw new Error(
			"useInventoryContext debe utilizarse dentro de InventoryProvider.",
		);
	}
	return context;
}
