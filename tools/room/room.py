"""Builds the bath hall. blender -b --factory-startup -P room.py -- preview|bake [out]"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
mode = sys.argv[sys.argv.index('--') + 1]
RC, RW = 7.0, 10.0          # columns, outer wall (corner radius)
SPRING, CROWN = 2.75, 5.2  # arches
DRUM, RISE = 5.8, 4.4      # dome
SUN = Vector((-0.42, -0.30, -1)).normalized()

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = np.random.default_rng(4)


# ---------------------------------------------------------------- textures
def image(name, rgb):
    h, w, _ = rgb.shape
    img = bpy.data.images.new(name, w, h)
    img.pixels.foreach_set(np.dstack([rgb, np.ones((h, w))]).astype(np.float32).ravel())
    img.pack()
    return img


def hex_tiles():
    """Turquoise and cobalt hexagons with gilt stars, 6 x 6 tiles, repeating."""
    w, cols, rows = 1536, 6, 6
    h = int(round(w * rows * math.sqrt(3) / 2 / cols))
    y, x = np.mgrid[0:h, 0:w].astype(np.float64)
    px, py = x / w * cols, y / h * rows * math.sqrt(3) / 2
    best = np.full((h, w), 1e9); cell = np.zeros((h, w), int); ox = np.zeros((h, w)); oy = np.zeros((h, w))
    for r in range(-1, rows + 1):
        for c in range(-1, cols + 1):
            cx, cy = c + 0.5 * (r % 2) + 0.25, (r + 0.5) * math.sqrt(3) / 2
            d = (px - cx) ** 2 + (py - cy) ** 2
            m = d < best
            best[m] = d[m]; cell[m] = (r % rows) * cols + (c % cols); ox[m] = (px - cx)[m]; oy[m] = (py - cy)[m]
    edge = np.maximum.reduce([np.abs(ox), np.abs(ox * 0.5 + oy * math.sqrt(3) / 2), np.abs(ox * 0.5 - oy * math.sqrt(3) / 2)])
    a, rad = np.arctan2(oy, ox), np.hypot(ox, oy)
    tint = rng.random(cols * rows)[cell]
    kind = (np.array([(r * 2 + c) % 3 == 0 for r in range(rows) for c in range(cols)]))[cell]
    turq, cobalt = np.array([0.015, 0.21, 0.40]), np.array([0.012, 0.045, 0.30])
    out = np.where(kind[..., None], cobalt, turq) * (0.62 + 0.7 * tint[..., None])
    star = rad < 0.17 + 0.065 * np.cos(a * 6)
    ring = np.abs(rad - (0.335 + 0.03 * np.cos(a * 6 + math.pi))) < 0.013
    gold, white = np.array([0.50, 0.46, 0.36]), np.array([0.50, 0.62, 0.68])
    out[star & kind] = gold
    out[star & ~kind] = out[star & ~kind] * 0.55
    out[ring] = np.where(kind[ring][:, None], white, gold * 0.9)
    out *= (1 - 0.25 * np.clip((edge - 0.40) / 0.08, 0, 1))[..., None]
    out[edge > 0.483] = [0.10, 0.085, 0.06]
    return image('hex', out ** (1 / 2.2))


# ---------------------------------------------------------------- materials
class Mat:
    def __init__(self, name, rough=0.6):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.b = next(n for n in self.t.nodes if n.type == 'BSDF_PRINCIPLED')
        self.b.inputs['Roughness'].default_value = rough
        self.b.inputs['Specular IOR Level'].default_value = 0.25

    def node(self, kind, **values):
        n = self.t.nodes.new(kind)
        for k, v in values.items():
            if k in n.inputs: n.inputs[k].default_value = v
            else: setattr(n, k, v)
        return n

    def link(self, a, b): self.t.links.new(a, b)

    def noise(self, scale, detail=6, distortion=0.0, rough=0.6):
        c = self.node('ShaderNodeTexCoord')
        n = self.node('ShaderNodeTexNoise', Scale=scale, Detail=detail, Distortion=distortion, Roughness=rough)
        self.link(c.outputs['Object'], n.inputs['Vector'])
        return n.outputs['Fac']

    def ramp(self, fac, stops):
        r = self.node('ShaderNodeValToRGB')
        e = r.color_ramp.elements
        while len(e) < len(stops): e.new(0.5)
        for el, (pos, col) in zip(e, stops):
            el.position, el.color = pos, (*col, 1)
        self.link(fac, r.inputs['Fac'])
        return r.outputs['Color']

    def mult(self, a, b, fac=1.0):
        n = self.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
        n.inputs['Factor'].default_value = fac
        self.link(a, n.inputs['A']); self.link(b, n.inputs['B'])
        return n.outputs['Result']

    def uv(self, sx, sy=None):
        u = self.node('ShaderNodeUVMap', uv_map='tex')
        m = self.node('ShaderNodeMapping')
        m.inputs['Scale'].default_value = (sx, sy or sx, 1)
        self.link(u.outputs['UV'], m.inputs['Vector'])
        return m.outputs['Vector']

    def colour(self, out): self.link(out, self.b.inputs['Base Color'])

    def bump(self, fac, strength, distance=0.02):
        n = self.node('ShaderNodeBump', Strength=strength, Distance=distance)
        self.link(fac, n.inputs['Height']); self.link(n.outputs['Normal'], self.b.inputs['Normal'])


def marble(name, light, dark, blocks=None):
    m = Mat(name, 0.35)
    veins = m.ramp(m.noise(0.55, 9, 1.5, 0.6), [(0.30, tuple(0.55 * l + 0.45 * d for l, d in zip(light, dark))), (0.46, light), (0.56, light), (0.585, tuple(0.45 * l + 0.55 * d for l, d in zip(light, dark))), (0.60, light)])
    out = m.mult(veins, m.ramp(m.noise(0.35, 5), [(0.3, (0.6, 0.62, 0.62)), (0.7, (1, 1, 1))]))
    if blocks:
        b = m.node('ShaderNodeTexBrick', Scale=1.0, **{'Mortar Size': 0.008, 'Brick Width': blocks[0], 'Row Height': blocks[1], 'Mortar Smooth': 0.3})
        b.inputs['Color1'].default_value = (1, 1, 1, 1); b.inputs['Color2'].default_value = (0.74, 0.77, 0.78, 1); b.inputs['Mortar'].default_value = (0.1, 0.11, 0.11, 1)
        m.link(m.uv(1), b.inputs['Vector'])
        out = m.mult(out, b.outputs['Color'])
    m.colour(out)
    return m.m


def plaster():
    m = Mat('plaster', 0.85)
    base = m.ramp(m.noise(0.55, 10, 0.4, 0.68), [(0.28, (0.17, 0.15, 0.13)), (0.5, (0.42, 0.38, 0.32)), (0.75, (0.60, 0.55, 0.47))])
    out = m.mult(base, m.ramp(m.noise(5, 8, 0, 0.7), [(0.3, (0.66, 0.66, 0.66)), (0.62, (1, 1, 1))]))
    m.colour(out); m.bump(m.noise(9, 8), 0.35)
    return m.m


def stone_wall():
    m = Mat('ashlar', 0.8)
    b = m.node('ShaderNodeTexBrick', Scale=1.0, **{'Mortar Size': 0.009, 'Brick Width': 0.92, 'Row Height': 0.36, 'Mortar Smooth': 0.4})
    b.inputs['Color1'].default_value = (0.42, 0.36, 0.29, 1); b.inputs['Color2'].default_value = (0.27, 0.225, 0.18, 1); b.inputs['Mortar'].default_value = (0.06, 0.05, 0.045, 1)
    m.link(m.uv(1), b.inputs['Vector'])
    out = m.mult(b.outputs['Color'], m.ramp(m.noise(1.6, 9, 0.3, 0.7), [(0.28, (0.45, 0.47, 0.48)), (0.6, (1, 1, 1))]))
    m.colour(out); m.bump(m.noise(14, 8), 0.4)
    return m.m


def tiles():
    m = Mat('tiles', 0.25)
    t = m.node('ShaderNodeTexImage'); t.image = hex_tiles(); t.interpolation = 'Cubic'
    m.link(m.uv(1 / 1.8, 1 / (1.8 * math.sqrt(3) / 2)), t.inputs['Vector'])
    m.colour(m.mult(t.outputs['Color'], m.ramp(m.noise(0.8, 7), [(0.3, (0.55, 0.55, 0.55)), (0.65, (1, 1, 1))])))
    return m.m


def flat(name, colour, rough=0.4, metal=0.0):
    m = Mat(name, rough)
    m.b.inputs['Base Color'].default_value = (*colour, 1); m.b.inputs['Metallic'].default_value = metal
    return m.m


def light_mat(name, colour, strength):
    m = Mat(name)
    m.b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    m.b.inputs['Emission Color'].default_value = (*colour, 1); m.b.inputs['Emission Strength'].default_value = strength
    return m.m


M = {
    'marble': marble('marble', (0.66, 0.68, 0.66), (0.26, 0.30, 0.31)),
    'slab': marble('slab', (0.40, 0.43, 0.42), (0.13, 0.16, 0.17), (1.35, 1.35)),
    'stone': marble('stone', (0.70, 0.70, 0.67), (0.28, 0.31, 0.32)),
    'plaster': plaster(), 'ashlar': stone_wall(), 'tiles': tiles(),
    'brass': flat('brass', (0.34, 0.18, 0.06), 0.45),
    'day': light_mat('day', (0.55, 0.80, 1.0), 14), 'lamp': light_mat('lamp', (1.0, 0.60, 0.30), 60),
}


# ---------------------------------------------------------------- geometry
def add(name, verts, faces, mat, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(M[mat])
    for p in me.polygons: p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return ob


def lathe(name, profile, n, mat, at=(0, 0, 0), smooth=True, turn=0.0, cap=True):
    v, f = [], []
    for r, z in profile:
        for k in range(n):
            a = turn + 2 * math.pi * k / n
            v.append((at[0] + r * math.cos(a), at[1] + r * math.sin(a), at[2] + z))
    for i in range(len(profile) - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            f.append((a, b, b + n, a + n))
    if cap and profile[0][0] > 1e-6: f.append(tuple(range(n))[::-1])
    if cap and profile[-1][0] > 1e-6: f.append(tuple(range((len(profile) - 1) * n, len(profile) * n)))
    return add(name, v, f, mat, smooth)


def arch(half, spring, crown, n=18):
    """Two-centred pointed arch from the right foot over the crown to the left foot."""
    h = crown - spring
    r = (half ** 2 + h ** 2) / (2 * half)
    top = math.atan2(h, r - half)
    right = [(half - r + r * math.cos(top * i / n), spring + r * math.sin(top * i / n)) for i in range(n + 1)]
    return right + [(-x, z) for x, z in right[-2::-1]]


def prism(name, outline, y0, y1, mat, place, holes=None):
    """Extrudes a closed (x, z) outline between two depths and puts it in the hall."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y0, z)) for x, z in outline]
    face = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=(0, y1 - y0, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.transform(place)
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.materials.append(M[mat])
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    return ob


def box(name, x0, x1, y0, y1, z0, z1, mat, place=Matrix()):
    return prism(name, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1, mat, place)


def boolean(ob, cutters):
    for c in cutters: c.select_set(False)
    bpy.context.view_layer.objects.active = cutters[0]
    for c in cutters: c.select_set(True)
    if len(cutters) > 1: bpy.ops.object.join()
    cut = bpy.context.view_layer.objects.active
    mod = ob.modifiers.new('cut', 'BOOLEAN'); mod.object = cut; mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='cut')
    ob.select_set(False); bpy.data.objects.remove(cut)


