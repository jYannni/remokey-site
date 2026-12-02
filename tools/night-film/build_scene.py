# ReMoKey night bedroom, v2: the Mac drives a wall TV.
# Bed faces the TV wall (y = RD0). MacBook sits open on the TV console, cabled to the TV.
# Window on the +X side wall with curtains hung clear of the frame.
# Run: Blender -b --factory-startup -P build_scene2.py -- <models_dir> <tex_dir> <out.blend>
import bpy, math, sys, os, random
from mathutils import Vector, Matrix, Euler

args = sys.argv[sys.argv.index('--') + 1:]
MODELS, TEX, OUT = args[0], args[1], args[2]
MACBOOK = '/Volumes/RayCueHub/Archive/Projects/Models/macbook-pro-m3-16-inch-2024/source/Sketchfab_2024_02_08_15_50_33.blend'
PHONE = os.path.join(MODELS, 'iphone_16_pro_max/scene.gltf')
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection

def link(o):
    col.objects.link(o); return o

def mat(name, base=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, sheen=0.0, bump=None, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*base, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Sheen Weight'].default_value = sheen
    p.inputs['Specular IOR Level'].default_value = spec
    if bump:
        scale, strength, detail = bump
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = 0.002
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

def box(name, size, loc, m=None, bevel=0.0, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if rot: o.rotation_euler = rot
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = 3
    if m: o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth = True
    return o

def wood_mat(name, base_dark, base_light, plank=True, rough=0.38, grain_axis='X'):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1, 8, 1) if plank else (8, 1, 1)
    wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'Y' if plank else 'X'
    wave.inputs['Scale'].default_value = 3.0; wave.inputs['Distortion'].default_value = 9; wave.inputs['Detail'].default_value = 6
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*base_dark, 1); ramp.color_ramp.elements[1].color = (*base_light, 1)
    mix = nt.nodes.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.8
    L = nt.links.new
    L(tc.outputs['Object'], mp.inputs['Vector']); L(mp.outputs['Vector'], wave.inputs['Vector']); L(mp.outputs['Vector'], nz.inputs['Vector'])
    L(wave.outputs['Fac'], mix.inputs[0]); L(nz.outputs['Fac'], mix.inputs[2])
    src = mix.outputs[0]
    if plank:
        br = nt.nodes.new('ShaderNodeTexBrick')
        br.inputs['Scale'].default_value = 1.0; br.inputs['Mortar Size'].default_value = 0.004
        br.inputs['Brick Width'].default_value = 1.6; br.inputs['Row Height'].default_value = 0.16
        br.offset = 0.37; br.inputs['Color1'].default_value = (1, 1, 1, 1); br.inputs['Color2'].default_value = (0.75, 0.75, 0.75, 1)
        br.inputs['Mortar'].default_value = (0.1, 0.1, 0.1, 1)
        L(tc.outputs['Object'], br.inputs['Vector'])
        m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'
        L(mix.outputs[0], m2.inputs[0]); L(br.outputs['Color'], m2.inputs[1]); src = m2.outputs[0]
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.4; bump.inputs['Distance'].default_value = 0.003
        L(br.outputs['Fac'], bump.inputs['Height']); L(bump.outputs['Normal'], p.inputs['Normal'])
    L(src, ramp.inputs['Fac']); L(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    return m

# ---------------------------------------------------------------- materials
M_WALL = mat('wall', (0.30, 0.29, 0.27), 0.92, bump=(180, 0.08, 4))
M_TRIM = mat('trim', (0.42, 0.41, 0.39), 0.6)
M_CEIL = mat('ceil', (0.36, 0.35, 0.33), 0.95)
M_FLOOR = wood_mat('floor', (0.035, 0.018, 0.009), (0.16, 0.085, 0.04), plank=True, rough=0.42)
M_WALNUT = wood_mat('walnut', (0.03, 0.015, 0.008), (0.13, 0.065, 0.03), plank=False, rough=0.32)
M_DUVET = mat('duvet', (0.36, 0.34, 0.31), 0.88, sheen=0.7, bump=(900, 0.12, 2))
M_SHEET = mat('sheet', (0.52, 0.5, 0.47), 0.9, sheen=0.5)
M_HEAD = mat('headboard', (0.12, 0.11, 0.1), 0.95, sheen=0.5, bump=(300, 0.2, 3))
M_RUG = mat('rug', (0.09, 0.085, 0.08), 1.0, sheen=0.4, bump=(600, 0.4, 6))
M_BLACKMETAL = mat('blackmetal', (0.02, 0.02, 0.02), 0.35, metal=1.0)
M_TVBODY = mat('tvbody', (0.012, 0.012, 0.013), 0.4, metal=0.6)
M_FABRIC_DARK = mat('speakercloth', (0.02, 0.02, 0.022), 1.0, sheen=0.3, bump=(1500, 0.3, 2))
M_CERAMIC = mat('ceramic', (0.75, 0.73, 0.7), 0.25)
M_LEAF = mat('leaf', (0.03, 0.09, 0.03), 0.55, sheen=0.2)
M_POT = mat('pot', (0.25, 0.2, 0.17), 0.8)
M_CURTAIN = mat('curtain', (0.24, 0.22, 0.20), 0.95, sheen=0.6, bump=(700, 0.15, 2))
M_WINFRAME = mat('winframe', (0.55, 0.54, 0.52), 0.5)
M_CABLE = mat('cable', (0.015, 0.015, 0.015), 0.5)

# ---------------------------------------------------------------- room shell
X0, X1 = -1.9, 2.3          # side walls; +X wall carries the window (frame-left in camera)
RD0, RD1, RH = -1.85, 2.2, 2.6
box('floor', (X1 - X0 + 0.4, RD1 - RD0 + 0.4, 0.05), ((X0 + X1) / 2, (RD0 + RD1) / 2, -0.025), M_FLOOR)
box('ceiling', (X1 - X0 + 0.4, RD1 - RD0 + 0.4, 0.05), ((X0 + X1) / 2, (RD0 + RD1) / 2, RH + 0.025), M_CEIL)
box('wall_left', (0.1, RD1 - RD0 + 0.4, RH), (X0 - 0.05, (RD0 + RD1) / 2, RH / 2), M_WALL)
box('wall_back', (X1 - X0 + 0.4, 0.1, RH), ((X0 + X1) / 2, RD1 + 0.05, RH / 2), M_WALL)
wt = box('wall_tv', (X1 - X0 + 0.4, 0.1, RH), ((X0 + X1) / 2, RD0 - 0.05, RH / 2), M_WALL)
ww = box('wall_window', (0.1, RD1 - RD0 + 0.4, RH), (X1 + 0.05, (RD0 + RD1) / 2, RH / 2), M_WALL)
# skirting boards
box('skirt_tv', (X1 - X0, 0.015, 0.09), ((X0 + X1) / 2, RD0 + 0.0075, 0.045), M_TRIM)
box('skirt_l', (0.015, RD1 - RD0, 0.09), (X0 + 0.0075, (RD0 + RD1) / 2, 0.045), M_TRIM)
box('skirt_w', (0.015, RD1 - RD0, 0.09), (X1 - 0.0075, (RD0 + RD1) / 2, 0.045), M_TRIM)

# window in the TV wall, left of the TV as seen from the bed (+X side)
WIN = dict(x0=1.22, x1=2.1, z0=0.95, z1=2.2)
wx, wz = (WIN['x0'] + WIN['x1']) / 2, (WIN['z0'] + WIN['z1']) / 2
WX, WZ = WIN['x1'] - WIN['x0'], WIN['z1'] - WIN['z0']
cut = box('win_cut', (WX, 0.5, WZ), (wx, RD0 - 0.05, wz))
bm = wt.modifiers.new('win', 'BOOLEAN'); bm.object = cut; bm.operation = 'DIFFERENCE'
cut.hide_render = True; cut.hide_viewport = True
FW, FD = 0.055, 0.10
fy = RD0 - 0.05
for nm, sz, l in [
    ('wf_top', (WX + FW, FD, FW), (wx, fy, WIN['z1'] - FW / 2)),
    ('wf_bot', (WX + FW, FD, FW), (wx, fy, WIN['z0'] + FW / 2)),
    ('wf_a', (FW, FD, WZ), (WIN['x0'] + FW / 2, fy, wz)),
    ('wf_b', (FW, FD, WZ), (WIN['x1'] - FW / 2, fy, wz)),
    ('wf_mid', (0.035, FD * 0.7, WZ), (wx, fy, wz)),
]:
    box(nm, sz, l, M_WINFRAME, bevel=0.004)
box('sill', (WX + 0.12, 0.2, 0.03), (wx, RD0 + 0.06, WIN['z0'] - 0.015), M_TRIM, bevel=0.004)
M_GLASS = bpy.data.materials.new('glass'); M_GLASS.use_nodes = True
gp = next(n for n in M_GLASS.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
gp.inputs['Transmission Weight'].default_value = 1.0; gp.inputs['Roughness'].default_value = 0.02; gp.inputs['IOR'].default_value = 1.0
glass = box('glass', (WX - FW, 0.006, WZ - FW), (wx, fy - 0.02, wz), M_GLASS)
glass.visible_shadow = False

bpy.ops.mesh.primitive_plane_add(size=1, location=(1.6, -12.0, 4.2), rotation=(math.radians(90), 0, 0))
city = bpy.context.active_object; city.name = 'city'; city.scale = (30, 16, 1)
m = bpy.data.materials.new('city'); m.use_nodes = True; nt = m.node_tree
for n in list(nt.nodes):
    if n.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n)
out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 260
th = nt.nodes.new('ShaderNodeMath'); th.operation = 'LESS_THAN'; th.inputs[1].default_value = 0.035
band = nt.nodes.new('ShaderNodeMapRange'); band.clamp = True
band.inputs['From Min'].default_value = -0.08; band.inputs['From Max'].default_value = -0.16
lights = nt.nodes.new('ShaderNodeMath'); lights.operation = 'MULTIPLY'
lights2 = nt.nodes.new('ShaderNodeMath'); lights2.operation = 'MULTIPLY'; lights2.inputs[1].default_value = 5.0
cnz = nt.nodes.new('ShaderNodeTexNoise'); cnz.inputs['Scale'].default_value = 80
colr = nt.nodes.new('ShaderNodeValToRGB'); colr.color_ramp.elements[0].color = (1.0, 0.6, 0.28, 1); colr.color_ramp.elements[1].color = (0.8, 0.88, 1.0, 1)
sky = nt.nodes.new('ShaderNodeMapRange'); sky.inputs['From Min'].default_value = -0.1; sky.inputs['From Max'].default_value = 0.5
sky.inputs['To Min'].default_value = 0.03; sky.inputs['To Max'].default_value = 0.004
em = nt.nodes.new('ShaderNodeEmission'); em2 = nt.nodes.new('ShaderNodeEmission'); add = nt.nodes.new('ShaderNodeAddShader')
em2.inputs['Color'].default_value = (0.16, 0.22, 0.42, 1)
L = nt.links.new
L(tc.outputs['Object'], sep.inputs['Vector']); L(tc.outputs['Object'], vor.inputs['Vector'])
L(vor.outputs['Distance'], th.inputs[0]); L(sep.outputs['Y'], band.inputs['Value'])
L(th.outputs[0], lights.inputs[0]); L(band.outputs[0], lights.inputs[1]); L(lights.outputs[0], lights2.inputs[0])
L(tc.outputs['Object'], cnz.inputs['Vector']); L(cnz.outputs['Fac'], colr.inputs['Fac'])
L(colr.outputs['Color'], em.inputs['Color']); L(lights2.outputs[0], em.inputs['Strength'])
L(sep.outputs['Y'], sky.inputs['Value']); L(sky.outputs[0], em2.inputs['Strength'])
L(em.outputs[0], add.inputs[0]); L(em2.outputs[0], add.inputs[1]); L(add.outputs[0], out.inputs['Surface'])
city.data.materials.append(m)

# curtains on a rod 0.16 m off the wall; each panel stops just past the frame's outer edge
CY0 = RD0 + 0.16
def curtain(name, x0, x1, gather, seed):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=6, size=1)
    o = bpy.context.active_object; o.name = name
    rnd = random.Random(seed); ph = rnd.uniform(0, 6.28)
    for v in o.data.vertices:
        u = v.co.x + 0.5; h = v.co.y + 0.5
        x = x0 + (x1 - x0) * u
        depth = 0.045 * math.sin(u * math.pi * gather + ph) + 0.012 * math.sin(u * math.pi * gather * 2.7 + ph)
        sway = 0.02 * (1 - h) * math.sin(u * 3.1 + ph)
        v.co = Vector((x, CY0 + 0.045 + depth + sway, 0.03 + h * 2.42))
    o.modifiers.new('sol', 'SOLIDIFY').thickness = 0.005
    o.modifiers.new('ss', 'SUBSURF').levels = 1
    for f in o.data.polygons: f.use_smooth = True
    o.data.materials.append(M_CURTAIN)
    return o
