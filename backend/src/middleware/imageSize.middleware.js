const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const findOversizedImage = (value) => {
  if (typeof value === "string") {
    const match = value.match(/^data:image\/[^;]+;base64,([\s\S]*)$/i);

    if (!match) return false;

    const base64Data = match[1].replace(/\s/g, "");
    const imageSize = Buffer.from(base64Data, "base64").length;

    return imageSize > MAX_IMAGE_SIZE_BYTES;
  }

  if (Array.isArray(value)) {
    return value.some(findOversizedImage);
  }

  if (value && typeof value === "object") {
    return Object.values(value).some(findOversizedImage);
  }

  return false;
};

const enforceImageSizeLimit = (req, res, next) => {
  if (findOversizedImage(req.body)) {
    return res.status(413).json({
      message:
        "Image size must not exceed 5 MB. Please choose a smaller image.",
    });
  }

  next();
};

module.exports = enforceImageSizeLimit;
