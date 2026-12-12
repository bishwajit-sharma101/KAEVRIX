"use client";

import React from "react";
import { Blobatar } from "@blobatar/react";
import { useGaze } from "@blobatar/react/gaze";
import { avatarService } from "../../utils/avatar";

const SIZE_MAP = {
  xs: "24px",
  sm: "32px",
  md: "48px",
  lg: "64px",
  xl: "100px",
  "2xl": "140px",
  full: "100%",
};

/**
 * Interactive Gaze Blobatar Subcomponent
 * Uses @blobatar/react/gaze with fluid spring-dampened eye tracking.
 */
function InteractiveBlobatar({ seed, style, gazeTarget = "pointer" }) {
  const { ref: gazeRef } = useGaze({ travel: 4, lookAt: gazeTarget });

  return (
    <div
      style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <Blobatar
        ref={gazeRef}
        name={seed}
        animate="always"
        style={{ width: "100%", height: "100%", display: "block", ...style }}
      />
    </div>
  );
}

/**
 * Universal UserAvatar Component
 * 
 * Automatically resolves avatar types (Blobatar seed, custom uploaded image, or fallback).
 * In the Profile section: pass `interactiveGaze={true}` for cursor-tracking eyes and continuous animations.
 * Everywhere else: defaults to `interactiveGaze={false}` for ultra-fast, zero-overhead static rendering.
 */
export function UserAvatar({
  user,
  seed: explicitSeed,
  username,
  size = "md",
  interactiveGaze = false,
  gazeTarget = undefined,
  mediaPosition = null,
  frame = null,
  frameStyle = {},
  className = "",
  style = {},
  alt = "avatar",
  onClick,
}) {
  const resolvedSize = SIZE_MAP[size] || size;
  const avatarInfo = avatarService.resolve(user, explicitSeed, username);

  const containerStyle = {
    width: resolvedSize,
    height: resolvedSize,
    borderRadius: "50%",
    overflow: "hidden",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    flexShrink: 0,
    background: "var(--bg-dark-surface, rgba(255, 255, 255, 0.08))",
    ...frameStyle,
    ...style,
  };

  const isInteractive = (interactiveGaze || gazeTarget !== undefined) && avatarInfo.type === "blobatar";

  const posString = mediaPosition || (typeof user === "object" ? user?.cosmetics?.avatarPosition : null) || "50% 50% 1";
  const [posX = "50%", posY = "50%", zoomStr = "1"] = String(posString).split(" ");
  const zoomVal = Number(zoomStr) || 1;
  const mediaStyle = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: `${posX} ${posY}`,
    transform: zoomVal !== 1 ? `scale(${zoomVal})` : undefined,
    transformOrigin: `${posX} ${posY}`,
    display: "block",
  };

  return (
    <div
      className={`user-avatar-container ${className}`}
      style={containerStyle}
      onClick={onClick}
      data-avatar-type={avatarInfo.type}
    >
      {avatarInfo.type === "video" ? (
        <video
          src={avatarInfo.src}
          autoPlay
          loop
          muted
          playsInline
          aria-label={alt}
          style={mediaStyle}
        />
      ) : avatarInfo.type === "image" ? (
        <img
          src={avatarInfo.src}
          alt={alt}
          style={mediaStyle}
          loading="lazy"
        />
      ) : isInteractive ? (
        <InteractiveBlobatar seed={avatarInfo.seed} gazeTarget={gazeTarget !== undefined ? gazeTarget : "pointer"} />
      ) : (
        <img
          src={avatarInfo.src}
          alt={alt}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          loading="lazy"
        />
      )}
    </div>
  );
}

export default UserAvatar;
