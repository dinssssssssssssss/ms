import { useEffect, useRef, useState } from "react";
import AuthSwitch from "./ui/auth-switch";
import { socialToken } from "../social";
import { api } from "../api";
import type { Session } from "../types";

const SCENE_IMAGE = "/media/shuttlecock-loop.jpg";
const SCENE_DURATION = 6.6;
const REVEAL_DURATION = 2100;
const PAPER_PATHS = [
  ["M-80 870 C190 720 300 950 570 770 S930 610 1120 420 1400 300 1680 80", 3.9, 0.8],
  ["M-90 900 C130 760 340 940 590 790 S930 670 1130 480 1430 360 1690 140", 2.8, 0.72],
  ["M-80 930 C160 800 340 980 620 820 S960 700 1160 520 1430 420 1690 190", 1.8, 0.62],
  ["M-90 760 C180 590 350 820 600 640 S940 500 1140 340 1420 250 1680 10", 2.5, 0.7],
  ["M-90 720 C180 560 370 780 620 600 S950 450 1170 300 1440 210 1690 -40", 1.4, 0.58],
  ["M-80 980 C140 850 350 1040 630 900 S950 800 1160 640 1440 560 1690 350", 3.2, 0.75],
  ["M-90 1030 C160 900 390 1080 660 930 S980 840 1190 680 1460 600 1700 400", 2.1, 0.66],
  ["M-70 650 C160 500 350 700 620 520 S960 370 1170 220 1450 130 1700 -100", 3.5, 0.78],
  ["M-80 600 C180 450 380 660 650 480 S980 330 1190 180 1470 80 1700 -160", 1.2, 0.55],
  ["M-70 1080 C180 920 400 1120 690 970 S1010 890 1210 740 1480 670 1700 490", 2.6, 0.7],
  ["M-80 820 C140 660 350 870 600 700 S930 560 1140 390 1420 310 1690 60", 1.6, 0.6],
  ["M-90 690 C160 530 370 730 620 560 S950 410 1160 250 1440 170 1690 -80", 2.2, 0.68],
  ["M-70 1040 C170 890 370 1050 650 900 S970 790 1180 620 1450 540 1690 330", 1.5, 0.6],
  ["M-90 780 C150 620 360 830 610 660 S950 520 1160 360 1440 270 1700 20", 3.4, 0.76],
  ["M-90 950 C150 820 370 1010 650 850 S970 740 1180 570 1450 470 1690 260", 1.3, 0.56],
] as const;

declare global {
  interface Window {
    __recVideo?: (time: number) => number;
  }
}

function PaperLines() {
  return (
    <svg className="wild-paper-lines" viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true">
      {PAPER_PATHS.map(([d, width, opacity], i) => <path key={i} d={d} strokeWidth={width} opacity={opacity} />)}
    </svg>
  );
}

