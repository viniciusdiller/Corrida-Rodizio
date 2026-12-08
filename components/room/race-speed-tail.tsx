"use client";

import { useEffect, useRef } from "react";

const WIDTH = 154;
const HEIGHT = 54;
const ANCHOR = WIDTH - 8;
const STEPS = 28;

const FEATHER_LAYERS = [
  { width: 1.42, blur: "blur(4px)", opacity: 0.34 },
  { width: 1.1, blur: "blur(2px)", opacity: 0.54 },
  { width: 0.74, blur: "blur(1px)", opacity: 0.76 },
];

export function RaceSpeedTail({ score, boosted, leader }: {
  score: number;
  boosted: boolean;
  leader: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ score, boosted, leader });

  useEffect(() => {
    settings.current = { score, boosted, leader };
  }, [score, boosted, leader]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    context.scale(canvas.width / WIDTH, canvas.height / HEIGHT);

    const center = new Float32Array(STEPS + 1);
    const thickness = new Float32Array(STEPS + 1);
    let frame = 0;
    let lastTime: number | null = null;
    let phase = 0;
    let boost = 0;

    function draw(time: number) {
      if (!context) return;
      const elapsed = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      const current = settings.current;
      boost += ((current.boosted ? 1 : 0) - boost) * (1 - Math.exp(-8 * elapsed));
      phase += (6.2 + 2 * boost) * elapsed;

      const length = 108 + Math.min(current.score - 11, 12) + boost * 21 + Math.sin(phase * 0.7) * 3;
      const step = length / STEPS;
      for (let index = 0; index <= STEPS; index++) {
        const progress = index / STEPS;
        const bend = Math.sin(phase - progress * 9.8) * (11 + 3 * boost)
          + Math.sin(phase * 1.55 - progress * 16) * 1.4;
        center[index] = HEIGHT / 2 + bend * Math.sin(progress * Math.PI / 2);
        thickness[index] = (9 + 3 * boost) * (1 - progress) ** 1.25;
      }

      context.clearRect(0, 0, WIDTH, HEIGHT);
      const color = context.createLinearGradient(ANCHOR - length, 0, ANCHOR, 0);
      color.addColorStop(0, "transparent");
      color.addColorStop(0.27, current.leader ? "#f66a2650" : "#b9d9f852");
      color.addColorStop(0.64, current.leader ? "#ff9e4dbe" : "#dcefffad");
      color.addColorStop(1, current.leader ? "#ffe8a6" : "#fff8e6");
      context.fillStyle = color;

      for (const layer of FEATHER_LAYERS) {
        context.filter = layer.blur;
        context.globalAlpha = layer.opacity * (0.78 + boost * 0.22);
        context.beginPath();
        context.moveTo(ANCHOR, center[0] - thickness[0] * layer.width);

        for (let index = 1; index <= STEPS; index++) {
          context.lineTo(ANCHOR - index * step, center[index] - thickness[index] * layer.width);
        }
        for (let index = STEPS - 1; index >= 0; index--) {
          context.lineTo(ANCHOR - index * step, center[index] + thickness[index] * layer.width);
        }

        context.closePath();
        context.fill();
      }

      frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-boosted={boosted}
      className="race-speed-trail pointer-events-none absolute right-[calc(100%-1.5rem)] top-[72%] -translate-y-1/2"
      style={{ width: WIDTH, height: HEIGHT }}
    />
  );
}
