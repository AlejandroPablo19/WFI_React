import { useState } from "react";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { WarehouseFormValues } from "@/modules/warehouse/domain/warehouse";
import { WarehouseForm } from "@/modules/warehouse/presentation/components/warehouseForm";
import { returnToPreviousScreen } from "@/modules/inventory/presentation/returnToPreviousScreen";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";

export default function AddWarehouseScreen() {
	const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
	const { createWarehouse } = useInventoryContext();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const backToContext = () =>
		returnToPreviousScreen(returnTo, () => router.replace("/warehouses" as Href));

	const submitWarehouse = async (values: WarehouseFormValues) => {
		setIsSubmitting(true);
		setError(null);
		try {
			await createWarehouse(values);
			backToContext();
		} catch (createError) {
			console.error("No se pudo agregar el almacén a Firestore.", createError);
			setError(
				createError instanceof Error
					? createError.message
					: "No se pudo agregar el almacén. Intenta de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View style={styles.container}>
			<WarehouseForm
				error={error}
				isSubmitting={isSubmitting}
				onCancel={backToContext}
				onSubmit={submitWarehouse}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { backgroundColor: "#F3F8F7", flex: 1 },
});
