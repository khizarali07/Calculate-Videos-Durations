"""Recursively total video lengths for a user-selected directory."""

import argparse
from pathlib import Path

from moviepy import VideoFileClip

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv", ".flv", ".wmv", ".webm", ".m4v", ".3gp", ".mpeg", ".mpg"}


def format_duration(seconds: float) -> str:
    total = int(seconds)
    hours, remainder = divmod(total, 3600)
    minutes, seconds = divmod(remainder, 60)
    return f"{hours:02}:{minutes:02}:{seconds:02}"


def scan_directory(directory: Path) -> tuple[float, int, list[tuple[Path, str]]]:
    total = 0.0
    count = 0
    errors = []
    for path in directory.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in VIDEO_EXTENSIONS:
            continue
        try:
            with VideoFileClip(str(path)) as clip:
                duration = float(clip.duration or 0)
            total += duration
            count += 1
            print(f"{path.relative_to(directory)} — {format_duration(duration)}")
        except Exception as error:  # Media decoding errors vary by codec.
            errors.append((path, str(error)))
    return total, count, errors


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="Folder to scan, including all subfolders")
    args = parser.parse_args()
    folder = args.folder.expanduser().resolve()
    if not folder.is_dir():
        parser.error(f"not a folder: {folder}")
    total, count, errors = scan_directory(folder)
    print(f"\nVideos measured: {count}")
    print(f"Total duration: {format_duration(total)}")
    if errors:
        print(f"Could not read: {len(errors)}")
        for path, error in errors:
            print(f"{path.relative_to(folder)} — {error}")


if __name__ == "__main__":
    main()
