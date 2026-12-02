# Renders the still plates for the coded night film, with the screens cut out.
# Run: Blender -b anim.blend --python-expr "$prefs" -P plates.py -- <mode> <orient> <out_dir> <samples> [pct]
#   mode:   blue | warm | phone
#   orient: land (2560x1440) | port (1440x2560)
# Writes <out_dir>/<mode>-<orient>.png and <out_dir>/<mode>-<orient>.json (screen corners in image px).
import bpy, sys, json, math, os
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

A = sys.argv[sys.argv.index('--') + 1:]
mode, orient, OUT, samples = A[:4]
pct = int(A[4]) if len(A) > 4 else 100
JOB = A[5] if len(A) > 5 else None
samples = int(samples)
PH = 1.5   # the phone renders at 1.5x the plate's resolution: it is shown large
sc = bpy.context.scene
cam = sc.camera
ph = bpy.data.objects['iPhone']
phone_objs = set([ph] + list(ph.children_recursive))

# ---- freeze the camera at the film's first frame; kill its push and focus pulls
sc.frame_set(1)
mw = cam.matrix_world.copy()
for idb in (cam, cam.data):
    idb.animation_data_clear()
cam.matrix_world = mw
ph_mw = ph.matrix_world.copy()
ph.animation_data_clear()
ph.parent = None
ph.matrix_world = ph_mw

TVX, RD0 = -0.12, -1.85
if orient == 'port':
    # recompose for a phone held upright: TV in the upper third, bed below
    tgt = Vector((TVX + 0.15, RD0, 0.42))
    d = (tgt - cam.location).normalized()
    cam.rotation_mode = 'XYZ'
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x, sc.render.resolution_y = 1440, 2560
else:
    sc.render.resolution_x, sc.render.resolution_y = 2560, 1440
sc.render.resolution_percentage = pct
bpy.context.view_layer.update()

