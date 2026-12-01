import { router, type Href } from "expo-router";
import { useState } from "react";
import {
	ActivityIndicator,
	FlatList,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import type { Fruit } from "./components/fruit";
import { ReadFruit } from "./components/readFruit";
import { DeleteFruit } from "./components/deleteFruit";
import { useInventoryContext } from "./inventoryContext";

export function InventoryView() {
	const {
		fruits,
		isLoading,
		error: contextError,
		refresh,
		deleteFruit,
	} = useInventoryContext();
	const [fruitToDelete, setFruitToDelete] = useState<Fruit | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [operationError, setOperationError] = useState<string | null>(null);
	const error = operationError ?? contextError;

	const confirmDelete = async () => {
		if (!fruitToDelete || isDeleting) return;
		setIsDeleting(true);
		setOperationError(null);
		try {
			await deleteFruit(fruitToDelete.id);
			setFruitToDelete(null);
		} catch (deleteError) {
			console.error("No se pudo eliminar la fruta.", deleteError);
			setOperationError(
				deleteError instanceof Error
					? deleteError.message
					: "No se pudo eliminar la fruta. Intenta de nuevo.",
			);
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<View style={styles.container}>
			<View style={styles.header}>
				<View style={styles.heading}>
					<Text style={styles.eyebrow}>CATÁLOGO DE FRUTAS</Text>
					<Text style={styles.title}>Frutas</Text>
					<Text style={styles.subtitle}>
						Administra las frutas que puedes asignar a tus existencias.
					</Text>
				</View>
				<Pressable
					accessibilityRole="button"
					onPress={() =>
						router.push(
							`/inventory/add?returnTo=${encodeURIComponent("/fruits")}` as Href,
						)
					}
					style={styles.addButton}
				>
					<Text style={styles.addButtonText}>+ Agregar</Text>
				</Pressable>
			</View>
			<Pressable
				accessibilityRole="button"
				onPress={() => router.replace("/" as Href)}
				style={styles.backButton}
			>
				<Text style={styles.backText}>‹ Volver al inventario</Text>
			</Pressable>
			{error && (
				<View accessibilityRole="alert" style={styles.errorCard}>
					<Text style={styles.errorText}>{error}</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							setOperationError(null);
							refresh();
						}}
					>
						<Text style={styles.retryText}>Reintentar</Text>
					</Pressable>
				</View>
			)}
			<DeleteFruit
				fruit={fruitToDelete}
				isProcessing={isDeleting}
				onCancel={() => setFruitToDelete(null)}
				onConfirm={() => void confirmDelete()}
			/>
			{isLoading ? (
				<View style={styles.loading}>
					<ActivityIndicator color="#27836F" />
					<Text style={styles.subtitle}>Cargando frutas...</Text>
				</View>
			) : error ? null : (
				<FlatList
					contentContainerStyle={styles.list}
					data={fruits}
					keyExtractor={(fruit) => fruit.id}
					ListEmptyComponent={
						<View style={styles.emptyCard}>
							<Text style={styles.emptyTitle}>Aún no hay frutas</Text>
							<Text style={styles.subtitle}>
								Agrega una fruta para asignarla a una existencia.
							</Text>
						</View>
					}
					renderItem={({ item }) => (
						<ReadFruit
							fruit={item}
							onDelete={setFruitToDelete}
							onEdit={(fruit) =>
								router.push(
									`/inventory/${encodeURIComponent(fruit.id)}?returnTo=${encodeURIComponent("/fruits")}` as Href,
								)
							}
						/>
					)}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: { backgroundColor: "#F3F8F7", flex: 1, padding: 18, paddingTop: 24 },
	header: { alignItems: "center", flexDirection: "row", gap: 10, marginBottom: 12 },
	heading: { flex: 1, minWidth: 0 },
	eyebrow: { color: "#39806E", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
	title: { color: "#173F4A", fontSize: 28, fontWeight: "800", marginTop: 4 },
	subtitle: { color: "#667A7F", fontSize: 13, lineHeight: 19, marginTop: 4 },
	addButton: {
		alignItems: "center",
		backgroundColor: "#27836F",
		borderRadius: 12,
		justifyContent: "center",
		minHeight: 44,
		paddingHorizontal: 12,
	},
	addButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
	backButton: { alignSelf: "flex-start", marginBottom: 14, paddingVertical: 6 },
	backText: { color: "#28735F", fontSize: 14, fontWeight: "700" },
	errorCard: {
		backgroundColor: "#FFF1ED",
		borderColor: "#F2C9BE",
		borderRadius: 12,
		borderWidth: 1,
		marginBottom: 12,
		padding: 14,
	},
	errorText: { color: "#7E3429", fontSize: 14 },
	retryText: { color: "#A84334", fontSize: 14, fontWeight: "700", marginTop: 8 },
	loading: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center" },
	list: { paddingBottom: 24 },
	emptyCard: {
		alignItems: "center",
		backgroundColor: "#FFFFFF",
		borderColor: "#E0E9E7",
		borderRadius: 18,
		borderWidth: 1,
		padding: 28,
	},
	emptyTitle: { color: "#173F4A", fontSize: 18, fontWeight: "800" },
});
