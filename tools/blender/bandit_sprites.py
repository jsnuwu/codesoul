import bpy, bmesh, math, random, sys, json, os
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=args[0] if args else '/tmp/bandit'
MODE=args[1] if len(args)>1 else 'sheet'
RES=int(args[2]) if len(args)>2 else 192
os.makedirs(OUT,exist_ok=True)

FRAMES=[('idle',0),('run',0),('run',1/6),('run',2/6),('run',3/6),('run',4/6),('run',5/6),('strike',0),('windup',0)]
DIRS=8

def material(name,color,rough=.7,metal=0,alpha=1,sheen=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    if alpha<1: b.inputs['Alpha'].default_value=alpha
    if sheen:
        b.inputs['Sheen Weight'].default_value=sheen
        b.inputs['Sheen Tint'].default_value=(.55,.65,.8,1)
    if coat: b.inputs['Coat Weight'].default_value=coat
    return m

def scale_bump(m,scale=90,strength=.8):
    nt=m.node_tree;b=nt.nodes['Principled BSDF']
    v=nt.nodes.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=scale;v.feature='DISTANCE_TO_EDGE'
    bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength
    nt.links.new(v.outputs['Distance'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],b.inputs['Normal'])

def noise_bump(m,scale=40,strength=.35):
    nt=m.node_tree;b=nt.nodes['Principled BSDF']
    n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=8
    bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength
    nt.links.new(n.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],b.inputs['Normal'])

