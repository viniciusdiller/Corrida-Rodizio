"use client";

import { useEffect, useRef } from "react";

const WIDTH = 154;
const HEIGHT = 54;
const ANCHOR = WIDTH - 8;
function fade(value: number) {
  const ratio = Math.min(1, Math.max(0, value));
  return ratio * ratio * (3 - 2 * ratio);
}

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

    const pixels = context.createImageData(WIDTH, HEIGHT);
    const data = pixels.data;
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
      const peakAlpha = 113 + boost * 46;
      data.fill(0);

      // Feather each cross-section directly so the softness is consistent across browsers.
      for (let x = Math.max(0, Math.ceil(ANCHOR - length)); x < ANCHOR; x++) {
        const distance = ANCHOR - x;
        const progress = distance / length;
        const bend = Math.sin(phase - progress * 9.8) * (11 + 3 * boost)
          + Math.sin(phase * 1.55 - progress * 16) * 1.4;
        const center = HEIGHT / 2 + bend * Math.sin(progress * Math.PI / 2);
        const radius = 3 + (12 + 3 * boost) * (1 - progress);
        const opacity = peakAlpha * fade(distance / 23) * fade((1 - progress) / 0.62);
        const red = current.leader ? 249 - 45 * progress : 179 - 46 * progress;
        const green = current.leader ? 165 - 80 * progress : 198 - 45 * progress;
        const blue = current.leader ? 99 - 55 * progress : 218 - 38 * progress;

        for (let y = Math.max(0, Math.ceil(center - radius)); y < Math.min(HEIGHT, center + radius); y++) {
          const index = (y * WIDTH + x) * 4;
          const feather = 1 - ((y + 0.5 - center) / radius) ** 2;
          data[index] = red;
          data[index + 1] = green;
          data[index + 2] = blue;
          data[index + 3] = opacity * Math.max(0, feather) ** 3;
        }
      }

      context.putImageData(pixels, 0, 0);
      frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      aria-hidden="true"
      data-boosted={boosted}
      className="race-speed-trail pointer-events-none absolute right-[calc(100%-clamp(2rem,46%,3.5rem))] top-[65%] -translate-y-1/2"
    />
  );
}
