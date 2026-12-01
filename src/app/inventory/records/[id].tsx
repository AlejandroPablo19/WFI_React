import { useState } from "react";
import { router, type Href, useLocalSearchParams } from "expo-router";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import type { InventoryFormValues } from "@/modules/inventory/domain/inventory";
import { InventoryRecordForm } from "@/modules/inventory/presentation/components/inventoryRecordForm";
import { returnToPreviousScreen } from "@/modules/inventory/presentation/returnToPreviousScreen";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";

export default function EditInventoryRecordScreen() {
	const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
	const {
		records,
		isLoading,
		error: contextError,
		refresh,
		updateInventoryRecord,
	} = useInventoryContext();
	const record = records.find((item) => item.id === id) ?? null;
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [operationError, setOperationError] = useState<string | null>(null);
	const error = operationError ?? contextError;

	const returnToContext = () =>
		returnToPreviousScreen(returnTo, () => router.replace("/" as Href));

	const submitRecord = async (values: InventoryFormValues) => {
		if (!record || isSubmitting) return;
		setIsSubmitting(true);
		setOperationError(null);
		try {
			await updateInventoryRecord(record.id, values);
			returnToContext();
		} catch (updateError) {
			console.error("No se pudo actualizar la existencia en Firestore.", updateError);
			setOperationError(
				updateError instanceof Error
					? updateError.message
					: "No se pudo guardar la existencia. Intenta de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<View style={styles.centered}>
				<ActivityIndicator color="#27836F" />
				<Text style={styles.message}>Cargando existencia...</Text>
			</View>
		);
	}

	if (!record) {
		return (
			<View style={styles.centered}>
				<Text accessibilityRole="alert" style={styles.message}>
					{error ?? "No se encontró esta existencia."}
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
					onPress={returnToContext}
					style={styles.backButton}
				>
					<Text style={styles.backText}>Volver al inventario</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<View style={styles.container}>
			<InventoryRecordForm
				error={error}
				isSubmitting={isSubmitting}
				onCancel={returnToContext}
				onCreateFruit={() =>
					router.push(
						`/inventory/add?returnTo=${encodeURIComponent(`/inventory/records/${record.id}`)}` as Href,
					)
				}
				onCreateWarehouse={() =>
					router.push(
						`/warehouses/add?returnTo=${encodeURIComponent(`/inventory/records/${record.id}`)}` as Href,
					)
				}
				onSubmit={submitRecord}
				record={record}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { backgroundColor: "#F3F8F7", flex: 1 },
	centered: { alignItems: "center", flex: 1, justifyContent: "center", padding: 24 },
	message: { color: "#667A7F", fontSize: 15, marginTop: 10, textAlign: "center" },
	backButton: { marginTop: 12, padding: 8 },
	backText: { color: "#173F4A", fontSize: 14, fontWeight: "700" },
});