def build(pose,step):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    rnd=random.Random(7)
    leather=material('leather',(.024,.023,.03),.42,sheen=.25,coat=.2);scale_bump(leather,70,.55)
    scales=material('scales',(.034,.034,.042),.3,.4);scale_bump(scales,110,.9)
    cloth=material('cloth',(.032,.038,.05),.96,alpha=.86,sheen=.6);noise_bump(cloth,25,.5)
    hoodm=material('hood',(.028,.032,.04),.97,sheen=.55);noise_bump(hoodm,25,.45)
    void=material('void',(0,0,0),1)
    blade=material('blade',(.012,.012,.016),.14,.95)
    edge=material('edge',(.55,.58,.62),.18,1)
    pouchm=material('pouch',(.16,.09,.04),.8);noise_bump(pouchm,30,.4)
    gold=material('gold',(1,.72,.25),.28,1)
    root=bpy.data.objects.new('root',None);sc.collection.objects.link(root)
    def own(o):
        o.parent=root
        return o

    run=pose=='run';cyc=math.sin(step*math.pi*2);cyc2=math.cos(step*math.pi*2)
    lean={'idle':.1,'run':.42,'strike':.28,'windup':.14}[pose]
    sash=material('sash',(.32,.38,.46),.85,sheen=.7);noise_bump(sash,35,.4)
    bob=abs(cyc)*.03 if run else 0
    pel=Vector((0,0,.58+bob))
    chest=pel+Vector((math.sin(lean)*.36,0,math.cos(lean)*.36))
    P={'pelvis':pel,'belly':pel.lerp(chest,.5)+Vector((.02,0,0)),'chest':chest,'neck':chest+Vector((.07,0,.1))}
    for side,s in (('L',1),('R',-1)):
        sw=s*cyc*.26 if run else (s*.04 if pose=='strike' else 0)
        lift=max(0,s*cyc2)*.12 if run else 0
        P['hip'+side]=pel+Vector((0,s*.1,-.02))
        P['knee'+side]=Vector((.12+sw,s*.13,.33+lift))
        P['ankle'+side]=Vector((-.03+sw*1.5,s*.13,.07+lift*.8))
        P['toe'+side]=Vector((.15+sw*1.5,s*.14,.03+lift*.8))
        P['shoulder'+side]=chest+Vector((-.03,s*.19,-.02))
    c=chest
    if pose=='strike':
        P['elbowR']=c+Vector((.24,-.23,-.06));P['handR']=c+Vector((.5,-.14,-.08))
    elif pose=='windup':
        P['elbowR']=c+Vector((-.06,-.31,.12));P['handR']=c+Vector((-.1,-.27,.36))
    else:
        sway=cyc*.1 if run else 0
        P['elbowR']=c+Vector((.12+sway,-.3,-.2));P['handR']=c+Vector((.28+sway,-.27,-.33))
    swl=-cyc*.1 if run else 0
    P['elbowL']=c+Vector((.1+swl,.3,-.22));P['handL']=c+Vector((.27+swl,.33,-.3))
    edges=[('pelvis','belly'),('belly','chest'),('chest','neck'),('pelvis','hipL'),('pelvis','hipR'),('hipL','kneeL'),('kneeL','ankleL'),('ankleL','toeL'),
      ('hipR','kneeR'),('kneeR','ankleR'),('ankleR','toeR'),('chest','shoulderL'),('chest','shoulderR'),('shoulderL','elbowL'),('elbowL','handL'),
      ('shoulderR','elbowR'),('elbowR','handR')]
    rad={'pelvis':(.11,.13),'belly':(.1,.12),'chest':(.13,.16),'neck':(.05,.05),'hipL':(.075,.075),'hipR':(.075,.075),'kneeL':(.052,.052),'kneeR':(.052,.052),
      'ankleL':(.038,.038),'ankleR':(.038,.038),'toeL':(.022,.03),'toeR':(.022,.03),'shoulderL':(.065,.065),'shoulderR':(.065,.065),
      'elbowL':(.04,.04),'elbowR':(.04,.04),'handL':(.038,.04),'handR':(.038,.04)}
    names=list(P)
    me=bpy.data.meshes.new('body');me.from_pydata([tuple(P[n]) for n in names],[(names.index(a),names.index(b)) for a,b in edges],[])
    ob=own(bpy.data.objects.new('body',me));sc.collection.objects.link(ob)
    ob.modifiers.new('skin','SKIN')
    for i,n in enumerate(names): me.skin_vertices[0].data[i].radius=rad[n]
    me.skin_vertices[0].data[0].use_root=True
    ob.modifiers.new('sub','SUBSURF').levels=2
    ob.data.materials.append(leather)
    for o in bpy.context.selected_objects: o.select_set(False)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.shade_smooth()

    def tube(a,b,r,m,verts=10):
        a=Vector(a);b=Vector(b)
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=(b-a).length,location=a.lerp(b,.5))
        o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();o.data.materials.append(m);own(o)
        bpy.ops.object.shade_smooth();return o
    for side in ('L','R'):
        k,a=P['knee'+side],P['ankle'+side]
        for i in range(4):
            p=k.lerp(a,.15+i*.2)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=5,radius=.05,location=p+Vector((.025,0,0)))
            o=bpy.context.object;o.scale=(.6,1.05,.55);o.data.materials.append(scales);own(o);bpy.ops.object.shade_smooth()
        e,h=P['elbow'+side],P['hand'+side]
        for i in range(3):
            p=e.lerp(h,.2+i*.25)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=5,radius=.046,location=p)
            o=bpy.context.object;o.scale=(1,1,.6);o.rotation_euler=(h-e).to_track_quat('Z','Y').to_euler();o.data.materials.append(scales);own(o)
        if side=='L':
            for f in range(4):
                base=h+Vector((.02,(f-1.5)*.018,-.01))
                tube(base,base+Vector((.07,(f-1.5)*.012,-.05)),.008,scales,6)

    for side in ('L','R'):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.06,location=P['knee'+side]+Vector((.04,0,.0)))
        o=bpy.context.object;o.scale=(.7,1,1.1);o.data.materials.append(scales);own(o);bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=.12,minor_radius=.035,major_segments=24,minor_segments=8,location=pel+Vector((0,0,.06)))
    o=bpy.context.object;o.scale=(1,1.05,.8);o.rotation_euler=(0,lean*.4,0);o.data.materials.append(sash);own(o);bpy.ops.object.shade_smooth()
    tube(pel+Vector((.08,-.06,.02)),pel+Vector((.14,-.1,-.2)),.025,sash,8)
    head=P['neck']+Vector((.05,0,.12))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,radius=.15,location=(0,0,0))
    hood=bpy.context.object;own(hood)
    bm=bmesh.new();bm.from_mesh(hood.data)
    for v in bm.verts:
        if v.co.x>.04: v.co.x+=.05*(v.co.x-.04)/.11;v.co.z-=.03*(v.co.x)/.15
        if v.co.z>.04:
            k=(v.co.z-.04)/.11;v.co.z+=(v.co.z-.04)*.75;v.co.x-=.11*k*k
        if v.co.z<-.08: v.co.y*=1.15
        v.co.x+=rnd.uniform(-.004,.004);v.co.z+=rnd.uniform(-.004,.004)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().x>.1 and abs(f.calc_center_median().y)<.085 and -.12<f.calc_center_median().z<.07],context='FACES')
    bm.to_mesh(hood.data);bm.free()
    hood.location=head;hood.scale=(1.02,.95,1.0)
    hood.modifiers.new('s','SOLIDIFY').thickness=.02
    hood.modifiers.new('sub','SUBSURF').levels=2
    hood.data.materials.append(hoodm);bpy.context.view_layer.objects.active=hood;bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=.12,location=head+Vector((.0,0,-.02)))
    o=bpy.context.object;o.data.materials.append(void);own(o)

    bpy.ops.mesh.primitive_cone_add(vertices=36,radius1=.3,radius2=.12,depth=.26,end_fill_type='NOTHING',location=(0,0,0))
    mantle=bpy.context.object;own(mantle)
    bm=bmesh.new();bm.from_mesh(mantle.data)
    bmesh.ops.subdivide_edges(bm,edges=list(bm.edges),cuts=2)
    for v in bm.verts:
        if v.co.z<-.1: v.co.z+=rnd.uniform(-.05,.02)
    bm.to_mesh(mantle.data);bm.free()
    mantle.location=chest+Vector((.02,.03,.02));mantle.rotation_euler=(math.radians(-10),lean*.6,0);mantle.scale=(1,1.12,1.1)
    mantle.modifiers.new('s','SOLIDIFY').thickness=.012;mantle.modifiers.new('sub','SUBSURF').levels=1
    mantle.data.materials.append(hoodm);bpy.context.view_layer.objects.active=mantle;bpy.ops.object.shade_smooth()

    drag=.5 if run else .1
    flutter=math.sin(step*math.pi*4)*.04 if run else 0
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=22,y_subdivisions=18,size=1,location=(0,0,0))
    cl=bpy.context.object;own(cl)
    bm=bmesh.new();bm.from_mesh(cl.data)
    top=chest+Vector((-.08,0,.03))
    for v in bm.verts:
        u=v.co.x+.5;t=v.co.y+.5
        ang=(u-.5)*math.pi*.78
        r=.2+.08*t
        x=-math.cos(ang)*r*.7-drag*t*t-.06
        y=math.sin(ang)*r*1.05+.05*t
        z=-t*(.86-drag*.45)
        fold=math.sin(u*math.pi*7+t*1.5)
        x+=fold*.035*(.3+t)+flutter*t;y+=math.cos(u*math.pi*7)*.015*t;z+=math.sin(u*13)*.015*t
        v.co=Vector((x,y,z))+top
    hem=[f for f in bm.faces if f.calc_center_median().z<top.z-(.86-drag*.45)*.82]
    bmesh.ops.delete(bm,geom=[f for f in hem if rnd.random()<.45],context='FACES')
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if rnd.random()<.03 and f.calc_center_median().z<top.z-.4],context='FACES')
    bm.to_mesh(cl.data);bm.free()
    cl.modifiers.new('s','SOLIDIFY').thickness=.008;cl.modifiers.new('sub','SUBSURF').levels=1
    cl.data.materials.append(cloth);bpy.context.view_layer.objects.active=cl;bpy.ops.object.shade_smooth()

    hand=P['handR']
    d={'strike':Vector((1,.1,.04)),'windup':Vector((.15,-.05,1))}.get(pose,Vector((.72,0,-.55))).normalized()
    side=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized()
    vs=[];fs=[];n=12
    for k in range(n+1):
        t=k/n;arc=math.sin(t*math.pi*.9)*.08
        cpt=hand+d*(.05+t*.5)+side*arc;w=.042*(1-t*.92)
        vs+=[cpt+side*w*.35,cpt-side*w]
    for k in range(n): fs.append((2*k,2*k+1,2*k+3,2*k+2))
    dm=bpy.data.meshes.new('dagger');dm.from_pydata([tuple(v) for v in vs],[],fs)
    dg=own(bpy.data.objects.new('dagger',dm));sc.collection.objects.link(dg)
    dg.modifiers.new('s','SOLIDIFY').thickness=.01;dg.data.materials.append(blade)
    em=bpy.data.meshes.new('edge');ev=[tuple(hand+d*(.05+k/n*.5)+side*(math.sin(k/n*math.pi*.9)*.08-.042*(1-k/n*.92))) for k in range(n+1)]
    em.from_pydata(ev,[(k,k+1) for k in range(n)],[])
    eo=own(bpy.data.objects.new('edgeline',em));sc.collection.objects.link(eo)
    eo.modifiers.new('sk','SKIN')
    for k in range(n+1): em.skin_vertices[0].data[k].radius=(.003,.003)
    eo.data.materials.append(edge)
    tube(hand-d*.07,hand+d*.05,.02,leather,8)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=10,radius=.07,location=pel+Vector((.02,.16,-.04)))
    po=bpy.context.object;po.scale=(1,.8,1.2);po.data.materials.append(pouchm);own(po);bpy.ops.object.shade_smooth()
    for k in range(3):
        bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.022,depth=.006,location=pel+Vector((.04+k*.015,.2,.04+k*.01)))
        o=bpy.context.object;o.rotation_euler=(math.radians(70),0,k);o.data.materials.append(gold);own(o)
    return sc,root

