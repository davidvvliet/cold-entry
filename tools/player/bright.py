# python3 bright.py a.png …   what is in a black picture (gamma .42) on shots/player/s.png; no player sees this: say so when you use it
import sys, os; from PIL import Image
f=sys.argv[1:]; s=Image.new('RGB',(1500,422*((len(f)+1)//2)))
for k,n in enumerate(f): s.paste(Image.open(n).convert('RGB').point(lambda v:min(255,int(255*(v/255)**.42))).resize((750,422)),((k%2)*750,k//2*422))
s.save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../shots/player/s.png'))