groups = {k: [] for k in ('floor', 'stone', 'near', 'far', 'dome', 'glow')}
hidden = []  # lights the hall but stands behind the camera
half = RC * math.sin(math.pi / 8)       # half the span between two columns
apo = RC * math.cos(math.pi / 8)        # distance from the centre to an arch
wall_half, wall_apo = RW * math.sin(math.pi / 8), RW * math.cos(math.pi / 8)

groups['floor'].append(lathe('floor', [(RW + 0.3, -0.05), (RW + 0.3, 0.0)], 8, 'slab', turn=math.pi / 8, smooth=False))

for k in range(8):
    a = math.pi / 4 * k                 # bay direction, k = 2 is the far one, k = 6 holds the camera
    place = Matrix.Rotation(a - math.pi / 2, 4, 'Z')
    front = k == 6
    # Column on the corner to the right of the bay.
    c = (RC * math.cos(a - math.pi / 8), RC * math.sin(a - math.pi / 8), 0)
    keep = groups['near'] if k not in (6, 7) else hidden
    keep.append(lathe(f'col{k}', [(0.44, 0), (0.44, 0.16), (0.40, 0.2), (0.40, 0.3), (0.31, 0.36), (0.26, 0.44), (0.225, 2.0), (0.26, 2.04), (0.26, 2.1)], 28, 'marble', c))
    # Faceted capital: an octagon growing into a square, as in classical Ottoman work.
    v, f = [], []
    turn = a - math.pi / 8
    rings = [(0.25, 16, 2.1), (0.36, 16, 2.24), (0.42, 16, 2.4), (0.47, 16, 2.52)]
    for i, (r, n, z) in enumerate(rings):
        for j in range(n):
            t = turn + 2 * math.pi * (j + 0.5 * (i % 2)) / n
            v.append((c[0] + r * math.cos(t), c[1] + r * math.sin(t), z))
    for i in range(len(rings) - 1):
        for j in range(16):
            p, q = i * 16 + j, i * 16 + (j + 1) % 16
            s = i % 2
            up0, up1 = (i + 1) * 16 + (j + (0 if not s else 0)) % 16, (i + 1) * 16 + (j + 1) % 16
            if not s: f += [(p, q, up0), (q, up1, up0)]
            else: f += [(p, up1, up0), (p, q, up1)]
    keep.append(add(f'cap{k}', v, f, 'marble'))
    abacus = Matrix.Translation(c) @ Matrix.Rotation(turn - math.pi / 2, 4, 'Z')
    keep.append(box(f'abacus{k}', -0.46, 0.46, -0.46, 0.46, 2.5, SPRING, 'marble', abacus))

    # Arch between two columns, with a proud marble moulding.
    keep = hidden if front else groups['near']
    inner = arch(half - 0.42, SPRING, CROWN)
    top = DRUM - 0.25
    outline = [(half + 0.05, SPRING), (half + 0.05, top), (-half - 0.05, top), (-half - 0.05, SPRING)] + inner[::-1]
    keep.append(prism(f'arch{k}', outline, apo - 0.26, apo + 0.30, 'ashlar', place))
    outer = arch(half - 0.18, SPRING, CROWN + 0.25)
    keep.append(prism(f'mould{k}', outer + inner[::-1], apo - 0.33, apo - 0.2, 'marble', place))
    keep.append(box(f'frieze{k}', -half - 0.1, half + 0.1, apo - 0.31, apo - 0.2, top - 0.28, top - 0.02, 'tiles', place))
    keep.append(box(f'cornice{k}', -half - 0.16, half + 0.16, apo - 0.44, apo + 0.3, top - 0.02, DRUM + 0.02, 'marble', place))

    # Outer wall: tiled below, stone above, a pointed niche with a basin.
    keep = hidden if k in (5, 6, 7) else groups['far']
    n_half, n_top = 1.15, 2.95
    niche = arch(n_half, 1.75, n_top)
    lower = [(wall_half + 0.1, 0), (wall_half + 0.1, 1.55), (n_half, 1.55), (n_half, 0)]
    keep.append(prism(f'tileR{k}', lower, wall_apo - 0.05, wall_apo + 0.25, 'tiles', place))
    keep.append(prism(f'tileL{k}', [(-x, z) for x, z in lower], wall_apo - 0.05, wall_apo + 0.25, 'tiles', place))
    keep.append(box(f'railR{k}', n_half, wall_half + 0.1, wall_apo - 0.12, wall_apo + 0.1, 1.55, 1.67, 'marble', place))
    keep.append(box(f'railL{k}', -wall_half - 0.1, -n_half, wall_apo - 0.12, wall_apo + 0.1, 1.55, 1.67, 'marble', place))
    upper = [(wall_half + 0.1, 1.67), (wall_half + 0.1, 5.2), (-wall_half - 0.1, 5.2), (-wall_half - 0.1, 1.67), (-n_half, 1.67)] + niche[::-1] + [(n_half, 1.67)]
    keep.append(prism(f'wall{k}', upper, wall_apo, wall_apo + 0.25, 'ashlar', place))
    rim = arch(n_half + 0.16, 1.75, n_top + 0.2)
    keep.append(prism(f'rim{k}', [(n_half + 0.16, 0)] + rim + [(-n_half - 0.16, 0), (-n_half, 0)] + niche[::-1] + [(n_half, 0)], wall_apo - 0.12, wall_apo + 0.2, 'marble', place))
    keep.append(box(f'back{k}', -n_half - 0.2, n_half + 0.2, wall_apo + 0.75, wall_apo + 0.85, 0, 3.2, 'tiles', place))
    for s in (-1, 1): keep.append(box(f'jamb{k}{s}', min(s * n_half, s * (n_half + 0.1)), max(s * n_half, s * (n_half + 0.1)), wall_apo + 0.15, wall_apo + 0.8, 0, 3.2, 'marble', place))
    keep.append(box(f'lid{k}', -n_half - 0.2, n_half + 0.2, wall_apo + 0.15, wall_apo + 0.85, 3.0, 3.2, 'ashlar', place))
    basin = place @ Vector((0, wall_apo + 0.35, 0))
    keep.append(lathe(f'basin{k}', [(0.2, 0), (0.24, 0.1), (0.17, 0.2), (0.17, 0.42), (0.42, 0.62), (0.44, 0.74), (0.37, 0.74), (0.3, 0.6), (0.0, 0.56)], 28, 'marble', basin))
    for s in (-1, 1): keep.append(box(f'bench{k}{s}', *sorted((s * (n_half + 0.3), s * (wall_half - 0.25))), wall_apo - 0.65, wall_apo - 0.05, 0, 0.42, 'marble', place))
    keep.append(prism(f'roof{k}', [(-wall_half, 5.15), (wall_half, 5.15), (wall_half, 5.3), (-wall_half, 5.3)], apo, wall_apo + 0.3, 'plaster', place))

    # Oil lamps in every bay and one inside every niche.
    if True:
        for (lx, ly, lz, size, chain) in [(0, apo + 0.02, 3.1, 0.13, 1.6), (0, wall_apo + 0.4, 1.9, 0.08, 0.8)]:
            p = place @ Vector((lx, ly, lz))
            g = hidden if front else groups['glow']
            g.append(lathe(f'flame{k}{lz}', [(0.0, -size), (size * 0.62, -size * 0.75), (size, 0), (size * 0.7, size * 0.7), (size * 0.5, size)], 18, 'lamp', p))
            h = hidden if front else groups['near']
            h.append(lathe(f'cup{k}{lz}', [(0, -size * 1.5), (size * 0.5, -size * 1.25), (size * 0.72, -size * 0.8), (size * 0.6, -size * 0.8)], 18, 'brass', p))
            h.append(lathe(f'ring{k}{lz}', [(size * 0.55, size), (size * 0.8, size * 1.1), (size * 0.62, size * 1.35), (0.0, size * 2.2)], 18, 'brass', p))
            h.append(lathe(f'chain{k}{lz}', [(0.012, size * 2), (0.012, chain)], 6, 'brass', p))