curtain('curtain_a', WIN['x0'] - 0.36, WIN['x0'] + 0.03, 10, 1)
curtain('curtain_b', WIN['x1'] - 0.03, X1 - 0.02, 6, 2)
bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=X1 - WIN['x0'] + 0.45, location=((WIN['x0'] - 0.42 + X1) / 2, CY0, 2.48), rotation=(0, math.radians(90), 0))
bpy.context.active_object.data.materials.append(M_BLACKMETAL)
box('rod_bracket', (0.015, 0.17, 0.03), (WIN['x0'] - 0.4, RD0 + 0.085, 2.48), M_BLACKMETAL)

# ---------------------------------------------------------------- bed + sleeper
BED = dict(y0=0.15, y1=2.15, w=1.6)
box('bed_frame', (BED['w'] + 0.08, BED['y1'] - BED['y0'] + 0.04, 0.3), (0, (BED['y0'] + BED['y1']) / 2, 0.15), M_HEAD, bevel=0.01)
mattress = box('mattress', (BED['w'], BED['y1'] - BED['y0'] - 0.04, 0.24), (0, (BED['y0'] + BED['y1']) / 2, 0.42), M_SHEET, bevel=0.04)
box('headboard', (BED['w'] + 0.1, 0.08, 0.75), (0, BED['y1'] + 0.02, 0.85), M_HEAD, bevel=0.03)
box('rug', (2.4, 1.8, 0.012), (0.1, -0.6, 0.006), M_RUG, bevel=0.004)
helpers = []
for i, x in enumerate((-0.14, 0.13)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=1.05, location=(x + 0.02 * i, 0.92, 0.6), rotation=(math.radians(90), 0, math.radians(3 - 6 * i)))
    helpers.append(bpy.context.active_object)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=(0.0, 1.55, 0.62))
