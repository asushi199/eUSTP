import assert from "node:assert/strict";
import { test } from "node:test";
import { Auth, type AuthConfig } from "@auth/core";
import { decode, encode } from "@auth/core/jwt";
import { authConfig, VERSI_SESI_STAF } from "@/lib/auth.config";

const SECRET = "rahsia-ujian-sahaja";
const KUKI = "authjs.session-token";

/** Panggil GET /api/auth/session sebenar dengan token yang ditandatangani secara sah. */
async function bacaSesi(token: Record<string, unknown>) {
  const jwt = await encode({ token, secret: SECRET, salt: KUKI });
  const res = await Auth(
    new Request("http://localhost/api/auth/session", { headers: { cookie: `${KUKI}=${jwt}` } }),
    { ...authConfig, basePath: "/api/auth", secret: SECRET } as unknown as AuthConfig,
  );
  return { sesi: await res.json(), kuki: res.headers.get("set-cookie") ?? "" };
}

const STAF = { uid: 1, username: "ujian", nama: "Ujian", peranan: "Admin" };

test("token staf lama (tiada versi) ditolak dan kukinya dibuang", async () => {
  for (const token of [STAF, { ...STAF, authKind: "staff" }]) {
    const { sesi, kuki } = await bacaSesi(token);
    assert.equal(sesi, null);
    assert.match(kuki, /authjs\.session-token=;.*Max-Age=0/);
  }
});

test("token staf versi lain ditolak", async () => {
  const { sesi } = await bacaSesi({ ...STAF, authKind: "staff", versiSesi: VERSI_SESI_STAF - 1 });
  assert.equal(sesi, null);
});

test("log masuk baharu dicap versi semasa; sesi & token segar semula kekal sah", async () => {
  const token = await authConfig.callbacks.jwt({
    token: {},
    user: { ...STAF, id: "1", jawatan: "", pkgId: null, mustChangePassword: false },
    account: { provider: "credentials", type: "credentials", providerAccountId: "1" },
  } as unknown as Parameters<typeof authConfig.callbacks.jwt>[0]);
  assert.ok(token);
  const { sesi, kuki } = await bacaSesi(token);
  assert.equal(sesi.user.username, "ujian");
  assert.equal(sesi.user.peranan, "Admin");
  const segar = await decode({
    token: /authjs\.session-token=([^;]+)/.exec(kuki)?.[1],
    secret: SECRET,
    salt: KUKI,
  });
  assert.equal(segar?.versiSesi, VERSI_SESI_STAF);
});

test("sesi Google MOE-DL sedia ada tidak terjejas", async () => {
  const { sesi } = await bacaSesi({ authKind: "moe-dl", uid: 0, username: "a@moe-dl.edu.my" });
  assert.equal(sesi.user.authKind, "moe-dl");
});
