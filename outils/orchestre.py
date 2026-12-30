# Joue les partitions du jeu (js/music.js) avec de vrais instruments, et range chaque air dans musiques/.
# Enregistrements : VSCO 2 Community Edition, domaine public (CC0), https://github.com/sgossner/VSCO-2-CE
#   python outils/orchestre.py <dossier VSCO-2-CE> [airs...]        (il faut numpy, scipy et soundfile)
#   JUSTESSE=1 python outils/orchestre.py <dossier VSCO-2-CE>       vérifie seulement que chaque note sonne juste
import sys,json,glob,re,os,io,base64,hashlib,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
from scipy.ndimage import map_coordinates
V=sys.argv[1]+'/'; HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR=44100
SONGS=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./js/music.js').SONGS)"],cwd=HERE)); NAMES=sys.argv[2:] or list(SONGS)
GAIN={"titre": 0.785, "village-1": 0.68, "village-2": 0.863, "village-3-matin": 0.865, "village-3-midi": 1.024, "village-3-soir": 0.801, "nuit": 0.807, "nuit-complete": 0.746, "minuit": 0.5, "brume": 0.828, "epilogue": 0.667} # pour que chaque air s'entende aussi fort qu'avec l'orchestre calculé
SEMI=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
# dossiers, tenu ?, avance de l'attaque (s), relâche (s), réverbération, volume
I={'flute':(['Woodwinds/Flute/susvib'],1,.045,.13,.30,1.0),'oboe':(['Woodwinds/Oboe/Vib'],1,.035,.12,.30,.95),'harp':(['Strings/Harp'],0,0,.5,.34,1.0),
 'pizz':(['Strings/Violin Section/Pizz','Strings/Viola Section/pizz','Strings/Cello Section/pizzT'],0,0,.3,.30,.9),
 'strings':(['Strings/Violin Section/susVib','Strings/Viola Section/susvib','Strings/Cello Section/susvib'],1,.09,.45,.40,.9),'bass':(['Strings/Solo Contrabass/Pizz'],0,0,.25,.16,1.0),
 'horn':(['Brass/F Horn/sus'],1,.05,.16,.42,1.0),'timpani':(['Percussion/Timpani'],0,0,.8,.35,1.0)}
last={}; WITH={'guitar':'harp'} # pas de guitare dans la banque : la harpe prend sa partie
def f0(x,guess): # le nom donne la note ; l'octave se mesure
    a=x[int(.12*SR):int(.12*SR)+32768]; a=a*np.hanning(len(a)); s=np.abs(np.fft.rfft(a,1<<17)); fr=SR/(1<<17); best=None
    for o in (-12,0,12,24):
        f=440*2**((guess+o-69)/12)
        if f>5000 or f<25: continue
        cs=f*2**(np.linspace(-60,60,61)/1200); h=np.arange(1,7)
        # force des harmoniques, moins celle qu'on trouverait entre elles si la vraie note était plus grave
        sc=[sum(s[int(round(c*k/fr))]/k**.5 for k in h if c*k<SR/2.1) - sum(s[int(round(c*(k-.5)/fr))] for k in h if c*k<SR/2.1)*1.5 for c in cs]
        i=int(np.argmax(sc))
        if best is None or sc[i]>best[0]: best=(sc[i],cs[i],o)
    return best[1],best[2]
def load(p):
    x,r=sf.read(p,always_2d=True); x=x.mean(1)
    if r!=SR: x=resample_poly(x,SR,r)
    pk=np.abs(x).max(); on=np.argmax(np.abs(x)>pk*.06); x=x[max(0,on-int(.004*SR)):].copy(); n=int(.004*SR); x[:n]*=np.linspace(0,1,n)
    m=re.search(r'_([A-G])(#?)(-?\d)_',os.path.basename(p))
    if not m: # une timbale : son mode principal, entre 60 et 190 Hz
        a=x[int(.08*SR):int(1*SR)]; z=np.abs(np.fft.rfft(a*np.hanning(len(a)),1<<18)); f=np.fft.rfftfreq(1<<18,1/SR); z[(f<60)|(f>190)]=0; return x,float(69+12*np.log2(f[z.argmax()]/440))
    return x,SEMI[m[1]]+(m[2]=='#')+(int(m[3])+1)*12
