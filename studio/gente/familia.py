"""Choque de palmas. El niño se agacha, su mamá ofrece la mano y él toma impulso."""

from math import atan2, exp
from types import SimpleNamespace

from mathutils import Quaternion, Vector as V

FAMILY_FRAMES = 73


def _ramp(frame, a, b):
    x = min(1, max(0, (frame - a) / (b - a)))
    return x * x * (3 - 2 * x)


def _stance(h, x, y, bend):
    # Dibujar las piernas a partir de los mismos tobillos evita el patinaje
    # al mover el peso del cuerpo de una pierna a la otra.
    pelvis = h.get("Pelvis")
    mat = pelvis.matrix.copy()
    mat.translation += h.rig.matrix_world.inverted().to_3x3() @ V((x, y, -bend))
    pelvis.matrix = mat
    h.update()
    child = h.name == "Peque"
    for side, d in [("L ", 1), ("R ", -1)]:
        foot = side + "Foot"
        target = (d * 0.148, 0, 0.088) if child else (d * 0.191, -0.003, 0.109)
        h.ik(side + "Thigh", side + "Calf", foot, target, (d * 0.27, -1, 0))
        basis = h.rig.matrix_world.to_quaternion()
        adjust = h.rest[foot] @ h.get(foot).matrix.to_quaternion().inverted()
        h.rotate(foot, basis @ adjust @ basis.inverted())
        h.rotate(foot, h.rot(0, 0, d * 7))


def _palm(h, side, goal, tips, pole, inward):
    # Posicionar la muñeca en la escena compartida. La inclinación de los
    # dedos y la normal de la palma determinan la orientación final de la mano.
    local = h.turn.inverted()
    wrist = local @ (goal - h.base)
    h.arm(side, wrist, pole, local @ tips, 0)
    s = side + " "
    axis = (h.pos(s + "Finger2") - h.pos(s + "Hand")).normalized()
    surface = (h.pos(s + "Finger4") - h.pos(s + "Finger1")).cross(axis).normalized()
    if side == "R":
        surface.negate()
    target = local @ V(inward)
    target = (target - axis * target.dot(axis)).normalized()
    roll = atan2(axis.dot(surface.cross(target)), surface.dot(target))
    h.rotate(s + "Hand", Quaternion(axis, roll))
    # Los dedos del FBX de reposo están ligeramente recogidos. Extenderlos
    # en abanico evita que las puntas atraviesen la palma del compañero.
    for i in range(1, 5):
        digit = s + "Finger" + str(i)
        finger = axis - 0.058 * target + local @ V((0, (i - 2.5) * 0.065, 0))
        h.aim(digit, digit + "1", finger)
        h.aim(digit + "1", digit + "2", finger)
    thumb = s + "Finger0"
    direction = axis - 0.45 * target + local @ V((0, -0.99, 0))
    h.aim(thumb, thumb + "1", direction)
    h.aim(thumb + "1", thumb + "2", direction)


