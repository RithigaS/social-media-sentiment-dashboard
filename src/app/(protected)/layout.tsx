import { redirect } from "next/navigation";
import { verifySession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

export default async function ProtectedLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div>
      <Navbar role={session.role} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
