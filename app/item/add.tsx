import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { getCurrentLocation } from "~/lib/location";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { CategoryRow, ItemCondition } from "~/types/db";

const CONDITIONS: { key: ItemCondition; label: string }[] = [
  { key: "new", label: "New" },
  { key: "like_new", label: "Like new" },
  { key: "good", label: "Good" },
  { key: "fair", label: "Fair" },
];

export default function AddItem() {
  const router = useRouter();
  const { userId } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hourly, setHourly] = useState("");
  const [daily, setDaily] = useState("");
  const [deposit, setDeposit] = useState("");
  const [itemValue, setItemValue] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [condition, setCondition] = useState<ItemCondition>("good");
  const [category, setCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  async function useMyLocation() {
    setLocating(true);
    const pos = await getCurrentLocation();
    setLocating(false);
    if (!pos) {
      Alert.alert("Couldn't get location", "Permission denied or unavailable. Enter coords manually.");
      return;
    }
    setLat(pos.lat.toFixed(6));
    setLng(pos.lng.toFixed(6));
  }

  useEffect(() => {
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => setCategories((data ?? []) as CategoryRow[]));
  }, []);

  async function pick() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Photo access", "We need photo access to add images.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.6,
      selectionLimit: 5,
    });
    if (res.canceled) return;
    setImages((prev) => [...prev, ...res.assets.map((a) => a.uri)].slice(0, 5));
  }

  async function uploadImages(): Promise<string[]> {
    if (images.length === 0) return [];
    const uploaded: string[] = [];
    for (const uri of images) {
      // Skip if already remote
      if (uri.startsWith("http")) {
        uploaded.push(uri);
        continue;
      }
      try {
        const resp = await fetch(uri);
        const blob = await resp.blob();
        const ext = uri.split(".").pop()?.split("?")[0] ?? "jpg";
        const path = `items/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from("items").upload(path, blob, {
          contentType: blob.type || "image/jpeg",
          upsert: false,
        });
        if (error) {
          // Storage bucket may not exist — keep local URI as a placeholder for MVP demo
          uploaded.push(uri);
          continue;
        }
        const { data } = supabase.storage.from("items").getPublicUrl(path);
        uploaded.push(data.publicUrl);
      } catch {
        uploaded.push(uri);
      }
    }
    return uploaded;
  }

  async function onSubmit() {
    if (!userId) return;
    if (!title || !daily) {
      Alert.alert("Missing fields", "At least title and daily price are required.");
      return;
    }
    setSaving(true);
    const finalImages = await uploadImages();
    const { error } = await supabase.from("items").insert({
      owner_id: userId,
      title,
      description,
      category_id: category,
      images: finalImages,
      hourly_price: Number(hourly) || 0,
      daily_price: Number(daily) || 0,
      deposit_amount: Number(deposit) || 0,
      item_value: Number(itemValue) || 0,
      condition,
      address,
      location_lat: lat ? Number(lat) : null,
      location_lng: lng ? Number(lng) : null,
      status: "available",
    });
    setSaving(false);
    if (error) return Alert.alert("Couldn't list item", error.message);
    router.replace("/(tabs)/owner" as any);
  }

  return (
    <Screen>
      <Header title="List a new item" subtitle="Earn from your idle gear" />

      <Card padding="md" className="mb-4">
        <Text className="text-ink-700 font-semibold mb-2">Photos</Text>
        <FlatList
          horizontal
          data={[{ id: "add" }, ...images.map((u, i) => ({ id: `${i}`, uri: u }))]}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ gap: 8 }}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            if (item.id === "add") {
              return (
                <Pressable
                  onPress={pick}
                  className="w-24 h-24 rounded-2xl bg-brand-50 items-center justify-center border-2 border-dashed border-brand-300"
                >
                  <Ionicons name="add" size={24} color="#2755F4" />
                  <Text className="text-brand-700 text-xs font-semibold mt-1">Add</Text>
                </Pressable>
              );
            }
            return (
              <View className="w-24 h-24 rounded-2xl overflow-hidden">
                <Image source={{ uri: (item as any).uri }} className="w-24 h-24" />
              </View>
            );
          }}
        />
        <Text className="text-ink-400 text-xs mt-2">Up to 5 photos. First photo is the cover.</Text>
      </Card>

      <Input label="Title" value={title} onChangeText={setTitle} placeholder="Canon EOS R10 mirrorless" />
      <Input
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="What's included, how to use, any quirks…"
        multiline
        numberOfLines={4}
      />

      <Text className="text-ink-700 text-sm font-semibold mb-1.5">Category</Text>
      <View className="flex-row flex-wrap gap-2 mb-4">
        {categories.map((c) => {
          const on = category === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => setCategory(on ? null : c.id)}
              className={`px-3 py-2 rounded-full border ${
                on ? "bg-ink-900 border-ink-900" : "bg-white border-ink-100"
              }`}
            >
              <Text className={`text-sm font-semibold ${on ? "text-white" : "text-ink-700"}`}>
                {c.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="text-ink-700 text-sm font-semibold mb-1.5">Condition</Text>
      <View className="flex-row flex-wrap gap-2 mb-4">
        {CONDITIONS.map((c) => {
          const on = condition === c.key;
          return (
            <Pressable
              key={c.key}
              onPress={() => setCondition(c.key)}
              className={`px-3 py-2 rounded-full border ${
                on ? "bg-brand-500 border-brand-500" : "bg-white border-ink-100"
              }`}
            >
              <Text className={`text-sm font-semibold ${on ? "text-white" : "text-ink-700"}`}>
                {c.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Input label="Hourly ₹" value={hourly} onChangeText={setHourly} keyboardType="numeric" placeholder="50" />
        </View>
        <View className="flex-1">
          <Input label="Daily ₹" value={daily} onChangeText={setDaily} keyboardType="numeric" placeholder="400" />
        </View>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Input label="Deposit ₹" value={deposit} onChangeText={setDeposit} keyboardType="numeric" placeholder="2000" />
        </View>
        <View className="flex-1">
          <Input
            label="Item value ₹"
            value={itemValue}
            onChangeText={setItemValue}
            keyboardType="numeric"
            placeholder="40000"
            hint="Items > ₹10,000 require KYC."
          />
        </View>
      </View>

      <Input
        label="Pickup address"
        value={address}
        onChangeText={setAddress}
        placeholder="Hostel block C, Room 214"
      />

      <Pressable
        onPress={useMyLocation}
        disabled={locating}
        className="flex-row items-center justify-center bg-brand-50 border border-brand-200 rounded-2xl py-3 mb-4 active:opacity-80"
      >
        {locating ? (
          <ActivityIndicator size="small" color="#2755F4" />
        ) : (
          <Ionicons name="locate" size={18} color="#2755F4" />
        )}
        <Text className="text-brand-700 font-semibold ml-2">
          {locating ? "Detecting…" : "Use my current location"}
        </Text>
      </Pressable>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Input label="Latitude" value={lat} onChangeText={setLat} keyboardType="numeric" placeholder="19.0760" />
        </View>
        <View className="flex-1">
          <Input
            label="Longitude"
            value={lng}
            onChangeText={setLng}
            keyboardType="numeric"
            placeholder="72.8777"
            hint="Or paste from a maps share link."
          />
        </View>
      </View>

      <Button onPress={onSubmit} loading={saving} size="lg">
        Publish listing
      </Button>
    </Screen>
  );
}