t = bpy.context.active_object; t.scale = (1.2, 1.0, 0.6); helpers.append(t)
for x, y in ((-0.11, 0.36), (0.16, 0.35)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(x, y, 0.66))
    f = bpy.context.active_object; f.scale = (1, 1, 1.5); helpers.append(f)
for h in helpers: h.hide_render = True
bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=80, size=1, location=(0, 1.05, 0.95))
duvet = bpy.context.active_object; duvet.name = 'duvet'; duvet.scale = (2.25, 1.95, 1)
bpy.ops.object.transform_apply(scale=True)
cl = duvet.modifiers.new('cloth', 'CLOTH')
cl.settings.quality = 8; cl.settings.mass = 0.6; cl.settings.tension_stiffness = 12; cl.settings.compression_stiffness = 12
cl.settings.shear_stiffness = 8; cl.settings.bending_stiffness = 1.2; cl.settings.air_damping = 2.0
cl.collision_settings.distance_min = 0.008
for o in [mattress] + helpers:
    o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = 0.01; o.collision.cloth_friction = 8
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0.001))
fl = bpy.context.active_object; fl.modifiers.new('col', 'COLLISION'); fl.hide_render = True
sc.frame_start = 1; sc.frame_end = 60
for f in range(1, 46): sc.frame_set(f)
ev = duvet.evaluated_get(bpy.context.evaluated_depsgraph_get())
newmesh = bpy.data.meshes.new_from_object(ev)
duvet.modifiers.clear(); duvet.data = newmesh
sc.frame_set(1)
duvet.modifiers.new('sol', 'SOLIDIFY').thickness = 0.03
duvet.modifiers.new('ss', 'SUBSURF').levels = 2
for f in duvet.data.polygons: f.use_smooth = True
duvet.data.materials.append(M_DUVET)
for o in helpers + [fl]: bpy.data.objects.remove(o)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0.38, 1.9, 0.66))
pil = bpy.context.active_object; pil.scale = (0.62, 0.36, 0.16); bpy.ops.object.transform_apply(scale=True)
pil.modifiers.new('ss', 'SUBSURF').levels = 3; pil.data.materials.append(M_DUVET)
# nightstand + warm lamp, camera-right and behind: a dim warm key on the duvet
box('nightstand', (0.45, 0.4, 0.5), (-1.12, 1.85, 0.25), M_WALNUT, bevel=0.01)
bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=0.2, location=(-1.12, 1.85, 0.82))
shade = bpy.context.active_object
ms = mat('shade', (0.9, 0.82, 0.7), 0.9); next(n for n in ms.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Subsurface Weight'].default_value = 0.5
shade.data.materials.append(ms); shade.visible_shadow = False
bpy.ops.object.light_add(type='POINT', location=(-1.12, 1.85, 0.8))
lamp = bpy.context.active_object; lamp.name = 'bedside'; lamp.data.energy = 8; lamp.data.color = (1.0, 0.62, 0.32); lamp.data.shadow_soft_size = 0.08

# ---------------------------------------------------------------- TV wall
TVX, TVZ = -0.12, 1.30
TW, TH, TD = 1.449, 0.832, 0.026      # 65-inch panel
TVY = RD0 + 0.045 + TD / 2             # flush wall mount
tv = box('tv_body', (TW, TD, TH), (TVX, TVY, TVZ), M_TVBODY, bevel=0.004)
box('tv_back', (TW * 0.62, 0.035, TH * 0.55), (TVX, TVY - 0.025, TVZ - 0.08), M_TVBODY, bevel=0.01)
bpy.ops.mesh.primitive_plane_add(size=1, location=(TVX, TVY + TD / 2 + 0.0008, TVZ), rotation=(math.radians(90), 0, math.radians(180)))
tvscreen = bpy.context.active_object; tvscreen.name = 'tv_screen'; tvscreen.scale = (TW - 0.012, TH - 0.012, 1)
# console below the TV
CW, CDp, CHt = 1.9, 0.42, 0.40
CY = RD0 + CDp / 2 + 0.01
box('console', (CW, CDp, CHt), (TVX, CY, 0.12 + CHt / 2), M_WALNUT, bevel=0.006)
for i in range(1, 4):
    box('console_groove', (0.004, 0.004, CHt - 0.06), (TVX - CW / 2 + i * CW / 4, CY + CDp / 2 + 0.001, 0.12 + CHt / 2), mat('groove', (0.01, 0.006, 0.004), 0.9))
for sx in (-1, 1):
    for sy in (-1, 1):
        box('console_leg', (0.025, 0.025, 0.12), (TVX + sx * (CW / 2 - 0.08), CY + sy * (CDp / 2 - 0.06), 0.06), M_BLACKMETAL)
CTOP = 0.12 + CHt
box('soundbar', (0.95, 0.10, 0.062), (TVX, CY + 0.06, CTOP + 0.031), M_FABRIC_DARK, bevel=0.012)
# books + candle on the right end, plant at the far corner
x = TVX - CW / 2 + 0.12
for i in range(4):
    h = random.uniform(0.025, 0.04)
    box('book', (0.26 - i * 0.015, 0.19, h), (x + 0.12, CY - 0.02, CTOP + sum([0.0]) + 0.0 + h / 2 + i * 0.035), mat('bk', random.choice([(0.35, 0.12, 0.08), (0.1, 0.16, 0.22), (0.6, 0.55, 0.45), (0.08, 0.08, 0.08)]), 0.7), bevel=0.002, rot=(0, 0, math.radians(random.uniform(-6, 6))))
bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=0.08, location=(x + 0.35, CY + 0.05, CTOP + 0.04))
bpy.context.active_object.data.materials.append(M_CERAMIC)
PX, PY = X0 + 0.32, RD0 + 0.3
bpy.ops.mesh.primitive_cylinder_add(radius=0.16, depth=0.36, location=(PX, PY, 0.18))
bpy.context.active_object.data.materials.append(M_POT)
for i in range(46):
    a = random.uniform(0, 6.28); r = random.uniform(0.05, 0.32); hh = random.uniform(0.45, 1.25)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(PX + math.cos(a) * r, PY + math.sin(a) * r * 0.8, hh))
    lf = bpy.context.active_object; lf.scale = (1.0, 0.32, 0.12); lf.rotation_euler = (random.uniform(-0.7, 0.7), random.uniform(-0.9, 0.9), a)
    lf.data.materials.append(M_LEAF)

