"""Обработка в Блендере: упрощение сетки, веса костей, пробные рендеры."""
import bpy, math, numpy as np

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def t2b(v):  # игра -> Блендер
    v = np.asarray(v, dtype=np.float32); return np.stack([v[..., 0], -v[..., 2], v[..., 1]], axis=-1)

def b2t(v):
    v = np.asarray(v, dtype=np.float32); return np.stack([v[..., 0], v[..., 2], -v[..., 1]], axis=-1)

def to_obj(name, v, f):
    me = bpy.data.meshes.new(name); me.from_pydata(t2b(v).tolist(), [], np.asarray(f).tolist()); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def read(ob_or_me):
    me = ob_or_me.data if hasattr(ob_or_me, 'data') else ob_or_me
    me.calc_loop_triangles()
    v = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get('co', v)
    f = np.empty(len(me.loop_triangles) * 3, dtype=np.int32); me.loop_triangles.foreach_get('vertices', f)
    return b2t(v.reshape(-1, 3)), f.reshape(-1, 3)

def decimate(v, f, tris, sym=False, weld=0.0):
    import bmesh
    ob = to_obj('tmp', v, f)
    if weld > 0:
        bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld); bm.to_mesh(ob.data); bm.free(); f = np.zeros(len(ob.data.polygons))
    if len(f) > tris:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); m.use_symmetry = sym; m.symmetry_axis = 'X'; m.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    out = read(me); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return out

BONES = ['hips', 'spine', 'chest', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']
PARENT = dict(spine='hips', chest='spine', head='chest', uarmL='chest', farmL='uarmL', handL='farmL', uarmR='chest', farmR='uarmR', handR='farmR', thighL='hips', shinL='thighL', footL='shinL', thighR='hips', shinR='thighR', footR='shinR')

def bone_segs(J):
    mx = lambda p: np.array([-p[0], p[1], p[2]], dtype=np.float32)
    S = dict(hips=(J['hips'] - [0, 0.07, 0], J['spine']), spine=(J['spine'], J['chest']), chest=(J['chest'], np.array([0, 1.6, 0], dtype=np.float32)), head=(J['head'], J['head'] + [0, 0.3, 0]))
    for n, a, b in [('uarm', 'uarm', 'farm'), ('farm', 'farm', 'hand'), ('hand', 'hand', 'hend'), ('thigh', 'thigh', 'shin'), ('shin', 'shin', 'foot')]:
        S[n + 'L'] = (mx(J[a]), mx(J[b])); S[n + 'R'] = (J[a], J[b])
    toe = J['foot'] * [1, 0, 0] + [0.005, 0.03, 0.15]
    S['footL'] = (mx(J['foot']), mx(toe)); S['footR'] = (J['foot'], toe)
    return S

def auto_weights(v, f, J):
    """Автовеса Блендера (bone heat). Возвращает массив (вершины × кости)."""
    ob = to_obj('body', v, f)
    arm = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    S = bone_segs(J); eb = {}
    for n in BONES:
        b = arm.edit_bones.new(n); b.head = t2b(S[n][0]).tolist(); b.tail = t2b(S[n][1]).tolist(); eb[n] = b
    for n in BONES:
        if n in PARENT: eb[n].parent = eb[PARENT[n]]
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in bpy.context.scene.objects: o.select_set(False)
    ob.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    W = np.zeros((len(v), len(BONES)), dtype=np.float32); gi = {g.index: BONES.index(g.name) for g in ob.vertex_groups if g.name in BONES}
    for vt in ob.data.vertices:
        for g in vt.groups:
            if g.group in gi: W[vt.index, gi[g.group]] = g.weight
    return W, ob, ao

def preview(items, path, views=((0.5, 0.12),), res=(520, 760), center=(0, 1.02, 0), dist=5.2, ortho=2.5, samples=10):
    """items: [(v, f, rgb)] в координатах игры. Рендер на сером фоне."""
    sc = bpy.context.scene; objs = []
    for i, (v, f, col) in enumerate(items):
        ob = to_obj('pv%d' % i, v, f); me = ob.data
        for p in me.polygons: p.use_smooth = True
        m = bpy.data.materials.new('m%d' % i); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = 0.6
        me.materials.append(m); objs.append(ob)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.58, 0.62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    l = bpy.data.lights.new('s', 'SUN'); lo = bpy.data.objects.new('s', l); sc.collection.objects.link(lo); lo.rotation_euler = (0.95, 0.0, 0.7); l.energy = 3.2; l.angle = 0.2
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = ortho; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'; sc.render.resolution_x, sc.render.resolution_y = res
    c = t2b(np.array(center)); outs = []
    for k, (yaw, pitch) in enumerate(views):
        d = np.array([math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)])
        co.location = (c + d * dist).tolist(); co.rotation_euler = (math.pi / 2 - pitch, 0, yaw)
        sc.render.filepath = path.replace('.png', '_%d.png' % k); bpy.ops.render.render(write_still=True); outs.append(sc.render.filepath)
    for ob in objs: bpy.data.objects.remove(ob)
    bpy.data.objects.remove(lo); bpy.data.objects.remove(co); return outs
