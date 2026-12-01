import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import type { Warehouse, WarehouseFormValues } from "../../domain/warehouse";

interface WarehouseFormProps {
	warehouse?: Warehouse;
	error: string | null;
	isSubmitting: boolean;
	onCancel: () => void;
	onSubmit: (values: WarehouseFormValues) => Promise<void>;
}

export function WarehouseForm({
	warehouse,
	error,
	isSubmitting,
	onCancel,
	onSubmit,
}: WarehouseFormProps) {
	const [name, setName] = useState(warehouse?.name ?? "");
	const [location, setLocation] = useState(warehouse?.location ?? "");
	const [capacity, setCapacity] = useState(
		warehouse ? String(warehouse.capacity) : "",
	);
	const [capacityUnit, setCapacityUnit] = useState(
		warehouse?.capacityUnit ?? "pallets",
	);
	const [validationError, setValidationError] = useState<string | null>(null);

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === "ios" ? "padding" : undefined}
			style={styles.container}
		>
			<ScrollView
				contentContainerStyle={styles.screen}
				keyboardShouldPersistTaps="handled"
			>
				<View style={styles.card}>
					<Text style={styles.eyebrow}>GESTIÓN DE ALMACENES</Text>
					<Text style={styles.title}>
						{warehouse ? "Editar almacén" : "Nuevo almacén"}
					</Text>
					<Text style={styles.subtitle}>
						La capacidad y la unidad definen cuánto inventario puede guardarse.
					</Text>

					<Text style={styles.label}>Nombre</Text>
					<TextInput
						accessibilityLabel="Nombre del almacén"
						autoCapitalize="words"
						onChangeText={(value) => {
							setName(value);
							setValidationError(null);
						}}
						placeholder="Ej. Cámara fría"
						placeholderTextColor="#8A9A9E"
						style={styles.input}
						value={name}
					/>

					<Text style={styles.label}>Ubicación</Text>
					<TextInput
						accessibilityLabel="Ubicación del almacén"
						autoCapitalize="words"
						onChangeText={(value) => {
							setLocation(value);
							setValidationError(null);
						}}
						placeholder="Ej. Cámara fría"
						placeholderTextColor="#8A9A9E"
						style={styles.input}
						value={location}
					/>

					<Text style={styles.label}>Capacidad total</Text>
					<TextInput
						accessibilityLabel="Capacidad total"
						keyboardType="decimal-pad"
						onChangeText={(value) => {
							setCapacity(value);
							setValidationError(null);
						}}
						placeholder="Ej. 500"
						placeholderTextColor="#8A9A9E"
						style={styles.input}
						value={capacity}
					/>

					<Text style={styles.label}>Unidad de capacidad</Text>
					<TextInput
						accessibilityLabel="Unidad de capacidad"
						autoCapitalize="none"
						onChangeText={(value) => {
							setCapacityUnit(value);
							setValidationError(null);
						}}
						placeholder="Ej. kg o piezas (debe coincidir con la fruta)"
						placeholderTextColor="#8A9A9E"
						style={styles.input}
						value={capacityUnit}
					/>
					{warehouse && (
						<Text style={styles.helper}>
							En uso: {warehouse.usedCapacity} {warehouse.capacityUnit}
						</Text>
					)}

					{(validationError || error) && (
						<Text accessibilityRole="alert" style={styles.error}>
							{validationError ?? error}
						</Text>
					)}

					<View style={styles.actions}>
						<Pressable
							accessibilityRole="button"
							disabled={isSubmitting}
							onPress={onCancel}
							style={[styles.secondaryButton, isSubmitting && styles.disabled]}
						>
							<Text style={styles.secondaryText}>Cancelar</Text>
						</Pressable>
						<Pressable
							accessibilityRole="button"
							disabled={isSubmitting}
							onPress={() => {
								const parsedCapacity = Number(capacity.trim().replace(",", "."));
								if (
									!name.trim() ||
									!location.trim() ||
									!capacity.trim() ||
									!Number.isFinite(parsedCapacity) ||
									parsedCapacity < 0 ||
									!capacityUnit.trim()
								) {
									setValidationError(
										"Ingresa nombre, ubicación, capacidad no negativa y unidad válidos.",
									);
									return;
								}
								setValidationError(null);
								void onSubmit({
									name: name.trim(),
									location: location.trim(),
									capacity: parsedCapacity,
									capacityUnit: capacityUnit.trim(),
								});
							}}
							style={[styles.primaryButton, isSubmitting && styles.disabled]}
						>
							<Text style={styles.primaryText}>
								{isSubmitting ? "Guardando..." : "Guardar almacén"}
							</Text>
						</Pressable>
					</View>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1 },
	screen: { flexGrow: 1, padding: 18, paddingBottom: 32 },
	card: {
		backgroundColor: "#FFFFFF",
		borderColor: "#D7E4E8",
		borderRadius: 22,
		borderWidth: 1,
		padding: 22,
	},
	eyebrow: {
		color: "#39806E",
		fontSize: 11,
		fontWeight: "800",
		letterSpacing: 1.1,
		marginBottom: 8,
	},
	title: { color: "#173F4A", fontSize: 24, fontWeight: "800" },
	subtitle: { color: "#667A7F", fontSize: 14, lineHeight: 20, marginTop: 6 },
	label: {
		color: "#294D54",
		fontSize: 13,
		fontWeight: "700",
		marginBottom: 7,
		marginTop: 16,
	},
	input: {
		backgroundColor: "#F7FAF9",
		borderColor: "#D7E4E8",
		borderRadius: 12,
		borderWidth: 1,
		color: "#173F4A",
		fontSize: 16,
		minHeight: 50,
		paddingHorizontal: 14,
	},
	helper: { color: "#718286", fontSize: 13, marginTop: 8 },
	error: { color: "#A84334", fontSize: 14, lineHeight: 20, marginTop: 14 },
	actions: { flexDirection: "row", gap: 10, marginTop: 26 },
	primaryButton: {
		alignItems: "center",
		backgroundColor: "#27836F",
		borderRadius: 12,
		flex: 1,
		justifyContent: "center",
		minHeight: 50,
		paddingHorizontal: 12,
	},
	primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
	secondaryButton: {
		alignItems: "center",
		backgroundColor: "#F1F5F4",
		borderColor: "#D7E4E8",
		borderRadius: 12,
		borderWidth: 1,
		justifyContent: "center",
		minHeight: 50,
		paddingHorizontal: 16,
	},
	secondaryText: { color: "#35575D", fontSize: 14, fontWeight: "700" },
	disabled: { opacity: 0.55 },
});