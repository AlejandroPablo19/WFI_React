import { useState } from "react";
import {
	ActivityIndicator,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import type { InventoryFormValues, InventoryRecord } from "../../domain/inventory";
import { useInventoryContext } from "../inventoryContext";

interface InventoryRecordFormProps {
	record?: InventoryRecord;
	error: string | null;
	isSubmitting: boolean;
	onCancel: () => void;
	onCreateFruit: () => void;
	onCreateWarehouse: () => void;
	onSubmit: (values: InventoryFormValues) => Promise<void>;
}

export function InventoryRecordForm({
	record,
	error,
	isSubmitting,
	onCancel,
	onCreateFruit,
	onCreateWarehouse,
	onSubmit,
}: InventoryRecordFormProps) {
	const {
		fruits,
		warehouses,
		isLoading,
		error: contextError,
		refresh,
	} = useInventoryContext();
	const [fruitId, setFruitId] = useState(record?.fruitId ?? "");
	const [warehouseId, setWarehouseId] = useState(record?.warehouseId ?? "");
	const [quantity, setQuantity] = useState(record ? String(record.quantity) : "");
	const [validationError, setValidationError] = useState<string | null>(null);

	const selectedFruit = fruits.find((fruit) => fruit.id === fruitId);
	const compatibleWarehouses = selectedFruit
		? warehouses.filter(
				(warehouse) =>
					warehouse.capacityUnit.trim() === selectedFruit.unit.trim(),
			)
		: [];

	const submit = () => {
		const parsedQuantity = Number(quantity.trim().replace(",", "."));
		if (
			!fruitId ||
			!warehouseId ||
			!quantity.trim() ||
			!Number.isFinite(parsedQuantity) ||
			parsedQuantity < 0
		) {
			setValidationError(
				"Selecciona fruta y almacén e ingresa una cantidad válida no negativa.",
			);
			return;
		}
		setValidationError(null);
		void onSubmit({ fruitId, warehouseId, quantity: parsedQuantity });
	};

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
					<Text style={styles.eyebrow}>CONTROL DE EXISTENCIAS</Text>
					<Text style={styles.title}>
						{record ? "Editar existencia" : "Agregar al inventario"}
					</Text>
					<Text style={styles.subtitle}>
						Asocia una fruta con un almacén. Sus unidades deben coincidir.
					</Text>
					{isLoading ? (
						<View style={styles.loading}>
							<ActivityIndicator color="#27836F" />
							<Text style={styles.helper}>Cargando frutas y almacenes...</Text>
						</View>
					) : contextError ? (
						<View>
							<Text accessibilityRole="alert" style={styles.error}>
								{contextError}
							</Text>
							<Pressable
								accessibilityRole="button"
								onPress={refresh}
								style={styles.retryButton}
							>
								<Text style={styles.retryText}>Reintentar</Text>
							</Pressable>
						</View>
					) : (
						<>
							<Text style={styles.label}>Fruta</Text>
							<View style={styles.options}>
								{fruits.map((fruit) => (
									<Pressable
										accessibilityRole="button"
										key={fruit.id}
										onPress={() => {
											setFruitId(fruit.id);
											setWarehouseId("");
										}}
										style={[
											styles.option,
											fruitId === fruit.id && styles.selectedOption,
										]}
									>
										<Text
											style={[
												styles.optionText,
												fruitId === fruit.id && styles.selectedOptionText,
											]}
										>
											{fruit.name} ({fruit.unit})
										</Text>
									</Pressable>
								))}
								<Pressable
									accessibilityRole="button"
									onPress={onCreateFruit}
									style={[styles.option, styles.addOption]}
								>
									<Text style={styles.addOptionText}>+ Nueva fruta</Text>
								</Pressable>
							</View>
							<Text style={styles.label}>Almacén</Text>
							{selectedFruit && compatibleWarehouses.length === 0 && (
								<Text style={styles.helper}>
									No hay almacenes con unidad “{selectedFruit.unit}”.
								</Text>
							)}
							<View style={styles.options}>
								{compatibleWarehouses.map((warehouse) => {
									const available = Math.max(
										0,
										warehouse.capacity -
											warehouse.usedCapacity +
											(record?.warehouseId === warehouse.id
												? record.quantity
												: 0),
									);
									return (
										<Pressable
											accessibilityRole="button"
											key={warehouse.id}
											onPress={() => setWarehouseId(warehouse.id)}
											style={[
												styles.option,
												warehouseId === warehouse.id && styles.selectedOption,
											]}
										>
											<Text
												style={[
													styles.optionText,
													warehouseId === warehouse.id &&
														styles.selectedOptionText,
												]}
											>
												{warehouse.name} · {available} {warehouse.capacityUnit} libres
											</Text>
										</Pressable>
									);
								})}
								<Pressable
									accessibilityRole="button"
									onPress={onCreateWarehouse}
									style={[styles.option, styles.addOption]}
								>
									<Text style={styles.addOptionText}>+ Nuevo almacén</Text>
								</Pressable>
							</View>
							<Text style={styles.label}>
								Cantidad{selectedFruit ? ` (${selectedFruit.unit})` : ""}
							</Text>
							<TextInput
								accessibilityLabel="Cantidad a guardar"
								keyboardType="decimal-pad"
								onChangeText={(value) => {
									setQuantity(value);
									setValidationError(null);
								}}
								placeholder="Ej. 12"
								placeholderTextColor="#8A9A9E"
								style={styles.input}
								value={quantity}
							/>
						</>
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
							disabled={isSubmitting || isLoading || Boolean(contextError)}
							onPress={submit}
							style={[
								styles.primaryButton,
								(isSubmitting || isLoading || Boolean(contextError)) &&
									styles.disabled,
							]}
						>
							<Text style={styles.primaryText}>
								{isSubmitting
									? "Guardando..."
									: record
										? "Guardar cambios"
										: "Agregar existencia"}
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
		marginBottom: 8,
		marginTop: 18,
	},
	options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	option: {
		backgroundColor: "#F7FAF9",
		borderColor: "#D7E4E8",
		borderRadius: 10,
		borderWidth: 1,
		justifyContent: "center",
		minHeight: 40,
		paddingHorizontal: 12,
		paddingVertical: 8,
	},
	selectedOption: { backgroundColor: "#E5F3EF", borderColor: "#27836F" },
	optionText: { color: "#35575D", fontSize: 13, fontWeight: "600" },
	selectedOptionText: { color: "#216D5D", fontWeight: "700" },
	addOption: { backgroundColor: "#FFFFFF", borderStyle: "dashed" },
	addOptionText: { color: "#28735F", fontSize: 13, fontWeight: "700" },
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
	loading: { alignItems: "center", gap: 10, paddingVertical: 28 },
	helper: { color: "#718286", fontSize: 13, lineHeight: 19, marginTop: 5 },
	error: { color: "#A84334", fontSize: 14, lineHeight: 20, marginTop: 14 },
	retryButton: { alignSelf: "flex-start", marginTop: 8, paddingVertical: 4 },
	retryText: { color: "#A84334", fontSize: 14, fontWeight: "700" },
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
