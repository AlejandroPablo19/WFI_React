import { Pressable, StyleSheet, Text, View } from "react-native";
import type { InventoryRecord } from "../../domain/inventory";

interface ReadInventoryRecordProps {
	record: InventoryRecord;
	fruitName: string;
	warehouseName: string;
	isAdjusting: boolean;
	onAdjust: (delta: number) => void;
	onDelete: () => void;
	onEdit: () => void;
	onOpenFruit: () => void;
	onOpenWarehouse: () => void;
}

export function ReadInventoryRecord({
	record,
	fruitName,
	warehouseName,
	isAdjusting,
	onAdjust,
	onDelete,
	onEdit,
	onOpenFruit,
	onOpenWarehouse,
}: ReadInventoryRecordProps) {
	return (
		<View style={styles.card}>
			<View style={styles.heading}>
				<View style={styles.icon}>
					<Text style={styles.iconText}>📦</Text>
				</View>
				<View style={styles.info}>
					<Text numberOfLines={1} style={styles.name}>
						{fruitName}
					</Text>
					<Text style={styles.quantity}>
						{record.quantity} {record.unit}
					</Text>
					<Text numberOfLines={1} style={styles.location}>
						En: {warehouseName}
					</Text>
				</View>
				<View style={styles.stepper}>
					<Pressable
						accessibilityLabel={`Restar una unidad a ${fruitName}`}
						accessibilityRole="button"
						disabled={isAdjusting || record.quantity <= 0}
						onPress={() => onAdjust(-1)}
						style={[styles.stepButton, styles.minus, isAdjusting && styles.disabled]}
					>
						<Text style={styles.stepText}>−</Text>
					</Pressable>
					<Pressable
						accessibilityLabel={`Sumar una unidad a ${fruitName}`}
						accessibilityRole="button"
						disabled={isAdjusting}
						onPress={() => onAdjust(1)}
						style={[styles.stepButton, styles.plus, isAdjusting && styles.disabled]}
					>
						<Text style={styles.plusText}>+</Text>
					</Pressable>
				</View>
			</View>

			<View style={styles.links}>
				<Pressable accessibilityRole="button" onPress={onOpenFruit} style={styles.linkButton}>
					<Text style={styles.linkText}>Ver fruta</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					onPress={onOpenWarehouse}
					style={styles.linkButton}
				>
					<Text style={styles.linkText}>Ver almacén</Text>
				</Pressable>
				<Pressable accessibilityRole="button" onPress={onEdit} style={styles.linkButton}>
					<Text style={styles.linkText}>Editar</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					disabled={isAdjusting}
					onPress={onDelete}
					style={[styles.linkButton, styles.removeLink]}
				>
					<Text style={styles.removeText}>Quitar</Text>
				</Pressable>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	card: {
		backgroundColor: "#FFFFFF",
		borderColor: "#E0E9E7",
		borderRadius: 18,
		borderWidth: 1,
		marginBottom: 12,
		padding: 14,
	},
	heading: { alignItems: "center", flexDirection: "row" },
	icon: {
		alignItems: "center",
		backgroundColor: "#F0F7EF",
		borderRadius: 14,
		height: 48,
		justifyContent: "center",
		marginRight: 12,
		width: 48,
	},
	iconText: { fontSize: 24 },
	info: { flex: 1, minWidth: 0 },
	name: { color: "#173F4A", fontSize: 16, fontWeight: "700", marginBottom: 3 },
	quantity: { color: "#39806E", fontSize: 15, fontWeight: "800" },
	location: { color: "#65787B", fontSize: 12, marginTop: 3 },
	stepper: { flexDirection: "row", gap: 7, marginLeft: 8 },
	stepButton: {
		alignItems: "center",
		borderRadius: 10,
		height: 40,
		justifyContent: "center",
		width: 40,
	},
	minus: { backgroundColor: "#F1F5F4", borderColor: "#D7E4E8", borderWidth: 1 },
	plus: { backgroundColor: "#27836F" },
	stepText: { color: "#35575D", fontSize: 22, fontWeight: "600" },
	plusText: { color: "#FFFFFF", fontSize: 22, fontWeight: "600" },
	links: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 12 },
	linkButton: {
		backgroundColor: "#EAF4F1",
		borderRadius: 8,
		minHeight: 34,
		justifyContent: "center",
		paddingHorizontal: 10,
	},
	linkText: { color: "#28735F", fontSize: 12, fontWeight: "700" },
	removeLink: { backgroundColor: "#FFF1ED" },
	removeText: { color: "#C65340", fontSize: 12, fontWeight: "700" },
	disabled: { opacity: 0.45 },
});