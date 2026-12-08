"use client";

import { useEffect, useRef } from "react";
import { getAvatarUrl } from "@/lib/utils/avatars";
import { raceSpeedBoost } from "./race-speed-boost";

const WIDTH = 154;
const HEIGHT = 54;
const ANCHOR = WIDTH - 8;
const SAMPLE_SIZE = 48;
const DEFAULT_COLOR = [157, 176, 195] as const;

function averageSpriteColor(image: HTMLImageElement) {
  const ratio = Math.min(1, SAMPLE_SIZE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const context = canvas.getContext("2d");
  if (!context) return DEFAULT_COLOR;

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let red = 0;
  let green = 0;
  let blue = 0;
  let weight = 0;
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3];
    red += data[index] * alpha;
    green += data[index + 1] * alpha;
    blue += data[index + 2] * alpha;
    weight += alpha;
  }

  return weight ? [red / weight, green / weight, blue / weight] as const : DEFAULT_COLOR;
}

function fade(value: number) {
  const ratio = Math.min(1, Math.max(0, value));
  return ratio * ratio * (3 - 2 * ratio);
}

export function RaceSpeedTail({ score, boostStartedAt, avatar, leader }: {
  score: number;
  boostStartedAt: number | null;
  avatar: string | null;
  leader: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ score, boostStartedAt, leader });
  const color = useRef<readonly [number, number, number]>(DEFAULT_COLOR);

  useEffect(() => {
    settings.current = { score, boostStartedAt, leader };
  }, [score, boostStartedAt, leader]);

  useEffect(() => {
    color.current = DEFAULT_COLOR;
    if (!avatar) return;

    const image = new Image();
    image.onload = () => {
      color.current = averageSpriteColor(image);
    };
    image.src = getAvatarUrl(avatar);
    return () => { image.onload = null; };
  }, [avatar]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const pixels = context.createImageData(WIDTH, HEIGHT);
    const data = pixels.data;
    let frame = 0;
    let lastTime: number | null = null;
    let phase = 0;

    function draw(time: number) {
      if (!context) return;
      const elapsed = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      const current = settings.current;
      const boost = raceSpeedBoost(current.boostStartedAt, time);
      phase += 6.2 * (1 + raceSpeedBoost(current.boostStartedAt, time - elapsed * 500)) * elapsed;

      const length = 108 + Math.min(current.score - 11, 12) + boost * 21 + Math.sin(phase * 0.7) * 3;
      const peakAlpha = (current.leader ? 125 : 113) + boost * 46;
      const [red, green, blue] = color.current;
      data.fill(0);

      // Feather each cross-section directly so the softness is consistent across browsers.
      for (let x = Math.max(0, Math.ceil(ANCHOR - length)); x < ANCHOR; x++) {
        const distance = ANCHOR - x;
        const progress = distance / length;
        const bend = Math.sin(phase - progress * 9.8) * (11 + 3 * boost)
          + Math.sin(phase * 1.55 - progress * 16) * 1.4;
        const center = HEIGHT / 2 + bend * Math.sin(progress * Math.PI / 2)
          - (current.leader ? progress * 5 : 0);
        const radius = 3 + (12 + 3 * boost) * (1 - progress);
        const flame = current.leader
          ? Math.max(0, Math.sin(phase * 1.8 - progress * 18)) ** 3 * Math.sin(Math.PI * progress)
          : 0;
        const upperRadius = radius + flame * (13 + boost * 4);
        const opacity = peakAlpha * fade(distance / 23) * fade((1 - progress) / 0.62);

        const flameStrength = current.leader ? fade(distance / 20) * (0.62 + 0.38 * flame) : 0;
        for (let y = Math.max(0, Math.ceil(center - upperRadius)); y < Math.min(HEIGHT, center + radius); y++) {
          const index = (y * WIDTH + x) * 4;
          const offset = y + 0.5 - center;
          const feather = 1 - (offset / (offset < 0 ? upperRadius : radius)) ** 2;
          const heat = flameStrength * fade((-offset / upperRadius - 0.15) / 0.5);
          data[index] = red + (255 - red) * heat;
          data[index + 1] = green + (148 - green) * heat;
          data[index + 2] = blue + (42 - blue) * heat;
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
      data-boosted={boostStartedAt !== null}
      className="race-speed-trail pointer-events-none absolute right-[calc(100%-clamp(2rem,46%,3.5rem))] top-[65%] -translate-y-1/2"
    />
  );
}