# ---- screens: emit for every ray except the camera's, which sees a hole
def holdout(mat_name):
    nt = bpy.data.materials[mat_name].node_tree
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    src = out.inputs['Surface'].links[0].from_socket
    lp = nt.nodes.new('ShaderNodeLightPath')
    ho = nt.nodes.new('ShaderNodeHoldout')
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs['Fac'])
    nt.links.new(src, mx.inputs[1])
    nt.links.new(ho.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
for m in ('tv_screen', 'mac_screen', 'phone_screen'):
    holdout(m)

# lighting state: blue = TV on the lock screen; warm = the video playing, lamp up
frame = 1 if mode in ('blue', 'phone') else 400
sc.frame_set(frame)

sc.render.film_transparent = True
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '8'

dof = cam.data.dof
dof.use_dof = True
dof.aperture_fstop = 2.0
def centre(o):
    me = o.data
    return sum((o.matrix_world @ v.co for v in me.vertices), Vector()) / len(me.vertices)
tv = bpy.data.objects['tv_screen']
phs = bpy.data.objects['Cube.014_screen.001_0']

W = sc.render.resolution_x * pct // 100
H = sc.render.resolution_y * pct // 100

def corners(o):
    """Fit world = A [u v 1] over the screen's loops, then project the UV unit square."""
    me = o.data; uv = me.uv_layers['screenUV'].data
    import numpy as np
    rows, pts = [], []
    for li, loop in enumerate(me.loops):
        u, v = uv[li].uv
        rows.append([u, v, 1.0]); pts.append(list(o.matrix_world @ me.vertices[loop.vertex_index].co))
    A, *_ = np.linalg.lstsq(np.array(rows), np.array(pts), rcond=None)
    out = {}
    for k, (u, v) in {'tl': (0, 1), 'tr': (1, 1), 'br': (1, 0), 'bl': (0, 0)}.items():
        w = Vector(np.array([u, v, 1.0]) @ A)
        p = world_to_camera_view(sc, cam, w)
        out[k] = [round(p.x * W, 2), round((1 - p.y) * H, 2)]
    return out

def phone_border():
    # the phone sprite is placed freely in the page, so shift the lens until it is wholly in frame
    cam.data.shift_y = -0.14
    bpy.context.view_layer.update()
    xs, ys = [], []
    for o in phone_objs:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            p = world_to_camera_view(sc, cam, o.matrix_world @ Vector(c))
            xs.append(p.x); ys.append(p.y)
    pad = 0.01
    return max(0, min(xs) - pad), min(1, max(xs) + pad), max(0, min(ys) - pad), min(1, max(ys) + pad)

def set_border(x0, x1, y0, y1):
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = x0, x1
    sc.render.border_min_y, sc.render.border_max_y = y0, y1

if mode == 'screens':
    job = json.load(open(JOB))
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
    dof.use_dof = False
    sc.cycles.use_denoising = False
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE'): o.visible_camera = False
    targets = {'tv': tv, 'mac': bpy.data.objects['VQmfhbMzfNAuKAD'], 'phone': phs}
    mat = bpy.data.materials.new('pass'); mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'screenUV'
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.extension = 'EXTEND'; tx.interpolation = 'Cubic'
    em = nt.nodes.new('ShaderNodeEmission'); outn = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(uvn.outputs['UV'], tx.inputs['Vector']); nt.links.new(tx.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs[0], outn.inputs['Surface'])
    PB = phone_border()          # before the dilation below, so it matches the sprite exactly
    cam.data.shift_y = 0; bpy.context.view_layer.update()
    for o in targets.values():
        # dilate a hair so the screen tucks under the bezel's anti-aliased edge
        me = o.data; c = sum((v.co for v in me.vertices), Vector()) / len(me.vertices)
        for v in me.vertices: v.co = c + (v.co - c) * 1.012
        for i in range(len(me.materials)): me.materials[i] = mat
    meta = {}
    os.makedirs(OUT, exist_ok=True)
    for item in job:
        t = targets[item['target']]
        for o in targets.values(): o.visible_camera = (o == t)
        path = item['image'].replace('WORK/', os.environ.get('FILM_WORK', 'work').rstrip('/') + '/')
        tx.image = bpy.data.images.load(path, check_existing=True)
        if item['target'] == 'phone':
            sc.render.resolution_percentage = int(pct * PH)
            cam.data.shift_y = -0.14; set_border(*PB)
            Wn, Hn = int(W * PH), int(H * PH)
        else:
            sc.render.resolution_percentage = pct
            cam.data.shift_y = 0; bpy.context.view_layer.update()
            xs, ys = [], []
            for v in t.data.vertices:
                p = world_to_camera_view(sc, cam, t.matrix_world @ v.co); xs.append(p.x); ys.append(p.y)
            m = 6 / W
            set_border(max(0, min(xs) - m), min(1, max(xs) + m), max(0, min(ys) - m), min(1, max(ys) + m))
            Wn, Hn = W, H
        r = sc.render
        meta[item['name']] = {'frame': [Wn, Hn], 'crop': [round(r.border_min_x * Wn), round((1 - r.border_max_y) * Hn),
                              round(r.border_max_x * Wn), round((1 - r.border_min_y) * Hn)]}
        r.filepath = os.path.join(OUT, item['name'] + '.png')
        bpy.ops.render.render(write_still=True)
    json.dump(meta, open(os.path.join(OUT, f'screens-{orient}.json'), 'w'), indent=1)
    print('META', json.dumps(meta))
    raise SystemExit(0)

if mode == 'phone':
    for o in bpy.data.objects:
        if o not in phone_objs and o.type in ('MESH', 'CURVE'):
            o.visible_camera = False
    # the cover glass would otherwise refract the room through the hole
    for o in phone_objs:
        if 'glass' in o.name.lower():
            o.visible_camera = False
    dof.focus_distance = (centre(phs) - cam.matrix_world.translation).length
    dof.aperture_fstop = 16
    # render only the phone's box, cropped, at PH x so it stays sharp when enlarged
    sc.render.resolution_percentage = int(pct * PH)
    x0, x1, y0, y1 = phone_border()
    set_border(x0, x1, y0, y1)
    W, H = int(W * PH), int(H * PH)
    meta = {'frame': [W, H], 'crop': [round(x0 * W), round((1 - y1) * H), round(x1 * W), round((1 - y0) * H)],
            'screen': corners(phs)}
else:
    for o in phone_objs:
        o.hide_render = True
    dof.focus_distance = (centre(tv) - cam.matrix_world.translation).length
    meta = {'frame': [W, H], 'tv': corners(tv), 'mac': corners(bpy.data.objects['VQmfhbMzfNAuKAD'])}

os.makedirs(OUT, exist_ok=True)
base = os.path.join(OUT, f'{mode}-{orient}')
json.dump(meta, open(base + '.json', 'w'), indent=1)
sc.render.filepath = base + '.png'
bpy.ops.render.render(write_still=True)
print('META', json.dumps(meta))