def bank(inst):
    out=[]
    for d in I[inst][0]:
        L=[]
        for p in sorted(glob.glob(glob.escape(V+d)+'/*.wav')):
            x,g=load(p)
            if inst=='timpani': w=x[:int(.6*SR)]; out.append((g,x/np.sqrt((w**2).mean()),d)); continue
            f,o=f0(x,g); L.append((x,g,f,o))
        if not L: continue
        octs=[l[3] for l in L]; o=max(set(octs),key=octs.count) # une seule convention par dossier
        for x,g,f,oo in L:
            want=440*2**((g+o-69)/12); f=f if oo==o else want
            if want<400: # dans le grave, la période se mesure mieux que les harmoniques
                y=x[int(.1*SR):int(.9*SR)]; ac=np.fft.irfft(np.abs(np.fft.rfft(y-y.mean(),1<<18))**2)[:4000]; T0=SR/want; lo,hi=int(T0/1.08),int(T0*1.08)+2; j=lo+int(np.argmax(ac[lo:hi])); p=ac[j-1:j+2]; f=SR/(j+.5*(p[0]-p[2])/(p[0]-2*p[1]+p[2]))
                if abs(1200*np.log2(f/want))>70: print('écart',d,g,round(1200*np.log2(f/want)),flush=True)
            elif inst=='pizz': # trop bref pour les harmoniques : le sommet du fondamental
                a=x[int(.01*SR):int(.3*SR)]; z=np.abs(np.fft.rfft(a*np.hanning(len(a)),1<<18)); h=np.fft.rfftfreq(1<<18,1/SR); z[(h<want*.93)|(h>want*1.07)]=0; f=h[z.argmax()]
            w=x[:int(.6*SR)]; out.append((69+12*np.log2(f/440),x/np.sqrt((w**2).mean()),d))
        print(inst,d,'octave',o,'accord',octs.count(o),'/',len(octs),flush=True)
    return out
with ThreadPoolExecutor(6) as ex: B=dict(zip(I,ex.map(bank,I)))
def hits(pattern): # percussions sans hauteur
    out=[]
    for p in sorted(glob.glob(V+pattern)):
        x,r=sf.read(p,always_2d=True); x=x.mean(1); x=resample_poly(x,SR,r) if r!=SR else x; on=np.argmax(np.abs(x)>np.abs(x).max()*.1); out.append(x[on:]/np.sqrt((x[on:on+4000]**2).mean()))
    assert out,pattern; return out
HIT={'shaker':(hits("VSCO 1 Percussion/varWood/Camo's Shaker/*.wav"),.25),'tambourine':(hits('Percussion/Tamb1-Hit_v1*.wav'),.45),'block':(hits('VSCO 1 Percussion/varWood/wood_click_mp.wav')+hits('VSCO 1 Percussion/varWood/wood_click_pp*.wav'),.2)}
STRIKE={'musicbox':([(1,.6,1.1),(2,.05,.5),(4,.15,.26),(6.27,.03,.1),(9.4,.045,.07)],2.6),'bell':([(.5,.25,3.4),(1,.4,2.6),(1.19,.2,1.8),(1.5,.1,1.4),(2,.18,1.3),(2.74,.1,.8),(5.4,.03,.25)],6)}
def strike(inst,n,v): # boîte à musique et cloche : calculées, avec une légère désunion pour la vie du son
    P,d=STRIKE[inst]; t=np.arange(int(d*SR))/SR; f=440*2**((n-69)/12); y=sum(a*np.exp(-t/z)*(np.sin(2*np.pi*f*r*t)+.5*np.sin(2*np.pi*f*r*1.0012*t+1)) for r,a,z in P if f*r<15000); y*=np.minimum(1,t/.0015)*np.minimum(1,(d-t)/.1); return y*v