# The heated stone in the middle.
oct8 = dict(n=8, turn=math.pi / 8, smooth=False)
groups['stone'].append(lathe('step', [(2.35, 0), (2.35, 0.13), (2.28, 0.17)], mat='marble', **oct8))
groups['stone'].append(lathe('body', [(1.92, 0.15), (1.92, 0.24), (1.80, 0.28), (1.80, 0.46), (1.92, 0.5), (1.98, 0.54), (1.98, 0.62), (1.94, 0.65)], mat='stone', **oct8))
groups['stone'].append(lathe('band', [(1.815, 0.30), (1.815, 0.44)], mat='tiles', **oct8))

# Dome with its light wells.
steps, seg = 26, 72
prof = [(RC * 0.955 * math.cos(math.pi / 2 * i / steps), DRUM + RISE * math.sin(math.pi / 2 * i / steps)) for i in range(steps)] + [(0, DRUM + RISE)]
shell = lathe('dome', prof, seg, 'plaster', cap=False)
bpy.context.view_layer.objects.active = shell; shell.select_set(True)
mod = shell.modifiers.new('s', 'SOLIDIFY'); mod.thickness = 0.42; mod.offset = 1
bpy.ops.object.modifier_apply(modifier='s'); shell.select_set(False)
if min((v.co.xy.length for v in shell.data.vertices if v.co.z < DRUM + 0.1)) < RC * 0.95:
    print('NOTE solidify went inwards')
