"""Crumbform · original 3D collection. Run blender -b -t 8 -P art/render.py from the project root."""
import bpy as b, math, random, sys, os
from math import sin, cos, pi, tau, sqrt, exp
from mathutils import Vector
from pathlib import Path
ASSETS=Path(__file__).resolve().parents[1]/"assets"
# Slug, two buttercreams, piping, fruit, tiers, style and metallic finish
recipes = [
 ('ribbon-club','f1acc0','fac4cc','fff2dc','a50e29',2,'swag','f6ddbb'),
 ('limoncello','f9e7ab','ffe9c9','fff5de','c64629',1,'petals','d29943'),
 ('after-dinner','6c392d','9d6347','d69683','830f24',1,'glaze','dda666'),
 ('blue-hour','94b9d8','accde7','faf5e5','232445',1,'swag','f8ead5'),
 ('fig-leaf','b9c88d','dae0ad','fff3d7','7f1830',2,'orchard','efc375'),
 ('velour','991531','ae2745','ed819a','80091a',1,'orchard','dca166'),
 ('sunday-best','ffecda','fbf0d5','fff9e5','b0112c',1,'glaze','fada8d'),
 ('clementine','ec8553','ffa578','ffecd4','d64419',1,'petals','d59b43'),
 ('violet-milk','b5a3dd','c4b1e6','f7eee7','462950',2,'swag','edd49a'),
 ('black-tie','371e25','55242b','ffe1bb','850c25',2,'glaze','f0b455'),
 ('confetti','f5d6aa','ffe4ca','fff4d9','df3259',1,'sprinkles','f590a5'),
 ('sorbet','feb5aa','ffc3b5','ffeee0','ba1828',1,'swag','ebd7bd'),
 ('matcha-melt','92af79','b1c48d','e5f1cc','560e25',1,'drizzle','d9b67b'),
 ('moonflower','ebe5ec','efe9ec','c4a0de','3f2550',1,'petals','edbe65'),
 ('ginger-snap','bf7a52','d29173','fde4b8','a73121',1,'drizzle','d69e52'),
 ('sea-glass','78b4b0','91cbc0','fff3cd','d3482b',2,'sprinkles','e6b462'),
 ('tulle','ffded2','f5b4bc','fdf6e5','b1243c',2,'petals','d79f43'),
]
def rgb(h):
 return tuple(((int(h[i:i+2],16)/255+0.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def mat(h,rough=.47,metal=0,noise=0):
 m=b.data.materials.new(h)
 m.use_nodes=True
 n=m.node_tree.nodes; link=m.node_tree.links.new
 bs=n.get("Principled BSDF"); bs.inputs['Base Color'].default_value=rgb(h)
 bs.inputs['Roughness'].default_value=rough
 bs.inputs['Metallic'].default_value=metal
 if noise:
  tex=n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value=110 if noise>0 else 34
  tex.inputs['Detail'].default_value=3
  bump=n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=abs(noise); bump.inputs['Distance'].default_value=.018 if noise>0 else .06
  link(tex.outputs['Fac'],bump.inputs['Height']);link(bump.outputs['Normal'],bs.inputs['Normal'])
 return m
def mesh(name,V,F,m):
 me=b.data.meshes.new(name)
 me.from_pydata(V,[],F);me.update()
 for f in me.polygons:f.use_smooth=True
 me.materials.append(m); ob=b.data.objects.new(name,me)
 b.context.collection.objects.link(ob)
 return ob
def grid(name,rows,m):
 k=len(rows[0]); faces=[]
 for j in range(len(rows)-1):
  a=j*k
  for i in range(k):
   q=a+(i+1)%k
   faces.append((a+i,q,q+k,a+i+k))
 return mesh(name,[p for row in rows for p in row],faces,m)
def polar(angle,r,z):
 return (r*sin(angle),-r*cos(angle),z)
def lathe(name,section,m,N=144,ruffle=0):
 rows=[]
 for j,(rad,z) in enumerate(section):
  row=[]
  for i in range(N):
   a=tau*i/N
   r=rad*(1+ruffle*(sin(19*a+2*z)*.0016+sin(31*a+z)*.0009+sin(11*a+z)*.0021))
   row.append(polar(a,r,z))
  rows.append(row)
 return grid(name,rows,m)
def bead(pt,r,m,scale=(1,1,1),tilt=0):
 if m not in balls:
  b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=1)
  o=b.context.object; o.data.materials.append(m);balls[m]=o.data
  for p in o.data.polygons:p.use_smooth=True
 else:
  o=b.data.objects.new('bead',balls[m]);b.context.collection.objects.link(o)
 o.location=pt;o.scale=tuple(v*r for v in scale);o.rotation_euler[2]=tilt
 return o
def cord(pts,width,m):
 c=b.data.curves.new("filament","CURVE"); c.dimensions='3D';c.bevel_depth=width;c.bevel_resolution=2;c.resolution_u=2
 spl=c.splines.new('POLY');spl.points.add(len(pts)-1)
 for p,v in zip(spl.points,pts):p.co=(*v,1.)
 c.materials.append(m);o=b.data.objects.new("filament",c);b.context.collection.objects.link(o)
def drum(R,z,h,m):
 profile=[(.0001,z),(R-.05,z),(R-.025,z+.003),(R-.005,z+.02)]
 for j in range(1,26):
  profile.append((R+.002*sin(j*1.7),z+.019+(h-.07)*j/25))
 profile.extend([(R-.006,z+h-.022),(R-.018,z+h-.007),(R-.04,z+h),(R*.85,z+h+.003),(.0001,z+h+.003)])
 lathe("satin icing",profile,m,144,1)
def star(a,R,z,s,m,h=1,lean=.0):
 x,y,_=polar(a,R,z); rows=[]
 for i in range(19):
  t=i/18
  r=s*(.012+.995*(1-t**1.4)**.9)*(.48+.66*sin(min(t*5,1)*1.6))
  row=[]
  for j in range(48):
   th=j*tau/48
   ra=r*(1+.205*cos(th*8))
   th+=t*1.42+a
   row.append((x+ra*cos(th)+s*(lean*t+.29*t**4)*cos(a),y+ra*sin(th)+s*(lean*t+.29*t**4)*sin(a),z+s*h*(1.66*t-.06)))
  rows.append(row)
 grid("fluted meringue",rows,m)
def cherry(a,R,z,s):
 x,y,_=polar(a,R,z)
 v=bead((x,y,z+s*.85),s,berry,(1,1,1.04))
 d=random.uniform(-1.4,1.4)
 cord([(x+s*(.38*t+d*t*t),y+s*(t-.7*t*t),z+s*(1.73+1.86*t-.42*t*t)) for t in [i/14 for i in range(15)]],s*.047,stem)
def flower(a,R,z,s,m,side=False):
 x,y,_=polar(a,R,z)
 for i in range(8):
  th=tau*i/8
  if side:
   pos=polar(a+s*.53*cos(th)/R,R,z+s*.53*sin(th))
   ob=bead(pos,s,m,(.52,.16,.20),a);ob.rotation_euler[1]=-th
  else:
   ob=bead((x+s*.56*cos(th),y+s*.56*sin(th),z+.018),s,m,(.54,.24,.19),th)
   ob.rotation_euler[1]=-.31
 bead(polar(a,R+(s*.1 if side else 0),z+(0 if side else s*.22)),s*.245,metal)
def glaze(R,z,m):
 # Variable-width slow pours around the rim, with a curled lip.
 drops=[(i/17+random.uniform(-.011,.011),random.uniform(.15,.51),random.uniform(.008,.016)) for i in range(17)]
 rows=[]
 for k in range(14):
  row=[]
  for j in range(560):
   f=j/560
   d=.072+.017*sin(7*tau*f)+.013*sin(12*tau*f)
   for c,H,w in drops:
    t=abs((f-c+.5)%1-.5)/w
    d+=H/(1+t**3.8)+.032*exp(-t*t*.22)
   r,h=[(R-.02,-d+.017),(R+.008,-d+.003),(R+.022,-d),(R+.036,-d+.009),(R+.038,-d+.027),(R+.029,-d*.72),(R+.025,-d*.48),(R+.03,-.023),(R+.026,.006),(R+.015,.023),(R,.035),(R-.04,.04),(.69*R,.041),(.0001,.041)][k]
   row.append(polar(f*tau,r,z+h))
  rows.append(row)
 grid("ganache",rows,m)
def tier(R,z,h,m,top):
 drum(R,z,h,m)
 if stage==2:return
 if style in ['glaze','drizzle']:
  glaze(R,z+h,sauce)
 cap=z+h+(.036 if style in ['glaze','drizzle'] else 0)
 n=12 if R<1 else 16
 if style in ['swag','orchard','petals','sprinkles']:
  for i in range(n*4):
   a=i*tau/(n*4)
   star(a,R-.002,z+.008,.051*R+.021,van, .76,.55)
 if style=='swag':
  for i in range(n//2):
   mid=(i+.5)*tau/(n//2)
   def loop(t,off):
    return polar(mid+t*tau/n,R+.003,z+h-.215-off-.23*(1-t*t))
   for off in (0,.054):
    cord([loop(j/18,off) for j in range(-18,19)],.019,van)
   for j in range(1,14):
    bead(loop(j/7-1,.13),.023 if j!=7 else .044,metal)
   flower(mid+tau/n,R+.025,z+h-.24,.11,van,True)
 elif style=='petals':
  for i in range(n+1):
   flower((i+.3)*tau/(n+1),R+.012,z+h*(.39+.25*(i%2)),.105+.044*(i%3==0),van,True)
 elif style=='orchard':
  for i in range(n*2):
   for j in range(2):
    bead(polar((i+.5*j)*tau/(n*2),R+.002,z+h*(.34+.31*j)),.031 if i%2 else .021,metal)
 elif style=='sprinkles':
  for _ in range(285):
   a=random.random()*tau
   ob=bead(polar(a,R+.008,z+random.uniform(.09,h-.04)),.018,random.choice(sprinkles),(1,1,2.75),a)
   ob.rotation_euler[1]=random.uniform(0,pi)
 ring=R-(.16 if top else .12)
 for i in range(n):
  a=i*tau/n+.12
  if style=='petals':
   if i%2==0:flower(a,ring,cap+.02,.152,van)
   else:star(a,ring,cap,.11,van)
  elif i%2==0 and (top or style=='orchard'):
   cherry(a,ring,cap,.133 if top else .106)
  else:
   s=.157 if top else .13
   star(a,ring,cap,s,van,1.05,.17)
  if style in ('swag','sprinkles','orchard','petals'):
   star(a+pi/n,R-.045,cap,.069,van,.72,.20)
   bead(polar(a+pi/n,R-.055,cap+.091),.027,metal)
 if top:
  for i in range(23):
   a=random.random()*tau
   bead(polar(a,random.uniform(.43,.65)*R,cap+.018),random.uniform(.012,.028),metal)
def aim(o,z):
 o.rotation_euler=(Vector((0,0,z))-o.location).to_track_quat('-Z','Y').to_euler()
def light(pt,energy,size,color):
 b.ops.object.light_add(type='AREA',location=pt)
 o=b.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color
 aim(o,1.1)
def render(i,phase=-1):
 global stage,balls,berry,stem,van,metal,sauce,style,sprinkles
 b.ops.wm.read_factory_settings(use_empty=True)
 stage=phase
 slug,base,upper,pipe,fruit,num,style,gold=recipes[i]
 balls={};random.seed(1729+i)
 sc=b.context.scene
 sc.render.engine='CYCLES'
 sc.cycles.samples=80 if i in (0,4,8) else 24 if stage>=0 else 18
 sc.cycles.use_denoising=False;sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=2
 sc.render.film_transparent=True
 sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.quality=92
 out=slug if stage<0 else 'build-'+str(stage)
 sc.render.filepath=str(ASSETS/(out+'.webp'))
 size=1360 if i in (0,4,8) else 940 if stage>=0 else 780
 sc.render.resolution_x=size;sc.render.resolution_y=size;sc.render.resolution_percentage=100
 sc.world=b.data.worlds.new('sky');sc.world.color=(.5,.49,.45)
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 sc.view_settings.exposure=-.15
 vanilla=mat(base,.48,0,.21); cream=mat(upper,.51,0,.2)
 van=mat(pipe,.39,0,.08);berry=mat(fruit,.23);stem=mat('583321',.4);metal=mat(gold,.29,.37)
 sauce=mat('401711' if style=='glaze' else 'aa5e27' if i==14 else 'efedc0',.24)
 sprinkles=[mat(h) for h in ['eb642c','bd2946','fbe3b5','f3aea1','5c3f98','547e78','ffd336']]
 plate=mat('fdf4e6',.26,.05)
 lathe('porcelain',[(.001,.006),(.71,.006),(.81,.012),(.835,.025),(.832,.05),(.813,.074),(.75,.084),(.55,.11),(.38,.15),(.287,.22),(.262,.30),(.286,.37),(.334,.401),(.36,.42),(.362,.45),(.329,.473),(.42,.50),(1.4,.555),(1.58,.594),(1.598,.621),(1.592,.651),(1.54,.659),(.0001,.661)],plate,200)
 lathe('edging',[(1.593,.615),(1.601,.62),(1.597,.633)],metal)
 z=.659; h=1.04 if num==2 else 1.315
 if stage==1:
  sponge=mat('daa05d',.8,0,-.92)
  for j in range(3):
   drum(1.24,z+h*j/3,h*.263,sponge)
   drum(1.251,z+h*(j/3+.263),h*.07,van)
 elif stage!=0:
  tier(1.27,z,h,vanilla,num==1)
  if num==2:tier(.864,z+h,.90,cream,True)
 b.ops.object.camera_add(location=(1.6,-8.4,4.50 if num==2 else 4.65))
 camera=b.context.object;sc.camera=camera;camera.data.type='ORTHO'
 camera.data.ortho_scale=3.92 if num==2 else 3.78;aim(camera,1.40 if num==2 else 1.10)
 light((-3.4,-4.8,6.2),535,4.1,(1,.94,.88))
 light((3,1.7,5.4),430,3.6,(1,.87,.75))
 light((2.6,-3.1,3.2),112,3.1,(.87,.91,1))
 b.ops.render.render(write_still=True)
if __name__=='__main__':
 args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 for arg in args or [str(i) for i in range(len(recipes))]+['s0','s1','s2','s3']:
  if arg.startswith('s'):render(6,int(arg[1]))
  else:render(int(arg))
