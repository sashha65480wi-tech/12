extends Node2D

@onready var player: CharacterBody2D = $CharacterBody2D
@onready var hero: Sprite2D = $CharacterBody2D/Sprite2D
var steps := 0.0

func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	hero.texture = preload("res://guard.png")
	hero.hframes = 2
	player.position = Vector2(40, 40)
	var camera := Camera2D.new()
	camera.zoom = Vector2(4, 4)
	player.add_child(camera)
	camera.make_current()
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = 496
	camera.limit_bottom = 272
	var hit := CollisionShape2D.new()
	var box := RectangleShape2D.new()
	box.size = Vector2(10, 10)
	hit.shape = box
	player.add_child(hit)
	build_factory()
	make_hud()

func _physics_process(delta: float) -> void:
	if ended:
		return
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	player.velocity = direction * 64.0
	player.move_and_slide()
	if direction.x != 0:
		hero.flip_h = direction.x < 0
	steps += delta * 7.0
	hero.frame = 0 if player.velocity.is_zero_approx() else int(steps) % 2
	flashlight(delta)
	collect()
	if not ended:
		chase(delta)


const PLAN := [
	"###############################",
	"#.........#.........#.........#",
	"#.P....F..#....B....#..T....F.#",
	"#.........#.........#.........#",
	"#..###.........###.....####...#",
	"#.........#.........#.........#",
	"#.....G...#..T......#....G....#",
	"#.........#.........#.........#",
	"#####..#######...#######..#####",
	"#.........#.........#.........#",
	"#....T....#....M....#.....B...#",
	"#.........#.........#.........#",
	"#..###.......#####......###...#",
	"#.........#.........#.........#",
	"#..F...B..#..G...T..#..G...E..#",
	"#.........#.........#.........#",
	"###############################"
]
var grid := AStarGrid2D.new()

func center(cell: Vector2i) -> Vector2:
	return Vector2(cell) * 16.0 + Vector2(8, 8)

func build_factory() -> void:
	var tiles := TileMapLayer.new()
	tiles.modulate = Color("#748aa9")
	tiles.z_index = -2
	add_child(tiles)
	var kit := TileSet.new()
	kit.tile_size = Vector2i(16, 16)
	kit.add_physics_layer()
	tiles.tile_set = kit
	for tex in [preload("res://floor.png"), preload("res://wall.png")]:
		var atlas := TileSetAtlasSource.new()
		atlas.texture = tex
		atlas.texture_region_size = kit.tile_size
		var id := kit.get_source_count()
		kit.add_source(atlas, id)
		atlas.create_tile(Vector2i.ZERO)
		if id == 1:
			var brick := atlas.get_tile_data(Vector2i.ZERO, 0)
			brick.add_collision_polygon(0)
			brick.set_collision_polygon_points(0, 0, PackedVector2Array([
				Vector2(-8,-8), Vector2(8,-8), Vector2(8,8), Vector2(-8,8)]))
	grid.region = Rect2i(0, 0, PLAN[0].length(), PLAN.size())
	grid.cell_size = Vector2(16, 16)
	grid.offset = Vector2(8, 8)
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	grid.update()
	for y in range(PLAN.size()):
		for x in range(PLAN[y].length()):
			var c := Vector2i(x, y)
			var mark: String = PLAN[y][x]
			var wall := mark == "#"
			tiles.set_cell(c, int(wall), Vector2i.ZERO)
			grid.set_point_solid(c, wall)
			if mark == "P":
				player.position = center(c)
			place(mark, center(c))

func item(tex: Texture2D, at: Vector2) -> Sprite2D:
	var icon := Sprite2D.new()
	icon.position = at
	icon.texture = tex
	icon.z_index = -1
	add_child(icon)
	return icon

func place(mark: String, at: Vector2) -> void:
	match mark:
		"T": item(preload("res://tree.png"), at)
		"G": item(preload("res://gift.png"), at)
		"F": fuses.append(item(preload("res://fuse.png"), at))
		"B": cells.append(item(preload("res://battery.png"), at))
		"E": door = item(preload("res://exit.png"), at)
		"M": bear = item(preload("res://bear.png"), at)

var fuses: Array[Sprite2D] = []
var cells: Array[Sprite2D] = []
var door: Sprite2D
var bear: Sprite2D
var ended := false

func collect() -> void:
	for group in [fuses, cells]:
		for obj in group:
			if obj.visible and player.position.distance_to(obj.position) < 12:
				obj.hide()
				if obj in cells:
					charge = 100.0
	var left := 0
	for fuse in fuses:
		if fuse.visible:
			left += 1
	hud.text += "     •     Предохранители  %d/3" % (3 - left)
	door.modulate = Color.SPRING_GREEN if left == 0 else Color.SALMON
	if left == 0:
		hud.text += "     •     К выходу на юго-востоке!"
	if player.position.distance_to(door.position) < 13:
		if left == 0:
			finish(true)
		else:
			hud.text += "     •     Заперто"

