import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#1a1a1a',
        },
        headerTintColor: '#fff',
        headerShown: false,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="trade-detail"
        options={{
          headerShown: true,
          title: 'Trade Details',
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="edit-trade"
        options={{
          headerShown: false,
          title: 'Edit Trade',
          presentation: 'card',
        }}
      />
    </Stack>
  );
}
