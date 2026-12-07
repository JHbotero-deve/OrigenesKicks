import { redirect } from "next/navigation";
import HomeContent from "./_home_view";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  const params = await searchParams;
  if (params?.code) {
    const nextParam = params.next ? `&next=${encodeURIComponent(params.next)}` : "";
    redirect(`/auth/callback?code=${encodeURIComponent(params.code)}${nextParam}`);
  }
  return <HomeContent />;
}
