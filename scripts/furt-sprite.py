"""Render a basalt cluster from an isometric camera."""
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 36
scene.cycles.use_denoising = False
scene.render.resolution_x = 144
scene.render.resolution_y = 144
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.world.color = (.15, .16, .20)

basalt = bpy.data.materials.new('Basalt')
basalt.diffuse_color = (.115, .16, .17, 1)
lichen = bpy.data.materials.new('Flechten')
lichen.diffuse_color = (.19, .23, .15, 1)

for index, (x, y, height, radius) in enumerate((
    (-.39, .03, .76, .25), (.08, .03, 1.15, .28),
    (.47, .12, .68, .18), (.11, -.40, .49, .24), (-.29, .41, .47, .21)
)):
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=radius * 1.13, radius2=radius * .82,
                                  depth=height, location=(x, y, height / 2))
    stone = bpy.context.object
    stone.rotation_euler = (index * .035, .06 - index * .035, index * .36)
    stone.data.materials.append(basalt)
    stone.data.materials.append(lichen)
    stone.data.polygons[-1].material_index = index % 2

bpy.ops.object.camera_add(location=(4, -4, 3.45))
scene.camera = bpy.context.object
scene.camera.rotation_euler = (Vector((0, 0, .45)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 2.25

for position, watts, color in (((-2, -3, 5), 110, (1, .84, .68)), ((2, 4, 2), 82, (.55, .74, 1))):
    bpy.ops.object.light_add(type='AREA', location=position)
    lamp = bpy.context.object
    lamp.data.energy = watts
    lamp.data.color = color
    lamp.data.shape = 'DISK'
    lamp.data.size = 3
    lamp.rotation_euler = (Vector((0, 0, .45)) - lamp.location).to_track_quat('-Z', 'Y').to_euler()

scene.render.filepath = str(Path(__file__).resolve().parents[1] / 'assets' / 'furt-basalt.png')
bpy.ops.render.render(write_still=True)
