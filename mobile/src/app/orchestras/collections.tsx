import { router, useLocalSearchParams } from "expo-router";
import { ScrollView } from "react-native";
import CollectionsPanel from "@/components/CollectionsPanel";
import { s } from "@/lib/ui";

// Tela modal com a gestão de coleções (a mesma da aba Coleções).
export default function ManageCollections() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <CollectionsPanel id={id} onView={() => router.back()} />
    </ScrollView>
  );
}
