import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // Redirigir usuarios ya autenticados fuera de /login y /register
  if ((pathname === "/login" || pathname === "/register") && token) {
    const dest =
      token.role === "ADMIN" ? "/teacher/dashboard" : "/student/library";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // Protección estricta de rutas del Maestro (ADMIN)
  if (pathname.startsWith("/teacher")) {
    if (!token) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (token.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/student/library", req.url));
    }
  }

  // Protección estricta de rutas del Estudiante (USER)
  if (pathname.startsWith("/student")) {
    if (!token) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (token.role !== "USER") {
      return NextResponse.redirect(new URL("/teacher/dashboard", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/teacher/:path*", "/student/:path*", "/login", "/register"],
};
