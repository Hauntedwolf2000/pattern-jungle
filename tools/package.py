"""python tools/package.py : one folder and zip per class in dist/ (CT-1301, CT-1302)."""
import datetime, hashlib, json, pathlib, shutil

root = pathlib.Path(__file__).resolve().parent.parent
dist = root / "dist"
for cid in ["Ci", "C1", "C2", "Cc", "ASMT"]:
    name = f"PatternCarnival_CT_G6_01_{cid}"
    out = dist / name
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(root / "assets", out / "assets", ignore=shutil.ignore_patterns("_*"))
    html = (root / "index.html").read_text(encoding="utf-8")
    html = html.replace("<body>", f'<body data-class="{cid}">')
    (out / "index.html").write_text(html, encoding="utf-8")
    shutil.copy(root / "LICENSES.md", out / "LICENSES.md")
    digest = hashlib.sha256(b"".join(p.read_bytes() for p in sorted(out.rglob("*")) if p.is_file())).hexdigest()
    (out / "manifest.json").write_text(json.dumps({"ilm": "CT_G6_01", "class": cid, "grade": 6, "version": "7.0.0",
        "buildDate": datetime.date.today().isoformat(), "checksum": digest}, indent=2), encoding="utf-8")
    shutil.make_archive(str(out), "zip", out)
    print(name)
