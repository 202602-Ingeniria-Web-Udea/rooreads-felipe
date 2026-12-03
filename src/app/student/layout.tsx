import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/auth";
import { StudentShell } from "@/components/student/student-shell";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "USER") {
    redirect("/teacher/dashboard");
  }

  return <StudentShell user={user}>{children}</StudentShell>;
}
