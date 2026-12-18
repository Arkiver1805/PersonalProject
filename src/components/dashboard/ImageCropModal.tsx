"use client";

import React, { useRef, useState } from "react";
import { X, Check } from "lucide-react";

interface ImageCropModalProps {
  imageSrc: string;
  onConfirm: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

export default function ImageCropModal({
  imageSrc,
  onConfirm,
  onCancel,
}: ImageCropModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(
    null
  );
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  const CROP_SIZE = 256;

  const baseScale = naturalSize
    ? Math.max(CROP_SIZE / naturalSize.w, CROP_SIZE / naturalSize.h)
    : 1;
  const baseW = naturalSize ? naturalSize.w * baseScale : CROP_SIZE;
  const baseH = naturalSize ? naturalSize.h * baseScale : CROP_SIZE;

  function handlePointerDown(e: React.PointerEvent) {
    setDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragging) return;
    setOffset({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  }

  function handlePointerUp() {
    setDragging(false);
  }

  function handleConfirm() {
    const img = imgRef.current;
    if (!img || !naturalSize) {
      onConfirm(imageSrc);
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = CROP_SIZE;
    canvas.height = CROP_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      onConfirm(imageSrc);
      return;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const dx = (CROP_SIZE - drawW) / 2 + offset.x;
    const dy = (CROP_SIZE - drawH) / 2 + offset.y;

    ctx.drawImage(img, dx, dy, drawW, drawH);
    onConfirm(canvas.toDataURL("image/jpeg", 0.92));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="torch-glass w-full max-w-sm rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#f2efe9]">
            Adjust &amp; Crop Avatar
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-[#a7b5a6] hover:text-[#f2efe9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-[11px] text-[#a7b5a6]">
          Drag the image to align it within the 3&times;3 grid, and use the
          slider to zoom.
        </p>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative mx-auto overflow-hidden rounded-xl border-2 border-[#D49B2A] bg-[#0a120a] cursor-grab active:cursor-grabbing touch-none select-none"
          style={{ width: CROP_SIZE, height: CROP_SIZE }}
        >
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Crop preview"
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
            }}
            className="pointer-events-none max-w-none absolute left-1/2 top-1/2"
            style={{
              width: baseW,
              height: baseH,
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
              transformOrigin: "center center",
            }}
          />

          {/* 3x3 Grid Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
          >
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="border border-white/25"
              />
            ))}
          </div>

          {/* Subtle Circular Avatar Guide */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border border-[#D49B2A]/70"
          />
        </div>

        <div className="flex items-center gap-3 text-xs text-[#c4cfc3]">
          <span>Zoom</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-[#D49B2A]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 px-4 py-2 text-xs font-medium text-[#c4cfc3]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-semibold text-white"
          >
            <Check className="h-3.5 w-3.5" />
            Confirm Crop
          </button>
        </div>
      </div>
    </div>
  );
}
