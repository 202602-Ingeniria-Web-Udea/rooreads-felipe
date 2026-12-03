import { redirect } from "next/navigation";
import { requireAdminUser } from "@/lib/auth";
import { TeacherShell } from "@/components/teacher/teacher-shell";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminUser();
  if (!admin) {
    redirect("/login");
  }

  return <TeacherShell user={admin}>{children}</TeacherShell>;
}
