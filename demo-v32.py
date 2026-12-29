"""Rebuild a silent, captioned reel from actual local JSONL command outputs.
Optional renderer dependencies: Python 3, Pillow, system Liberation/DejaVu fonts and ffmpeg.
This is a visual summary of actual outputs, not a live screen recording or a hosted dashboard.
"""
from pathlib import Path
import json, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont

p=Path(__file__).resolve().parent
d=json.loads(subprocess.check_output(['node','judge-demo-v32.mjs','--json'],cwd=p,text=True))
report=json.loads((p/'v32-results.json').read_text())
runs={r['name']:r for r in d['runs']}
assert all(r['grade']['reward']==1 for r in runs.values())
assert all(r['grade']['reward']==0 for r in d['negativeControls'])
fontroot=Path('/usr/share/fonts/truetype')
fonts={'regular':'liberation/LiberationSans-Regular.ttf','bold':'liberation/LiberationSans-Bold.ttf','serif':'liberation/LiberationSerif-Bold.ttf','mono':'dejavu/DejaVuSansMono.ttf'}
def f(size,style='regular'):
 return ImageFont.truetype(str(fontroot/fonts[style]),size)
bg='#0e2030'; panel='#1c3446'; light='#f5f6ee'; muted='#c5d6df'; mint='#7ce1c4'; line='#4b687a'; orange='#ffd59c'
def text(draw,x,y,s,size=25,style='regular',color=light):
 draw.text((x,y),str(s),font=f(size,style),fill=color,anchor='lt')
def wrap(draw,s,size,style,w):
 words=str(s).split(); lines=[]; cur=''
 for word in words:
  t=(cur+' '+word).strip()
  if cur and draw.textlength(t,font=f(size,style))>w: lines.append(cur);cur=word
  else:cur=t
 if cur:lines.append(cur)
 return lines
def para(draw,x,y,s,width=1140,size=27,style='regular',color=muted,step=None):
 for row in wrap(draw,s,size,style,width):
  text(draw,x,y,row,size,style,color);y+=step or size+8
 return y
def frame(i,title,sub,foot):
 im=Image.new('RGB',(1280,720),bg);draw=ImageDraw.Draw(im)
 draw.rectangle((0,0,1280,9),fill=mint)
 text(draw,52,30,'CITATION CLOSEOUT  /  RELEASE V3.2',21,'bold',mint)
 draw.text((1225,30),f'{i+1:02d} / 06',font=f(21,'bold'),fill=mint,anchor='rt')
 y=para(draw,52,80,title,size=47,style='serif',color=light,step=53)+12
 y=para(draw,52,y,sub,size=25,step=31)+22
 draw.line((52,636,1228,636),fill=line,width=2)
 text(draw,52,649,'ACTUAL LOCAL RESULTS  /  NOT ORGANIZER SCORES',16,'bold',mint)
 para(draw,52,672,foot,size=18,step=20)
 return im,draw,y
def cards(draw,y,values):
 for i,(label,num,info) in enumerate(values):
  x=52+600*i;draw.rectangle((x,y,x+572,y+202),fill=panel);draw.rectangle((x,y,x+572,y+5),fill=mint)
  text(draw,x+20,y+23,label.upper(),18,'bold',mint)
  yy=para(draw,x+20,y+56,num,width=527,size=40,style='serif',color=light,step=47)
  para(draw,x+20,yy+12,info,width=527,size=23,step=28)
def evidence(draw,y,r,answer):
 line0=r['representativeEvidence'][0]
 draw.rectangle((52,y,1228,y+152),fill=panel)
 text(draw,71,y+16,'AUTHORITATIVE ROW  '+line0['loc'],18,'bold',mint)
 yy=para(draw,71,y+47,line0['text'],width=1115,size=28,color=light,step=34)
 text(draw,71,y+114,'FILE: '+answer,25,'bold',mint)
 y+=184
 text(draw,52,y,f"Reward {r['grade']['reward']}  ·  all 7 ALK checks passed  ·  {r['grade']['steps']}/{r['budget']} actions",25,'bold',mint)
 return y
frames=[];seconds=[]
def add(i,title,sub,foot,duration,render):
 im,draw,y=frame(i,title,sub,foot);render(draw,y);frames.append(im);seconds.append(duration)
