"""
Compress images and videos in place, in the assets folder, without
changing any file names, extensions, or the folder structure.

- Backs up every original file first (nothing is touched without a copy)
- Images (.jpg/.jpeg/.png): resized to max 1920px on the longest side,
  re-saved in their ORIGINAL format at a smaller size, overwriting the
  original file path exactly (same name, same extension)
- Videos (.mp4/.mov/.avi/.mkv): re-encoded with ffmpeg (H.264, CRF 28),
  overwriting the original file path exactly
- Skips files already under a small-size threshold (not worth re-touching)
- Prints a before/after size report

USAGE (from the project root, Command Prompt or PowerShell):
    python "Frontend\\assets\\image\\compressimages.py" "Frontend\\assets"

Requirements:
    pip install Pillow
    ffmpeg must be installed and on PATH for video compression
    (images will still be compressed even if ffmpeg is missing;
    videos will just be skipped with a warning)
"""

import os
import sys
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

# Some filenames (WhatsApp exports, etc.) contain characters the default
# Windows console/file encoding can't print. Never let a log line crash the run.
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

IMAGE_EXTS = {".jpg", ".jpeg", ".png"}
VIDEO_EXTS = {".mp4", ".mov", ".avi", ".mkv"}

MAX_DIMENSION = 1920
JPEG_QUALITY = 82
VIDEO_CRF = 28

# Don't bother re-compressing files already smaller than this (icons, etc.)
MIN_IMAGE_SIZE = 150 * 1024   # 150KB
MIN_VIDEO_SIZE = 2 * 1024 * 1024  # 2MB

FFMPEG_AVAILABLE = shutil.which("ffmpeg") is not None


def human_size(num_bytes):
    for unit in ["B", "KB", "MB", "GB"]:
        if num_bytes < 1024:
            return f"{num_bytes:.1f}{unit}"
        num_bytes /= 1024
    return f"{num_bytes:.1f}TB"


def backup_file(original_path: Path, assets_root: Path, backup_root: Path):
    rel_path = original_path.relative_to(assets_root)
    backup_path = backup_root / rel_path
    backup_path.parent.mkdir(parents=True, exist_ok=True)
    if not backup_path.exists():
        shutil.copy2(original_path, backup_path)
    return backup_path


def compress_image(path: Path, backup_path: Path = None):
    """Re-saves the image at path, in its own format, over itself.
    If the result isn't actually smaller, the original (from backup) is restored."""
    try:
        original_size = path.stat().st_size
        if original_size <= MIN_IMAGE_SIZE:
            return None, None  # skip, already small

        ext = path.suffix.lower()
        img = Image.open(path)
        img = ImageOps.exif_transpose(img)  # bake in camera rotation before resize

        w, h = img.size
        if max(w, h) > MAX_DIMENSION:
            scale = MAX_DIMENSION / max(w, h)
            new_w = max(1, int(w * scale))
            new_h = max(1, int(h * scale))
            img = img.resize((new_w, new_h), Image.LANCZOS)

        if ext in (".jpg", ".jpeg"):
            if img.mode in ("RGBA", "P", "LA"):
                img = img.convert("RGB")
            img.save(path, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
        elif ext == ".png":
            if img.mode == "P" and "transparency" not in img.info:
                img = img.convert("RGB")
            img.save(path, "PNG", optimize=True, compress_level=9)
        else:
            return None, None

        new_size = path.stat().st_size
        if new_size >= original_size:
            # Re-encoding made it bigger (happens with some flat-color/indexed
            # PNGs) - keep the original instead.
            if backup_path and backup_path.exists():
                shutil.copy2(backup_path, path)
            return None, None
        return original_size, new_size
    except Exception as e:
        print(f"  ERROR compressing image {path}: {e}")
        return None, None


def compress_video(path: Path, backup_path: Path = None):
    """Re-encodes the video at path and overwrites it, same name/extension.
    If the result isn't actually smaller, the original (from backup) is restored."""
    if not FFMPEG_AVAILABLE:
        return None, None

    try:
        original_size = path.stat().st_size
        if original_size <= MIN_VIDEO_SIZE:
            return None, None  # skip, already small

        temp_output = path.with_name(path.stem + "_tmp_compress" + path.suffix)
        cmd = [
            "ffmpeg", "-y", "-i", str(path),
            "-vcodec", "libx264", "-crf", str(VIDEO_CRF), "-preset", "slow",
            "-vf", f"scale='min(1920,iw)':'-2'",
            "-movflags", "+faststart",
            "-acodec", "aac", "-b:a", "128k",
            str(temp_output)
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            print(f"  ERROR compressing video {path}: {result.stderr[-500:]}")
            if temp_output.exists():
                temp_output.unlink()
            return None, None

        new_size = temp_output.stat().st_size
        if new_size >= original_size:
            temp_output.unlink()
            if backup_path and backup_path.exists():
                shutil.copy2(backup_path, path)
            return None, None

        path.unlink()
        temp_output.rename(path)
        return original_size, new_size
    except Exception as e:
        print(f"  ERROR compressing video {path}: {e}")
        return None, None


def main():
    if len(sys.argv) < 2:
        print('Usage: python compressimages.py "C:\\path\\to\\Frontend\\assets"')
        sys.exit(1)

    assets_root = Path(sys.argv[1]).resolve()
    if not assets_root.is_dir():
        print(f"Not a folder: {assets_root}")
        sys.exit(1)

    if not FFMPEG_AVAILABLE:
        print("WARNING: ffmpeg not found on PATH — videos will be skipped.\n")

    backup_root = assets_root.parent / (assets_root.name + "_backup_original")
    print(f"Backing up originals to: {backup_root}")
    print(f"Processing: {assets_root}\n")

    total_original = 0
    total_new = 0
    image_count = 0
    video_count = 0
    skipped = 0

    all_files = list(assets_root.rglob("*"))
    for path in all_files:
        if not path.is_file():
            continue
        if backup_root in path.parents:
            continue

        ext = path.suffix.lower()

        if ext in IMAGE_EXTS:
            bpath = backup_file(path, assets_root, backup_root)
            orig, new = compress_image(path, bpath)
            if orig is not None:
                total_original += orig
                total_new += new
                image_count += 1
                print(f"[IMG] {path.relative_to(assets_root)}: {human_size(orig)} -> {human_size(new)}")
            else:
                skipped += 1

        elif ext in VIDEO_EXTS:
            bpath = backup_file(path, assets_root, backup_root)
            orig, new = compress_video(path, bpath)
            if orig is not None:
                total_original += orig
                total_new += new
                video_count += 1
                print(f"[VID] {path.relative_to(assets_root)}: {human_size(orig)} -> {human_size(new)}")
            else:
                skipped += 1

    print("\n" + "=" * 50)
    print(f"Images compressed: {image_count}")
    print(f"Videos compressed: {video_count}")
    print(f"Skipped (already small, or ffmpeg missing): {skipped}")
    print(f"Total before: {human_size(total_original)}")
    print(f"Total after:  {human_size(total_new)}")
    if total_original > 0:
        reduction = (1 - total_new / total_original) * 100
        print(f"Reduction: {reduction:.1f}%")
    print(f"Originals backed up at: {backup_root}")
    print("\nFile names, extensions, and folder structure were left unchanged.")


if __name__ == "__main__":
    main()
