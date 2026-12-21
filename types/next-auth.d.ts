import type { DefaultSession } from "next-auth";
import type { AuthKind } from "@/lib/moe-dl";
import type { UserPeranan } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      authKind: AuthKind;
      /** Id baris `staf_sesi` peranti ini ("" untuk akaun MOE-DL). */
      sesiId: string;
      username: string;
      nama: string;
      jawatan: string;
      peranan?: UserPeranan;
      pkgId: string | null;
      mustChangePassword: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    username?: string;
    nama?: string;
    jawatan?: string;
    peranan?: UserPeranan;
    pkgId?: string | null;
    mustChangePassword?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: number;
    authKind?: AuthKind;
    /** Lihat VERSI_SESI_STAF (lib/auth.config.ts). */
    versiSesi?: number;
    /** Id baris `staf_sesi`; ditetapkan & disemak oleh lib/auth.ts (bukan middleware). */
    sesiId?: string;
    username?: string;
    nama?: string;
    jawatan?: string;
    peranan?: UserPeranan;
    pkgId?: string | null;
    mustChangePassword?: boolean;
  }
}
