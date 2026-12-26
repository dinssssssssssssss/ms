// Mengambil token dari penyedia login sosial (SDK dimuat saat dibutuhkan).
// Isi di frontend/.env:  VITE_GOOGLE_CLIENT_ID=...   VITE_FACEBOOK_APP_ID=...
const loaded: Record<string, Promise<void>> = {};
const loadScript = (src: string) => (loaded[src] ??= new Promise<void>((resolve, reject) => {
  const el = Object.assign(document.createElement("script"), { src, async: true, onload: () => resolve(), onerror: () => reject(new Error("SDK login gagal dimuat.")) });
  document.head.appendChild(el);
}));

/* eslint-disable @typescript-eslint/no-explicit-any */
async function google(): Promise<string> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  if (!clientId) throw new Error("Login Google belum dikonfigurasi (VITE_GOOGLE_CLIENT_ID).");
  await loadScript("https://accounts.google.com/gsi/client");
  return new Promise((resolve, reject) => {
    const gsi = (window as any).google?.accounts?.id;
    if (!gsi) return reject(new Error("SDK Google tidak tersedia."));
    gsi.initialize({ client_id: clientId, callback: (r: { credential?: string }) => (r.credential ? resolve(r.credential) : reject(new Error("Login Google dibatalkan."))) });
    gsi.prompt((n: any) => { if (n.isNotDisplayed?.() || n.isSkippedMoment?.()) reject(new Error("Jendela Google diblokir browser. Coba lagi.")); });
  });
}

async function facebook(): Promise<string> {
  const appId = import.meta.env.VITE_FACEBOOK_APP_ID as string | undefined;
  if (!appId) throw new Error("Login Facebook belum dikonfigurasi (VITE_FACEBOOK_APP_ID).");
  await loadScript("https://connect.facebook.net/en_US/sdk.js");
  const FB = (window as any).FB;
  FB.init({ appId, version: "v19.0", cookie: false, xfbml: false });
  return new Promise((resolve, reject) => FB.login((r: any) => (r.authResponse?.accessToken ? resolve(r.authResponse.accessToken) : reject(new Error("Login Facebook dibatalkan."))), { scope: "email,public_profile" }));
}

export async function socialToken(provider: string): Promise<string> {
  if (provider === "google") return google();
  if (provider === "facebook") return facebook();
  return ""; // instagram / twitter: server menjawab "belum tersedia"
}