def setup(sc,res):
    cam=bpy.data.cameras.new('cam');cam.type='ORTHO';cam.ortho_scale=2.0
    co=bpy.data.objects.new('cam',cam);sc.collection.objects.link(co);sc.camera=co
    el=math.radians(32);az=math.radians(-45)
    target=Vector((0,0,.6))
    co.location=target+Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))*10
    co.rotation_euler=(target-co.location).to_track_quat('-Z','Y').to_euler()
    def light(loc,energy,color,size):
        l=bpy.data.lights.new('l','AREA');l.energy=energy;l.color=color;l.size=size
        o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc
        o.rotation_euler=(Vector((0,0,.6))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    light((-1.5,-2.5,3.2),110,(1,.86,.72),1.5)
    light((-2.2,2.4,1.2),160,(.45,.62,1),1.2)
    light((2.6,1.6,1.8),45,(.7,.75,.9),2)
    light((-2.8,.4,2.4),220,(.6,.7,.95),.8)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.012,.013,.016,1)
    sc.render.engine='CYCLES';sc.cycles.samples=28;sc.cycles.device='CPU';sc.cycles.use_denoising=True
    sc.render.resolution_x=sc.render.resolution_y=res;sc.render.film_transparent=True
    sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
    sc.view_settings.look='AgX - Medium High Contrast'
    return co

meta=None
frames=FRAMES if MODE=='sheet' else [(MODE,0)]
dirs=range(DIRS) if MODE=='sheet' else [int(x) for x in (args[3] if len(args)>3 else '7').split(',')]
for fi,(pose,step) in enumerate(frames):
    sc,root=build(pose,step)
    co=setup(sc,RES)
    if meta is None:
        bpy.context.view_layer.update()
        p=world_to_camera_view(sc,co,Vector((0,0,0)));q=world_to_camera_view(sc,co,Vector((0,0,1)))
        meta={'anchor':[p.x,1-p.y],'unitHeight':(q.y-p.y)*RES,'size':RES,'frames':[f'{a}:{round(b,3)}' for a,b in FRAMES],'dirs':DIRS}
    for di in dirs:
        root.rotation_euler=(0,0,-di*math.pi*2/DIRS)
        sc.render.filepath=f'{OUT}/f{fi}_d{di}.png'
        bpy.ops.render.render(write_still=True)
json.dump(meta,open(f'{OUT}/meta.json','w'))