export default function Login({ onDone }: { onDone: (s: Session) => void }) {
  const [err, setErr] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const hostRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const recording = new URLSearchParams(window.location.search).get("rec") === "1";
    let animations: Animation[] = [];
    let recordingTimer = 0;
    let runId = 0;
    let started = false;
    let running = false;

    const add = (target: Element | null, frames: Keyframe[]) => {
      if (!target) return;
      const animation = target.animate(frames, { duration: REVEAL_DURATION, fill: "both", easing: "linear" });
      animation.pause();
      animation.currentTime = 0;
      animations.push(animation);
    };

    const createTimeline = () => {
      animations.forEach((animation) => animation.cancel());
      animations = [];
      host.classList.remove("is-open");
      host.classList.remove("is-closed");
      const fs = Number.parseFloat(getComputedStyle(host.querySelector(".wild-word")!).fontSize) || 100;
      const mobile = window.matchMedia("(max-width: 720px)").matches;
      const pill = host.querySelector(".wild-pill");
      const overlay = host.querySelector(".wild-hairline");
      const row = host.querySelector(".wild-word-row");
      const lines = host.querySelector(".wild-paper-lines");
      const nav = host.querySelector(".wild-nav");
      const footer = host.querySelector(".wild-footer");
      const rule = host.querySelector(".wild-rule");

      if (mobile) {
        const finalWidth = Math.max(0, window.innerWidth - 40);
        const finalHeight = finalWidth / 1.85;
        add(pill, [
          { height: "1.5px", clipPath: "inset(0 50%)", offset: 0 },
          { height: "1.5px", clipPath: "inset(0 0)", offset: 0.14, easing: "cubic-bezier(.5,0,.3,1)" },
          { height: `${finalHeight * 0.1}px`, offset: 0.3, easing: "cubic-bezier(.45,0,.3,1)" },
          { height: `${finalHeight * 0.55}px`, offset: 0.58, easing: "cubic-bezier(.4,0,.2,1)" },
          { height: `${finalHeight}px`, offset: 1 },
        ]);
      } else {
        add(pill, [
          { width: `${fs * 0.012}px`, clipPath: "inset(50% 0)", offset: 0, easing: "cubic-bezier(.5,0,.3,1)" },
          { width: `${fs * 0.012}px`, clipPath: "inset(0 0)", offset: 0.14, easing: "cubic-bezier(.45,0,.3,1)" },
          { width: `${fs * 0.16}px`, offset: 0.3, easing: "cubic-bezier(.45,0,.3,1)" },
          { width: `${fs * 1.81}px`, offset: 0.58, easing: "cubic-bezier(.4,0,.2,1)" },
          { width: `${fs * 3.62}px`, offset: 1 },
        ]);
      }

      add(overlay, [
        { opacity: 1, offset: 0 },
        { opacity: 1, offset: 0.14, easing: "linear" },
        { opacity: 0, offset: 0.3 },
        { opacity: 0, offset: 1 },
      ]);
      add(row, [
        { gap: mobile ? "0.03em" : "0.026em", offset: 0 },
        { gap: mobile ? "0.03em" : "0.026em", offset: 0.14 },
        { gap: mobile ? "0.05em" : "0.035em", offset: 0.3 },
        { gap: mobile ? "0.075em" : "0.05em", offset: 0.58 },
        { gap: mobile ? "0.1em" : "0.085em", offset: 1 },
      ]);
      add(lines, [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.45 },
        { opacity: 1, offset: 0.78 },
        { opacity: 1, offset: 1 },
      ]);
      add(nav, [
        { transform: "translateY(-140%)", offset: 0 },
        { transform: "translateY(-140%)", offset: 0.5 },
        { transform: "translateY(0)", offset: 0.86, easing: "cubic-bezier(.2,.8,.2,1)" },
        { transform: "translateY(0)", offset: 1 },
      ]);
      add(footer, [
        { transform: "translateY(160%)", offset: 0 },
        { transform: "translateY(160%)", offset: 0.52 },
        { transform: "translateY(0)", offset: 0.9, easing: "cubic-bezier(.2,.8,.2,1)" },
        { transform: "translateY(0)", offset: 1 },
      ]);
      add(rule, [
        { transform: "scaleX(0)", offset: 0 },
        { transform: "scaleX(0)", offset: 0.4 },
        { transform: "scaleX(1)", offset: 0.95 },
        { transform: "scaleX(1)", offset: 1 },
      ]);
    };

    const playForward = async (id: number) => {
      animations.forEach((animation) => {
        animation.playbackRate = 1;
        animation.currentTime = 0;
        animation.play();
      });
      host.classList.remove("is-closed");
      await Promise.all(animations.map((animation) => animation.finished.catch(() => undefined)));
      if (id === runId) {
        host.classList.add("is-open");
        running = false;
      }
    };

    const finishOnResize = () => {
      if (!started) return;
      runId++;
      animations.forEach((animation) => animation.cancel());
      animations = [];
      running = false;
      host.classList.remove("is-closed");
      host.classList.add("is-open");
    };

    const handleMotionChange = () => {
      if (!started) return;
      if (reducedMotion.matches) {
        finishOnResize();
      } else {
        started = false;
        void startReveal();
      }
    };

    const startReveal = async () => {
      await document.fonts.ready;
      if (!host.isConnected || started) return;
      started = true;
      if (reducedMotion.matches) {
        host.classList.add("is-open");
        return;
      }

      running = true;
      createTimeline();
      const id = ++runId;
      void playForward(id);
      if (recording) {
        window.__recVideo = (time: number) => {
          if (!Number.isFinite(time)) return 0;
          const seekTo = ((time % SCENE_DURATION) + SCENE_DURATION) % SCENE_DURATION;
          const sceneAnimation = host.querySelector(".wild-scene")?.getAnimations()[0];
          if (sceneAnimation) sceneAnimation.currentTime = seekTo * 1000;
          return seekTo;
        };
        recordingTimer = window.setTimeout(() => {
          if (!running && animations.length) {
            running = true;
            animations.forEach((animation) => {
              animation.reverse();
              animation.play();
            });
            void Promise.all(animations.map((animation) => animation.finished.catch(() => undefined))).then(() => {
              if (!reducedMotion.matches) host.classList.add("is-closed");
              running = false;
            });
          }
        }, 4900);
      }
    };

    const onResize = () => finishOnResize();
    window.addEventListener("resize", onResize);
    reducedMotion.addEventListener("change", handleMotionChange);

    const hostClick = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(".wild-replay")) return;
      if (running || reducedMotion.matches || !animations.length) return;
      running = true;
      const id = ++runId;
      animations.forEach((animation) => {
        animation.reverse();
        animation.play();
      });
      void Promise.all(animations.map((animation) => animation.finished.catch(() => undefined))).then(async () => {
        if (id !== runId) return;
        host.classList.remove("is-closed");
        await playForward(id);
      });
    };
    host.addEventListener("click", hostClick);
    void startReveal();

    return () => {
      runId++;
      window.removeEventListener("resize", onResize);
      reducedMotion.removeEventListener("change", handleMotionChange);
      host.removeEventListener("click", hostClick);
      window.clearTimeout(recordingTimer);
      if (window.__recVideo) delete window.__recVideo;
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  useEffect(() => {
    if (loginOpen) formRef.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [loginOpen]);

  const finish = (session: Session) => {
    localStorage.setItem("token", session.token);
    localStorage.setItem("session", JSON.stringify(session));
    onDone(session);
  };
  const guard = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setErr("");
    setBusy(true);
    try { return await fn(); } catch (error) { setErr((error as Error).message); return null; } finally { setBusy(false); }
  };

  return (
    <main className="wild-page" id="wild-home" ref={hostRef}>
      <div className="wild-paper" aria-hidden="true"><PaperLines /></div>
      <nav className="wild-nav" aria-label="Navigasi utama">
        <div className="wild-nav-links"><a href="#wild-home">Home</a><span>Features</span><span>Templates</span><span>Contact Us</span></div>
        <div className="wild-nav-right"><span>Journal</span><span>Community</span>
          <button type="button" className="wild-login-link" onClick={() => setLoginOpen(true)}>Masuk</button>
        </div>
      </nav>

      <div className="wild-hero">
        <div className="wild-word-row">
          <span className="wild-word">MOD</span>
          <div className="wild-pill">
            <img className="wild-scene" src={SCENE_IMAGE} alt="" />
            <span className="wild-hairline" />
          </div>
          <span className="wild-word">SPORT</span>
        </div>
      </div>

      <footer className="wild-footer">
        <p className="wild-copy">Semarang 2026</p>
        <div className="wild-footer-actions">
          <span className="wild-rule" aria-hidden="true" />
          <button type="button" className="wild-replay">Ulangi</button>
        </div>
      </footer>

      {loginOpen && (
        <div className="auth-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) { setLoginOpen(false); setErr(""); }
        }}>
          <AuthSwitch
            busy={busy}
            error={err}
            onClose={() => { setLoginOpen(false); setErr(""); }}
            onLogin={async (username, password) => { const s = await guard(() => api.login(username, password)); if (s) finish(s); }}
            onForgot={async (email) => (await guard(() => api.forgotPassword(email))) !== null}
            onOtpRequest={(phone) => guard(() => api.otpRequest(phone))}
            onOtpVerify={async (phone, code) => { const s = await guard(() => api.otpVerify(phone, code)); if (s) finish(s); }}
            onSocial={async (provider) => { const s = await guard(async () => api.oauth(provider, await socialToken(provider))); if (s) finish(s); }}
          />
        </div>
      )}
    </main>
  );
}
