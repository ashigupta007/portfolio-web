"""Gentle, identity-preserving colour grading for the private photo album.

Only global tone/colour operations: no smoothing, no reshaping, no generative
edits. Every op is a per-pixel curve so faces and skin texture are untouched.
"""
import numpy as np
from PIL import Image, ImageCms, ImageOps
import io
import pillow_heif

pillow_heif.register_heif_opener()

SRGB = ImageCms.createProfile("sRGB")


def load(path):
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)
    icc = im.info.get("icc_profile")
    im = im.convert("RGB")
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            im = ImageCms.profileToProfile(im, src, SRGB, outputMode="RGB")
        except Exception:
            pass
    return im


def _luma(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def grade(im, wb=0.0, warmth=0.025, fade=0.035, contrast=0.12, sat=0.96,
          exposure=0.0, highlights=0.0, tint=0.0):
    a = np.asarray(im).astype(np.float32) / 255.0
    if wb:
        # grey-world, measured on mid-tones only so a white wall or a black
        # jacket doesn't skew it; applied partially to keep the mood
        l = _luma(a)
        mask = (l > 0.15) & (l < 0.85)
        means = a[mask].mean(axis=0) if mask.any() else a.reshape(-1, 3).mean(axis=0)
        gain = means.mean() / np.maximum(means, 1e-4)
        a = a * (1 + (gain - 1) * wb)
    if exposure:
        a = a * (2 ** exposure)
    if highlights:
        # soft shoulder: pull bright values down without touching mid-tones
        a = np.where(a > 0.7, 0.7 + (a - 0.7) * (1 - highlights), a)
    a = np.clip(a, 0, 1)
    if contrast:
        s = a * a * (3 - 2 * a)
        a = a + (s - a) * contrast
    if sat != 1.0:
        l = _luma(a)[..., None]
        a = l + (a - l) * sat
    if warmth:
        a[..., 0] *= 1 + warmth
        a[..., 2] *= 1 - warmth * 1.2
    if tint:
        a[..., 1] *= 1 - tint
    if fade:
        a = fade + a * (1 - fade * 1.6)
    a = np.clip(a, 0, 1)
    return Image.fromarray((a * 255 + 0.5).astype(np.uint8))


def tame_violet(im, amount=0.6, shift=0.06):
    """Selectively calm the car's violet ambient light.

    Only pixels whose hue sits in the blue-violet band are touched: their
    saturation is reduced and the hue nudged toward rose. Skin, clothes and
    everything outside that band keep their real colour.
    """
    hsv = np.asarray(im.convert("HSV")).astype(np.float32) / 255.0
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    centre, width = 0.72, 0.11  # ~260deg, +/-40deg
    d = np.abs(h - centre)
    w = np.clip(1 - d / width, 0, 1) ** 1.5 * np.clip(s * 1.6, 0, 1)
    s2 = s * (1 - amount * w)
    h2 = h + shift * w
    v2 = np.clip(v * (1 + 0.12 * w), 0, 1)
    out = np.stack([h2 % 1.0, s2, v2], axis=-1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8), "HSV").convert("RGB")


def demagenta(im, amount=1.0):
    """Undo a violet/magenta light cast on skin without touching neutral colours.

    Only pixels where both red and blue sit above green (the signature of
    LED ambient light) are moved: blue is pulled toward green and green lifted
    a little, the classic cast correction, weighted by how strong the cast is.
    """
    a = np.asarray(im).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip((np.minimum(r, b) - g) * 3.0, 0, 1) * amount
    b2 = b - m * (b - g) * 0.85
    g2 = g + m * (np.minimum(r, b) - g) * 0.35
    r2 = r + m * 0.02
    out = np.clip(np.stack([r2, g2, b2], -1), 0, 1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8))


def booth(im, tone=(1.0, 0.93, 0.82), fade=0.06, contrast=0.18):
    """Warm monochrome, like a paper photobooth strip."""
    a = np.asarray(im).astype(np.float32) / 255.0
    l = _luma(a)
    l = l + (l * l * (3 - 2 * l) - l) * contrast
    l = fade + l * (1 - fade * 1.5)
    out = np.clip(l[..., None] * np.array(tone, dtype=np.float32), 0, 1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8))