def choir(n,d,v): # six voix qui chantent « ou », chacune avec son vibrato et son souffle ; la banque n'a pas de chœur
    m=int((d+.9)*SR); t=np.arange(m)/SR; y=np.zeros(m); f=440*2**((n-69)/12)
    form=lambda h:np.exp(-((h-380)/190)**2)+.35*np.exp(-((h-820)/220)**2)+.05*np.exp(-((h-2600)/420)**2)+.03
    for _ in range(6):
        drift=1+rng.normal(0,.0035)+.0045*np.sin(2*np.pi*rng.uniform(4.6,5.6)*t+rng.uniform(0,6))*np.minimum(1,t/.7)+.002*np.sin(2*np.pi*rng.uniform(.2,.6)*t+rng.uniform(0,6)); ph=2*np.pi*np.cumsum(f*drift)/SR
        for k in range(1,int(3600/f)+1): y+=form(f*k)/k**.35*np.sin(k*ph+rng.uniform(0,6))
    y+=sosfilt(butter(2,[500,2400],'band',fs=SR,output='sos'),rng.normal(size=m))*.10
    e=np.minimum(1,t/.4)**1.5*np.clip((d+.8-t)/.8,0,1)**1.5; return y*e*v/3
def note(inst,n,at,d,v,sus):
    lead,rel=I[inst][2],I[inst][3]; b=B[inst]; at=0
    if inst=='strings': sec='Cello' if n<55 else 'Viola' if n<63 else 'Violin Section'; b=[z for z in b if sec in z[2]]
    dist=min(abs(z[0]-n) for z in b); c=[z for z in b if abs(z[0]-n)<dist+.6]; k=last[inst]=(last.get(inst,-1)+1)%len(c); p,x,_=c[k]
    r=2**((n-p)/12); dur=(d+lead+.03 if sus else max(d*1.8,.9))+rel; m=min(int(dur*SR),int(len(x)/r)-2)
    y=map_coordinates(x,[np.arange(m)*r],order=3,mode='constant'); e=np.ones(m); q=min(int(rel*SR),m); e[-q:]=np.cos(np.linspace(0,np.pi/2,q))**2
    if inst=='strings': a=min(int(.18*SR),m); e[:a]*=np.linspace(0,1,a)
    return y*e*v**1.3,lead
if os.environ.get('JUSTESSE'):
    rng=np.random.default_rng(3); used={}
    for q in SONGS:
        for tr in SONGS[q]['tracks']:
            if WITH.get(tr['inst'],tr['inst']) in I: used.setdefault(WITH.get(tr['inst'],tr['inst']),set()).update(x[2] for x in tr['notes'])
    for inst in used:
        if inst=='timpani': print('JUSTESSE timpani, hauteurs mesurées',sorted({round(z[0],1) for z in B[inst]})); continue
        bad=[]; tot=0
        for n in sorted(used[inst]):
            sec=[z for z in B[inst] if inst!='strings' or ('Cello' if n<55 else 'Viola' if n<63 else 'Violin Section') in z[2]]; mi=min(abs(z[0]-n) for z in sec)
            for _ in range(sum(abs(z[0]-n)<mi+.6 for z in sec)):
                y,_l=note(inst,n,0,1.2,.8,I[inst][1]); y=y[int(.1*SR):int(.9*SR)]; y=y-y.mean()
                if inst=='pizz':
                    a=note(inst,n,0,1.2,.8,0)[0][int(.01*SR):int(.3*SR)]; z=np.abs(np.fft.rfft(a*np.hanning(len(a)),1<<18)); h=np.fft.rfftfreq(1<<18,1/SR); f1=440*2**((n-69)/12); z[(h<f1*.89)|(h>f1*1.12)]=0; cents=1200*np.log2(h[z.argmax()]/f1); tot+=1; bad+=[(n,round(cents))] if abs(cents)>35 else []; continue
                f=np.fft.rfft(y,1<<18); ac=np.fft.irfft(np.abs(f)**2)[:4000]; T0=SR/(440*2**((n-69)/12)); tot+=1
                # la vraie période doit être un sommet de l'autocorrélation, et pas deux fois trop longue
                lo,hi=int(T0*.94),int(T0*1.06)+2; j=lo+int(np.argmax(ac[lo:hi])); cents=-1200*np.log2(j/T0); full=ac[j]/ac[0]; half=ac[max(1,int(T0/2*.98)):int(T0/2*1.02)+2].max()/ac[0]
                if full<.5 or abs(cents)>35 or half>.97*full: bad.append((n,round(cents),round(full,2),round(half,2)))
        print('JUSTESSE',inst,tot,'essais, douteux',len(bad),bad[:14])
    sys.exit()
