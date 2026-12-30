from pathlib import Path
import tempfile,zipfile,subprocess,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from pack import package
with tempfile.TemporaryDirectory() as tmp:
    t=Path(tmp).resolve()
    package(t/'initial')
    with zipfile.ZipFile(t/'initial/site.zip') as z,zipfile.ZipFile(t/'previous.zip','w') as old:
        assert z.testzip() is None
        for n in z.namelist():
            assert not n.endswith('lead-config.php')
            old.writestr(n,b'old' if n.endswith('/robots.txt') else z.read(n))
    with zipfile.ZipFile(t/'previous.zip') as z:z.extractall(t)
    (t/'www/lead-config.php').write_text('<?php return [];')
    package(t/'patch',t/'previous.zip')
    def run(op,ok=True):
        result=subprocess.run(['php','manage.php',op],cwd=t/'patch',capture_output=True)
        assert (result.returncode==0)==ok,(op,result.stderr)
    run('check');run('apply');run('verify')
    r=next((t/'www').glob('*/robots.txt'))
    content=r.read_bytes()
    assert content!=b'old'
    r.write_bytes(b'drift')
    run('rollback',False)
    assert r.read_bytes()==b'drift'
    r.write_bytes(content)
    run('rollback');run('check')
    assert r.read_bytes()==b'old'
    print('PASS package, apply, drift refusal, rollback')
