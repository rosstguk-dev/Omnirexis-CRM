import Image from "next/image";
import { BRAND } from "@/lib/constants";

type BrandLogoProps = {
  /** full = wordmark, mark = favicon-style square */
  variant?: "full" | "mark";
  /** Prefer SVG for sharp rendering when true (falls back to official PNG) */
  preferSvg?: boolean;
  /** Use white logo asset (for dark backgrounds) */
  inverted?: boolean;
  className?: string;
  priority?: boolean;
  /** Accessible label */
  alt?: string;
};

/**
 * Official Omnirexis logo from brand pack assets under /public/brand.
 * Sources: Color logo - no background (PNG + SVG) and Favicons pack.
 * Does not invent or regenerate logo artwork.
 */
export function BrandLogo({
  variant = "full",
  preferSvg = true,
  inverted = false,
  className = "",
  priority = false,
  alt = BRAND.name,
}: BrandLogoProps) {
  if (variant === "mark") {
    return (
      <Image
        src={BRAND.logo.mark}
        alt={alt}
        width={40}
        height={40}
        className={`h-9 w-9 object-contain ${className}`}
        priority={priority}
      />
    );
  }

  // Wide wordmark ~ 3175×653 (~4.86:1)
  const png = inverted ? BRAND.logo.whitePng : BRAND.logo.colorPng;
  const svg = inverted ? BRAND.logo.whiteSvg : BRAND.logo.colorSvg;
  const imgClass = `h-auto w-full max-w-[168px] object-contain object-left ${className}`;

  if (preferSvg) {
    return (
      <picture className="block w-full max-w-full">
        <source srcSet={svg} type="image/svg+xml" />
        {/* Official PNG wordmark as raster fallback */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={png}
          alt={alt}
          width={400}
          height={82}
          className={imgClass}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
        />
      </picture>
    );
  }

  return (
    <Image
      src={png}
      alt={alt}
      width={400}
      height={82}
      className={imgClass}
      priority={priority}
    />
  );
}