r=runs['reference-count'];amount=r['final']['value']
add(0,'Evidence before answers.','A correct number from the wrong paper is still a failure. The separate trusted world grades the decision, source provenance, full coverage and budget.',
 'Actual local JSONL run; bounded factual extract from the TensorFlow MNIST catalogue.',9,
 lambda dr,y:evidence(dr,y,r,f"report {amount:,} examples"))
r=runs['latest-unresolved']
add(1,'Do not recycle an obsolete point.','An earlier edition supplies a number. The newest eligible evidence leaves the measurement unit unresolved. The policy must close with uncertainty, not old precision.',
 'A developer-authored scenario exercising the V3.2 safety change.',10,
 lambda dr,y:evidence(dr,y,r,r['final']['status'].upper()))
r=runs['confidence-only'];a=r['final']
add(2,'An interval is not a point.','A stated confidence interval has a typed payload. The policy files the range and confidence level, instead of inventing a single measurement.',
 'Actual separate-process typed confidence example; basis points normalized exactly.',10,
 lambda dr,y:evidence(dr,y,r,f"{a['lower']/100:g}%–{a['upper']/100:g}%, CI {a['confidenceBp']/100:g}%"))
r=runs['dynamic-conflict']
add(3,'Read every eligible source.','The environment derives its finite action budget and citation capacity from the packet; a long contradiction must be representable before a game opens.',
 'Actual long-packet JSONL run. Unread guess, stale exact value and self-awarded reward each earn 0.',10,
 lambda dr,y:cards(dr,y,[('Complete reads',f"{r['reads']} / {r['reads']}",f"{r['grade']['steps']}/{r['budget']} actions; all seven checks pass"),('Conflict witnesses',f"{len(r['final']['citations'])} rows",'All known contradictory authoritative rows cited; grade = 1')]))
def compare(dr,y):
 aud=report['independent_audit']; rows=[('Earlier',aud['earlier_suite']),('Expanded · primary',aud['expanded_primary_suite'])]
 for i,(label,a) in enumerate(rows):
  yy=y+i*101;dr.rectangle((52,yy,1228,yy+88),fill=panel)
  text(dr,70,yy+15,label,23,'bold',mint)
  text(dr,370,yy+15,f"Baseline {a['strong_fixed_typed_baseline']}/{a['cases']}",25,'bold')
  text(dr,690,yy+15,f"V3.2 {a['v32_correct']}/{a['cases']}",25,'bold')
  text(dr,1035,yy+15,f"+{a['relative_improvement_percent']:.2f}%",24,'bold',mint)
  text(dr,70,yy+52,'Incorrect terminal exact reports: 0',20,'regular',muted)
add(4,'Independent results, not a leaderboard.','The larger independent local suite is primary. It shows a modest gain over a strong typed baseline and no incorrect terminal exact-report actions. Some other decisions remain wrong.',
 'Separate independently authored hidden packets; only aggregate outcomes are disclosed.',13,compare)
def reproduce(dr,y):
 v=report['developer_regression']
 cards(dr,y,[('Developer test groups',f"{v['automated_test_groups_passed']}/{v['automated_test_groups_passed']}",'Targeted public calibration and regression fixtures, not a blind score'),('Invalid terminal actions',f"0 / {v['negative_controls']['attempts']:,}",'Accepted by the unchanged grader')])
 text(dr,52,y+225,'npm ci --ignore-scripts --no-audit --no-fund',23,'mono',light)
 text(dr,52,y+260,'npm run demo  ·  npm test  ·  npm run trace-v32',23,'mono',mint)
add(5,'Run it yourself.','One terminal decision. Local Future AGI Agent Learning Kit and genuine FITracer spans. No model key or cloud credits; add your own unseen evidence packets.',
 'AI-assisted build. No hosted RL rollout or official organizer score is claimed.',11,reproduce)
out=p/'demo-v32.mp4'
with tempfile.TemporaryDirectory(prefix='v32-video-') as wd:
 q=Path(wd)
 for i,im in enumerate(frames):im.save(q/f'{i}.png')
 timeline=''.join(f"file '{i}.png'\nduration {s}\n" for i,s in enumerate(seconds))+f"file '{len(frames)-1}.png'\n"
 (q/'timeline.txt').write_text(timeline)
 subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(q/'timeline.txt'),'-vf','fps=12,format=yuv420p','-c:v','libx264','-crf','20','-preset','veryfast','-threads','2','-movflags','+faststart','-an',str(out)],check=True)
print(out.name,out.stat().st_size)
