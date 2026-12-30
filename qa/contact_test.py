"""Simulate the Telegram client and transport, offline."""
import hashlib,hmac,json,subprocess,tempfile,time,urllib.parse
from pathlib import Path
def check(web):
    runner=web.parent/'mock-contact.php'
    runner.write_text("""<?php
function file_get_contents($url,$incl=false,$context=null) {
    if ($url!=='https://api.telegram.org/botlocal-demo/sendContact') throw new Exception('destination');
    $options=stream_context_get_options($context)['http'];
    $body=json_decode($options['content'],true);
    if ($body['chat_id']!==42 || $body['phone_number']!=='+70000000000') throw new Exception('recipient');
    return '{"ok":true}';
}
$_SERVER['REQUEST_METHOD']='POST';
$_POST=['initData'=>$argv[2]];
require $argv[1];
""")
    def signed(stamp):
        fields={'user':'{"id":42}','auth_date':str(stamp)}
        lines='\n'.join(k+'='+fields[k] for k in sorted(fields))
        key=hmac.digest(b'WebAppData',b'local-demo','sha256')
        fields['hash']=hmac.new(key,lines.encode(),'sha256').hexdigest()
        return urllib.parse.urlencode(fields)
    def run(data):
        return json.loads(subprocess.check_output(['php','-d','disable_functions=file_get_contents',runner,web/'contact.php',data]))
    now=int(time.time())
    assert run(signed(now-3600))['error']=='invalid'
    assert run(signed(now).replace('42','43',1))['error']=='invalid'
    assert run(signed(now))['ok']
    assert run(signed(now))['error']=='busy'
    print('PASS contact signature, expiry, Telegram transport mock and cooldown')
