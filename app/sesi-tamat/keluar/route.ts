import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const KUKI_SESI = /^(__Secure-)?authjs\.session-token(\.\d+)?$/;

/**
 * Buang kuki sesi yang telah ditamatkan, kemudian ke /login. Middleware tidak boleh membaca DB,
 * jadi tanpa langkah ini /login ↔ /admin berpusing tanpa henti. Sesi yang masih sah tidak disentuh.
 */
export async function GET(req: NextRequest) {
  const user = (await auth())?.user;
  if (user) {
    return NextResponse.redirect(
      new URL(user.authKind === "moe-dl" ? "/direktori" : "/admin", req.nextUrl.origin),
    );
  }
  const res = NextResponse.redirect(new URL("/login?sesi=tamat", req.nextUrl.origin));
  for (const c of req.cookies.getAll().filter((k) => KUKI_SESI.test(k.name))) {
    // Kuki "__Secure-" hanya boleh dipadam dengan atribut Secure.
    res.cookies.set(c.name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: c.name.startsWith("__Secure-"),
    });
  }
  return res;
}
