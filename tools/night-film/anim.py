# Turns scene2.blend into the 17-second film: screen timelines, camera drift, rack focus.
# Run: Blender -b scene2.blend -P anim.py -- <film_dir> <out.blend>
import bpy, math, sys, os
from mathutils import Vector

FILM, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
SRC = os.path.join(FILM, 'src')
TEX = os.path.join(os.path.dirname(FILM), 'tex')
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, 408
sc.render.fps = 24
cam = sc.camera
ph = bpy.data.objects['iPhone']

def key(target, path, frame, value, interp='BEZIER'):
    setattr(target, path, value) if not isinstance(path, int) else None
    target.keyframe_insert(data_path=path, frame=frame)


def fcurves_of(id_data):
    ad = id_data.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    if hasattr(act, 'fcurves') and len(getattr(act, 'fcurves', [])):
        return list(act.fcurves)
    out = []
    for layer in getattr(act, 'layers', []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out += list(bag.fcurves)
    return out

def ease_all(id_data):
    for fc in fcurves_of(id_data):
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'; kp.easing = 'AUTO'
            kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'

# ---------------------------------------------------------------- phone: image sequence
nt = bpy.data.materials['phone_screen'].node_tree
tex = nt.nodes['screen_tex']
img = bpy.data.images.load(os.path.join(FILM, 'phone', 'p0001.jpg'))
img.source = 'SEQUENCE'
tex.image = img
tex.image_user.frame_duration = 408
tex.image_user.frame_start = 1
tex.image_user.frame_offset = 0
tex.image_user.use_auto_refresh = True
nt.nodes['screen_em'].inputs['Strength'].default_value = 0.22

# ---------------------------------------------------------------- crossfading screen states
def state_chain(mat_name, images, fades):
    """images: [path...]; fades: [(frame_a, frame_b), ...] one per transition."""
    nt = bpy.data.materials[mat_name].node_tree
    first = nt.nodes['screen_tex']; uv = first.inputs['Vector'].links[0].from_node
    em = nt.nodes['screen_em']
    first.image = bpy.data.images.load(images[0])
    prev = first.outputs['Color']
    for i, (path, (fa, fb)) in enumerate(zip(images[1:], fades)):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.extension = 'EXTEND'
        nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.name = f'fade{i}'
        nt.links.new(prev, mx.inputs[6]); nt.links.new(t.outputs['Color'], mx.inputs[7])
        f = mx.inputs['Factor']
        f.default_value = 0.0; f.keyframe_insert('default_value', frame=fa)
        f.default_value = 1.0; f.keyframe_insert('default_value', frame=fb)
        prev = mx.outputs[2]
    nt.links.new(prev, em.inputs['Color'])
    return em, nt

tv_em, tv_nt = state_chain('tv_screen',
    [os.path.join(TEX, 'tv_lock.png'), os.path.join(SRC, 'tv_desk.png'),
     os.path.join(SRC, 'tv_paused.png'), os.path.join(TEX, 'tv_video.png')],
    [(186, 198), (240, 252), (356, 362)])
mac_em, mac_nt = state_chain('mac_screen',
    [os.path.join(TEX, 'mac_wall.png'), os.path.join(TEX, 'mac_desk.png')], [(186, 198)])

def strength(em, frames_values):
    s = em.inputs['Strength']
    for f, v in frames_values:
        s.default_value = v; s.keyframe_insert('default_value', frame=f)
strength(tv_em, [(1, 1.15), (186, 1.15), (198, 0.95), (356, 0.7), (372, 0.95), (408, 1.0)])
strength(mac_em, [(1, 1.2), (198, 1.4)])

# room warms when the video plays: the bedside lamp eases up a touch
lamp = bpy.data.objects['bedside'].data
for f, v in [(1, 8), (356, 8), (390, 11)]:
    lamp.energy = v; lamp.keyframe_insert('energy', frame=f)

# ---------------------------------------------------------------- camera: slow push, phone held in hand
bpy.context.view_layer.update()
cu = (cam.matrix_world.to_3x3() @ Vector((0, 1, 0))).normalized()
cr = (cam.matrix_world.to_3x3() @ Vector((1, 0, 0))).normalized()
cf = (cam.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
ph.location = ph.location + cu * 0.055 + cr * 0.012 - cf * 0.015   # whole phone in frame
bpy.context.view_layer.update()
mw = ph.matrix_world.copy()
ph.parent = cam
ph.matrix_parent_inverse = cam.matrix_world.inverted()
ph.matrix_world = mw
fwd = (cam.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
right = (cam.matrix_world.to_3x3() @ Vector((1, 0, 0))).normalized()
p0 = cam.location.copy(); r0 = cam.rotation_euler.copy()
for f, d, s, yaw in [(1, 0.0, 0.0, 0.0), (204, 0.06, 0.015, -0.4), (408, 0.16, 0.03, -1.0)]:
    cam.location = p0 + fwd * d + right * s
    cam.rotation_euler = (r0.x, r0.y, r0.z + math.radians(yaw))
    cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
# a breath of hand movement on the phone
for i, axis in enumerate('xyz'):
    ph.keyframe_insert('rotation_euler', index=i, frame=1)
for fc in fcurves_of(ph):
    if fc.data_path == 'rotation_euler':
        n = fc.modifiers.new('NOISE'); n.scale = 60; n.strength = 0.012; n.phase = 7 * fc.array_index

# ---------------------------------------------------------------- rack focus
def centre(name):
    o = bpy.data.objects[name]; me = o.data
    return sum((o.matrix_world @ v.co for v in me.vertices), Vector()) / len(me.vertices)
dof = cam.data.dof
def dist(name, frame):
    sc.frame_set(frame); bpy.context.view_layer.update()
    return (centre(name) - cam.matrix_world.translation).length
TV, PH = 'tv_screen', 'Cube.014_screen.001_0'
plan = [(1, TV), (60, TV), (84, PH), (180, PH), (204, TV), (210, TV), (228, PH), (348, PH), (372, TV), (408, TV)]
vals = [(f, dist(t, f)) for f, t in plan]
for f, v in vals:
    dof.focus_distance = v; dof.keyframe_insert('focus_distance', frame=f)
dof.aperture_fstop = 2.0
print('FOCUS', [(f, round(v, 2)) for f, v in vals])

for idb in (cam, cam.data, lamp, bpy.data.materials['tv_screen'].node_tree, bpy.data.materials['mac_screen'].node_tree):
    ease_all(idb)
sc.frame_set(1)
sc.cycles.samples = 64
sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = os.path.join(FILM, 'out', '')
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
