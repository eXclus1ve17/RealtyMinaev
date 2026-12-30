"""Build only from tracked site paths. No network or hosting operations."""
import hashlib, json, os, re, subprocess, sys, tempfile, zipfile
from pathlib import Path
root = Path(__file__).resolve().parent
def package(output, previous=None):
    template = (root/'settings.json').exists()
    source = root/'dist' if template else root
    prefix = 'src/' if template else ''
    tracked = subprocess.check_output(['git','ls-files','-z','--',prefix+'www/',prefix+'realty-feed/'], cwd=root)
    payload = {}
    for entry in tracked.decode().split('\0'):
        if not entry: continue
        key = entry[len(prefix):]
        f = source/key
        if not f.exists() and template and '/statyi/post-' in key: continue
        if (f.is_symlink() or not f.resolve().is_relative_to(source.resolve()) or
            not re.fullmatch(r'[A-Za-z0-9._/-]+',key) or f.name=='lead-config.php' or
            f.suffix not in {'.php','.html','.txt','.js','.json','.css','.woff2','.xml','.jpg','.png','.ico','.webp','.avif','.vcf'}
            and f.name!='.htaccess'):
            raise ValueError(key)
        payload[key]=f.read_bytes()
    if not payload or not any(k.endswith('/sitemap.xml') for k in payload):
        raise ValueError('Missing site')
    previous_data={}
    if previous:
        with zipfile.ZipFile(previous) as z:
            previous_data={n:z.read(n) for n in z.namelist()}
        if not previous_data or previous_data.keys()!=payload.keys():
            raise ValueError('Use a fresh staging directory when the file set changes')
    output.mkdir(mode=0o700,parents=True,exist_ok=False)
    def write(name,items):
        with zipfile.ZipFile(output/name,'x',zipfile.ZIP_DEFLATED) as z:
            for n,data in items.items():z.writestr(n,data)
    def sums(items):return {n:hashlib.sha256(data).hexdigest() for n,data in items.items()}
    write('site.zip',payload)
    (output/'SHA256SUMS').write_text(hashlib.sha256((output/'site.zip').read_bytes()).hexdigest()+'  site.zip\n')
    if previous:
        patch={k:v for k,v in payload.items() if v!=previous_data[k]}
        if not patch:raise ValueError('No changes')
        write('rollback.zip',previous_data)
        write('update.zip',patch)
        (output/'manifest.json').write_text(json.dumps(dict(before=sums(previous_data),after=sums(payload))))
        (output/'manage.php').write_bytes((root/'ops/manage.php').read_bytes())
if __name__=='__main__':
    os.umask(0o077)
    package(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv)>2 else None)
