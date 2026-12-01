import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Fruit } from "./fruit";

interface ReadFruitProps {
	fruit: Fruit;
	onEdit: (fruit: Fruit) => void;
	onDelete: (fruit: Fruit) => void;
}

export function ReadFruit({ fruit, onEdit, onDelete }: ReadFruitProps) {
	return (
		<View style={styles.card}>
			<View style={styles.info}>
				<Text style={styles.name}>{fruit.name}</Text>
				<Text style={styles.quantity}>
					{fruit.quantity} {fruit.unit}
				</Text>
			</View>
			<Pressable
				accessibilityRole="button"
				onPress={() => onEdit(fruit)}
				style={styles.action}
			>
				<Text style={styles.actionText}>Editar</Text>
			</Pressable>
			<Pressable
				accessibilityRole="button"
				onPress={() => onDelete(fruit)}
				style={[styles.action, styles.deleteAction]}
			>
				<Text style={styles.deleteText}>Eliminar</Text>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	card: {
		alignItems: "center",
		backgroundColor: "#FFFFFF",
		borderColor: "#E0E9E7",
		borderRadius: 16,
		borderWidth: 1,
		flexDirection: "row",
		gap: 8,
		marginBottom: 10,
		padding: 14,
	},
	info: { flex: 1, minWidth: 0 },
	name: { color: "#173F4A", fontSize: 16, fontWeight: "700" },
	quantity: { color: "#39806E", fontSize: 13, marginTop: 4 },
	action: {
		backgroundColor: "#EAF4F1",
		borderRadius: 8,
		justifyContent: "center",
		minHeight: 36,
		paddingHorizontal: 10,
	},
	actionText: { color: "#28735F", fontSize: 12, fontWeight: "700" },
	deleteAction: { backgroundColor: "#FFF1ED" },
	deleteText: { color: "#C65340", fontSize: 12, fontWeight: "700" },
});