# ---------------------------------------------------------------- MacBook, open on the console, left of the TV
with bpy.data.libraries.load(MACBOOK, link=False) as (src, dst):
    dst.objects = src.objects
mb_root = bpy.data.objects.new('MacBook', None); link(mb_root)
for o in dst.objects:
    if o is None: continue
    link(o)
    if o.parent is None: o.parent = mb_root
bpy.data.objects['yIwQWXMhgFCUjXk'].hide_render = True       # stray bounding box
bpy.data.objects['vttfLwUKvlhvIxZ'].hide_render = True       # lid logo: no logos
mb_root.scale = (0.01, 0.01, 0.01)
MAC_YAW = 194                                                 # turned a little towards the bed
mb_root.rotation_euler = (0, 0, math.radians(MAC_YAW))
MBX, MBY = TVX + 0.62, CY + 0.02
mb_root.location = (MBX, MBY, CTOP + 0.0107)
MAC_SCREEN = bpy.data.objects['VQmfhbMzfNAuKAD']
# USB-C cable from the laptop's left side, over the console's back edge, down behind it
bpy.context.view_layer.update()
side = Matrix.Rotation(math.radians(MAC_YAW), 3, 'Z') @ Vector((1, 0, 0))   # laptop's own +X
port = Vector((MBX, MBY, CTOP + 0.006)) + side * 0.181 + (Matrix.Rotation(math.radians(MAC_YAW), 3, 'Z') @ Vector((0, 0.06, 0)))
cu = bpy.data.curves.new('cable', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0024; cu.bevel_resolution = 3
sp = cu.splines.new('BEZIER'); pts = [port, port + side * 0.05, Vector((port.x + 0.12, RD0 + 0.03, CTOP + 0.004)), Vector((port.x + 0.15, RD0 + 0.02, CTOP - 0.25))]
sp.bezier_points.add(len(pts) - 1)
for bp, p in zip(sp.bezier_points, pts):
    bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
cab = bpy.data.objects.new('cable', cu); link(cab); cu.materials.append(M_CABLE)

# ---------------------------------------------------------------- iPhone
bpy.ops.import_scene.gltf(filepath=PHONE)
ph_objs = list(bpy.context.selected_objects)
ph_root = bpy.data.objects.new('iPhone', None); link(ph_root)
for o in ph_objs:
    if o.parent is None: o.parent = ph_root
PHONE_SCREEN = next(o for o in ph_objs if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('screen'))
for o in ph_objs:
    if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('apple_logo'):
        o.hide_render = True
    if o.type == 'MESH':
        for mm in o.data.materials:      # titanium: darker, more neutral than the model's desert tone
            if mm and mm.name.startswith(('metalframe', 'basecolor')):
                pp = next((n for n in mm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                if pp and not pp.inputs['Base Color'].is_linked:
                    pp.inputs['Base Color'].default_value = (0.09, 0.09, 0.095, 1)
ph_root.scale = [0.1632 / 1.684] * 3

# ---------------------------------------------------------------- screens
def screen_material(me, name, image_path, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for nn in list(nt.nodes):
        if nn.type != 'OUTPUT_MATERIAL': nt.nodes.remove(nn)
    out = next(nn for nn in nt.nodes if nn.type == 'OUTPUT_MATERIAL')
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'screenUV'
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.name = 'screen_tex'; tex.image = bpy.data.images.load(image_path); tex.extension = 'EXTEND'
    em = nt.nodes.new('ShaderNodeEmission'); em.name = 'screen_em'; em.inputs['Strength'].default_value = strength
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.05; gl.inputs['Color'].default_value = (0.035, 0.035, 0.035, 1)
    add = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(uvn.outputs['UV'], tex.inputs['Vector']); nt.links.new(tex.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs[0], add.inputs[0]); nt.links.new(gl.outputs[0], add.inputs[1]); nt.links.new(add.outputs[0], out.inputs['Surface'])
    me.materials.clear(); me.materials.append(m)
    return m

def uv_from_axes(obj, frame_inv, ui, vi, flip_u=False, flip_v=False, tilt_plane_n=None):
    bpy.context.view_layer.update()
    me = obj.data; mw = obj.matrix_world
    pts = [frame_inv @ (mw @ v.co) for v in me.vertices]
    def uv_of(p):
        return p[ui], p[vi]
    us = [p[ui] for p in pts]; vs = [p[vi] for p in pts]
    u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    uvl = me.uv_layers.new(name='screenUV')
    for loop in me.loops:
        p = pts[loop.vertex_index]
        a = (p[ui] - u0) / (u1 - u0); b = (p[vi] - v0) / (v1 - v0)
        uvl.data[loop.index].uv = (1 - a if flip_u else a, 1 - b if flip_v else b)

# Mac screen: in the laptop's own frame, u = local -X... use the lid plane: x across, the long in-plane axis up
bpy.context.view_layer.update()
mw = MAC_SCREEN.matrix_world
n = Vector((0, 0, 0))
for p in MAC_SCREEN.data.polygons: n += (mw.to_3x3() @ p.normal) * p.area
n.normalize()
u_axis = Matrix.Rotation(math.radians(MAC_YAW), 3, 'Z') @ Vector((-1, 0, 0))
u_axis = (u_axis - n * u_axis.dot(n)).normalized(); v_axis = n.cross(u_axis).normalized()
F = Matrix((u_axis, v_axis, n)).to_4x4()           # rows = axes -> projects world into (u, v, n)
uv_from_axes(MAC_SCREEN, F, 0, 1)
screen_material(MAC_SCREEN.data, 'mac_screen', os.path.join(TEX, 'mac_wall.png'), 1.4)
# TV: the plane's own UVs already run left->right, bottom->top as seen from the bed
tvscreen.data.uv_layers[0].name = 'screenUV'
screen_material(tvscreen.data, 'tv_screen', os.path.join(TEX, 'tv_lock.png'), 1.5)

# ---------------------------------------------------------------- camera: propped up in bed
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(cam); sc.camera = cam
cam.location = Vector((-0.38, 1.55, 1.04))
target = Vector((TVX + 0.55, RD0, 0.98))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = 30; cam.data.sensor_width = 36
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.2; cam.data.dof.aperture_blades = 7
cam.data.dof.focus_distance = (target - cam.location).length

# phone low and to the right, screen to the eye
bpy.context.view_layer.update()
fwd = (target - cam.location).normalized(); right = fwd.cross(Vector((0, 0, 1))).normalized(); up = right.cross(fwd)
ph_root.location = cam.location + fwd * 0.42 + right * 0.115 - up * 0.10
look = (cam.location - ph_root.location).normalized()
bpy.context.view_layer.update()
mw = PHONE_SCREEN.matrix_world
sn = Vector((0, 0, 0))
for p in PHONE_SCREEN.data.polygons: sn += (mw.to_3x3() @ p.normal) * p.area
sn.normalize()
SCREEN_SIGN = -1 if sn.x > 0 else 1
long_axis = (up * 0.92 + fwd * 0.38).normalized()
long_axis = (long_axis - look * long_axis.dot(look)).normalized()
side_ax = long_axis.cross(look)
M_target = Matrix((side_ax, long_axis, look)).transposed()
a = Vector((SCREEN_SIGN, 0, 0)); b = Vector((0, 0, 1)); c = a.cross(b)
M_model = Matrix((c, b, a)).transposed()
ph_root.rotation_euler = (M_target @ M_model.inverted()).to_euler()
bpy.context.view_layer.update()
uv_from_axes(PHONE_SCREEN, ph_root.matrix_world.inverted(), 1, 2, flip_u=(SCREEN_SIGN < 0))
screen_material(PHONE_SCREEN.data, 'phone_screen', os.path.join(TEX, 'phone_2.png'), 0.3)
ph_root.rotation_euler.rotate(Euler((0, math.radians(-6), 0)))

# ---------------------------------------------------------------- light
d = Vector((-0.55, 0.72, -0.42)).normalized()        # moonlight in through the window, towards the bed
bpy.ops.object.light_add(type='SUN')
moon = bpy.context.active_object; moon.name = 'moon'
moon.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
moon.data.energy = 3.0; moon.data.color = (0.55, 0.68, 1.0); moon.data.angle = math.radians(1.5)
world = bpy.data.worlds.new('night'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.006, 0.012, 1)

# ---------------------------------------------------------------- render settings
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
sc.cycles.samples = 160; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 8; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.blur_glossy = 1.0
sc.render.resolution_x = 1920; sc.render.resolution_y = 1080; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = 2.3
sc.render.fps = 24
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
