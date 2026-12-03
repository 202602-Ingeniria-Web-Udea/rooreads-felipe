"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { LogOut, BookOpen } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getInitials } from "@/lib/utils";

interface StudentShellProps {
  user: {
    name?: string | null;
    email?: string | null;
  };
  children: React.ReactNode;
}

export function StudentShell({ user, children }: StudentShellProps) {
  const displayName = user.name || "Estudiante";

  return (
    <div className="min-h-screen bg-background">
      <header className="no-print sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link href="/student/library">
            <BrandLogo subtitle="Mi Biblioteca" />
          </Link>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/student/library">
                <BookOpen className="h-4 w-4" />
                Mis lecturas
              </Link>
            </Button>

            <div className="flex items-center gap-2 rounded-full border bg-secondary/50 py-1 pl-1.5 pr-3">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-emerald-100 text-xs font-semibold text-emerald-900">
                  {getInitials(displayName)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium sm:inline">
                {displayName}
              </span>
              <Badge variant="success" className="text-[10px]">
                Lector
              </Badge>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-6 sm:py-8">{children}</main>
    </div>
  );
}
