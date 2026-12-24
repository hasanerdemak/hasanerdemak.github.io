# Runs inside room.py. Bakes day and night light per group and writes compact geometry.
import json

OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
SIZE = {'floor': 2048, 'stone': 2048, 'near': 4096, 'far': 4096, 'dome': 4096}
SPP = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 256
eyes_at = [Vector((x, y, z)) for x in (-1.6, 1.6) for y in (-7.6, -5.2) for z in (1.1, 2.8)]
bpy.ops.object.select_all(action='DESELECT')
joined = {}
for name in SIZE:
    obs = groups[name]
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = name
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    me = ob.data
    me.uv_layers.new(name='bake'); me.uv_layers.active = me.uv_layers['bake']; me.uv_layers['bake'].active_render = False
    seen = np.zeros(len(me.polygons), bool)
    for i, p in enumerate(me.polygons):
        seen[i] = any((e - p.center).dot(p.normal) > 0 for e in eyes_at)
    uv = me.uv_layers['bake'].data
    uv.foreach_set('uv', np.zeros(len(uv) * 2, np.float32))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
    me.polygons.foreach_set('select', seen)
    me.vertices.foreach_set('select', np.zeros(len(me.vertices), bool)); me.edges.foreach_set('select', np.zeros(len(me.edges), bool))
    me.polygons.foreach_set('select', seen)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=3.0 / SIZE[name], margin_method='FRACTION', area_weight=0.0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    joined[name] = (ob, seen)
    print('GROUP', name, len(me.polygons), 'seen', int(seen.sum()), flush=True)

scene.cycles.samples = SPP; scene.cycles.use_adaptive_sampling = False
scene.render.bake.margin = 6; scene.render.bake.use_clear = True
manifest = {'groups': {}, 'eyes': [[round(c, 3) for c in (*p, *n, r)] for p, n, r in wells], 'sun': [round(c, 4) for c in SUN]}

blob = bytearray()
def push(arr):
    at = len(blob); blob.extend(arr.tobytes()); blob.extend(b'\0' * (-len(blob) % 4)); return [at, int(arr.size)]
Q = 2700  # position steps per metre
for name, (ob, seen) in joined.items():
    me = ob.data; me.calc_loop_triangles()
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    uvs = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['bake'].data.foreach_get('uv', uvs); uvs = uvs.reshape(-1, 2)
    keys, order, index = {}, [], []
    for t in me.loop_triangles:
        if not seen[t.polygon_index]: continue
        for li in t.loops:
            v = me.loops[li].vertex_index
            k = (*np.round(co[v] * Q).astype(int), *np.round(np.clip(uvs[li], 0, 1) * 65535).astype(int))
            if k not in keys: keys[k] = len(order); order.append(k)
            index.append(keys[k])
    order = np.array(order)
    lines = []
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for e in bm.edges:
        fs = [f for f in e.link_faces if seen[f.index]]
        if not fs: continue
        if len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(28): continue
        lines += [*e.verts[0].co, *e.verts[1].co]
    bm.free()
    manifest['groups'][name] = {'pos': push(order[:, :3].astype(np.int16)), 'uv': push(order[:, 3:].astype(np.uint16)),
        'index': push(np.array(index, np.uint32)), 'lines': push(np.round(np.array(lines) * Q).astype(np.int16))}
    print('GEO', name, len(order), len(index) // 3, 'lines', len(lines) // 6, flush=True)
# Lamps and light wells are plain emitters at run time.
for kind in ('lamp', 'day'):
    tri = []
    for o in groups['glow']:
        if o.data.materials[0].name != kind: continue
        o.data.calc_loop_triangles()
        for t in o.data.loop_triangles: tri += [c for i in t.vertices for c in o.data.vertices[i].co]
    manifest['groups'][kind] = {'tri': push(np.round(np.array(tri) * Q).astype(np.int16))}
manifest['q'] = Q
open(os.path.join(OUT, 'room.bin'), 'wb').write(blob); json.dump(manifest, open(os.path.join(OUT, 'room.json'), 'w'), separators=(',', ':'))
print('BIN', len(blob), flush=True)

for light in ('day', 'night'):
    lights(1 if light == 'day' else 0, 0 if light == 'day' else 1)
    for name, (ob, seen) in joined.items():
        img = bpy.data.images.new(f'{name}-{light}', SIZE[name], SIZE[name], float_buffer=True, alpha=False)
        img.colorspace_settings.name = 'Non-Color'
        added = []
        for m in ob.data.materials:
            n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; added.append((m, n))
        ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'}, uv_layer='bake')
        ob.select_set(False)
        px = np.empty(SIZE[name] ** 2 * 4, np.float32); img.pixels.foreach_get(px)
        np.save(os.path.join(OUT, f'{name}-{light}.npy'), px.reshape(SIZE[name], SIZE[name], 4)[..., :3].astype(np.float16))
        for m, n in added: m.node_tree.nodes.remove(n)
        bpy.data.images.remove(img)
        print('BAKED', name, light, flush=True)
