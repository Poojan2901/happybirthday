#!/usr/bin/env python3
"""Print a ready-to-paste caption list for every photo on the train.

    python scripts/train_caption_list.py

Run from the project folder. Copy the output into `trainCaptions` in
content/kira.ts and write a caption between the quotes on each line.
"""
import json
from pathlib import Path

entries = json.loads(Path("content/train.generated.json").read_text(encoding="utf-8"))
if not entries:
    raise SystemExit("The train has no photos of its own yet. Run scripts/train_photos.py first.")

print("const trainCaptions: Record<string, string> = {")
for i, e in enumerate(entries, 1):
    src = e.get("source", "")
    taken = e.get("taken", "")
    hint = "  ".join(x for x in (taken, src) if x)
    print(f'  {i}: "",{"  // " + hint if hint else ""}')
print("};")