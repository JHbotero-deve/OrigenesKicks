"use client";

import React, { useEffect, useState } from "react";

export interface ShoeShowcaseItem {
  id: string;
  name: string;
  model3dUrl: string;
  imageUrl?: string | null;
}

interface ShoeShowcase3DProps {
  products: ShoeShowcaseItem[];
}

export function ShoeShowcase3D({ products }: ShoeShowcase3DProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeProduct = products[activeIndex];

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReducedMotion(media.matches);
    updateMotionPreference();
    media.addEventListener("change", updateMotionPreference);
    return () => media.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (products.length < 2 || reducedMotion) return;
    let swapTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setVisible(false);
      swapTimeout = window.setTimeout(() => {
        setActiveIndex((current) => (current + 1) % products.length);
        setVisible(true);
      }, 550);
    }, 9000);
    return () => {
      window.clearInterval(interval);
      if (swapTimeout) window.clearTimeout(swapTimeout);
    };
  }, [products.length, reducedMotion]);

  if (!activeProduct) return null;

  return (
    <section
      aria-label="Exhibición de calzado en 3D"
      className="relative isolate mb-8 h-[270px] w-full overflow-hidden rounded-[1.75rem] bg-[#05070b] sm:mb-10 sm:h-[360px] sm:rounded-[2rem] lg:h-[430px]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_44%,rgba(94,116,137,0.22),transparent_48%),linear-gradient(180deg,#080b11_0%,#030509_100%)]" />
      <div className="pointer-events-none absolute left-1/2 top-[76%] h-12 w-[42%] -translate-x-1/2 rounded-full bg-cyan-100/10 blur-3xl" />
      <div
        className={`absolute inset-0 z-10 transition-opacity duration-700 ease-in-out ${visible ? "opacity-100" : "opacity-0"}`}
      >
        {React.createElement("model-viewer", {
          key: activeProduct.id,
          src: activeProduct.model3dUrl,
          poster: activeProduct.imageUrl || undefined,
          alt: activeProduct.name,
          "auto-rotate": !reducedMotion,
          "rotation-per-second": "18deg",
          "camera-controls": false,
          "interaction-prompt": "none",
          "shadow-intensity": "0.85",
          "shadow-softness": "0.9",
          "environment-intensity": "1.1",
          exposure: "1.05",
          "camera-orbit": "0deg 75deg 100%",
          loading: "eager",
          reveal: "auto",
          style: {
            width: "100%",
            height: "100%",
            backgroundColor: "transparent",
            "--poster-color": "transparent",
          } as React.CSSProperties,
        })}
      </div>
      <span className="sr-only">
        Modelo 3D de {activeProduct.name}, exhibido en rotación automática.
      </span>
    </section>
  );
}