def celebrate(context, t):
    """Muestreo absoluto. Contacto en los cuadros 56 y 57 de 0 a 72."""
    h = SimpleNamespace(**context)
    f = t * (FAMILY_FRAMES - 1)

    def rise(a, b):
        return _ramp(f, a, b)

    def beat(a, b, c):
        return rise(a, b) - rise(b, c)

    child = h.name == "Peque"
    if child:
        # Mira a su mamá, reúne impulso flexionando rodillas y estira el
        # brazo al salir del punto más bajo. El otro brazo festeja después.
        turn = rise(3, 21)
        offer = rise(17, 39)
        dip = beat(34, 47, 55)
        reach = rise(47, 56)
        recoil = rise(57, 67)
        cheers = rise(55, 70)
        bob = beat(5, 14, 22)
        action = reach - recoil
        _stance(
            h,
            -0.012 + 0.032 * turn - 0.041 * dip + 0.014 * action,
            0.002 - 0.018 * action,
            0.014 + 0.015 * bob + 0.057 * dip - 0.009 * action + 0.021 * beat(57, 61, 69),
        )
        h.rotate("Spine1", h.rot(-3 + 7 * dip - 4 * cheers, 3 - 9 * dip + 6 * action, 5))
        h.rotate("Spine2", h.rot(-3 * bob, 2 - 2 * cheers, -5 * dip + 4 * action))
        h.rotate(
            "Head",
            h.rot(-7 - 9 * turn + 9 * offer - 7 * cheers, -6, 9 + 30 * turn - 14 * offer + 6 * cheers),
        )
        h.rotate("L Clavicle", h.rot(0, -3 - 10 * offer - 5 * reach, -8))
        h.rotate("R Clavicle", h.rot(0, 2 + 16 * cheers, -3))
        goal = V((
            -0.117 - 0.033 * offer - 0.012 * dip + 0.1166 * reach - 0.098 * recoil,
            -0.122 - 0.070 * offer - 0.014 * dip + 0.014 * recoil - 0.03 * bob,
            1.011 + 0.204 * offer - 0.072 * dip + 0.098 * reach - 0.091 * recoil + 0.042 * bob,
        ))
        tips = V((0.018 + 0.018 * dip + 0.00065 * reach, -0.044 + 0.037 * offer, 0.09))
        _palm(h, "L", goal, tips, (1, -0.09, -0.65), (1, -0.28 * (1 - reach), 0))
        h.arm(
            "R",
            (
                -0.281 - 0.054 * turn - 0.034 * cheers,
                -0.234 + 0.128 * cheers,
                1.008 + 0.164 * turn - 0.184 * dip + 0.277 * cheers,
            ),
            (-1, 0.18, -1),
            (-0.018, -0.067 + 0.043 * cheers, 0.03 + 0.059 * cheers),
            3 + 8 * turn,
            -0.13 - 0.76 * cheers,
        )
        look = 9 + 6 * beat(1, 10, 21) - 10 * offer + 7 * cheers
        glance = -5 + 12 * offer - 11 * cheers
        joy = 0.16 + 0.38 * turn + 0.48 * rise(49, 65)
    else:
        # La madre le ofrece la palma primero. Su codo absorbe el contacto
        # y cede un instante después de que el niño lleva el brazo hacia atrás.
        nod = beat(4, 11, 18)
        offer = rise(9, 31)
        ready = beat(24, 38, 54)
        reach = rise(43, 56)
        recoil = rise(58, 72)
        brace = reach - recoil
        answer = beat(57, 64, 72)
        _stance(
            h,
            0.005 - 0.022 * offer - 0.018 * brace,
            -0.008 * offer - 0.003 * brace,
            0.011 + 0.008 * nod + 0.019 * offer + 0.008 * brace,
        )
        h.rotate("Spine1", h.rot(4 + 3 * offer + 2 * nod, -1 - 3 * brace, -6))
        h.rotate("Spine2", h.rot(3 * brace, 3 * answer, -4 * brace))
        h.rotate(
            "Head", h.rot(11 + 9 * nod - 4 * brace + 4 * answer, 5, -31 + 14 * ready + 17 * brace)
        )
        h.rotate("R Clavicle", h.rot(0, 4 * offer, 4 * brace))
        goal = V((
            0.143 - 0.047 * offer - 0.0586 * reach + 0.096 * recoil + 0.012 * answer,
            -0.095 - 0.097 * offer - 0.021 * ready + 0.022 * recoil,
            1.126 + 0.209 * offer + 0.016 * ready - 0.038 * reach - 0.047 * recoil,
        ))
        tips = V((-0.03 + 0.00935 * reach, -0.057 + 0.05 * offer, 0.10))
        _palm(h, "R", goal, tips, (-1, 0.14, -1.4), (-1, -0.25 * (1 - reach), 0))
        h.arm(
            "L",
            (
                0.253 + 0.034 * ready,
                -0.079 + 0.063 * offer - 0.126 * answer,
                1.014 + 0.031 * brace + 0.115 * answer,
            ),
            (0.83, 0.95, -0.26),
            (-0.034, -0.036 - 0.03 * answer, -0.066 + 0.082 * answer),
            3 + 8 * offer,
            -0.11,
        )
        look = -12 + 9 * ready + 8 * brace
        glance = 4 + 7 * ready
        joy = 0.22 + 0.29 * nod + 0.28 * offer + 0.54 * answer
    blink = exp(-(((f - (26 if child else 15)) / 1.12) ** 2))
    for eye in ("LEye", "REye"):
        h.rotate(eye, h.rot(glance, 0, look))
        for end, amplitude in (("Top", -0.52), ("Bottom", 0.23)):
            lid = h.get(eye + "Blink" + end)
            basis = h.rig.matrix_world.to_quaternion() @ lid.matrix.to_quaternion()
            lid.location += basis.inverted() @ V((0, 0, amplitude * blink))
    h.smile(joy)
    h.rotate("MJaw", h.rot(-2.8 * (1 - joy), 0, 0))
