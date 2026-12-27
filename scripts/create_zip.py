import os
import zipfile

PROJECT_ROOT = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))
OUTPUT_ZIP = os.path.join(PROJECT_ROOT, 'public', 'the_alerter_source_code.zip')

# Exclude only regenerable dependency/IDE/build caches and platform metadata.
# Keep all real project dotfiles (.env.example, .gitignore, android/.github, android/.agents, etc.)
# and lockfiles (bun.lock, gradle.lockfile, Cargo.lock) so nothing is missed.
EXCLUDE_DIRS = {
    'node_modules',
    '.git',
    '.aistudio',
    '__pycache__',
    '.cache',
    '.gradle',
    '.cxx',
    '.idea',
}

EXCLUDE_REL_FILES = {
    'public/the_alerter_source_code.zip',
    'dist/the_alerter_source_code.zip',
    'android/app/src/main/assets/www/the_alerter_source_code.zip',
}

def make_zip():
    print(f"Creating complete project ZIP from: {PROJECT_ROOT}")
    print(f"Output target: {OUTPUT_ZIP}")

    # Clean accidental nested archive copies from Android assets & dist before zipping
    for stale in (
        'android/app/src/main/assets/www/the_alerter_source_code.zip',
    ):
        stale_path = os.path.join(PROJECT_ROOT, stale)
        if os.path.exists(stale_path):
            os.remove(stale_path)
            print(f"Removed stale nested zip: {stale}")

    file_count = 0
    total_bytes = 0
    top_counts = {}

    if os.path.exists(OUTPUT_ZIP):
        os.remove(OUTPUT_ZIP)

    with zipfile.ZipFile(OUTPUT_ZIP, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zipf:
        for root, dirs, files in os.walk(PROJECT_ROOT):
            # Prune only explicitly excluded cache/IDE/internal directories
            dirs[:] = sorted([d for d in dirs if d not in EXCLUDE_DIRS])

            for file in sorted(files):
                if file == '.DS_Store' or file.endswith('.log'):
                    continue

                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, PROJECT_ROOT).replace('\\', '/')

                if rel_path in EXCLUDE_REL_FILES:
                    continue

                # Skip any zip inside the output path to avoid self-recursion
                if os.path.abspath(full_path) == os.path.abspath(OUTPUT_ZIP):
                    continue

                if not os.path.isfile(full_path):
                    continue

                zipf.write(full_path, arcname=rel_path)
                file_count += 1
                total_bytes += os.path.getsize(full_path)

                top = rel_path.split('/', 1)[0] if '/' in rel_path else '(root)'
                top_counts[top] = top_counts.get(top, 0) + 1

    # Verify archive integrity (CRC check on every single entry)
    with zipfile.ZipFile(OUTPUT_ZIP, 'r') as checkf:
        bad_file = checkf.testzip()
        if bad_file is not None:
            raise RuntimeError(f"ZIP integrity check failed on entry: {bad_file}")
        archived_entries = len(checkf.namelist())

    zip_size_mb = os.path.getsize(OUTPUT_ZIP) / (1024 * 1024)
    print(f"Successfully archived {file_count} files ({total_bytes / (1024 * 1024):.2f} MB uncompressed).")
    print(f"Integrity verified: {archived_entries} entries, 0 corrupt files.")
    print(f"Final archive size: {zip_size_mb:.2f} MB")
    print("Breakdown by top-level folder:")
    for key in sorted(top_counts):
        print(f"  {key}: {top_counts[key]} files")

if __name__ == '__main__':
    make_zip()
