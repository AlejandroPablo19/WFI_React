import { router, useLocalSearchParams, type Href } from "expo-router";
import { useMemo, useState } from "react";
import {
	ActivityIndicator, FlatList, Platform, Pressable,
	StyleSheet, Text, useWindowDimensions, View,
} from "react-native";
import type { InventoryRecord } from "../domain/inventory";
import { useInventoryContext } from "./inventoryContext";
import { ReadInventoryRecord } from "./components/readInventoryRecord";

export function InventoryRecordsView() {
	const { width } = useWindowDimensions();
	const isCompact = width < 440;
	const { warehouseId } = useLocalSearchParams<{ warehouseId?: string }>();
	const {
		records,
		fruits,
		warehouses,
		isLoading,
		error: contextError,
		refresh,
		adjustInventoryQuantity,
		deleteInventoryRecord,
	} = useInventoryContext();
	const [operationError, setOperationError] = useState<string | null>(null);
	const [processingId, setProcessingId] = useState<string | null>(null);
	const [recordToDelete, setRecordToDelete] = useState<InventoryRecord | null>(
		null,
	);
	const error = operationError ?? contextError;

	const visibleRecords = useMemo(
		() =>
			warehouseId
				? records.filter((record) => record.warehouseId === warehouseId)
				: records,
		[records, warehouseId],
	);

	const adjustStock = async (record: InventoryRecord, delta: number) => {
		setProcessingId(record.id);
		setOperationError(null);
		try {
			await adjustInventoryQuantity(record.id, delta);
		} catch (adjustError) {
			console.error("No se pudo ajustar la existencia en Firestore.", adjustError);
			setOperationError(
				adjustError instanceof Error
					? adjustError.message
					: "No se pudo ajustar la existencia. Intenta de nuevo.",
			);
		} finally {
			setProcessingId(null);
		}
	};

	const removeRecord = async () => {
		if (!recordToDelete || processingId) {
			return;
		}
		setProcessingId(recordToDelete.id);
		setOperationError(null);
		try {
			await deleteInventoryRecord(recordToDelete.id);
			setRecordToDelete(null);
		} catch (deleteError) {
			console.error("No se pudo quitar el registro de inventario.", deleteError);
			setOperationError(
				deleteError instanceof Error
					? deleteError.message
					: "No se pudo quitar el registro. Intenta de nuevo.",
			);
		} finally {
			setProcessingId(null);
		}
	};

	const emptyText = warehouseId
		? "Este almacén todavía no tiene existencias registradas."
		: "Agrega una existencia y asígnala a una fruta y un almacén.";

	return (
		<View style={[styles.container, isCompact && styles.compactContainer]}>
			<View style={[styles.header, isCompact && styles.compactHeader]}>
				<View style={styles.headerText}>
					<Text style={styles.eyebrow}>CONTROL DE EXISTENCIAS</Text>
					<Text style={styles.title}>Inventario</Text>
					<Text style={styles.subtitle}>
						Frutas y ubicaciones sincronizadas en tiempo real con Firebase.
					</Text>
				</View>
				<Pressable
					accessibilityRole="button"
					onPress={() => router.push("/inventory/records/add" as Href)}
					style={[styles.addButton, isCompact && styles.compactAddButton]}
				>
					<Text style={styles.addButtonText}>+ Agregar</Text>
				</Pressable>
			</View>

			<View style={styles.moduleLinks}>
				<Pressable
					accessibilityRole="button"
					onPress={() => router.push("/fruits" as Href)}
					style={styles.moduleButton}
				>
					<Text style={styles.moduleButtonText}>Catálogo de frutas</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					onPress={() => router.push("/warehouses" as Href)}
					style={styles.moduleButton}
				>
					<Text style={styles.moduleButtonText}>Almacenes</Text>
				</Pressable>
			</View>

			{warehouseId && (
				<Pressable
					accessibilityRole="button"
					onPress={() => router.replace("/" as Href)}
					style={styles.filterNotice}
				>
					<Text style={styles.filterNoticeText}>
						Viendo un almacén · Mostrar todo el inventario
					</Text>
				</Pressable>
			)}

			{error && (
				<View accessibilityRole="alert" style={styles.errorCard}>
					<Text style={styles.errorText}>{error}</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							setOperationError(null);
							refresh();
						}}
						style={styles.retryButton}
					>
						<Text style={styles.retryText}>Reintentar</Text>
					</Pressable>
				</View>
			)}

			{recordToDelete && (
				<View style={styles.confirmCard}>
					<Text style={styles.confirmTitle}>¿Quitar esta existencia?</Text>
					<Text style={styles.confirmText}>
						Se liberará su cantidad de la capacidad del almacén.
					</Text>
					<View style={styles.confirmActions}>
						<Pressable
							accessibilityRole="button"
							disabled={Boolean(processingId)}
							onPress={() => setRecordToDelete(null)}
							style={styles.cancelButton}
						>
							<Text style={styles.cancelText}>Cancelar</Text>
						</Pressable>
						<Pressable
							accessibilityRole="button"
							disabled={Boolean(processingId)}
							onPress={() => void removeRecord()}
							style={styles.confirmButton}
						>
							<Text style={styles.confirmButtonText}>
								{processingId ? "Quitando..." : "Sí, quitar"}
							</Text>
						</Pressable>
					</View>
				</View>
			)}

			{isLoading ? (
				<View style={styles.loading}>
					<ActivityIndicator color="#27836F" />
					<Text style={styles.loadingText}>Cargando inventario...</Text>
				</View>
			) : error ? null : (
				<FlatList
					contentContainerStyle={[
						styles.listContent,
						visibleRecords.length === 0 && styles.emptyListContent,
					]}
					data={visibleRecords}
					keyExtractor={(record) => record.id}
					ListEmptyComponent={
						<View style={styles.emptyCard}>
							<Text style={styles.emptyEmoji}>📦</Text>
							<Text style={styles.emptyTitle}>Sin existencias registradas</Text>
							<Text style={styles.emptyText}>{emptyText}</Text>
						</View>
					}
					renderItem={({ item }) => {
						const fruit = fruits.find((candidate) => candidate.id === item.fruitId);
						const warehouse = warehouses.find(
							(candidate) => candidate.id === item.warehouseId,
						);
						return (
							<ReadInventoryRecord
								fruitName={fruit?.name ?? "Fruta no disponible"}
								isAdjusting={processingId === item.id}
								onAdjust={(delta) => void adjustStock(item, delta)}
								onDelete={() => setRecordToDelete(item)}
								onEdit={() =>
									router.push(
										`/inventory/records/${encodeURIComponent(item.id)}?returnTo=${encodeURIComponent(
											warehouseId ? `/?warehouseId=${warehouseId}` : "/",
										)}` as Href,
									)
								}
								onOpenFruit={() =>
									fruit &&
									router.push(
										`/inventory/${encodeURIComponent(fruit.id)}?returnTo=${encodeURIComponent(
											warehouseId ? `/?warehouseId=${warehouseId}` : "/",
										)}` as Href,
									)
								}
								onOpenWarehouse={() =>
									warehouse &&
									router.push(
										`/warehouses/${encodeURIComponent(warehouse.id)}?returnTo=${encodeURIComponent(
											warehouseId ? `/?warehouseId=${warehouseId}` : "/",
										)}` as Href,
									)
								}
								record={item}
								warehouseName={warehouse?.name ?? "Almacén no disponible"}
							/>
						);
					}}
					showsVerticalScrollIndicator={false}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		backgroundColor: "#F3F8F7",
		flex: 1,
		paddingHorizontal: 18,
		paddingTop: Platform.OS === "web" ? 24 : 16,
	},
	compactContainer: { paddingHorizontal: 14 },
	header: {
		alignItems: "center",
		flexDirection: "row",
		gap: 12,
		justifyContent: "space-between",
		marginBottom: 16,
	},
	compactHeader: { alignItems: "flex-start", flexDirection: "column" },
	headerText: { flex: 1, minWidth: 0 },
	eyebrow: {
		color: "#39806E",
		fontSize: 10,
		fontWeight: "800",
		letterSpacing: 1,
		marginBottom: 6,
	},
	title: { color: "#173F4A", fontSize: 28, fontWeight: "800" },
	subtitle: { color: "#667A7F", fontSize: 14, lineHeight: 20, marginTop: 4 },
	addButton: {
		alignItems: "center",
		backgroundColor: "#27836F",
		borderRadius: 12,
		justifyContent: "center",
		marginLeft: 10,
		minHeight: 46,
		paddingHorizontal: 14,
	},
	compactAddButton: { alignSelf: "flex-start", marginLeft: 0 },
	addButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
	moduleLinks: { flexDirection: "row", gap: 9, marginBottom: 14 },
	moduleButton: {
		backgroundColor: "#FFFFFF",
		borderColor: "#D7E4E8",
		borderRadius: 10,
		borderWidth: 1,
		flex: 1,
		justifyContent: "center",
		minHeight: 42,
		paddingHorizontal: 10,
	},
	moduleButtonText: {
		color: "#28735F",
		fontSize: 12,
		fontWeight: "700",
		textAlign: "center",
	},
	filterNotice: {
		backgroundColor: "#EAF4F1",
		borderRadius: 10,
		marginBottom: 12,
		padding: 10,
	},
	filterNoticeText: { color: "#28735F", fontSize: 13, fontWeight: "700" },
	errorCard: {
		backgroundColor: "#FFF1ED",
		borderColor: "#F2C9BE",
		borderRadius: 12,
		borderWidth: 1,
		marginBottom: 16,
		padding: 14,
	},
	errorText: { color: "#7E3429", fontSize: 14 },
	retryButton: { alignSelf: "flex-start", marginTop: 8, paddingVertical: 4 },
	retryText: { color: "#A84334", fontSize: 14, fontWeight: "700" },
	loading: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center" },
	loadingText: { color: "#667A7F", fontSize: 14 },
	listContent: { paddingBottom: 24 },
	emptyListContent: { flexGrow: 1, justifyContent: "center" },
	emptyCard: {
		alignItems: "center",
		backgroundColor: "#FFFFFF",
		borderColor: "#E0E9E7",
		borderRadius: 20,
		borderWidth: 1,
		paddingHorizontal: 24,
		paddingVertical: 36,
	},
	emptyEmoji: { fontSize: 40, marginBottom: 12 },
	emptyTitle: { color: "#173F4A", fontSize: 18, fontWeight: "800" },
	emptyText: {
		color: "#718286",
		fontSize: 14,
		lineHeight: 20,
		marginTop: 7,
		textAlign: "center",
	},
	confirmCard: {
		backgroundColor: "#FFF9F6",
		borderColor: "#F2C9BE",
		borderRadius: 14,
		borderWidth: 1,
		marginBottom: 14,
		padding: 14,
	},
	confirmTitle: { color: "#7E3429", fontSize: 15, fontWeight: "800" },
	confirmText: { color: "#745D58", fontSize: 13, marginTop: 4 },
	confirmActions: { flexDirection: "row", gap: 8, marginTop: 12 },
	cancelButton: {
		borderColor: "#E7D7D3",
		borderRadius: 9,
		borderWidth: 1,
		justifyContent: "center",
		minHeight: 38,
		paddingHorizontal: 12,
	},
	cancelText: { color: "#745D58", fontSize: 13, fontWeight: "700" },
	confirmButton: {
		backgroundColor: "#C65340",
		borderRadius: 9,
		justifyContent: "center",
		minHeight: 38,
		paddingHorizontal: 12,
	},
	confirmButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
