"""Unelte comune: zgomot, modele importate, împrăștiere, materiale, randare."""
import bpy,os,sys,math,numpy as np
R=os.getcwd().replace('\\','/')
# ---------- zgomot
_rng=np.random.default_rng(7); _P=np.concatenate([_rng.permutation(256)]*3); _G=_rng.uniform(0,2*np.pi,256); _GX,_GY=np.cos(_G),np.sin(_G)
def perlin(x,y,s=0):
    x=np.asarray(x,float)+s*17.31; y=np.asarray(y,float)+s*9.77
    i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j;i&=255;j&=255
    f=lambda t:t*t*t*(t*(t*6-15)+10)
    def g(a,b,du,dv): h=_P[_P[(i+a)&255]+((j+b)&255)]&255; return _GX[h]*du+_GY[h]*dv
    a=g(0,0,u,v);b=g(1,0,u-1,v);c=g(0,1,u,v-1);d=g(1,1,u-1,v-1);U=f(u);V=f(v)
    return ((a*(1-U)+b*U)*(1-V)+(c*(1-U)+d*U)*V)*1.5
def fbm(x,y,o=5,s=0,g=.5):
    r=0;a=1;t=0
    for k in range(o): r=r+a*perlin(x*2**k,y*2**k,s+k*3);t+=a;a*=g
    return r/t
def creste(x,y,o=5,s=0,g=.5):
    r=0;a=1;t=0
    for k in range(o): r=r+a*(1-2*np.abs(perlin(x*2**k,y*2**k,s+k*3)));t+=a;a*=g
    return r/t
