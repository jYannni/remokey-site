# A sunset over the sea, rendered as the "video" the TV plays.
import bpy, math, sys
out = sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; nt = w.node_tree
sky = nt.nodes.new('ShaderNodeTexSky')
types = [i.identifier for i in bpy.types.ShaderNodeTexSky.bl_rna.properties['sky_type'].enum_items]
print('SKYTYPES', types)
sky.sky_type = next(t for t in types if t in ('MULTIPLE_SCATTERING','NISHITA','SINGLE_SCATTERING'))
for prop, val in (('sun_elevation', math.radians(2.2)), ('sun_rotation', math.radians(0)), ('altitude', 30.0), ('air_density', 1.2), ('aerosol_density', 2.5), ('dust_density', 2.5), ('ozone_density', 1.0)):
    if hasattr(sky, prop): setattr(sky, prop, val)
bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = 0.5
nt.links.new(sky.outputs[0], bg.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
sea = bpy.context.active_object
oc = sea.modifiers.new('ocean', 'OCEAN'); oc.geometry_mode = 'GENERATE'; oc.resolution = 14; oc.spatial_size = 120; oc.wave_scale = 1.4; oc.choppiness = 1.2; oc.repeat_x = 4; oc.repeat_y = 4
sea.location = (-240, -240, 0)
m = bpy.data.materials.new('water'); m.use_nodes = True
p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
p.inputs['Base Color'].default_value = (0.005, 0.02, 0.03, 1); p.inputs['Roughness'].default_value = 0.04
p.inputs['Transmission Weight'].default_value = 0.0; p.inputs['IOR'].default_value = 1.33
sea.data.materials.append(m)
for f in sea.data.polygons: f.use_smooth = True
bpy.ops.mesh.primitive_plane_add(size=60000, location=(0, 0, -0.4))
far = bpy.context.active_object; far.data.materials.append(m)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, 0, 3.2); cam.rotation_euler = (math.radians(89.2), 0, math.radians(-6)); cam.data.lens = 38
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = 96
sc.render.resolution_x = 1920; sc.render.resolution_y = 1080
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['look'].enum_items] else 'None'
sc.view_settings.exposure = 0.0
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
