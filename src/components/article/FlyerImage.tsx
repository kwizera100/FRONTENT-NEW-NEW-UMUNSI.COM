"use client";

import { useState } from "react";
import { SmartImage } from "@/components/home/SmartImage";

const W = 1080;
const H = 1350; // 4:5 — Instagram/Facebook portrait, full HD

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(t).width > maxW) {
      lines.push(line);
      line = w;
    } else {
      line = t;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

async function buildFlyer(src: string, title: string): Promise<string> {
  const img = await loadImg(src);
  const logo = await loadImg("/images/umunsi-u-icon.png");

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d");
  if (!x) throw new Error("no canvas");

  // photo covers the whole canvas (E! News style full-bleed)
  const ir = img.width / img.height;
  const cr = W / H;
  let dw: number, dh: number, dx: number, dy: number;
  if (ir > cr) {
    dh = H; dw = H * ir; dx = (W - dw) / 2; dy = 0;
  } else {
    dw = W; dh = W / ir; dx = 0; dy = (H - dh) / 2;
  }
  x.drawImage(img, dx, dy, dw, dh);

  // Umunsi "U" badge top-center with soft shadow
  const lh = 170;
  const lw = lh * (logo.width / logo.height);
  x.shadowColor = "rgba(0,0,0,.55)";
  x.shadowBlur = 22;
  x.shadowOffsetY = 4;
  x.drawImage(logo, (W - lw) / 2, 66, lw, lh);
  x.shadowColor = "transparent";
  x.shadowBlur = 0;
  x.shadowOffsetY = 0;

  // bottom gradient so the headline reads like the E! flyer
  const g = x.createLinearGradient(0, H * 0.4, 0, H);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.9)");
  x.fillStyle = g;
  x.fillRect(0, H * 0.4, W, H * 0.6);

  // headline (uppercase, heavy, wrapped) + gold brand tag above it
  x.font = "800 62px Arial, Helvetica, sans-serif";
  const lines = wrapLines(x, title.toUpperCase(), W - 120);
  const lhLine = 76;
  const firstY = H - 126 - (lines.length - 1) * lhLine;

  x.font = "800 40px Arial, Helvetica, sans-serif";
  x.fillStyle = "#e5b60d";
  x.fillText("UMUNSI.COM", 60, firstY - 64);

  x.font = "800 62px Arial, Helvetica, sans-serif";
  x.fillStyle = "#ffffff";
  let y = firstY;
  for (const l of lines) {
    x.fillText(l, 60, y);
    y += lhLine;
  }

  return c.toDataURL("image/jpeg", 0.92);
}

export function FlyerImage({ src, title }: { src: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [flyer, setFlyer] = useState<string | null>(null);
  const [err, setErr] = useState(false);

  const onClick = async () => {
    setOpen(true);
    setErr(false);
    if (!flyer) {
      try {
        setFlyer(await buildFlyer(src, title));
      } catch {
        setErr(true);
      }
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="absolute inset-0 w-full h-full cursor-zoom-in"
        title="Kanda ubone flyer"
        aria-label="Generate article flyer"
      >
        <SmartImage
          src={src}
          alt={title}
          fill
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover object-top"
        />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[999] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex flex-col items-center gap-4 max-w-[92vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {flyer ? (
              <img
                src={flyer}
                alt="Umunsi article flyer"
                className="max-h-[76vh] w-auto rounded-xl shadow-2xl"
              />
            ) : err ? (
              <p className="text-white/80 text-sm bg-white/10 px-6 py-4 rounded-lg">
                Flyer ntiyashobotse gukorerwa — subira ugerageze.
              </p>
            ) : (
              <p className="text-white/80 text-sm animate-pulse py-10">
                Flyer iriko ikorwa…
              </p>
            )}
            <div className="flex items-center gap-3">
              {flyer && (
                <a
                  href={flyer}
                  download={`umunsi-flyer-${Date.now()}.jpg`}
                  className="px-5 py-2.5 rounded-lg bg-[#e5b60d] text-black font-bold text-sm"
                >
                  ⬇ Download HD flyer
                </a>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-5 py-2.5 rounded-lg bg-white/15 text-white font-bold text-sm"
              >
                Funga
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
