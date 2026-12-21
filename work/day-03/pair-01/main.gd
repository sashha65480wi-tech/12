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
	var hit := CollisionShape2D.new()
	var box := RectangleShape2D.new()
	box.size = Vector2(10, 10)
	hit.shape = box
	player.add_child(hit)

func _physics_process(delta: float) -> void:
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	player.velocity = direction * 64.0
	player.move_and_slide()
	if direction.x != 0:
		hero.flip_h = direction.x < 0
	steps += delta * 7.0
	hero.frame = 0 if player.velocity.is_zero_approx() else int(steps) % 2

func _draw() -> void:
	for i in range(-40, 41):
		draw_line(Vector2(i*16,-640), Vector2(i*16,640), Color("#697583"))
		draw_line(Vector2(-640,i*16), Vector2(640,i*16), Color("#697583"))