cutters, wells = [], []
eyes = [(16, 15, 0.21), (16, 29, 0.21), (16, 43, 0.19), (8, 57, 0.21), (8, 71, 0.17), (1, 90, 0.42)]
for ring, (n, deg, r) in enumerate(eyes):
    e = math.radians(deg)
    for j in range(n):
        t = 2 * math.pi * (j + 0.5 * (ring % 2)) / n + math.pi / 2
        p = Vector((RC * 0.955 * math.cos(e) * math.cos(t), RC * 0.955 * math.cos(e) * math.sin(t), DRUM + RISE * math.sin(e)))
        nrm = Vector((p.x / RC ** 2, p.y / RC ** 2, (p.z - DRUM) / RISE ** 2)).normalized()
        q = nrm.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        star = [(r * (1 if i % 2 == 0 else 0.76) * math.cos(math.pi * i / 8), r * (1 if i % 2 == 0 else 0.76) * math.sin(math.pi * i / 8)) for i in range(16)]
        place = Matrix.Translation(p) @ q
        v = [place @ Vector((x, y, z)) for z in (-0.5, 0.9) for x, y in star]
        f = [tuple(range(16))[::-1], tuple(range(16, 32))] + [(i, (i + 1) % 16, 16 + (i + 1) % 16, 16 + i) for i in range(16)]
        cutters.append(add(f'cut{ring}{j}', v, f, 'plaster'))
        glass = add(f'eye{ring}{j}', [place @ Vector((x * 1.02, y * 1.02, 0.36)) for x, y in star], [tuple(range(16))], 'day')
        glass.visible_shadow = False
        wells.append((p, nrm, r)); groups['glow'].append(glass)