func finish(won: bool) -> void:
	ended = true
	hud.text = "Ворота открыты. Вы спаслись!" if won else "Медведь вас догнал"
	hud.text += "     •     Enter — ещё раз"

func _unhandled_key_input(event: InputEvent) -> void:
	if ended and event.is_action_pressed("ui_accept"):
		get_tree().reload_current_scene()

var charge := 100.0
var lit := false
var aim := Vector2.RIGHT
var cone := PackedVector2Array()
var hud := Label.new()

func make_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(hud)
	hud.position = Vector2(18, 14)
	var backing := StyleBoxFlat.new()
	backing.bg_color = Color("#071529ed")
	backing.set_content_margin_all(9.0)
	backing.border_width_left = 4
	backing.border_color = Color("#85f1ce")
	hud.add_theme_stylebox_override("normal", backing)
	hud.add_theme_color_override("font_color", Color("#dcffef"))
	hud.add_theme_font_size_override("font_size", 20)
	hud.add_theme_constant_override("outline_size", 7)
	hud.add_theme_color_override("font_outline_color", Color("#081327"))

func ray_end(angle: float) -> Vector2:
	var end := player.position + Vector2.from_angle(angle) * 115.0
	var query := PhysicsRayQueryParameters2D.create(player.position, end)
	query.exclude = [player.get_rid()]
	var hit := get_world_2d().direct_space_state.intersect_ray(query)
	return hit.get("position", end)

func flashlight(delta: float) -> void:
	aim = player.get_local_mouse_position().normalized()
	lit = Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and charge > 0.0
	if lit:
		charge = maxf(0.0, charge - 6.0 * delta)
	elif not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		charge = minf(100.0, charge + 2.0 * delta)
	hud.text = "Фонарь  %d%%" % int(charge)
	cone.clear()
	if lit:
		cone.append(player.position)
		for i in range(-18, 19):
			cone.append(ray_end(aim.angle() + i * 0.03))
	queue_redraw()

func _draw() -> void:
	decorate()
	for i in range(10, 0, -1):
		draw_circle(player.position, i * 3, Color(0.8, 0.9, 1, 0.016))
	if cone.size() > 2:
		draw_colored_polygon(cone, Color(1, 0.9, 0.5, 0.32))

var target := Vector2.ZERO

func chase(delta: float) -> void:
	var toward := bear.position - player.position
	var in_cone := aim.dot(toward.normalized()) >= cos(0.54)
	var frozen := lit and in_cone and toward.length() <= 115.0
	if frozen:
		var edge := ray_end(toward.angle())
		frozen = player.position.distance_to(edge) + 0.01 >= toward.length()
	bear.modulate = Color.SKY_BLUE if frozen else Color.WHITE
	if frozen:
		hud.text += "     •     Замер"
	else:
		if target == Vector2.ZERO or bear.position == target:
			var start := Vector2i(bear.position / 16.0)
			var goal := Vector2i(player.position / 16.0)
			var path := grid.get_point_path(start, goal)
			target = path[1] if path.size() > 1 else player.position
		bear.position = bear.position.move_toward(target, 39.0 * delta)
	if player.position.distance_to(bear.position) < 11.0:
		finish(false)

# Светящиеся лампы и гирлянды цехов
func glow(pos: Vector2, radius: float, color: Color) -> void:
	for i in range(10, 0, -1):
		draw_circle(pos, radius * float(i) / 10.0, Color(color, 0.045))

func decorate() -> void:
	var lamps := [Color("#ffb448"), Color("#5ffbdb"), Color("#ff6879")]
	for y in [0, 8]:
		for x in [0, 10, 20]:
			var corner := Vector2(x, y) * 16.0
			for i in range(17):
				var at := corner + Vector2(18 + i * 8, 13 + 4 * sin(PI * (i % 8) / 8.0))
				draw_line(at, at + Vector2(8, 0), Color("#152036"), 1)
				if PLAN[y][x + 1 + int(i / 2.0)] == "#":
					var lamp: Color = lamps[(i + x + y) % 3]
					glow(at, 9.0, lamp)
					draw_rect(Rect2(at, Vector2(2, 3)), lamp)
			var n := 1 + int(x / 10.0) + 3 * int(y / 8.0)
			draw_string(ThemeDB.fallback_font, corner + Vector2(18, 30), "0" + str(n), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#59758a"))
	for pos in [Vector2(88, 136), Vector2(232, 136), Vector2(392, 136)]:
		for i in range(6):
			draw_line(pos + Vector2(i*5-8,-2), pos + Vector2(i*5-11,2), Color("#bd914a"), 2)
	for obj in fuses:
		if obj.visible:
			glow(obj.position, 18, Color("#ffad48"))
	for obj in cells:
		if obj.visible:
			glow(obj.position, 17, Color("#3dffd4"))
	glow(door.position, 23, door.modulate)
	glow(bear.position, 18, Color("#6fe5ff") if bear.modulate != Color.WHITE else Color("#ff3848"))
