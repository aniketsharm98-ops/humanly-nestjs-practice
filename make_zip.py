from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
output = root / "aiml-aws-final.zip"

folders = ["server", "src", "dist"]
files = ["package.json", "package-lock.json"]

with ZipFile(output, "w", ZIP_DEFLATED) as z:
    for folder in folders:
        path = root / folder

        if not path.is_dir():
            raise FileNotFoundError(f"Missing folder: {folder}")

        for file in path.rglob("*"):
            if not file.is_file():
                continue

            relative = file.relative_to(root)

            if "node_modules" in relative.parts:
                continue

            if any(part.startswith(".env") for part in relative.parts):
                continue

            if ".git" in relative.parts:
                continue

            z.write(file, relative.as_posix())

    for filename in files:
        path = root / filename

        if not path.is_file():
            raise FileNotFoundError(f"Missing file: {filename}")

        z.write(path, filename)

with ZipFile(output, "r") as z:
    names = z.namelist()

    assert "server/index.js" in names
    assert "dist/index.html" in names
    assert "package.json" in names
    assert not any("\\" in name for name in names)

print("ZIP CREATED SUCCESSFULLY!")
print(f"File: {output}")
print(f"Files included: {len(names)}")
print("All ZIP paths use forward slashes.")