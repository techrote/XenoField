"""Create an exact-source, non-merged owner evaluator and verify unchanged legacy blobs."""
import hashlib, json, pathlib, subprocess, zipfile, tempfile, os
root=pathlib.Path(__file__).resolve().parents[2]
base="e6bdf5e741a69976be81066329cecda4cd6e20f6"
def git(*args):
    return subprocess.check_output(["git",*args],cwd=root)
def tree(ref):
    return {x.split(b"\t",1)[1].decode():x.split(b"\t",1)[0].decode() for x in git("ls-tree","-r","-z",ref).split(b"\0") if x}
old,new=tree(base),tree("HEAD")
assert all(new.get(p)==v for p,v in old.items()),"Legacy source changed"
assert all(p in old or p.startswith("experimental/v5/") or p==".github/workflows/v5-qualification.yml" for p in new),"Unexpected source addition"
head=git("rev-parse","HEAD").decode().strip()
out=root/"experimental/v5/evidence/package";out.mkdir(parents=True,exist_ok=True)
archive=out/f"XenoField-V5-{head[:12]}.zip"
subprocess.run(["git","-c","core.autocrlf=false","-c","core.eol=lf","archive","--format=zip","-o",str(archive),"HEAD"],cwd=root,check=True)
with zipfile.ZipFile(archive,"a",compression=zipfile.ZIP_DEFLATED) as z:
    names={i.filename for i in z.infolist() if not i.is_dir()}
    assert names==set(new),"Archive path set differs from Git tree"
    for p in names:
        data=z.read(p)
        blob=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
        assert blob==new[p].split()[-1],f"Archive changes Git blob bytes: {p}"
    manifest={"commit":head,"tree":git("rev-parse","HEAD^{tree}").decode().strip(),"legacyBase":base,"legacyBlobCount":len(old),"files":{i.filename:hashlib.sha256(z.read(i)).hexdigest() for i in z.infolist() if not i.is_dir()}}
    z.writestr("qualification-source.json",json.dumps(manifest,indent=2)+"\n")
(out/"SHA256SUMS.txt").write_text(hashlib.sha256(archive.read_bytes()).hexdigest()+"  "+archive.name+"\n",encoding="utf-8")
(out/"qualification-source.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
with tempfile.TemporaryDirectory(prefix="XenoField V5 ") as tmp:
    with zipfile.ZipFile(archive) as z:z.extractall(tmp)
    dest=pathlib.Path(tmp)
    for p,h in manifest["files"].items():assert hashlib.sha256((dest/p).read_bytes()).hexdigest()==h,p
    subprocess.run(["node","experimental/v5/build-host.mjs","--check"],cwd=dest,check=True,timeout=15)
    env={**os.environ,"PORT":"18947"}
    if os.name=="nt":
        command=["cmd.exe","/d","/c",str(dest/"experimental/v5/Play-V5.cmd"),"--smoke"]
    else:
        command=["node",str(dest/"experimental/v5/launch.mjs"),"--smoke"]
    subprocess.run(command,cwd=dest,env=env,check=True,timeout=30)
print("PASS exact legacy blobs, exact-source archive, extracted runtime startup",head,flush=True)
