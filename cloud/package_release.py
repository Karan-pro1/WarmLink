"""Package only the allowlisted pilot build, never local credentials or inventory."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

base = Path(__file__).resolve().parent
out = base / "out"
files = ["deploy.sh", "invite.sh", "cleanup.sh", "template.yaml",
         "web/index.html", "web/login.js", "web/dashboard.js",
         "backend/server.js", "backend/cloud/api.js", "backend/rules.cedar",
         "backend/cedar-license.txt"]
files += ["web/assets/" + name for name in
          ["warmlink.css", "blankets.jpg", "anton.woff2", "dm-sans.woff2",
           "anton-license.txt", "dm-sans-license.txt"]]
files += ["backend/node_modules/@cedar-policy/cedar-wasm/" + name for name in
          ["package.json", "nodejs/package.json", "nodejs/cedar_wasm.js",
           "nodejs/cedar_wasm_bg.wasm"]]
target = base.parent / "WarmLink-AWS.zip"
with ZipFile(target, "w", compression=ZIP_DEFLATED) as archive:
    for name in files:
        archive.write(out / name, name)
    archive.write(base / "README.md", "README.md")
with ZipFile(target) as archive:
    assert archive.testzip() is None
    print(target, len(archive.namelist()), "files")
