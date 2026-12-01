import { router, type Href } from "expo-router";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";

export function WarehouseView() {
	const { warehouses, isLoading, error, refresh } = useInventoryContext();

	return (
		<View style={styles.container}>
			<View style={styles.header}>
				<View style={styles.heading}>
					<Text style={styles.eyebrow}>UBICACIONES Y CAPACIDAD</Text>
					<Text style={styles.title}>Almacenes</Text>
					<Text style={styles.subtitle}>
						La capacidad disponible se actualiza con cada movimiento de inventario.
					</Text>
				</View>
				<Pressable
					accessibilityRole="button"
					onPress={() =>
						router.push(
							`/warehouses/add?returnTo=${encodeURIComponent("/warehouses")}` as Href,
						)
					}
					style={styles.addButton}
				>
					<Text style={styles.addButtonText}>+ Agregar</Text>
				</Pressable>
			</View>

			<Pressable
				accessibilityRole="button"
				onPress={() => router.push("/" as Href)}
				style={styles.inventoryLink}
			>
				<Text style={styles.inventoryLinkText}>← Volver al inventario</Text>
			</Pressable>

			{error ? (
				<View accessibilityRole="alert" style={styles.errorCard}>
					<Text style={styles.errorText}>{error}</Text>
					<Pressable
						accessibilityRole="button"
						onPress={refresh}
						style={styles.retryButton}
					>
						<Text style={styles.retryText}>Reintentar</Text>
					</Pressable>
				</View>
			) : isLoading ? (
				<View style={styles.loading}>
					<ActivityIndicator color="#27836F" />
					<Text style={styles.loadingText}>Cargando almacenes...</Text>
				</View>
			) : (
				<FlatList
					contentContainerStyle={[
						styles.listContent,
						warehouses.length === 0 && styles.emptyListContent,
					]}
					data={warehouses}
					keyExtractor={(warehouse) => warehouse.id}
					ListEmptyComponent={
						<View style={styles.emptyCard}>
							<Text style={styles.emptyEmoji}>🏬</Text>
							<Text style={styles.emptyTitle}>Aún no hay almacenes</Text>
							<Text style={styles.emptyText}>
								Crea uno para empezar a asignar existencias.
							</Text>
						</View>
					}
					renderItem={({ item }) => {
						const remaining = Math.max(0, item.capacity - item.usedCapacity);
						return (
							<Pressable
								accessibilityRole="button"
								onPress={() =>
									router.push(
										`/warehouses/${encodeURIComponent(item.id)}?returnTo=${encodeURIComponent(
											"/warehouses",
										)}` as Href,
									)
								}
								style={styles.card}
							>
								<View style={styles.cardHeading}>
									<View style={styles.warehouseIcon}>
										<Text style={styles.warehouseIconText}>🏬</Text>
									</View>
									<View style={styles.cardInfo}>
										<Text numberOfLines={1} style={styles.name}>
											{item.name}
										</Text>
										<Text numberOfLines={1} style={styles.location}>
											{item.location}
										</Text>
										<Text style={styles.capacity}>
											{item.usedCapacity} / {item.capacity}{" "}
											{item.capacityUnit}
										</Text>
									</View>
									<Text style={styles.chevron}>›</Text>
								</View>
								<View style={styles.progressTrack}>
									<View
										style={[
											styles.progress,
											{
												width: `${
													item.capacity === 0
														? item.usedCapacity === 0
															? 0
															: 100
														: Math.min(
																100,
																(item.usedCapacity / item.capacity) * 100,
															)
												}%`,
											},
										]}
									/>
								</View>
								<Text style={styles.remaining}>
									{remaining} {item.capacityUnit} disponibles · Editar almacén
								</Text>
							</Pressable>
						);
					}}
					showsVerticalScrollIndicator={false}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: { backgroundColor: "#F3F8F7", flex: 1, padding: 18, paddingTop: 24 },
	header: { alignItems: "center", flexDirection: "row", gap: 10, marginBottom: 14 },
	heading: { flex: 1, minWidth: 0 },
	eyebrow: {
		color: "#39806E",
		fontSize: 10,
		fontWeight: "800",
		letterSpacing: 1,
		marginBottom: 6,
	},
	title: { color: "#173F4A", fontSize: 28, fontWeight: "800" },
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
	inventoryLink: { alignSelf: "flex-start", marginBottom: 14, paddingVertical: 5 },
	inventoryLinkText: { color: "#28735F", fontSize: 14, fontWeight: "700" },
	loading: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center" },
	loadingText: { color: "#667A7F", fontSize: 14 },
	errorCard: {
		backgroundColor: "#FFF1ED",
		borderColor: "#F2C9BE",
		borderRadius: 12,
		borderWidth: 1,
		padding: 14,
	},
	errorText: { color: "#7E3429", fontSize: 14 },
	retryButton: { alignSelf: "flex-start", marginTop: 8, paddingVertical: 4 },
	retryText: { color: "#A84334", fontSize: 14, fontWeight: "700" },
	listContent: { paddingBottom: 24 },
	emptyListContent: { flexGrow: 1, justifyContent: "center" },
	emptyCard: {
		alignItems: "center",
		backgroundColor: "#FFFFFF",
		borderColor: "#E0E9E7",
		borderRadius: 20,
		borderWidth: 1,
		padding: 30,
	},
	emptyEmoji: { fontSize: 38, marginBottom: 10 },
	emptyTitle: { color: "#173F4A", fontSize: 18, fontWeight: "800" },
	emptyText: { color: "#718286", fontSize: 14, marginTop: 7, textAlign: "center" },
	card: {
		backgroundColor: "#FFFFFF",
		borderColor: "#E0E9E7",
		borderRadius: 18,
		borderWidth: 1,
		marginBottom: 12,
		padding: 15,
	},
	cardHeading: { alignItems: "center", flexDirection: "row" },
	warehouseIcon: {
		alignItems: "center",
		backgroundColor: "#F0F7EF",
		borderRadius: 13,
		height: 46,
		justifyContent: "center",
		marginRight: 11,
		width: 46,
	},
	warehouseIconText: { fontSize: 24 },
	cardInfo: { flex: 1, minWidth: 0 },
	name: { color: "#173F4A", fontSize: 16, fontWeight: "700" },
	location: { color: "#65787B", fontSize: 12, marginTop: 3 },
	capacity: { color: "#39806E", fontSize: 13, fontWeight: "700", marginTop: 4 },
	chevron: { color: "#718286", fontSize: 26, paddingHorizontal: 5 },
	progressTrack: {
		backgroundColor: "#EDF2F0",
		borderRadius: 5,
		height: 8,
		marginTop: 14,
		overflow: "hidden",
	},
	progress: { backgroundColor: "#27836F", borderRadius: 5, height: "100%" },
	remaining: { color: "#65787B", fontSize: 12, marginTop: 7 },
});