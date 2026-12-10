"use client";

import React from "react";

interface TransparentProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function TransparentProductImage({ src, alt, className = "" }: TransparentProductImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || "/placeholder-shoe.svg"}
      alt={alt}
      loading="lazy"
      className={`select-none object-contain ${className}`}
    />
  );
}