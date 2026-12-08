"use client";

import { useEffect, useRef, useState } from "react";
import type { ParsedFrame } from "gifuct-js";
import { getAvatarUrl, isGifAvatar } from "@/lib/utils/avatars";
import { raceSpeedBoost } from "./race-speed-boost";

const AVATAR_CLASS = "block h-12 md:h-14 w-auto max-w-none object-contain";

type Gif = {
  avatar: string;
  width: number;
  height: number;
  frames: ParsedFrame[];
};

function GifAvatar({ gif, moving, boostStartedAt }: {
  gif: Gif;
  moving: boolean;
  boostStartedAt: number | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boost = useRef(boostStartedAt);

  useEffect(() => { boost.current = boostStartedAt; }, [boostStartedAt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const patchCanvas = document.createElement("canvas");
    const patchContext = patchCanvas.getContext("2d");
    if (!canvas || !context || !patchContext) return;

    const { width, height, frames } = gif;
    const patches = frames.map(({ patch, dims }) =>
      new ImageData(new Uint8ClampedArray(patch), dims.width, dims.height),
    );
    let index = 0;
    let previousImage: ImageData | null = null;
    let lastTime: number | null = null;
    let playbackTime = 0;
    let request = 0;

    function drawFrame(frameIndex: number) {
      if (!context || !patchContext) return;
      const frame = frames[frameIndex];
      if (frameIndex === 0) {
        context.clearRect(0, 0, width, height);
      } else {
        const previous = frames[frameIndex - 1];
        const area = previous.dims;
        if (previous.disposalType === 2) {
          context.clearRect(area.left, area.top, area.width, area.height);
        } else if (previous.disposalType === 3 && previousImage) {
          context.putImageData(previousImage, area.left, area.top);
        }
      }

      const area = frame.dims;
      previousImage = frame.disposalType === 3 && frameIndex < frames.length - 1
        ? context.getImageData(area.left, area.top, area.width, area.height)
        : null;
      if (patchCanvas.width !== area.width) patchCanvas.width = area.width;
      if (patchCanvas.height !== area.height) patchCanvas.height = area.height;
      patchContext.putImageData(patches[frameIndex], 0, 0);
      context.drawImage(patchCanvas, area.left, area.top);
    }

    // Browsers give very short encoded GIF delays a 100 ms frame duration.
    const delays = frames.map(({ delay }) => delay < 20 ? 100 : delay);
    function tick(time: number) {
      if (lastTime !== null) {
        const elapsed = Math.min(time - lastTime, 50);
        playbackTime += elapsed * (1 + raceSpeedBoost(boost.current, time - elapsed / 2));
        while (playbackTime >= delays[index]) {
          playbackTime -= delays[index];
          index = (index + 1) % frames.length;
          drawFrame(index);
        }
      }
      lastTime = time;
      request = requestAnimationFrame(tick);
    }

    drawFrame(0);
    if (moving && frames.length > 1) request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [gif, moving]);

  return <canvas ref={canvasRef} width={gif.width} height={gif.height} aria-hidden="true" className={AVATAR_CLASS} />;
}

export function RaceAvatar({ avatar, moving, boostStartedAt }: {
  avatar: string;
  moving: boolean;
  boostStartedAt: number | null;
}) {
  const isGif = isGifAvatar(avatar);
  const src = getAvatarUrl(avatar);
  const [gif, setGif] = useState<Gif | null>(null);
  const [still, setStill] = useState<{ avatar: string; url: string } | null>(null);
  const decoded = gif?.avatar === avatar ? gif : null;

  useEffect(() => {
    if (!isGif) return;

    const controller = new AbortController();
    async function load() {
      const [{ parseGIF, decompressFrames }, response] = await Promise.all([
        import("gifuct-js"),
        fetch(src, { signal: controller.signal }),
      ]);
      if (!response.ok) return;
      const bytes = await response.arrayBuffer();
      if (controller.signal.aborted) return;

      const parsed = parseGIF(bytes);
      const frames = decompressFrames(parsed, true);
      if (frames.length) setGif({ avatar, width: parsed.lsd.width, height: parsed.lsd.height, frames });
    }
    void load().catch(() => {
      // The native image remains available if a GIF cannot be decoded.
    });
    return () => controller.abort();
  }, [avatar, isGif, src]);

  useEffect(() => {
    if (!isGif || moving || decoded || still?.avatar === avatar) return;

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0);
      setStill({ avatar, url: canvas.toDataURL("image/png") });
    };
    image.src = src;
    return () => { image.onload = null; };
  }, [avatar, decoded, isGif, moving, src, still]);

  if (decoded) return <GifAvatar gif={decoded} moving={moving} boostStartedAt={boostStartedAt} />;

  const imageSrc = isGif && !moving ? (still?.avatar === avatar ? still.url : null) : src;
  return imageSrc
    ? <img src={imageSrc} alt="" className={AVATAR_CLASS} />
    : <span aria-hidden="true" className="block size-12 md:size-14" />;
}
