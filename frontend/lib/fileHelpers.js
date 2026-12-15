export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

// Returns a warning message, or "" if the file is fine. Nothing is sent to the server when it returns a message.
export const checkImageFile = (file, label = "Image") => {
  if (!file) return "";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type))
    return `${label}: only image files (PNG, JPEG, JPG) are allowed.`;
  if (file.size > MAX_IMAGE_BYTES)
    return `${label}: image must be less than 5MB (yours is ${(file.size / 1024 / 1024).toFixed(1)}MB). Please choose a smaller image.`;
  return "";
};

export const resolveFileUrl = (fileUrl, apiBase) => {
  if (typeof fileUrl !== "string" || !fileUrl.trim()) return "";
  const url = fileUrl.trim();
  if (/^(?:data:|blob:|https?:|\/\/)/i.test(url)) return url;
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const apiOrigin = new URL(apiBase || origin, origin).origin;
  return new URL(url, `${apiOrigin}/`).toString();
};
