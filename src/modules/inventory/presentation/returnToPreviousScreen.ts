import { router, type Href } from "expo-router";

export function returnToPreviousScreen(
	returnTo: string | undefined,
	fallback: () => void,
): void {
	if (returnTo) {
		if (router.canGoBack()) {
			router.back();
			return;
		}
		router.replace(returnTo as Href);
		return;
	}
	fallback();
}