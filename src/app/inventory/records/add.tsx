import { useState } from "react";
import { router, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { InventoryFormValues } from "@/modules/inventory/domain/inventory";
import { returnToPreviousScreen } from "@/modules/inventory/presentation/returnToPreviousScreen";
import { InventoryRecordForm } from "@/modules/inventory/presentation/components/inventoryRecordForm";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";

export default function AddInventoryRecordScreen() {
	const { createInventoryRecord } = useInventoryContext();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const submitRecord = async (values: InventoryFormValues) => {
		setIsSubmitting(true);
		setError(null);
		try {
			await createInventoryRecord(values);
			returnToPreviousScreen("/", () => router.replace("/" as Href));
		} catch (createError) {
			console.error("No se pudo agregar la existencia a Firestore.", createError);
			setError(
				createError instanceof Error
					? createError.message
					: "No se pudo agregar la existencia. Intenta de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View style={styles.container}>
			<InventoryRecordForm
				error={error}
				isSubmitting={isSubmitting}
				onCancel={() =>
					returnToPreviousScreen("/", () => router.replace("/" as Href))
				}
				onCreateFruit={() =>
					router.push(
						`/inventory/add?returnTo=${encodeURIComponent("/inventory/records/add")}` as Href,
					)
				}
				onCreateWarehouse={() =>
					router.push(
						`/warehouses/add?returnTo=${encodeURIComponent("/inventory/records/add")}` as Href,
					)
				}
				onSubmit={submitRecord}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { backgroundColor: "#F3F8F7", flex: 1 },
});
