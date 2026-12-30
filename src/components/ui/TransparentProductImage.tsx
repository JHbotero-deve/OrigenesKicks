import React from "react";

interface TransparentProductImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: "lazy" | "eager";
}

export function TransparentProductImage({
  src,
  alt,
  className = "",
  style,
  loading = "lazy",
}: TransparentProductImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || "/placeholder-shoe.svg"}
      alt={alt}
      style={style}
      loading={loading}
      decoding="async"
      className={`select-none object-contain ${className}`}
    />
  );
}
