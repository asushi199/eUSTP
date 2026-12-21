import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { db } from "./db";
import { isGoogleAuthConfigured } from "./moe-dl";
import { users } from "./schema";
import { ciptaSesi, sesiMasihAktif, tamatkanSesi } from "./sesi/sesi";
import { findTelegramLoginUser, telegramAppUser } from "./telegram/web-app-login";

const credentialsSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const LOGIN_FAILURE_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_BLOCK_MS = 10 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const LOGIN_FAILURE_DELAY_MS = 350;

type LoginAttempt = {
  count: number;
  firstFailureAt: number;
  blockedUntil: number;
};

const loginAttempts = new Map<string, LoginAttempt>();

function loginAttemptKey(username: string): string {
  return username.trim().toLowerCase() || "unknown";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function failLogin(key: string): Promise<null> {
  const now = Date.now();
  const current = loginAttempts.get(key);
  const attempt =
    current && now - current.firstFailureAt <= LOGIN_FAILURE_WINDOW_MS
      ? current
      : { count: 0, firstFailureAt: now, blockedUntil: 0 };

  attempt.count += 1;
  if (attempt.count >= LOGIN_MAX_FAILURES) {
    attempt.blockedUntil = now + LOGIN_BLOCK_MS;
  }
  loginAttempts.set(key, attempt);

  await sleep(LOGIN_FAILURE_DELAY_MS);
  return null;
}

function isLoginBlocked(key: string): boolean {
  const attempt = loginAttempts.get(key);
  if (!attempt) return false;
  const now = Date.now();
  if (attempt.blockedUntil > now) return true;
  if (now - attempt.firstFailureAt > LOGIN_FAILURE_WINDOW_MS) {
    loginAttempts.delete(key);
  }
  return false;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    /**
     * Lapisan pelayan di atas callback Edge-safe: setiap log masuk staf direkodkan dalam
     * `staf_sesi`, dan setiap bacaan sesi menyemak rekod itu belum ditamatkan. Middleware tidak
     * boleh membaca DB, jadi ia hanya menyemak tandatangan + versi — peranti yang ditamatkan
     * dihalang oleh requireUser() / getSessionUser() / auth().
     */
    async jwt(params) {
      const token = await authConfig.callbacks.jwt(params);
      if (!token || token.authKind === "moe-dl") return token;
      if (params.user) {
        token.sesiId = await ciptaSesi(
          Number(token.uid),
          params.account?.provider === "telegram" ? "TELEGRAM" : "KATA_LALUAN",
        );
        return token;
      }
      return (await sesiMasihAktif(token.sesiId)) ? token : null;
    },
  },
  events: {
    async signOut(message) {
      const id = "token" in message ? message.token?.sesiId : null;
      if (typeof id === "string") await tamatkanSesi({ id }, "LOG_KELUAR");
    },
  },
  providers: [
    ...(isGoogleAuthConfigured()
      ? [
          Google({
            authorization: {
              params: {
                prompt: "select_account",
                hd: "moe-dl.edu.my",
              },
            },
          }),
        ]
      : []),
    Credentials({
      name: "ID & Kata Laluan",
      credentials: {
        username: { label: "ID Pengguna", type: "text" },
        password: { label: "Kata Laluan", type: "password" },
      },
      authorize: async (raw) => {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return failLogin("unknown");
        const { username, password } = parsed.data;
        const key = loginAttemptKey(username);

        if (isLoginBlocked(key)) {
          await sleep(LOGIN_FAILURE_DELAY_MS);
          return null;
        }

        const row = await db.query.users.findFirst({
          where: eq(users.username, key),
        });
        if (!row || !row.aktif) return failLogin(key);

        const ok = await bcrypt.compare(password, row.passwordHash);
        if (!ok) return failLogin(key);

        loginAttempts.delete(key);

        return {
          id: String(row.id),
          name: row.nama,
          username: row.username,
          nama: row.nama,
          jawatan: row.jawatan,
          peranan: row.peranan,
          pkgId: row.pkgId,
          mustChangePassword: row.mustChangePassword,
        };
      },
    }),
    /* Butang Mini App NexaBot (/tg): initData Telegram yang ditandatangani dengan token bot,
       daripada Telegram yang disambungkan untuk log masuk (lib/telegram/web-app-login.ts). */
    Credentials({
      id: "telegram",
      name: "Telegram",
      credentials: { initData: {} },
      authorize: async (raw) => {
        const tg = telegramAppUser(raw?.initData);
        if (!tg.ok) return null;
        return findTelegramLoginUser(tg.tgId);
      },
    }),
  ],
});
