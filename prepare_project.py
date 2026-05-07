#!/usr/bin/env python3
"""Utility script to set up the Gestante project.

The script performs the following steps in the current directory:
1. Checks that `node` and `npm` are available.
2. Installs JavaScript dependencies (`npm ci`).
3. Builds the React/Vite frontend (`npm run build:frontend`).
4. If running on Linux, ensures `wine` is present (required for Windows cross-compilation).
5. Packages the Electron application for Windows (`npx electron-builder --win nsis`).
6. Prints the location of the generated Windows installer (.exe).

Run the script with:
    python3 prepare_project.py

It does not modify any existing source files; it only creates the build artefacts.
"""

import subprocess
import sys
import shutil
import platform
import re
import unicodedata
from pathlib import Path

def run_cmd(cmd, cwd: Path = None, description: str = ""):
    """Run a shell command, raise on failure, and print progress."""
    if description:
        print(f"\n=== {description} ===")
    try:
        subprocess.run(cmd, cwd=cwd, check=True)
    except subprocess.CalledProcessError as e:
        print(f"Error while {description.lower()}: {e}")
        sys.exit(1)

def check_tool(name: str) -> bool:
    """Return True if the given tool is available in PATH."""
    return shutil.which(name) is not None


def ascii_safe_name(name: str) -> str:
    """Return an ASCII-safe filename variant for Wine-friendly testing."""
    normalized = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", normalized).strip("-")
    return cleaned or name

def main():
    project_root = Path(__file__).resolve().parent

    # 1. Verify Node.js and npm
    if not check_tool("node") or not check_tool("npm"):
        print("Node.js and npm are required but were not found in PATH.")
        sys.exit(1)

    # 2. Install JS dependencies (ci respects lock file)
    run_cmd(["npm", "ci"], cwd=project_root, description="Installing NPM dependencies")

    # 3. Build the frontend assets
    run_cmd(["npm", "run", "build:frontend"], cwd=project_root, description="Building frontend (Vite)")

    # 4. On Linux, ensure wine for Windows target
    if platform.system() == "Linux":
        if not check_tool("wine"):
            print("Wine is not installed. It is required to build a Windows .exe on Linux.")
            print("Install it via your package manager, e.g., `sudo apt-get install wine` and re‑run this script.")
            sys.exit(1)

    # 5. Package the Electron app for Windows.
    # Build NSIS installer and a portable executable for easier Wine testing on Linux.
    run_cmd(
        [
            "npx",
            "electron-builder",
            "--projectDir",
            ".",
            "--config",
            "electron/builder.json",
            "--win",
            "nsis",
            "portable",
        ],
        cwd=project_root,
        description="Building Electron Windows artifacts (.exe installer + portable)",
    )

    # 6. Locate the generated .exe
    exe_dir = project_root / "build" / "electron"
    if not exe_dir.is_dir():
        print(f"Expected output directory not found: {exe_dir}")
        sys.exit(1)
    exe_files = list(exe_dir.rglob("*.exe"))
    if not exe_files:
        print("Build succeeded but no .exe file was found in the output directory.")
    else:
        alias_count = 0
        for exe_path in exe_files:
            alias_name = ascii_safe_name(exe_path.name)
            if alias_name != exe_path.name:
                alias_path = exe_path.with_name(alias_name)
                shutil.copy2(exe_path, alias_path)
                alias_count += 1

        print("\n=== Build complete ===")
        for f in sorted(exe_dir.rglob("*.exe")):
            print(f"Generated installer: {f}")
        if alias_count:
            print(f"\nCreated {alias_count} ASCII-safe .exe alias file(s) for Wine compatibility.")

if __name__ == "__main__":
    main()