def lin(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
# ---------- scena
def goala():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    c=s.cycles; c.device='GPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_use_gpu=True
    c.max_bounces=10;c.transparent_max_bounces=24;c.transmission_bounces=8;c.glossy_bounces=4;c.diffuse_bounces=3
    c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6;c.use_adaptive_sampling=True;c.adaptive_threshold=.02
    s.render.use_persistent_data=True; s.render.film_transparent=False
    return s
_surse=bpy.data.collections.new('surse') if False else None
def aduce(a,filtru,nume=None):
    """Colecție nouă cu obiectele modelului care trec de filtru, aduse la origine."""
    with bpy.data.libraries.load(f'{R}/ph/{a}/{a}.blend') as (din,catre): catre.objects=[o for o in din.objects if filtru(o)]
    col=bpy.data.collections.new(nume or a)
    for o in catre.objects:
        if o is None or o.type!='MESH': continue
        o.location=(0,0,0); o.modifiers.clear() if a not in('dandelion_01',) else None
        if o.data.uv_layers: pass
        col.objects.link(o)
    return col
def ton(col,sat=1.,val=1.,nuanta=.5,spre=None,cat=0.,muschi=0.):
    '''Corectează culoarea materialelor importate (între imagine și BSDF).'''
    for m in {m for o in col.objects for m in o.data.materials if m}:
        nt=m.node_tree
        for b in [n for n in nt.nodes if n.type=='BSDF_PRINCIPLED']:
            i=b.inputs['Base Color']
            if not i.is_linked: continue
            f=i.links[0].from_socket; h=nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value=nuanta;h.inputs['Saturation'].default_value=sat;h.inputs['Value'].default_value=val; nt.links.new(f,h.inputs['Color']); r=h.outputs[0]
            if spre: x=nt.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[0].default_value=cat;x.inputs[7].default_value=(*spre,1);nt.links.new(r,x.inputs[6]);r=x.outputs[2]
            if muschi:
                g=nt.nodes.new('ShaderNodeNewGeometry');sp=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(g.outputs['Normal'],sp.inputs[0]);nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2.3;nz.inputs['Detail'].default_value=7;nt.links.new(g.outputs['Position'],nz.inputs['Vector'])
                ad=nt.nodes.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';nt.links.new(nz.outputs[0],ad.inputs[0]);ad.inputs[1].default_value=1.7;nt.links.new(sp.outputs[2],ad.inputs[2])
                mr=nt.nodes.new('ShaderNodeMapRange');mr.interpolation_type='SMOOTHSTEP';nt.links.new(ad.outputs[0],mr.inputs[0]);mr.inputs[1].default_value=2.05-muschi;mr.inputs[2].default_value=2.35-muschi
                nf=nt.nodes.new('ShaderNodeTexNoise');nf.inputs['Scale'].default_value=60;nt.links.new(g.outputs['Position'],nf.inputs['Vector']);cm=nt.nodes.new('ShaderNodeMix');cm.data_type='RGBA';nt.links.new(nf.outputs[0],cm.inputs[0]);cm.inputs[6].default_value=(.028,.048,.010,1);cm.inputs[7].default_value=(.085,.115,.028,1)
                x=nt.nodes.new('ShaderNodeMix');x.data_type='RGBA';nt.links.new(mr.outputs[0],x.inputs[0]);nt.links.new(r,x.inputs[6]);nt.links.new(cm.outputs[2],x.inputs[7]);r=x.outputs[2]
            nt.links.new(r,i)
    return col
def retea(nume,V,F,attr={},uv=None,mat=None,neted=True):
    me=bpy.data.meshes.new(nume); V=np.asarray(V,np.float32);F=np.asarray(F,np.int32)
    me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel())
    if len(F):
        k=F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32))
    for n,v in attr.items():
        v=np.asarray(v)
        if v.ndim==1:
            t='INT' if v.dtype.kind=='i' else 'FLOAT'; a=me.attributes.new(n,t,'POINT'); a.data.foreach_set('value',v.astype(np.int32 if t=='INT' else np.float32))
        else: a=me.attributes.new(n,'FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',v.astype(np.float32).ravel())
    me.update(calc_edges=True); 
    if neted and len(F): me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    o=bpy.data.objects.new(nume,me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def grila(nu,nv,masca=None):
    i=np.arange(nu*nv).reshape(nu,nv); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    if masca is not None: m=masca.reshape(nu,nv); q=(m[:-1,:-1]|m[:-1,1:]|m[1:,1:]|m[1:,:-1]).ravel(); F=F[q]
    return F
def imprastie(nume,col,P,rot,scara,idx=None):
    """Instanțe ale obiectelor din colecție în punctele P (rot: euler XYZ)."""
    n=len(P); rng=np.random.default_rng(len(nume)*31+n); k=len(col.objects)
    idx=rng.integers(0,k,n) if idx is None else idx
    o=retea(nume,P,np.zeros((0,4)),{'rot':rot,'sc':np.asarray(scara,np.float32),'ix':np.asarray(idx,np.int32)})
    g=bpy.data.node_groups.new(nume,'GeometryNodeTree'); g.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N=g.nodes;L=g.links; i=N.new('NodeGroupInput');u=N.new('NodeGroupOutput');mp=N.new('GeometryNodeMeshToPoints');ip=N.new('GeometryNodeInstanceOnPoints');ci=N.new('GeometryNodeCollectionInfo')
    ci.inputs['Collection'].default_value=col; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=False
    def at(nm,t): a=N.new('GeometryNodeInputNamedAttribute'); a.data_type=t; a.inputs['Name'].default_value=nm; return a.outputs[0]
    L.new(i.outputs[0],mp.inputs['Mesh']);L.new(mp.outputs[0],ip.inputs['Points']);L.new(ci.outputs[0],ip.inputs['Instance']); ip.inputs['Pick Instance'].default_value=True
    L.new(at('ix','INT'),ip.inputs['Instance Index']);L.new(at('rot','FLOAT_VECTOR'),ip.inputs['Rotation']);L.new(at('sc','FLOAT'),ip.inputs['Scale']);L.new(ip.outputs[0],u.inputs[0])
    m=o.modifiers.new('i','NODES');m.node_group=g; return o
def rotz(n,rng,inclin=.0):
    return np.stack([rng.normal(0,inclin,n) if inclin else np.zeros(n),rng.normal(0,inclin,n) if inclin else np.zeros(n),rng.uniform(0,2*np.pi,n)],1)
# ---------- materiale
class Mat:
    def __init__(s,nume):
        s.m=bpy.data.materials.new(nume); s.m.use_nodes=True; s.N=s.m.node_tree.nodes; s.L=s.m.node_tree.links; s.N.clear(); s.out=s.N.new('ShaderNodeOutputMaterial')
    def nod(s,t,intr={},**kw):
        n=s.N.new(t)
        for k,v in kw.items(): setattr(n,k,v)
        for k,v in intr.items():
            i=n.inputs[k]
            if isinstance(v,bpy.types.NodeSocket): s.L.new(v,i)
            else: i.default_value=v
        return n
    def attr(s,n): return s.nod('ShaderNodeAttribute',attribute_name=n)
    def mate(s,op,a,b=0,c=0): return s.nod('ShaderNodeMath',{0:a,1:b,2:c},operation=op).outputs[0]
    def mix(s,f,a,b,mod='MIX'):
        n=s.N.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=mod; n.clamp_factor=True
        for k,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket): s.L.new(v,n.inputs[k])
            else: n.inputs[k].default_value=v if k==0 or len(v)==4 else (*v,1)
        return n.outputs[2]
    def img(s,f,coord,scara,cul=True,cutie=True):
        im=bpy.data.images.load(f'{R}/ph/tex/{f}.jpg',check_existing=True); im.colorspace_settings.name='sRGB' if cul else 'Non-Color'
        mp=s.nod('ShaderNodeMapping',{'Vector':coord,'Scale':(scara,)*3}); n=s.nod('ShaderNodeTexImage',{'Vector':mp.outputs[0]}); n.image=im
        if cutie: n.projection='BOX'; n.projection_blend=.3
        return n.outputs[0]
    def rampa(s,f,a,b): return s.nod('ShaderNodeMapRange',{'Value':f,'From Min':a,'From Max':b},interpolation_type='SMOOTHSTEP').outputs[0]
def cer(hdr,rot,tarie=1.0):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; N=w.node_tree.nodes;L=w.node_tree.links
    t=N.new('ShaderNodeTexEnvironment'); t.image=bpy.data.images.load(f'{R}/ph/hdri/{hdr}.hdr'); m=N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,0,rot); c=N.new('ShaderNodeTexCoord')
    L.new(c.outputs['Generated'],m.inputs[0]);L.new(m.outputs[0],t.inputs[0]); b=N.get('Background'); L.new(t.outputs[0],b.inputs[0]); b.inputs[1].default_value=tarie
    return w
def camera(loc,tinta,mm,raport=None,shift=(0,0)):
    from mathutils import Vector
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tinta)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=mm; c.sensor_fit='HORIZONTAL'; c.clip_end=30000;c.clip_start=.05; c.shift_x,c.shift_y=shift; bpy.context.scene.camera=o; return o
def iesire(cale,w,h,mostre,ceata=9000):
    s=bpy.context.scene; s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100; s.cycles.samples=mostre
    s.world.mist_settings.start=0;s.world.mist_settings.depth=ceata;s.world.mist_settings.falloff='LINEAR'
    v=s.view_layers[0]; v.use_pass_mist=True; v.use_pass_z=True
    im=s.render.image_settings
    if hasattr(im,'media_type'): im.media_type='MULTI_LAYER_IMAGE'
    im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='DWAA' if False else 'ZIP'; s.render.filepath=cale
