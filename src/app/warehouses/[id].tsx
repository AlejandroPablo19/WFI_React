import { useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { router, type Href, useLocalSearchParams } from "expo-router";
import type { WarehouseFormValues } from "@/modules/warehouse/domain/warehouse";
import { WarehouseForm } from "@/modules/warehouse/presentation/components/warehouseForm";
import { returnToPreviousScreen } from "@/modules/inventory/presentation/returnToPreviousScreen";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";

export default function EditWarehouseScreen() {
	const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
	const {
		warehouses,
		isLoading,
		error: contextError,
		refresh,
		updateWarehouse,
	} = useInventoryContext();
	const warehouse = warehouses.find((item) => item.id === id) ?? null;
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [operationError, setOperationError] = useState<string | null>(null);
	const error = operationError ?? contextError;

	const backToContext = () =>
		returnToPreviousScreen(returnTo, () => router.replace("/warehouses" as Href));

	const submitWarehouse = async (values: WarehouseFormValues) => {
		if (!warehouse || isSubmitting) return;
		setIsSubmitting(true);
		setOperationError(null);
		try {
			await updateWarehouse(warehouse.id, values);
			backToContext();
		} catch (updateError) {
			console.error("No se pudo actualizar el almacén en Firestore.", updateError);
			setOperationError(
				updateError instanceof Error
					? updateError.message
					: "No se pudo guardar el almacén. Intenta de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<View style={styles.centered}>
				<ActivityIndicator color="#27836F" />
				<Text style={styles.message}>Cargando almacén...</Text>
			</View>
		);
	}

	if (!warehouse) {
		return (
			<View style={styles.centered}>
				<Text accessibilityRole="alert" style={styles.message}>
					{error ?? "No se encontró este almacén."}
				</Text>
				{contextError && (
					<Pressable
						accessibilityRole="button"
						onPress={refresh}
						style={styles.backButton}
					>
						<Text style={styles.backText}>Reintentar</Text>
					</Pressable>
				)}
				<Pressable
					accessibilityRole="button"
					onPress={backToContext}
					style={styles.backButton}
				>
					<Text style={styles.backText}>Volver a almacenes</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<View style={styles.container}>
			<WarehouseForm
				error={error}
				isSubmitting={isSubmitting}
				onCancel={backToContext}
				onSubmit={submitWarehouse}
				warehouse={warehouse}
			/>
			<Pressable
				accessibilityRole="button"
				onPress={() =>
					router.push(`/?warehouseId=${encodeURIComponent(warehouse.id)}` as Href)
				}
				style={styles.inventoryButton}
			>
				<Text style={styles.inventoryButtonText}>
					Ver existencias de este almacén
				</Text>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { backgroundColor: "#F3F8F7", flex: 1 },
	centered: { alignItems: "center", flex: 1, justifyContent: "center", padding: 24 },
	message: { color: "#667A7F", fontSize: 15, marginTop: 10, textAlign: "center" },
	backButton: { marginTop: 12, padding: 8 },
	backText: { color: "#173F4A", fontSize: 14, fontWeight: "700" },
	inventoryButton: {
		alignItems: "center",
		backgroundColor: "#EAF4F1",
		borderRadius: 12,
		justifyContent: "center",
		marginHorizontal: 18,
		marginBottom: 18,
		minHeight: 46,
	},
	inventoryButtonText: { color: "#28735F", fontSize: 14, fontWeight: "700" },
});
