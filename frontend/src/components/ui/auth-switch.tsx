import { useEffect, useState } from "react";
import type { ComponentType, FormEvent } from "react";
import { ArrowLeft, Facebook, Instagram, KeyRound, Lock, Mail, Phone, Twitter, User, X } from "lucide-react";
import SpecularButton from "./SpecularButton";
import "./auth-switch.css";

const Glass = SpecularButton as unknown as ComponentType<Record<string, unknown>>;

export interface AuthSwitchProps {
  busy: boolean;
  error: string;
  onClose: () => void;
  onLogin: (username: string, password: string) => Promise<void>;
  onForgot: (email: string) => Promise<boolean>;
  onOtpRequest: (phone: string) => Promise<{ message: string; devCode?: string } | null>;
  onOtpVerify: (phone: string, code: string) => Promise<void>;
  onSocial: (provider: "google" | "facebook" | "instagram" | "twitter") => Promise<void>;
}

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

// Tombol kaca (WebGL) untuk aksi utama form
const GlassSubmit = ({ children, disabled }: { children: string; disabled?: boolean }) => (
  <div className="as-cta">
    <Glass type="submit" size="md" radius={39} tint="#2ad73b" tintOpacity={0.55} textColor="#0f3d26" lineColor="#ffffff" baseColor="#4a894c"
      intensity={2} idleIntensity={0.35} shineSize={12} shineFade={64} thickness={1.2} glow={1} followMouse proximity={250} disabled={disabled}>
      {children}
    </Glass>
  </div>
);

export default function AuthSwitch({ busy, error, onClose, onLogin, onForgot, onOtpRequest, onOtpVerify, onSocial }: AuthSwitchProps) {
  const [otpMode, setOtpMode] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [note, setNote] = useState("");
  const [cool, setCool] = useState(0);

  useEffect(() => {
    if (cool <= 0) return;
    const id = window.setTimeout(() => setCool((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cool]);

  const submitPass = async (e: FormEvent) => {
    e.preventDefault();
    if (forgot) setSent(await onForgot(email));
    else await onLogin(u, p);
  };
  const submitOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (step === "phone" || cool === 0 && step === "code" && !code) {
      const r = await onOtpRequest(phone);
      if (r) { setStep("code"); setCool(60); setNote(r.devCode ? `${r.message} (mode dev, kode: ${r.devCode})` : r.message); }
    } else await onOtpVerify(phone, code);
  };
  const resend = async () => {
    const r = await onOtpRequest(phone);
    if (r) { setCool(60); setNote(r.devCode ? `${r.message} (mode dev, kode: ${r.devCode})` : r.message); }
  };

  const social = (
    <>
      <p className="as-social-text">Atau masuk dengan</p>
      <div className="as-social">
        <button type="button" aria-label="Google" onClick={() => void onSocial("google")}><GoogleIcon /></button>
        <button type="button" aria-label="Facebook" onClick={() => void onSocial("facebook")}><Facebook size={20} color="#1877F2" /></button>
        <button type="button" aria-label="Instagram" onClick={() => void onSocial("instagram")}><Instagram size={20} color="#E1306C" /></button>
        <button type="button" aria-label="Twitter" onClick={() => void onSocial("twitter")}><Twitter size={20} color="#1DA1F2" /></button>
      </div>
    </>
  );

  return (
    <div className="as-wrap">
      <div className={`as-container${otpMode ? " otp-mode" : ""}`}>
        <button type="button" className="as-close" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        <div className="as-forms">
          <div className="as-pane">
            <form className="as-form pass" onSubmit={submitPass}>
              {forgot ? (
                <>
                  <button type="button" className="as-back" onClick={() => { setForgot(false); setSent(false); }}><ArrowLeft size={15} /> Kembali</button>
                  <h2 className="as-title">Lupa password</h2>
                  <p className="as-sub">Masukkan email akun untuk menerima tautan reset.</p>
                  {sent ? <p className="as-info"><Mail size={14} /> Jika email terdaftar, tautan reset berlaku 15 menit.</p> : (
                    <>
                      <label className="as-field"><Mail size={17} /><input type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
                      {error && <p className="as-error" role="alert">{error}</p>}
                      <GlassSubmit disabled={busy}>Kirim tautan</GlassSubmit>
                    </>
                  )}
                </>
              ) : (
                <>
                  <h2 className="as-title">Masuk</h2>
                  <label className="as-field"><User size={17} /><input autoComplete="username" placeholder="Username" value={u} onChange={(e) => setU(e.target.value)} required /></label>
                  <label className="as-field"><Lock size={17} /><input type="password" autoComplete="current-password" placeholder="Password" value={p} onChange={(e) => setP(e.target.value)} required /></label>
                  {!otpMode && error && <p className="as-error" role="alert">{error}</p>}
                  <GlassSubmit disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</GlassSubmit>
                  <button type="button" className="as-link" onClick={() => setForgot(true)}>Lupa password?</button>
                  {social}
                  <button type="button" className="as-link as-mobile-switch" onClick={() => setOtpMode(true)}>Masuk dengan OTP nomor telepon</button>
                </>
              )}
            </form>

            <form className="as-form otp" onSubmit={submitOtp}>
              <h2 className="as-title">Masuk dengan OTP</h2>
              <p className="as-sub">Kode 6 digit dikirim ke nomor telepon yang terdaftar di profilmu.</p>
              <label className="as-field"><Phone size={17} /><input type="tel" inputMode="tel" autoComplete="tel" placeholder="Nomor telepon (0812…)" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={step === "code"} required /></label>
              {step === "code" && <label className="as-field"><KeyRound size={17} /><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="Kode OTP" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required /></label>}
              {otpMode && error && <p className="as-error" role="alert">{error}</p>}
              {note && <p className="as-info">{note}</p>}
              <GlassSubmit disabled={busy}>{step === "phone" ? "Kirim kode OTP" : "Verifikasi & masuk"}</GlassSubmit>
              {step === "code" && <button type="button" className="as-link" disabled={cool > 0 || busy} onClick={() => void resend()}>{cool > 0 ? `Kirim ulang dalam ${cool} dtk` : "Kirim ulang kode"}</button>}
              <button type="button" className="as-link as-mobile-switch" onClick={() => setOtpMode(false)}>Masuk dengan password</button>
            </form>
          </div>
        </div>

        <div className="as-panels">
          <div className="as-panel left">
            <div className="as-content">
              <h3>Pakai nomor telepon?</h3>
              <p>Masuk tanpa password dengan kode OTP sekali pakai.</p>
              <button type="button" className="as-ghost" onClick={() => { setOtpMode(true); setForgot(false); }}>Masuk via OTP</button>
            </div>
          </div>
          <div className="as-panel right">
            <div className="as-content">
              <h3>Punya password?</h3>
              <p>Kembali masuk dengan username dan password.</p>
              <button type="button" className="as-ghost" onClick={() => { setOtpMode(false); setStep("phone"); setCode(""); setNote(""); }}>Masuk password</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
