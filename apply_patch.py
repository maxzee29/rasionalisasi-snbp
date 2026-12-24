#!/usr/bin/env python3
"""Terapkan patch.zip ke proyek rasionalisasi-snbp (Python 3.8+, tanpa library eksternal).

    python apply_patch.py               terapkan patch.zip
    python apply_patch.py --dry-run     pratinjau saja
    python apply_patch.py --rollback    batalkan patch terakhir
"""
import argparse
import json
import shutil
import sys
import zipfile
from datetime import datetime
from pathlib import Path, PurePosixPath

BACKUP_DIR = ".patch_backup"
MANIFEST = "patch_manifest.json"
IGNORE = [BACKUP_DIR + "/", "patch.zip", "apply_patch.py", MANIFEST]


class PatchError(Exception):
    pass


def safe_path(root, rel, allow_logos=False):
    """Tolak path yang keluar dari proyek atau menyentuh folder terlindungi."""
    parts = PurePosixPath(rel).parts
    if not parts or rel.startswith("/") or "\\" in rel or ":" in rel or ".." in parts:
        raise PatchError(f"Path tidak aman: {rel!r}")
    low = [p.lower().rstrip(". ") for p in parts]
    if low[0] in (".git", BACKUP_DIR):
        raise PatchError(f"Folder terlindungi: {rel}")
    if low[:2] == ["assets", "logos"] and not allow_logos:
        raise PatchError(f"assets/logos/ terlindungi: {rel}")
    target = root.joinpath(*parts)
    try:
        target.resolve().relative_to(root)
    except ValueError:
        raise PatchError(f"Path keluar dari folder proyek: {rel}")
    if target.is_dir():
        raise PatchError(f"Bukan file (ini folder): {rel}")
    return target


def load_plan(root, zf):
    try:
        manifest = json.loads(zf.read(MANIFEST).decode("utf-8-sig"))
    except KeyError:
        raise PatchError(f"{MANIFEST} tidak ada di dalam zip")
    except ValueError as e:
        raise PatchError(f"{MANIFEST} rusak: {e}")

    allow = manifest.get("allow_logos") is True
    names = set(zf.namelist())
    writes, deletes = {}, []
    for rel in manifest.get("added", []) + manifest.get("modified", []):
        safe_path(root, rel, allow)
        if rel not in names:
            raise PatchError(f"Terdaftar di manifest tapi tidak ada di zip: {rel}")
        writes[rel] = zf.read(rel)
    for rel in manifest.get("deleted", []):
        target = safe_path(root, rel, allow)
        if rel in writes:
            raise PatchError(f"File ditulis sekaligus dihapus: {rel}")
        if target.exists():
            deletes.append(rel)

    # Pastikan file kerja patch tidak ikut ter-commit lewat "git add ."
    gi = root / ".gitignore"
    old = writes.get(".gitignore")
    if old is None:
        old = gi.read_bytes() if gi.exists() else b""
    have = {line.strip() for line in old.decode("utf-8", "replace").splitlines()}
    missing = [x for x in IGNORE if x not in have]
    if missing:
        sep = b"" if not old or old.endswith(b"\n") else b"\n"
        writes[".gitignore"] = old + sep + ("\n".join(missing) + "\n").encode()

    # Lewati file yang isinya sudah sama
    for rel in list(writes):
        target = root / rel
        if target.exists() and target.read_bytes() == writes[rel]:
            del writes[rel]
    return manifest, writes, deletes


def restore(root, backup):
    record = json.loads((backup / "record.json").read_text(encoding="utf-8"))
    for rel in record["added"]:
        target = root / rel
        if target.exists():
            target.unlink()
    for rel in record["modified"] + record["deleted"]:
        saved = backup / "files" / rel
        if saved.exists():
            (root / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(saved, root / rel)


def apply(root, zip_path, dry_run):
    if not zip_path.is_file():
        raise PatchError(f"Tidak ditemukan: {zip_path}")
    with zipfile.ZipFile(zip_path) as zf:
        manifest, writes, deletes = load_plan(root, zf)

    added = [r for r in writes if not (root / r).exists()]
    modified = [r for r in writes if r not in added]
    print(f"Patch {manifest.get('version', '-')} ({manifest.get('date', '-')})")
    print(f"  {manifest.get('summary', '')}")
    for mark, items in (("+", added), ("~", modified), ("-", deletes)):
        for rel in items:
            print(f"  {mark} {rel}")

    if not (writes or deletes):
        print("\nTidak ada perubahan: patch sudah diterapkan.")
        return
    if dry_run:
        print("\n[DRY RUN] Tidak ada file yang diubah.")
        return

    backup = root / BACKUP_DIR / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    (backup / "files").mkdir(parents=True)
    for rel in modified + deletes:
        dest = backup / "files" / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(root / rel, dest)
    record = {"added": added, "modified": modified, "deleted": deletes}
    (backup / "record.json").write_text(json.dumps(record, indent=2), encoding="utf-8")

    try:
        for rel, data in writes.items():
            (root / rel).parent.mkdir(parents=True, exist_ok=True)
            (root / rel).write_bytes(data)
        for rel in deletes:
            (root / rel).unlink()
    except OSError as e:
        restore(root, backup)
        raise PatchError(f"Gagal menulis, perubahan sudah dikembalikan: {e}")

    msg = str(manifest.get("summary") or "chore: apply patch").splitlines()[0]
    msg = msg.translate(str.maketrans({'"': "'", "`": "'", "$": "", "\\": "/", "!": "."}))
    print(f"\nSelesai: {len(added)} baru, {len(modified)} diubah, {len(deletes)} dihapus.")
    print(f"Backup: {backup.relative_to(root).as_posix()}")
    print(f'\nLangkah Git:\n  git status\n  git add .\n  git commit -m "{msg}"\n  git push')


def rollback(root, dry_run):
    base = root / BACKUP_DIR
    backups = sorted(
        p for p in base.glob("*")
        if (p / "record.json").is_file() and not p.name.endswith("-rolledback")
    )
    if not backups:
        raise PatchError("Belum ada backup untuk di-rollback")
    last = backups[-1]
    record = json.loads((last / "record.json").read_text(encoding="utf-8"))
    print(f"Rollback dari {last.name}")
    for label, key in (("hapus", "added"), ("pulihkan", "modified"), ("pulihkan", "deleted")):
        for rel in record[key]:
            print(f"  {label}: {rel}")
    if dry_run:
        print("\n[DRY RUN] Tidak ada file yang diubah.")
        return
    restore(root, last)
    last.rename(last.with_name(last.name + "-rolledback"))
    print("\nRollback selesai. Cek dengan: git status")


def main():
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description="Terapkan patch.zip ke proyek")
    ap.add_argument("patch", nargs="?", type=Path, default=here / "patch.zip")
    ap.add_argument("--target", type=Path, default=here, help="folder proyek")
    ap.add_argument("--dry-run", action="store_true", help="pratinjau tanpa menulis")
    ap.add_argument("--rollback", action="store_true", help="batalkan patch terakhir")
    args = ap.parse_args()
    root = args.target.resolve()
    try:
        if not (root / "index.html").is_file():
            raise PatchError(f"index.html tidak ada di {root}. Jalankan di root proyek.")
        if args.rollback:
            rollback(root, args.dry_run)
        else:
            apply(root, args.patch, args.dry_run)
    except (PatchError, OSError, zipfile.BadZipFile) as e:
        sys.exit(f"ERROR: {e}")


if __name__ == "__main__":
    main()
