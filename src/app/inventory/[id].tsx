import { useState } from "react";
import { router, type Href, useLocalSearchParams } from "expo-router";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { DeleteFruit } from "@/modules/inventory/presentation/components/deleteFruit";
import type { FruitFormValues } from "@/modules/inventory/presentation/components/fruit";
import { UpdateFruit } from "@/modules/inventory/presentation/components/updateFruit";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";
import { returnToPreviousScreen } from "@/modules/inventory/presentation/returnToPreviousScreen";

export default function EditInventoryFruitScreen() {
	const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
	const {
		fruits,
		isLoading,
		error: contextError,
		refresh,
		updateFruit,
		deleteFruit,
	} = useInventoryContext();
	const fruit = fruits.find((item) => item.id === id) ?? null;
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [operationError, setOperationError] = useState<string | null>(null);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const error = operationError ?? contextError;
	const backToContext = () =>
		returnToPreviousScreen(returnTo, () => router.replace("/fruits" as Href));

	const submitFruitUpdate = async (values: FruitFormValues) => {
		if (!fruit || isSubmitting) {
			return;
		}

		setIsSubmitting(true);
		setOperationError(null);
		try {
			await updateFruit(fruit.id, values);
			backToContext();
		} catch (updateError) {
			console.error("No se pudo actualizar la fruta en Firestore.", updateError);
			setOperationError(
				updateError instanceof Error
					? updateError.message
					: "No se pudo guardar la fruta. Intenta de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	const confirmFruitDeletion = async () => {
		if (!fruit || isDeleting) {
			return;
		}

		setIsDeleting(true);
		setOperationError(null);
		try {
			await deleteFruit(fruit.id);
			backToContext();
		} catch (deleteError) {
			console.error("No se pudo eliminar la fruta de Firestore.", deleteError);
			setOperationError(
				deleteError instanceof Error
					? deleteError.message
					: "No se pudo eliminar la fruta. Intenta de nuevo.",
			);
			setConfirmDelete(false);
		} finally {
			setIsDeleting(false);
		}
	};

	if (isLoading) {
		return (
			<View style={styles.centered}>
				<ActivityIndicator color="#27836F" />
				<Text style={styles.message}>Cargando fruta...</Text>
			</View>
		);
	}

	if (!fruit) {
		return (
			<View style={styles.centered}>
				<Text accessibilityRole="alert" style={styles.message}>
					{error ?? "No se encontró esta fruta en el catálogo."}
				</Text>
				{contextError && (
					<Pressable
						accessibilityRole="button"
						onPress={refresh}
						style={styles.retryButton}
					>
						<Text style={styles.retryText}>Reintentar</Text>
					</Pressable>
				)}
				<Pressable
					accessibilityRole="button"
					onPress={backToContext}
					style={styles.backButton}
				>
					<Text style={styles.backText}>Volver al inventario</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<View style={styles.container}>
			{confirmDelete && (
				<DeleteFruit
					fruit={fruit}
					isProcessing={isDeleting}
					onCancel={() => setConfirmDelete(false)}
					onConfirm={() => void confirmFruitDeletion()}
				/>
			)}
			<UpdateFruit
				error={error}
				fruit={fruit}
				isSubmitting={isSubmitting || isDeleting}
				onCancel={backToContext}
				onSubmit={submitFruitUpdate}
			/>
			<Pressable
				accessibilityRole="button"
				disabled={isSubmitting || isDeleting}
				onPress={() => setConfirmDelete(true)}
				style={({ pressed }) => [
					styles.deleteButton,
					(isSubmitting || isDeleting) && styles.disabled,
					pressed && styles.pressed,
				]}
			>
				<Text style={styles.deleteText}>
					{isDeleting ? "Eliminando..." : "Eliminar fruta"}
				</Text>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		backgroundColor: "#F3F8F7",
		flex: 1,
	},
	centered: {
		alignItems: "center",
		flex: 1,
		justifyContent: "center",
		padding: 24,
	},
	message: {
		color: "#667A7F",
		fontSize: 15,
		marginTop: 10,
		textAlign: "center",
	},
	retryButton: {
		marginTop: 12,
		padding: 8,
	},
	retryText: {
		color: "#28735F",
		fontSize: 14,
		fontWeight: "700",
	},
	backButton: {
		marginTop: 12,
		padding: 8,
	},
	backText: {
		color: "#173F4A",
		fontSize: 14,
		fontWeight: "700",
	},
	deleteButton: {
		alignItems: "center",
		backgroundColor: "#FFF1ED",
		borderColor: "#F2C9BE",
		borderRadius: 12,
		borderWidth: 1,
		marginHorizontal: 18,
		marginBottom: 18,
		minHeight: 48,
		justifyContent: "center",
	},
	deleteText: {
		color: "#C65340",
		fontSize: 14,
		fontWeight: "700",
	},
	disabled: {
		opacity: 0.55,
	},
	pressed: {
		opacity: 0.78,
	},
});
