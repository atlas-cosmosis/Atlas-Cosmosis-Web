import sys,json,threading,time,statistics,argparse,tempfile
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from release_gate import complete_setup
parser=argparse.ArgumentParser(description='Compare throttled cold startup and check responsive host routes.')
parser.add_argument('--baseline',type=Path,required=True)
parser.add_argument('--site',type=Path,required=True)
parser.add_argument('--output',type=Path,required=True)
parser.add_argument('--chromium',type=Path)
args=parser.parse_args()
root=args.output.resolve();root.mkdir(parents=True,exist_ok=True);(root/'after').mkdir(exist_ok=True)
served=tempfile.TemporaryDirectory();served_root=Path(served.name)
(served_root/'baseline-site').symlink_to(args.baseline.resolve())
(served_root/'site').symlink_to(args.site.resolve())
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(served_root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(args.chromium)if args.chromium else None,args=['--no-sandbox'])
 for name in ('baseline-site','site'):
  readings=[];fail=[]
  for n in range(5):
   ctx=b.new_context(viewport=dict(width=1024,height=640))
   page=ctx.new_page();cdp=ctx.new_cdp_session(page)
   cdp.send('Emulation.setCPUThrottlingRate',{'rate':4});cdp.send('Performance.enable')
   page.goto(f'http://127.0.0.1:{server.server_port}/{name}/Atlas.html')
   page.wait_for_function("typeof state==='object' && typeof render==='function'")
   metrics={x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
   nav=page.evaluate('performance.getEntriesByType("navigation")[0].toJSON()')
   readings.append({'loadMs':nav['loadEventEnd'],'scriptMs':metrics['ScriptDuration']*1000,'layoutMs':metrics['LayoutDuration']*1000,'heapMB':metrics['JSHeapUsedSize']/1048576})
   ctx.close()
  ctx=b.new_context(viewport=dict(width=1440,height=900))
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_port}/{name}/Atlas.html')
  complete_setup(page)
  if name=='site':
   for w,h in [(1440,900),(1024,640),(768,1024),(844,390),(390,844),(320,568)]:
    page.set_viewport_size(dict(width=w,height=h))
    for theme in ('dark','light'):
     for route in ('hub','home','repo','arcade','graph','obs','store','settings'):
      page.evaluate("([theme,route])=>{state.prefs.scheme=theme;state.prefs.motion=false;navigate(route)}",[theme,route])
      page.wait_for_timeout(35)
      # Setup dialog in Arcade is part of the normal flow.
      if page.locator('#poolSaveBtn:visible').count():page.locator('#poolSaveBtn').click()
      if page.locator('#closeModal:visible').count() and route!='settings':page.locator('#closeModal').click()
      bounds=page.evaluate('({x:document.documentElement.scrollWidth-innerWidth})')
      if bounds['x']>1:fail.append([w,h,theme,route,'horizontal overflow',bounds['x']])
      if w==1024 and theme=='dark':page.screenshot(path=str(root/'after'/('host-'+route+'.png')))
   # The bundle loader must remain idle until an Expedition workflow requests it.
   print('deferred status',page.evaluate('AtlasDeferredRuntime.getStatus()'),flush=True)
   # Bundled recordings remain OGG, without hidden format substitutions.
   page.evaluate("""() => {
    const original=HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType=function(type){return type.includes('ogg')?'':original.call(this,type)};
    const audio=AtlasResources8.audio('voice.courier.3');
    window.audioFallbackURL=audio?.src;
    AtlasResources8.disposeAudio(audio);
   }""")
   assert page.evaluate("audioFallbackURL.includes('.ogg')"),page.evaluate('audioFallbackURL')
  results[name]={'median':{k:statistics.median(x[k] for x in readings) for k in readings[0]},'runs':readings,'fail':fail,'errors':errors}
  print(name,results[name]['median'],'failures',fail,'errors',errors,flush=True)
  ctx.close()
(root/'host-performance.json').write_text(json.dumps(results,indent=2))

server.shutdown()
served.cleanup()
assert all(not r['fail'] and not r['errors']for r in results.values()),'Responsive host regression failed'
