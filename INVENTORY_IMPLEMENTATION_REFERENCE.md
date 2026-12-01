# CRUD de inventario con ContextProvider

Guia de los archivos y el codigo necesario para centralizar el estado y las
operaciones CRUD en un provider. Las vistas consumen el contexto; solo el
provider importa repositorios y se comunica con Firestore.

## Rutas de los archivos

| Accion | Archivo |
| --- | --- |
| Crear el contexto, estado, suscripciones y operaciones | `src/modules/inventory/presentation/inventoryContext.tsx` |
| Montar el provider alrededor de las rutas | `src/app/_layout.tsx` |
| Leer y operar los registros de inventario | `src/modules/inventory/presentation/inventoryRecord.tsx` |
| Crear registro | `src/app/inventory/records/add.tsx` |
| Leer/editar registro | `src/app/inventory/records/[id].tsx` |
| Formulario y opciones de fruta/almacen | `src/modules/inventory/presentation/components/inventoryRecordForm.tsx` |
| Catalogo y operaciones de fruta | `src/modules/inventory/presentation/inventoryView.tsx`, `src/app/inventory/add.tsx`, `src/app/inventory/[id].tsx` |
| Lectura y operaciones de almacen | `src/modules/warehouse/presentation/warehouseView.tsx`, `src/app/warehouses/add.tsx`, `src/app/warehouses/[id].tsx` |

## 1. Crear el ContextProvider

Crear `src/modules/inventory/presentation/inventoryContext.tsx` con este
contenido:

```tsx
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
		: "Ocurrio un error al sincronizar el inventario.";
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
		const handleSubscriptionError =
			(source: string) => (loadError: unknown) => {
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
		(id: string, delta: number) => adjustInventoryQuantityInBackend(id, delta),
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
```

## 2. Montar el provider

En `src/app/_layout.tsx`, importa el provider:

```tsx
import { InventoryProvider } from "@/modules/inventory/presentation/inventoryContext";
```

Envuelve el `Stack` existente:

```tsx
<ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
	<InventoryProvider>
		<AnimatedSplashOverlay />
		<Stack>
			{/* Conserva aqui todos los Stack.Screen de la aplicacion. */}
		</Stack>
	</InventoryProvider>
</ThemeProvider>
```

## 3. Consumir el contexto desde las pantallas

En `src/modules/inventory/presentation/inventoryRecord.tsx`, elimina las
importaciones de repositorios y las suscripciones locales. La lista lee el
estado y obtiene las acciones asi:

```tsx
import { useInventoryContext } from "./inventoryContext";

const {
	records,
	fruits,
	warehouses,
	isLoading,
	error,
	refresh,
	adjustInventoryQuantity,
	deleteInventoryRecord,
} = useInventoryContext();
```

Los botones de ajuste y eliminacion llaman las acciones del contexto:

```tsx
await adjustInventoryQuantity(record.id, delta);
await deleteInventoryRecord(record.id);
```

En `src/modules/inventory/presentation/components/inventoryRecordForm.tsx`,
obtiene desde contexto las opciones del formulario. No llames a
`subscribeToFruits` ni a `subscribeToWarehouses` desde el componente:

```tsx
import { useInventoryContext } from "../inventoryContext";

const { fruits, warehouses, isLoading, error, refresh } =
	useInventoryContext();
```

En `src/modules/warehouse/presentation/warehouseView.tsx`:

```tsx
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";

const { warehouses, isLoading, error, refresh } = useInventoryContext();
```

En `src/modules/inventory/presentation/inventoryView.tsx`:

```tsx
import { useInventoryContext } from "./inventoryContext";

const { fruits, isLoading, error, refresh, deleteFruit } =
	useInventoryContext();
```

## 4. Llamar las operaciones en las rutas

En cada archivo conserva los formularios y la navegacion existentes, pero
obtiene las operaciones con `useInventoryContext`; elimina los imports
directos desde `infraestructure/`.

### Registros de inventario

`src/app/inventory/records/add.tsx`:

```tsx
const { createInventoryRecord } = useInventoryContext();

try {
	await createInventoryRecord(values);
	returnToContext();
} catch (saveError) {
	setError(
		saveError instanceof Error ? saveError.message : "No se pudo guardar.",
	);
}
```

`src/app/inventory/records/[id].tsx`:

```tsx
const {
	records,
	updateInventoryRecord,
	refresh,
} = useInventoryContext();
const record = records.find((item) => item.id === id) ?? null;

try {
	await updateInventoryRecord(record.id, values);
	returnToContext();
} catch (saveError) {
	setError(
		saveError instanceof Error ? saveError.message : "No se pudo guardar.",
	);
}
```

La eliminacion y el ajuste de cantidad se llaman desde
`src/modules/inventory/presentation/inventoryRecord.tsx` con
`deleteInventoryRecord(id)` y `adjustInventoryQuantity(id, delta)`.

### Frutas

`src/app/inventory/add.tsx`:

```tsx
const { createFruit } = useInventoryContext();
await createFruit(values);
```

`src/app/inventory/[id].tsx`:

```tsx
const { fruits, updateFruit, deleteFruit, refresh } = useInventoryContext();
const fruit = fruits.find((item) => item.id === id) ?? null;

await updateFruit(fruit.id, values);
await deleteFruit(fruit.id);
```

### Almacenes

`src/app/warehouses/add.tsx`:

```tsx
const { createWarehouse } = useInventoryContext();
await createWarehouse(values);
```

`src/app/warehouses/[id].tsx`:

```tsx
const { warehouses, updateWarehouse, refresh } = useInventoryContext();
const warehouse = warehouses.find((item) => item.id === id) ?? null;

await updateWarehouse(warehouse.id, values);
```

Maneja cada llamada asincrona con `try/catch` para presentar el error. La
lectura de listas proviene del estado sincronizado por el provider; no agregues
consultas ni suscripciones directas en las vistas.