LEVEL={'flute':(-19,.8),'oboe':(-22,.55),'horn':(-22,.55),'harp':(-24,.6),'guitar':(-23,.6),'pizz':(-28,.5),'strings':(-28,.4),'choir':(-28,.4),'musicbox':(-21,.7),'bell':(-29,.4),'timpani':(-25,.4),'bass':(-18,.8),'shaker':(-37,.35),'block':(-41,.3),'tambourine':(-38,.3)} # dB pour le volume écrit à côté
SEND={'musicbox':.4,'bell':.5,'choir':.5,'block':.2,'shaker':.2,'tambourine':.25}
START,TAIL=.25,3.5 # la première note tombe à START ; la réverbération déborde de TAIL, et la reprise se joue par-dessus
def record(name):
    global rng,last
    song=SONGS[name]; rng=np.random.default_rng(3); last={}; step=30/song['bpm']; L=song['bars']*song['per']*step; N=int((START+L+TAIL)*SR); dry=np.zeros((N,2)); wet=np.zeros((N,2)); count=0
    for tr in song['tracks']:
        inst=tr['inst']; stem=np.zeros(N); src=WITH.get(inst,inst)
        for at,d,n,v in tr['notes']:
            T=at*step+START+rng.normal(0,.006); v=v*rng.uniform(.93,1.05); lead=0
            if inst in HIT: k,cut=HIT[inst]; y=k[rng.integers(len(k))][:int(cut*SR)]*v; y=y*np.linspace(1,0,len(y))
            elif inst in STRIKE: y=strike(inst,n,v)
            elif inst=='choir': y=choir(n,d*step,v); lead=.12
            else: y,lead=note(src,n,T,d*step,v,I[src][1])
            i=max(0,int((T-lead)*SR)); y=y[:N-i]; stem[i:i+len(y)]+=y; count+=1
        db,ref=LEVEL[inst]; w=stem[:N//2205*2205].reshape(-1,2205); r=np.sqrt((w**2).mean(1)); r=r[r>r.max()*.08]; x=stem*10**(db/20)*tr['vol']/ref/np.sqrt((r**2).mean())
        if inst in HIT: x=sosfilt(butter(2,9000,'low',fs=SR,output='sos'),x)
        if inst not in('bass','timpani'): x=sosfilt(butter(2,110,'high',fs=SR,output='sos'),x)
        a=(tr['pan']+1)*np.pi/4; st=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.41; dry+=st; wet+=st*(SEND[inst] if inst in SEND else I[src][4])
    M=int(2.4*SR); tt=np.arange(M)/SR; r2=np.random.default_rng(1); ir=r2.normal(size=(M,2))*np.exp(-tt/.42)[:,None]; ir=sosfilt(butter(1,[180,4200],'band',fs=SR,output='sos'),ir,axis=0); ir[:int(.018*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
    mix=dry+np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)*1.5; mix*=10**(-1.5/20)/np.abs(mix).max(); q=int(1.5*SR); mix[-q:]*=np.linspace(1,0,q)[:,None]
    assert np.isfinite(mix).all() and count==sum(len(t['notes']) for t in song['tracks']); b=io.BytesIO(); sf.write(b,mix,SR,format='MP3')
    mark=hashlib.sha1(open(f'{HERE}/midi/{name}.mid','rb').read()).hexdigest()[:12]; os.makedirs(HERE+'/musiques',exist_ok=True) # test.js compare cette marque à la partition
    open(f'{HERE}/musiques/{name}.js','w',encoding='utf-8',newline='\n').write(f"// {song['name']}. Fabriqué par outils/orchestre.py, partition {mark}\nDisques.add('{name}', {GAIN[name]}, '{base64.b64encode(b.getvalue()).decode()}');\n"); print(name,count,'notes',round(N/SR,1),'s',round(len(b.getvalue())/1e6,2),'Mo',flush=True)
for q in NAMES: record(q)
