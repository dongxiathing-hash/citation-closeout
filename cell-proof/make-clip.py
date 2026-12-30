"""Optional editorial composite from the actual 33-second Chromium capture and the unchanged original 74-second demo. No audio or source synthesis."""
import argparse,subprocess,tempfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('output');p.add_argument('--fonts',default='/usr/share/fonts/truetype/dejavu');a=p.parse_args()
ft=Path(a.fonts)
for n in ['DejaVuSans.ttf','DejaVuSans-Bold.ttf','DejaVuSerif-Bold.ttf']:
 if not (ft/n).is_file():raise SystemExit('Pass --fonts with the DejaVu font directory.')
def duration(f):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(f)]))
live=root/'cell-proof/evidence/live-jury.mp4';original=root/'demo-v32.mp4'
d=duration(live);d2=duration(original)
if not 28<=d<=42 or d+d2>=180:raise SystemExit('Review timing before exporting. The combined demo must be below 3 min.')
# Centered links and captions in a side margin, not over controls. Original screen capture is uncut.
blocks=[
('01 / A misleading draft','The digits are right.\nThe claim is not.','A research note calls the French\npopulation figure final.\n\nEurostat actually prints:\n68,882,600 p.\n\nThat p means provisional.'),
('02 / One final decision','Only the verifier\npasses this case.','The agent opens the note and\nprimary table, then files once.\nSeven ALK checks pass.\n\nDoing nothing, copying the note,\nor ignoring the flag earns zero\non this example.'),
('03 / A real local trace','Look beneath\nthe verdict.','The source cell, row, column\nand two release fingerprints\nare visible.\n\nThese are live Future AGI\nFITracer spans, not a mock\ndashboard or official score.'),
('04 / The judge chooses','Change the table.\nChange the seed.','A new tourism question runs\nunder the same seven checks.\nAn ordinary unflagged count\ncan now be quoted as printed.\n\nNext: the original text world,\nits difficulty levels and results.')]
with tempfile.TemporaryDirectory(prefix='cellwitness-') as tmp:
 tmp=Path(tmp)
 fx=['[0:v]fps=24,scale=1040:-2,setsar=1,pad=1600:900:24:(oh-ih)/2:color=0xf6f5ed','drawbox=x=1080:y=30:w=490:h=840:color=0x173b33:t=fill','drawbox=x=1110:y=156:w=414:h=2:color=0x8ba89b:t=fill']
 def txt(i,text,font,size,x,y,color,enable=None):
  path=tmp/(i+'.txt');path.write_text(text,encoding='utf-8')
  spec=f"drawtext=fontfile={ft/font}:textfile={path}:fontsize={size}:x={x}:y={y}:line_spacing=8:fontcolor={color}:expansion=none"
  if enable:spec+=f":enable='{enable}'"
  fx.append(spec)
 txt('k','CITATION CLOSEOUT','DejaVuSans-Bold.ttf',21,1110,78,'0xc9e1cb')
 txt('s','LIVE JUDGE LAB  /  PART 1 OF 2','DejaVuSans.ttf',17,1110,113,'white')
 breaks=[0,8.5,14.5,21.8,d+.01]
 for i,(ey,head,body) in enumerate(blocks):
  en=f'gte(t,{breaks[i]})*lt(t,{breaks[i+1]})'
  txt('ey'+str(i),ey,'DejaVuSans-Bold.ttf',21,1110,200,'0xcee597',en)
  txt('h'+str(i),head,'DejaVuSerif-Bold.ttf',35,1110,253,'white',en)
  txt('b'+str(i),body,'DejaVuSans.ttf',23,1110,392,'0xf0f3e8',en)
 txt('d','Human-led, AI-assisted','DejaVuSans-Bold.ttf',21,1110,746,'0xcee597')
 txt('who','Entrant set the goals.\nAI implemented and tested the software.','DejaVuSans.ttf',17,1110,785,'white')
 report=tmp/'chapters.txt';report.write_text(';FFMETADATA1\ntitle=Citation Closeout: Evidence Before Answer\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=%d\ntitle=Live source-backed judge lab\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=%d\nEND=%d\ntitle=Original V3.2 text worlds and independent results\n'%(round(1000*d),round(1000*d),round(1000*(d+d2))))
 chain=','.join(fx)+',format=yuv420p,setpts=PTS-STARTPTS[v0];[1:v]fps=24,scale=1600:900,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v1];[v0][v1]concat=n=2:v=1:a=0[v]'
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(live),'-i',str(original),'-f','ffmetadata','-i',str(report),'-filter_complex_threads','2','-filter_complex',chain,'-map','[v]','-map_metadata','2','-map_chapters','2','-an','-c:v','libx264','-crf','20','-preset','veryfast','-threads','2','-movflags','+faststart',a.output],check=True)
