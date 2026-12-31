"""Renders the portrait of the invented stylist. Shapes, skin, hair and clothes: MakeHuman community, CC0. Needs bpy (Blender as a Python module).
  python portrait.py DATA SYSTEM OUT.png [samples] [size]"""
import sys, os, math
import numpy as np, bpy
from mathutils import Vector
DATA, SYS, OUT = sys.argv[1:4]; SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 48; SIZE = int(sys.argv[5]) if len(sys.argv) > 5 else 512
HAIR = os.environ.get('HAIR', 'short03'); CLOTH = os.environ.get('CLOTH', 'female_elegantsuit01'); JAW = float(os.environ.get('JAW', '.7')); BROW = os.environ.get('BROW', 'eyebrow010'); AZ = float(os.environ.get('AZ', '17'))

def obj(path):
    V, T, F, g = [], [], [], ''
    for l in open(path, errors='ignore'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(q) for q in p[1:4]])
        elif p[0] == 'vt': T.append([float(q) for q in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else ''
        elif p[0] == 'f': c = [q.split('/') for q in p[1:]]; F.append(([int(q[0]) - 1 for q in c], [int(q[1]) - 1 for q in c], g))
    return np.array(V), np.array(T), F
V, T, F = obj(f'{DATA}/3dobjs/base.obj')
def add(name, k):
    for l in open(f'{DATA}/targets/{name}.target'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': V[int(p[0])] += np.array([float(q) for q in p[1:]]) * k
def both(name, k):
    for s in 'lr': add(name.replace('*', s), k)
U = 'expression/units/caucasian/'
add('macrodetails/caucasian-female-young', 1); add('macrodetails/universal-female-young-averagemuscle-averageweight', 1)
for n, k in [('head/head-oval', .5), ('head/head-invertedtriangular', JAW), ('head/head-fat-decr', .55), ('head/head-scale-horiz-decr', .3), ('chin/chin-height-decr', .1), ('neck/neck-scale-horiz-decr', .5), ('mouth/mouth-upperlip-volume-incr', .35), ('mouth/mouth-lowerlip-volume-incr', .45), ('chin/chin-width-decr', .5), ('nose/nose-scale-horiz-decr', .35), ('nose/nose-scale-depth-incr', .15), ('mouth/mouth-cupidsbow-incr', .4)]: add(n, k)
for n, k in [('cheek/*-cheek-volume-decr', .3), ('cheek/*-cheek-bones-incr', .55), ('eyes/*-eye-scale-incr', .3), ('eyes/*-eye-corner2-up', .35), ('cheek/*-cheek-inner-decr', .25)]: both(n, k)
for n, k in [('mouth-corner-puller', .7), ('eye-left-slit', .12), ('eye-right-slit', .12), ('eye-left-closure', .1), ('eye-right-closure', .1), ('eyebrows-left-inner-up', .8), ('eyebrows-right-inner-up', .8), ('eyebrows-left-up', .2), ('eyebrows-right-up', .2)]: add(U + n, k)
def reach(names):
    w = np.zeros(len(V))
    for n in names:
        for l in open(f'{DATA}/targets/{n}.target'):
            p = l.split()
            if len(p) == 4 and p[0][0] != '#': w[int(p[0])] += np.linalg.norm([float(q) for q in p[1:]])
    return w / w.max()
LIPS = np.clip(reach(['mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr']) * 2.6 - .35, 0, 1); LIDS = np.clip(reach([U + 'eye-left-closure', U + 'eye-right-closure']) * 1.5 - .1, 0, 1)
def put(P): return np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)

class Cloth:
    def __init__(s, path):
        d, pins, sec, s.scale, hide = os.path.dirname(path), [], '', {}, []
        for l in open(path, errors='ignore'):
            p = l.split()
            if not p or p[0][0] == '#': continue
            if p[0] == 'verts': sec = 'v'; continue
            if p[0] == 'delete_verts': sec = 'd'; continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): s.scale['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3])); continue
            if p[0] == 'obj_file': o = os.path.join(d, p[1]); continue
            if sec == 'v' and p[0].isdigit(): pins.append([int(p[0])] * 3 + [1, 0, 0, 0, 0, 0] if len(p) == 1 else [float(q) for q in p[:9]])
            elif sec == 'd':
                i = 0
                while i < len(p):
                    if i + 2 < len(p) and p[i + 1] == '-': hide += range(int(p[i]), int(p[i + 2]) + 1); i += 3
                    else: hide += [int(p[i])] if p[i].isdigit() else []; i += 1
        s.V, s.T, s.F = obj(o); P = np.array(pins, float); i = P[:, :3].astype(int); k = np.ones(3)
        for a, (m, n, w) in s.scale.items(): k[a] = abs(V[m, a] - V[n, a]) / w
        s.X = (V[i] * P[:, 3:6, None]).sum(1) + P[:, 6:9] * k; s.hide = set(hide)

bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mesh(name, X, T, F, mat, sub=0, paint=None):
    X = put(X); used = sorted({c for f in F for c in f[0]}); at = {c: i for i, c in enumerate(used)}; m = bpy.data.meshes.new(name); m.from_pydata(X[used].tolist(), [], [[at[c] for c in f[0]] for f in F]); uv = m.uv_layers.new(); uv.data.foreach_set('uv', T[[t for f in F for t in f[1]]].ravel()); m.shade_smooth()
    for a, w in (paint or {}).items(): c = m.color_attributes.new(a, 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.repeat(w[used][:, None], 4, 1).ravel())
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o); m.materials.append(mat)
    if sub: q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = sub
    return o
def material(name, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m, m.node_tree, b
def image(t, path, raw=False):
    n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path); n.image.colorspace_settings.name = 'Non-Color' if raw else 'sRGB'; return n
def tint(t, src, hue, sat, val):
    h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = hue; h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; t.links.new(src, h.inputs['Color']); return h.outputs['Color']

skin, t, b = material('skin', Roughness=.46, Subsurface_Weight=.22, Subsurface_Scale=.12); i = image(t, f'{SYS}/skins/young_caucasian_female/young_lightskinned_female_diffuse.png'); c0 = tint(t, i.outputs['Color'], .5, 1.2, 1.12)
for a, k, col in [('lids', .55, (.36, .13, .07, 1)), ('lips', .8, (.5, .06, .07, 1))]:
    q = t.nodes.new('ShaderNodeVertexColor'); q.layer_name = a; m1 = t.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; m1.inputs[1].default_value = k; t.links.new(q.outputs['Color'], m1.inputs[0]); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[7].default_value = col; t.links.new(m1.outputs[0], x.inputs[0]); t.links.new(c0, x.inputs[6]); c0 = x.outputs[2]
t.links.new(c0, b.inputs['Base Color']); b.inputs['Subsurface Radius'].default_value = (1, .35, .2)
n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 60; u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .06; u.inputs['Distance'].default_value = .01; t.links.new(n.outputs['Fac'], u.inputs['Height']); t.links.new(u.outputs['Normal'], b.inputs['Normal'])
eye, t, b = material('eye', Roughness=.05, Specular_IOR_Level=.7, Coat_Weight=.6); i = image(t, f'{SYS}/eyes/materials/green_eye.png'); t.links.new(tint(t, i.outputs['Color'], .46, .75, 1.1), b.inputs['Base Color']); t.links.new(i.outputs['Alpha'], b.inputs['Alpha'])
def card(name, path, hue, sat, val, rough=.5):
    m, t, b = material(name, Roughness=rough); i = image(t, path); t.links.new(tint(t, i.outputs['Color'], hue, sat, val), b.inputs['Base Color']); t.links.new(i.outputs['Alpha'], b.inputs['Alpha']); return m
cloth = Cloth(f'{SYS}/clothes/{CLOTH}/{CLOTH}.mhclo'); body = [f for f in F if f[2] == 'body' and not all(c in cloth.hide for c in f[0])]; mesh('body', V, T, body, skin, 2, {'lips': LIPS, 'lids': LIDS})
e = Cloth(f'{SYS}/eyes/high-poly/high-poly.mhclo'); turn = math.radians(AZ * .9)
for s in (-1, 1):
    k = e.X[:, 0] * s > 0; m0 = (e.X[k].max(0) + e.X[k].min(0)) / 2; p = e.X[k] - m0; e.X[k] = np.stack([p[:, 0] * math.cos(turn) + p[:, 2] * math.sin(turn), p[:, 1], -p[:, 0] * math.sin(turn) + p[:, 2] * math.cos(turn)], 1) + m0
eo = mesh('eyes', e.X, e.T, e.F, eye, 1)
q = Cloth(f'{SYS}/eyebrows/{BROW}/{BROW}.mhclo'); mesh('brows', q.X, q.T, q.F, card('brow', [f'{SYS}/eyebrows/{BROW}/{f}' for f in os.listdir(f'{SYS}/eyebrows/{BROW}') if f.endswith('.png')][0], .5, .9, .35))
q = Cloth(f'{SYS}/eyelashes/eyelashes02/eyelashes02.mhclo'); mesh('lashes', q.X, q.T, q.F, card('lash', [f'{SYS}/eyelashes/eyelashes02/{f}' for f in os.listdir(f'{SYS}/eyelashes/eyelashes02') if f.endswith('.png')][0], .5, 1, .1))
h = Cloth(f'{SYS}/hair/{HAIR}/{HAIR}.mhclo'); mesh('hair', h.X, h.T, h.F, card('hair', [f'{SYS}/hair/{HAIR}/{f}' for f in os.listdir(f'{SYS}/hair/{HAIR}') if f.endswith('diffuse.png')][0], *[float(q) for q in os.environ.get('TINT', '.5,1.4,1.75').split(',')]), 1)
top, t, b = material('top', Base_Color=(.012, .05, .055, 1), Roughness=.75, Sheen_Weight=.4); mesh('top', cloth.X, cloth.T, cloth.F, top, 1)

gold, t, b = material('gold', Base_Color=(.9, .55, .22, 1), Metallic=1, Roughness=.22)
ear = V[[i for i in {c for f in F if f[2] == 'body' for c in f[0]} if V[i, 0] > 0]]; ex0 = e.X.mean(0); ear = ear[(ear[:, 1] > ex0[1] - 1.1) & (ear[:, 1] < ex0[1] - .2)]; lobe = ear[ear[:, 0].argmax()]
bpy.ops.mesh.primitive_torus_add(major_radius=.17, minor_radius=.018, major_segments=64, minor_segments=12); o = bpy.context.object; o.location = Vector(put((lobe + [0, -.17, 0])[None])[0]); o.rotation_euler = (math.pi / 2, 0, math.radians(70)); o.data.materials.append(gold); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
ex = put(e.X); c = Vector(ex.mean(0)); height = 1 # units: decimetres
c.z -= .55
a = math.radians(AZ); cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 85; d = float(os.environ.get('D', '7.9')); co.location = c + Vector((math.sin(a) * d, -math.cos(a) * d, .35)); co.rotation_euler = (c + Vector((0, 0, .1)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = False
def light(az, el, dist, size, power, color):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = color; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); A, E = math.radians(az), math.radians(el); o.location = c + Vector((math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E))) * dist; o.rotation_euler = (c - o.location).to_track_quat('-Z', 'Y').to_euler()
light(-24, 34, 9, 5, 1050, (1, .84, .7)); light(80, 5, 9, 6, 260, (.62, .82, 1)); light(165, 30, 9, 2, 420, (.4, .95, 1)); light(-140, 22, 8, 3, 700, (1, .5, .55))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .08, .1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.cycles.transparent_max_bounces = 24; S.render.film_transparent = True; S.render.resolution_x = SIZE; S.render.resolution_y = int(SIZE * 1.2); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [l.name for l in S.view_settings.bl_rna.properties['look'].enum_items] else 'None'; S.render.filepath = OUT; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)
