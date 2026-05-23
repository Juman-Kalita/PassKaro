import { Redirect } from "expo-router";
import { useAuth } from "~/store/auth";

export default function Index() {
  const { userId, profile } = useAuth();
  if (!userId) return <Redirect href="/(auth)/welcome" />;
  if (!profile?.full_name) return <Redirect href="/onboarding/profile" />;
  return <Redirect href="/(tabs)" />;
}
