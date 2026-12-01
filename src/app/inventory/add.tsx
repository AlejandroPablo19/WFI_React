import { useState } from "react";
import { router, type Href, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { FruitForm } from "@/modules/inventory/presentation/components/addFruit";
import type { FruitFormValues } from "@/modules/inventory/presentation/components/fruit";
import { useInventoryContext } from "@/modules/inventory/presentation/inventoryContext";
import { returnToPreviousScreen } from "@/modules/inventory/presentation/returnToPreviousScreen";

export default function AddInventoryFruitScreen() {
	const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
	const { createFruit } = useInventoryContext();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const backToContext = () =>
		returnToPreviousScreen(returnTo, () => router.replace("/fruits" as Href));

	const submitFruit = async (values: FruitFormValues) => {
		setIsSubmitting(true);
		setError(null);
		try {
			await createFruit(values);
			backToContext();
		} catch (createError) {
			console.error("No se pudo agregar la fruta a Firestore.", createError);
			setError(
				"No se pudo agregar la fruta. Revisa los permisos e intenta de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View style={styles.container}>
			<FruitForm
				error={error}
				isSubmitting={isSubmitting}
				mode="add"
				onCancel={backToContext}
				onSubmit={submitFruit}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		backgroundColor: "#F3F8F7",
		flex: 1,
	},
});
