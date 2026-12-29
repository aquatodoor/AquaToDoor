import sys,os;sys.path.insert(0,'scripturi');from baza import *
import time;T0=time.time();A=dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:]);RES=int(A.get('res',128));N=int(A.get('n',60));OUT=f"{R}/{A.get('out','sim')}";os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.fps=24;s.frame_start=1;s.frame_end=N
d=np.load(f'{R}/sim_col.npz');x0,x1,y0,y1,z0,z1=-.50,1.18,1.34,3.32,-.12,.92
def col(o):
    m=o.modifiers.new('f','FLUID');m.fluid_type='EFFECTOR';e=m.effector_settings;e.effector_type='COLLISION';e.surface_distance=.6;e.use_plane_init=False;return o
# solul, închis dedesubt ca volum
X,Y,Z=d['X'],d['Y'],d['Z'];k=(X[0]>x0-.2)&(X[0]<x1+.2);q=(Y[:,0]>y0-.2)&(Y[:,0]<y1+.2);X,Y,Z=X[q][:,k],Y[q][:,k],Z[q][:,k];a,b=X.shape;n=a*b
F=grila(a,b);V=np.concatenate([np.stack([X,Y,Z],-1).reshape(-1,3),np.stack([X,Y,0*Z-.8],-1).reshape(-1,3)]);i=np.arange(n).reshape(a,b);br=np.concatenate([i[0],i[1:,-1],i[-1,-2::-1],i[-2:0:-1,0]]);bn=np.roll(br,-1)
col(retea('sol',V,np.concatenate([F[:,::-1],F+n,np.stack([br,bn,bn+n,br+n],1)])))
col(retea('pietre',d['v'],d['f']))
def cub(nume,c,dim): bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.name=nume;o.scale=dim;bpy.ops.object.transform_apply(location=False,rotation=False);return o
f=cub('sursa',(.42,3.19,.70),(.36,.12,.15));m=f.modifiers.new('f','FLUID');m.fluid_type='FLOW';w=m.flow_settings;w.flow_type='LIQUID';w.flow_behavior='INFLOW';w.use_initial_velocity=True;w.velocity_coord=(-.15,-.9,-.1)
g=cub('scurgere',((x0+x1)/2,(y0+y1)/2,-.09),(x1-x0-.05,y1-y0-.05,.12));m=g.modifiers.new('f','FLUID');m.fluid_type='FLOW';m.flow_settings.flow_type='LIQUID';m.flow_settings.flow_behavior='OUTFLOW'
D=cub('domeniu',((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0));m=D.modifiers.new('f','FLUID');m.fluid_type='DOMAIN';c=m.domain_settings;c.domain_type='LIQUID';c.resolution_max=RES;c.time_scale=.62;c.use_adaptive_timesteps=True;c.timesteps_max=5;c.cfl_condition=4
c.use_mesh=True;c.mesh_scale=2;c.mesh_particle_radius=1.55;c.mesh_smoothen_pos=1;c.mesh_smoothen_neg=1;c.use_speed_vectors=True;c.use_fractions=True;c.particle_radius=1.2;c.use_diffusion=True;c.surface_tension=.05
for b_ in('front','back','left','right','bottom','top'):setattr(c,'use_collision_border_'+b_,False)
c.cache_type='ALL';c.cache_directory=OUT+'/cache';c.cache_frame_start=1;c.cache_frame_end=N
bpy.context.view_layer.objects.active=D;D.select_set(True);print(bpy.ops.fluid.bake_all(),'bake',round(time.time()-T0),'s',flush=True)
for t in range(1,N+1):
    s.frame_set(t);o=D.evaluated_get(bpy.context.evaluated_depsgraph_get());me=o.data;nv=len(me.vertices)
    if nv<10: continue
    v=np.empty(nv*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)@np.array(o.matrix_world,np.float32)[:3,:3].T+np.array(o.matrix_world,np.float32)[:3,3]
    me.calc_loop_triangles();tr=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',tr)
    vel=np.zeros((nv,3),np.float32);at=me.attributes.get('velocity')
    if at: at.data.foreach_get('vector',vel.ravel() if False else (tmp:=np.empty(nv*3,np.float32)));vel=tmp.reshape(-1,3)
    np.savez(f'{OUT}/m{t:04d}.npz',v=v,f=tr.reshape(-1,3),vel=vel)
    if t%20==0:print(t,nv,v.min(0),v.max(0),abs(vel).max(),flush=True)
print('GATA',round(time.time()-T0),'s')
