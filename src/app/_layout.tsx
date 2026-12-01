import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { InventoryProvider } from '@/modules/inventory/presentation/inventoryContext';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <InventoryProvider>
        <AnimatedSplashOverlay />
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: '#F3F8F7' },
            headerStyle: { backgroundColor: '#F3F8F7' },
            headerTintColor: '#173F4A',
            headerTitleStyle: { fontWeight: '700' },
          }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="inventory/records/add" options={{ title: 'Agregar existencia' }} />
          <Stack.Screen name="inventory/records/[id]" options={{ title: 'Editar existencia' }} />
          <Stack.Screen name="inventory/add" options={{ title: 'Agregar fruta' }} />
          <Stack.Screen name="inventory/[id]" options={{ title: 'Editar fruta' }} />
          <Stack.Screen name="fruits/index" options={{ title: 'Frutas' }} />
          <Stack.Screen name="warehouses/index" options={{ title: 'Almacenes' }} />
          <Stack.Screen name="warehouses/add" options={{ title: 'Agregar almacén' }} />
          <Stack.Screen name="warehouses/[id]" options={{ title: 'Editar almacén' }} />
        </Stack>
      </InventoryProvider>
    </ThemeProvider>
  );
}