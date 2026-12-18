import { Suspense } from "react";
import AuthScreen from "@/components/AuthScreen";
import { getCurrentUser } from "@/lib/auth";

async function AuthGate() {
  const user = await getCurrentUser();
  return <AuthScreen initialUser={user} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#0d160d] flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D49B2A] border-t-transparent" />
        </div>
      }
    >
      <AuthGate />
    </Suspense>
  );
}
