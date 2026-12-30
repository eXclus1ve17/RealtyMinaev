from pathlib import Path
import tempfile,hashlib,subprocess,shutil,json,os,csv,time,socket,threading,sys,urllib.request,urllib.parse,xml.etree.ElementTree as ET,re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
template=(root/'settings.json').exists()
events=[]
class Relay(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  assert self.path=='/botlocal-demo/sendMessage' and self.headers['X-Relay-Key']=='test'
  events.append(json.loads(self.rfile.read(int(self.headers['content-length']))))
  self.send_response(200 if len(events)<3 else 503);self.end_headers()
  self.wfile.write(b'{"ok": true}' if len(events)<3 else b'{"ok":false}')
with tempfile.TemporaryDirectory() as tmp:
 home=Path(tmp).resolve()
 if template:
  from build import build
  web=build(home/'project',{'METRICS':123,'CHANNEL':'example_news'})
 else:
  web=home/'project/www/realtyminaev.ru'
  shutil.copytree(root/'www',home/'project/www')
  shutil.copytree(root/'realty-feed',home/'project/realty-feed')
 for p in (home/'project').rglob('*.php'):subprocess.run(['php','-l',p],check=True,stdout=subprocess.DEVNULL)
 for p in (web/'assets').glob('*.js'):subprocess.run(['node','--check',p],check=True)
 pages=ET.parse(web/'sitemap.xml').findall('{*}url')
 assert len(pages)==25
 for node in pages:
  u=node.findtext('{*}loc')
  h=(web/urllib.parse.urlsplit(u).path[1:]/'index.html').read_text()
  assert h.count('<h1 ')+h.count('<h1>')==1 and 'rel="canonical" href="'+u+'"' in h,u
  for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S): json.loads(block)
 print('PASS 25 canonical URLs, H1, JSON-LD and syntax')
 cfg=web.parent/'lead-config.php'
 relay=ThreadingHTTPServer(('127.0.0.1',0),Relay)
 threading.Thread(target=relay.serve_forever,daemon=True).start()
 cfg.write_text("""<?php return ['tg_api'=>'http://127.0.0.1:%s','tg_token'=>'local-demo','tg_chat'=>'test','tg_relay_key'=>'test','contact_token'=>'local-demo','contact_phone'=>'+70000000000','contact_name'=>'Demo'];"""%relay.server_port)
 with socket.socket() as sock:
  sock.bind(('127.0.0.1',0));address='127.0.0.1:'+str(sock.getsockname()[1])
 import contact_test
 contact_test.check(web)
 server=subprocess.Popen(['php','-d','sendmail_path=/usr/bin/false','-d','error_log='+str(home/'php.log'),'-S',address,'-t',str(web)],cwd=home,stderr=subprocess.DEVNULL)
 try:
  time.sleep(.5);assert server.poll() is None
  base='http://'+address
  with urllib.request.urlopen(base+'/contact.php',b'initData=test') as r:assert json.load(r)['error']=='invalid'
  with urllib.request.urlopen(base+'/lead.php',b'website=spam') as r:pass
  assert not events
  (home/'site').symlink_to(web,target_is_directory=True)
  for folder in ['qa','release']:(home/folder).mkdir()
  for suite in ['smoke','browser','tools','motion']:
   subprocess.run(['node',root/'qa'/(suite+'.cjs'),base],cwd=home,check=True)
  assert len(events)==4 and "Тест главной" in events[3]["text"] and '@test_guard' in events[1]['text'] and 'Ипотека' in events[2]['text']
  assert len(list(csv.reader((web.parent/'leads/leads.csv').open(),delimiter=';')))==4
  print('PASS test leads, Mini App and relay fallback')
 finally:
  server.terminate();server.wait();relay.shutdown()
 if template:
  web=build(home/'custom',{'CHANNEL':'demo_feed','DOMAIN':'demo.example.org','FIRST':'Тест','ACCENT':'#113355'})
  assert 'Тест' in (web/'index.html').read_text() and '#113355' in (web/'index.html').read_text()
 feed=web.parents[1]/'realty-feed'
 channel=re.search(r't.me/s/(\w+)',(feed/'update.php').read_text())[1]
 fixture=feed/'fixture.html'
 mock=feed/'mock.php'
 mock.write_text("""<?php
function curl_init($url){return 1;}
function curl_setopt_array($c,$opts){return true;}
function curl_getinfo($c,$key){return 200;}
function curl_exec($c){return file_get_contents(__DIR__.'/fixture.html');}
""")
 cmd=['php','-d','disable_functions=curl_init,curl_setopt_array,curl_getinfo,curl_exec','-d','auto_prepend_file='+str(mock),feed/'update.php','--apply']
 for end in (55,56):
  fixture.write_text('<html><body>'+''.join(f'<div data-post="{channel}/{i}"><div class="tgme_widget_message_text">Новость {i}<br>Пример публикации.</div><time datetime="2026-12-29T13:00:00+03:00"></time></div>' for i in range(end-4,end+1))+'</body></html>')
  subprocess.run(cmd,check=True)
 index=(web/'statyi/index.html').read_text()
 assert all('data-contact' in h and 'quick-lead' not in h for h in [index,(web/'statyi/post-56/index.html').read_text()])
 assert index.count('class="post"')==5 and '/statyi/post-51/' in index and '/statyi/post-56/' in index
 assert 'post-56/' in (web/'sitemap.xml').read_text()
 fixture.write_text('<html></html>')
 assert subprocess.run(cmd,capture_output=True).returncode!=0 and (web/'statyi/index.html').read_text()==index
 print('PASS offline feed, rotation, archive, incomplete feed')