boolean(shell, cutters)
groups['dome'].append(shell)
groups['dome'].append(lathe('drum', [(RC * 0.955 + 0.02, DRUM - 0.02), (RC * 0.93, DRUM + 0.02), (RC * 0.93, DRUM + 0.12), (RC * 0.955, DRUM + 0.2)], 72, 'marble', cap=False))

# Texture coordinates in metres for every flat-ish face.
for ob in scene.objects:
    me = ob.data
    uv = me.uv_layers.new(name='tex')
    for p in me.polygons:
        n = p.normal
        side = Vector((-n.y, n.x, 0)).normalized() if abs(n.z) < 0.8 else None
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.dot(side), co.z) if side else (co.x, co.y)

# ---------------------------------------------------------------- light and camera
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 26; sun.angle = math.radians(0.7); sun.color = (1.0, 0.90, 0.74)
so = bpy.data.objects.new('sun', sun); so.rotation_euler = SUN.to_track_quat('-Z', 'Y').to_euler(); scene.collection.objects.link(so)
fill = bpy.data.lights.new('fill', 'AREA'); fill.energy = 70; fill.size = 9; fill.color = (0.45, 0.72, 0.95)
fo = bpy.data.objects.new('fill', fill); fo.location = (0, 0, DRUM + 2.2); scene.collection.objects.link(fo)
scene.world = bpy.data.worlds.new('w'); scene.world.use_nodes = True
next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = 0
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
for d in prefs.devices: d.use = d.type == 'OPTIX'
scene.render.engine = 'CYCLES'; scene.cycles.device = 'GPU'; scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8; scene.cycles.diffuse_bounces = 6


def lights(day, night):
    sun.energy = 26 * day; fill.energy = 70 * day
    for name, power in (('day', 14 * day), ('lamp', 60 * night)):
        b = next(n for n in M[name].node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Strength'].default_value = power


if mode == 'preview':
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); scene.collection.objects.link(co)
    co.location = (0, -6.7, 1.75)
    co.rotation_euler = (Vector((0, 0, 2.75)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(56); cam.clip_start = 0.05
    scene.camera = co
    for ob in hidden: ob.visible_camera = False
    scene.render.resolution_x, scene.render.resolution_y = 1100, 660
    scene.cycles.samples = 96; scene.view_settings.view_transform = 'AgX'
    for name, d, n in (('both', 1, 1), ('night', 0, 1), ('day', 1, 0)):
        lights(d, n)
        scene.render.filepath = os.path.join(HERE, f'pre-{name}.png'); bpy.ops.render.render(write_still=True)
    print('TRIS', sum(len(p.vertices) - 2 for g in groups.values() for o in g for p in o.data.polygons), 'eyes', len(wells))
else:
    exec(open(os.path.join(HERE, 'bake.py')).read())
