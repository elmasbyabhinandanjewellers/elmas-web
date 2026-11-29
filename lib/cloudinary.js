/**
 * Injects automatic format (f_auto) and quality (q_auto) into Cloudinary image URLs.
 * Optionally allows passing a max width with crop limit (c_limit) for responsive cards/thumbnails.
 * Non-Cloudinary URLs (such as Cloudflare R2 or local static assets) pass through untouched.
 *
 * @param {string | null | undefined} url
 * @param {{ width?: number; quality?: string }} [options]
 * @returns {string}
 */
export function getOptimizedImageUrl(url, options) {
  if (!url || typeof url !== "string") return "";

  const trimmed = url.trim();
  if (
    !trimmed.includes("res.cloudinary.com") ||
    !trimmed.includes("/image/upload/")
  ) {
    return trimmed; // Cloudflare R2, external CDN, or local static images pass through untouched
  }

  const { width, quality = "auto" } = options || {};
  const uploadMarker = "/image/upload/";
  const markerIndex = trimmed.indexOf(uploadMarker);
  if (markerIndex === -1) return trimmed;

  const prefix = trimmed.slice(0, markerIndex + uploadMarker.length);
  const rest = trimmed.slice(markerIndex + uploadMarker.length);

  // Check if the first path segment after /image/upload/ is already a transformation block
  const firstSlash = rest.indexOf("/");
  if (firstSlash !== -1) {
    const firstSegment = rest.slice(0, firstSlash);
    const remainingPath = rest.slice(firstSlash + 1);

    const isVersionSegment = /^v\d+$/.test(firstSegment);
    const looksLikeTransform =
      !isVersionSegment &&
      (firstSegment.includes("f_auto") ||
        firstSegment.includes("q_") ||
        firstSegment.includes("w_") ||
        firstSegment.includes("c_"));

    if (looksLikeTransform) {
      const parts = firstSegment.split(",").filter(Boolean);

      if (!parts.some((p) => p.startsWith("f_"))) {
        parts.unshift("f_auto");
      }
      if (!parts.some((p) => p.startsWith("q_"))) {
        parts.push(`q_${quality}`);
      }
      if (width && !parts.some((p) => p.startsWith("w_"))) {
        parts.push(`w_${width}`);
        if (!parts.some((p) => p.startsWith("c_"))) {
          parts.push("c_limit");
        }
      }

      return `${prefix}${parts.join(",")}/${remainingPath}`;
    }
  }

  const transforms = ["f_auto", `q_${quality}`];
  if (width) {
    transforms.push(`w_${width}`, "c_limit");
  }

  return `${prefix}${transforms.join(",")}/${rest}`;
}

/**
 * Optimizes Cloudinary video URLs (e.g., reels, product showcases) with f_auto and q_auto:good.
 * Non-Cloudinary URLs (such as Cloudflare R2 videos) pass through untouched.
 *
 * @param {string | null | undefined} url
 * @returns {string}
 */
export function getOptimizedVideoUrl(url) {
  if (!url || typeof url !== "string") return "";

  const trimmed = url.trim();
  if (
    !trimmed.includes("res.cloudinary.com") ||
    !trimmed.includes("/video/upload/")
  ) {
    return trimmed;
  }

  if (
    trimmed.includes("/f_auto") ||
    trimmed.includes(",f_auto") ||
    trimmed.includes("/q_auto") ||
    trimmed.includes(",q_auto")
  ) {
    return trimmed;
  }

  return trimmed.replace("/video/upload/", "/video/upload/f_auto,q_auto:good/");
}
