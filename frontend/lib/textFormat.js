export function capitalizeWords(value) {
  if (value == null) return value;
  const text = String(value).trim();
  if (!text) return text;
  return text
    .toLowerCase()
    .replace(/\b[a-zà-ÿ]/g, (char) => char.toUpperCase());
}
