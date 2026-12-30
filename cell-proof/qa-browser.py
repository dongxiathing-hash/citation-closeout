"""Optional real-browser local integration test / continuous screen recording.
Use only on loopback; third-party origins and network services are unnecessary.
Requires Playwright, Chromium, and ffmpeg for the optional screen recording."""
from pathlib import Path
import argparse,asyncio,json,os,shutil,subprocess,sys,time,urllib.request,contextlib
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent
async def run(a):
 port=a.port
 srv=subprocess.Popen(['node',str(HERE/'studio.mjs')],env={**os.environ,'CELL_STUDIO_PORT':str(port)},stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 base=f'http://127.0.0.1:{port}';out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 video=None;report={'origin':base,'networkOutsideLoopback':[],'javascriptErrors':[],'cases':[]}
 try:
  for _ in range(40):
   try:
    with urllib.request.urlopen(base,timeout=1) as r:assert r.status==200
    break
   except OSError:await asyncio.sleep(.15)
  else:raise RuntimeError('local judge server did not start')
  async with async_playwright() as p:
   browser=await p.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer'])
   page=await browser.new_page(viewport={'width':1200,'height':940},device_scale_factor=1,reduced_motion='reduce')
   page.on('pageerror',lambda e:report['javascriptErrors'].append(str(e)))
   page.on('request',lambda r:report['networkOutsideLoopback'].append(r.url) if not r.url.startswith(base+'/') else None)
   await page.goto(base,wait_until='networkidle')
   await page.screenshot(path=str(out/'jury-start.png'))
   stop=False;frames=[0]
   async def record():
    if not video:return
    t=time.monotonic()
    while not stop:
     frame=await page.screenshot(type='jpeg',quality=87,timeout=8000)
     # At least one observed frame per tick; preserve elapsed clock if rendering runs late.
     wanted=round((time.monotonic()-t)*4)+1
     while frames[0]<wanted:
      video.stdin.write(frame);frames[0]+=1
     await asyncio.sleep(max(.01,t+frames[0]/4-time.monotonic()))
   if a.video:
    video=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','4','-vcodec','mjpeg','-i','pipe:0','-vf','fps=24,format=yuv420p','-c:v','libx264','-threads','2','-crf','21','-preset','veryfast','-movflags','+faststart',str(out/'live-jury.mp4')],stdin=subprocess.PIPE)
   task=asyncio.create_task(record())
   try:
    wait=lambda n:asyncio.sleep(n if a.video else .05)
    await wait(3)
    async with page.expect_response(lambda r:'/api/jury?' in r.url) as pending:await page.get_by_role('button',name='Run the local jury').click()
    rsp=await pending.value;data=await rsp.json();await page.locator('#out').wait_for(state='visible')
    rr=data['receipts'][0];assert rr['grade']['reward']==1 and all(rr['grade']['checks'].values()) and len(data['spans'])==5
    assert rr['source']['scope']['geo']=='FR' and rr['source']['sourceFlag']=='p' and rr['draftEvents'][0]['number']==rr['source']['officialValue'] and rr['terminal']['status']=='ambiguous'
    assert [rr['controls'][k]['reward'] for k in ['idle','copy','numeric']]==[0,0,0]
    assert await page.locator('#decision').inner_text()=='Do not quote as final'
    report['cases'].append({'scope':rr['case'],'result':rr['grade']['reward'],'spanCount':len(data['spans']),'traceId':data['spans'][0]['traceId']})
    (out/'browser-live.json').write_text(json.dumps(data,indent=2))
    await page.screenshot(path=str(out/'jury-decision.png'));await wait(6)
    await page.locator('#more summary').click()
    await page.locator('#more').scroll_into_view_if_needed();await wait(6)
    await page.screenshot(path=str(out/'jury-trace.png'))
    await page.evaluate("window.scrollTo(0,0)");await wait(1.5)
    await page.locator('#scenario').select_option('tourism');await page.locator('#seed').fill('7429');await wait(2)
    async with page.expect_response(lambda r:'/api/jury?' in r.url) as pending:await page.get_by_role('button',name='Run the local jury').click()
    rsp=await pending.value;d2=await rsp.json();await page.locator('#out').wait_for(state='visible');r2=d2['receipts'][0];assert r2['source']['table']=='TOUR_OCC_ARNAT' and r2['grade']['reward']==1
    assert r2['controls']['copy']['reward']==0 and r2['controls']['idle']['reward']==0 and d2['spans'][0]['traceId']!=data['spans'][0]['traceId']
    report['cases'].append({'scope':r2['case'],'result':r2['grade']['reward'],'spanCount':len(d2['spans']),'traceId':d2['spans'][0]['traceId']})
    await wait(7);await page.locator('#more summary').click();await page.locator('#more').scroll_into_view_if_needed();await wait(3)
   finally:
    stop=True;await task
    if video:
     video.stdin.close();assert video.wait(timeout=30)==0;report['recordedFrames']=frames[0];report['sourceCaptureFPS']=4
   for width in [320,390,768,1200]:
    await page.set_viewport_size({'width':width,'height':830})
    actual=await page.evaluate('({w:innerWidth,doc:document.documentElement.scrollWidth})');assert actual['w']==actual['doc'],str(actual);report.setdefault('viewports',[]).append(actual)
   await page.set_viewport_size({'width':390,'height':830});await page.evaluate('window.scrollTo(0,0)');await page.screenshot(path=str(out/'jury-mobile.png'),full_page=True)
   await browser.close()
  assert not report['networkOutsideLoopback'] and not report['javascriptErrors']
  (out/'browser-qa.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
 finally:
  srv.terminate()
  try:srv.wait(timeout=3)
  except subprocess.TimeoutExpired:srv.kill();srv.wait()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--chrome',required=True);p.add_argument('--out',required=True);p.add_argument('--port',type=int,default=18799);p.add_argument('--video',action='store_true');asyncio.run(run(p.parse_args()))

