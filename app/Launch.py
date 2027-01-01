"""Run the private Atlas PWA on the loopback interface using Python 3."""
import hashlib,json,webbrowser,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,unquote
root=Path(__file__).resolve().parent
inventory=json.loads((root/'shell.json').read_bytes())
for name,(size,digest) in inventory['files'].items():
    data=(root/name).read_bytes()
    if len(data)!=size or hashlib.sha256(data).hexdigest()!=digest:
        sys.exit('Incomplete app. Extract a fresh copy. Check '+name)
allowed=set(inventory['files'])|{'shell.json','sw.js',''}
class LocalApp(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.webmanifest':'application/manifest+json','.ogg':'audio/ogg'}
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(root),**kwargs)
    def send_head(self):
        path=unquote(urlsplit(self.path).path)
        if self.headers.get('Host')!='127.0.0.1:8040' or path[1:] not in allowed or not path.startswith('/'):
            self.send_error(404)
            return
        return super().send_head()
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        self.send_header('X-Content-Type-Options','nosniff')
        super().end_headers()
    def log_message(self,*args):pass
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',8040),LocalApp) as server:
        url='http://127.0.0.1:8040/Atlas.html'
        print('Atlas Cosmosis is available on this device at',url,flush=True)
        if '--no-open' not in sys.argv:webbrowser.open(url)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
