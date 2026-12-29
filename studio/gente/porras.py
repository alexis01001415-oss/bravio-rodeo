"""Poses de los cuatro personajes que rodean la pista. Tiempo absoluto de la monta."""

from math import atan2, exp, pi, sin, tanh
from types import SimpleNamespace

from mathutils import Matrix, Quaternion, Vector

from monta import ease, motor

SIDES = (("L", 1), ("R", -1))


def beats(t, *centers, width):
    return sum(exp(-(((t - center) / width) ** 2)) for center in centers)


def stance(a, shift, depth, bend, lift=0):
    # Las piernas de estos FBX nacen de Spine. Fijar ambos tobillos antes de
    # desplazar la pelvis permite cargar el peso sin que resbalen los zapatos.
    ankles = []
    for side, d in SIDES:
        goal = a.pos(side + " Foot")
        goal.x = 0.164 * d
        goal.y -= 0.036 * d
        goal.z += lift
        ankles.append(goal)
    hip = a.get("Pelvis")
    basis = hip.matrix.copy()
    offset = Vector((shift, depth, lift - 0.019 - bend))
    basis.translation += a.rig.matrix_world.inverted().to_3x3() @ offset
    hip.matrix = basis
    a.update()
    for (side, d), goal in zip(SIDES, ankles):
        foot = side + " Foot"
        a.ik(side + " Thigh", side + " Calf", foot, goal, (0.17 * d, -1, 0))
        ankle = a.get(foot)
        ankle.matrix = Matrix.LocRotScale(ankle.head, a.rest[foot], None)
    a.update()


def gaze(a, trunk, face, blink, cheer):
    # Repartir el giro entre pecho y cuello mantiene la cabeza orientada
    # hacia la pista incluso en las dos flexiones de cada salto.
    for bone, amount in (("Spine1", 0.6), ("Spine2", 0.4)):
        a.rotate(bone, a.rot(*(v * amount for v in trunk)))
    a.rotate("Head", a.rot(*(v - k for v, k in zip(face, trunk))))
    a.smile(cheer)
    for side, _ in SIDES:
        eye = side + "Eye"
        a.rotate(eye, a.rot(0.11 * face[0], 0, 0.12 * face[2]))
        for end, dz in (
            ("EyeBlinkTop", -0.93 * blink),
            ("EyeBlinkBottom", 0.24 * blink),
            ("InnerEyebrow", 0.31 * cheer),
        ):
            label = side + end
            if a.rig.pose.bones.get(a.prefix + label):
                bone = a.get(label)
                local = bone.matrix.to_quaternion().inverted() @ a.get("Head").matrix.to_quaternion()
                z = a.rest["Head"].inverted() @ Vector((0, 0, dz))
                bone.location += local @ z
    a.update()


def hand(a, side, wrist, pole, fingers, normal, curl, follow=0, thumb=0):
    a.ik(side + " UpperArm", side + " Forearm", side + " Hand", wrist, pole)
    forearm = (a.pos(side + " Hand") - a.pos(side + " Forearm")).normalized()
    index = Vector(fingers).normalized().lerp(forearm, follow).normalized()
    a.aim(side + " Hand", side + " Finger2", index)
    transverse = a.pos(side + " Finger4") - a.pos(side + " Finger1")
    current = transverse.cross(index).normalized()
    if side == "R":
        current.negate()
    target = Vector(normal)
    target = (target - index * target.dot(index)).normalized()
    roll = atan2(index.dot(current.cross(target)), current.dot(target))
    a.rotate(side + " Hand", Quaternion(index, roll))
    # Orientar primero la palma y después flexionar los dedos en sus ejes
    # locales. Así se puede resolver toda la cadena con una sola actualización.
    axis = index.cross(Vector(normal)).normalized()
    world = a.rig.matrix_world.to_quaternion()
    if thumb:
        a.rotate(side + " Finger0", a.q(axis, thumb))
    for digit, fraction in enumerate((0.89, 0.97, 1.0, 1.045), 1):
        for end, angle in zip(("", "1", "2"), (52, 68, 39)):
            bone = a.get(f"{side} Finger{digit}{end}")
            local = (world @ bone.matrix.to_quaternion()).inverted() @ axis
            bone.rotation_mode = "QUATERNION"
            bone.rotation_quaternion @= a.q(local, fraction * curl * angle)
    a.update()


def console(a, t, roll, pitch, spin, jolt):
    # Dos comprobaciones del mando. La mano derecha permanece en el pomo
    # rojo y la izquierda pasa del regulador exterior al de en medio.
    check = 1 - ease(t, 0.035, 0.155) + beats(t, 0.568, 0.927, width=0.054)
    adjust = ease(t, 0.485, 0.575) - ease(t, 0.848, 0.929)
    shift = 0.016 * sin(2.8 * pi * t) + 0.012 * spin
    stance(a, shift, -0.011, 0.005 + 0.006 * jolt)
    gaze(
        a,
        (10 + 5 * check + 2 * jolt, -2 + 3 * spin, 19 - 14 * check + 2 * roll),
        (-9 + 41 * check - 3 * pitch, -2 + 3 * roll, 57 - 46 * check + 4 * spin),
        beats(t, 0.11, 0.536, 0.92, width=0.011),
        0.1 + 0.27 * jolt,
    )
    hand(a, "R", (-0.191, -0.394, 1.221), (-0.5, 0.6, -1),
         (0.137, -1, -0.022), (0.29, 0, -1), 0.63)
    a.rotate("R Finger0", a.rot(0, 1, -17))
    cross = 4 * adjust * (1 - adjust)
    hand(a, "L", (0.231 - 0.105 * adjust, -0.325, 1.147 + 0.047 * cross),
         (0.6, 0.65, -1), (-0.04, -1, -0.18), (-0.48, 0, -1), 0.26 - 0.15 * cross)


def jumper(a, t, roll, pitch, spin, jolt):
    # Preparación, vuelo y absorción de dos saltos de distinta altura.
    air = 0
    crouch = 0
    for peak, height, half in ((0.401, 0.121, 0.024), (0.794, 0.09, 0.021)):
        x = (t - peak) / half
        air += height * max(0, 1 - x * x)
        crouch += 0.068 * beats(t, peak - half - 0.031, width=0.025)
        crouch += 0.054 * beats(t, peak + half + 0.022, width=0.022)
    wave = sin(5.4 * pi * t + 0.48)
    cheer = ease(t, 0.181, 0.277) - ease(t, 0.899, 1)
    stance(a, 0.044 * wave, 0.009 + crouch * 0.52, crouch + 0.005 * jolt, air)
    gaze(
        a, (-4 + 125 * crouch - 3 * pitch, -7 * wave + 4 * spin, 6 * roll + 4 * wave),
        (-11 - 4 * pitch + 7 * jolt, -5 * wave, 3 + 6 * spin),
        beats(t, 0.156, 0.615, width=0.011), 0.3 + 0.47 * cheer + 0.26 * jolt,
    )
    for side, d in SIDES:
        sweep = sin(9.5 * pi * t + 1.45 * d)
        high = 0.3 + 0.28 * cheer + 0.21 * sweep + 1.68 * air - 3.1 * crouch
        a.rotate(side + " Clavicle", a.rot(0, -d * (13 + 14 * high), d * -3))
        target = a.pos(side + " UpperArm") + Vector(
            (d * (0.3 - 0.197 * high) + 0.05 * roll, -0.151 + 0.11 * high, 0.09 + 0.353 * high)
        )
        hand(a, side, target, (d, 0.37, -0.41),
             (0.26 * d + 0.48 * sweep, -0.27 + spin * 0.17, 1), (-0.21 * d, -1, 0),
             0.12 - 0.087 * sweep, 0.56)


def fist(a, t, roll, pitch, spin, jolt):
    # Dos puñetazos al aire seguidos de una pausa y una nueva ráfaga.
    punch = beats(t, 0.309, 0.453, 0.707, 0.842, width=0.047)
    back = beats(t, 0.243, 0.387, 0.635, 0.776, width=0.038)
    shift = sin(3.8 * pi * t - 0.55)
    stance(a, 0.035 * shift, 0.02 * back, 0.044 * back + 0.009 * jolt)
    gaze(
        a, (8 * back - 6 * punch, 9 * punch - 5 * shift, 5 + 9 * punch + 5 * spin),
        (-9 + 6 * back - 6 * pitch, -6 + 4 * roll, 6 + 7 * spin),
        beats(t, 0.065, 0.505, 0.88, width=0.01), 0.25 + 0.6 * punch + 0.13 * jolt,
    )
    a.rotate("R Clavicle", a.rot(0, 12 + 17 * punch, -6 * back))
    wrist = a.pos("R UpperArm") + Vector(
        (-0.095 - 0.07 * punch + 0.045 * spin, -0.258 + 0.133 * punch, 0.097 + 0.38 * punch)
    )
    hand(a, "R", wrist, (-1, 0.28, -0.35), (0.14, -0.25 - back * 0.34, 1),
         (1, -0.26, 0), 0.97, 0.7)
    counter = sin(6 * pi * t)
    wrist = a.pos("L UpperArm") + Vector(
        (-0.08 + 0.108 * punch, -0.342 + 0.06 * counter, -0.184 + 0.102 * back + 0.059 * counter)
    )
    hand(a, "L", wrist, (1, 0.91, -0.65), (-0.69, -0.55, 0.63 + back * 0.3),
         (-0.66, 0.56, -0.48), 0.77 + 0.16 * punch, 0.65)


def clap(a, t, roll, pitch, spin, jolt):
    # Las muñecas comparten destino y eje durante cada aplauso. Las manos
    # suben entre ráfagas y se abren hacia la pista después del último golpe.
    beat = beats(t, 0.114, 0.213, 0.292, 0.372, 0.543, 0.625, 0.702, 0.784, width=0.022)
    hit = min(1, 1.047 * beat)
    level = ease(t, 0.352, 0.51) - ease(t, 0.7, 0.806)
    finale = ease(t, 0.803, 0.91)
    sway = sin(4.25 * pi * t + 0.8)
    stance(a, -0.038 * sway, -0.012 * hit, 0.018 * hit + 0.014 * jolt)
    gaze(
        a, (5 + 5 * hit - 6 * finale, -5 + 4 * sway, -5 - 6 * sway + 5 * spin),
        (-9 - 4 * pitch + 4 * hit, -4 + 4 * roll, 1 + 8 * spin),
        beats(t, 0.18, 0.48, 0.851, width=0.012), 0.31 + 0.38 * hit + 0.22 * jolt,
    )
    for side, d in SIDES:
        a.rotate(side + " Clavicle", a.rot(0, -d * (6 + 9 * level + 14 * finale), -7 * d))
    center = (a.pos("L UpperArm") + a.pos("R UpperArm")) * 0.5
    for side, d in SIDES:
        width = 0.0312 + 0.215 * (1 - hit) + 0.116 * finale
        height = -0.055 + 0.218 * level + 0.05 * hit + 0.374 * finale
        target = center + Vector((d * width, -0.262 - 0.077 * hit + 0.15 * finale,
                                  height + 0.049 * d * (1 - hit)))
        hand(a, side, target, (d, 0, -1), (d * 0.22 * (1 - hit), -0.68 + 0.38 * finale, 1),
             (-d, -0.4 * (1 - hit) - 0.77 * finale, 0), 0.12 - 0.26 * hit,
             0.44 * (1 - hit), -12 - 27 * hit)


def cheering(context, t, film=False):
    """La demora de cada reacción es estable al rebobinar y al saltar de plano."""
    a = SimpleNamespace(**context)
    performer, lag = {
        "Operador": (console, 0.013),
        "Publico": (jumper, 0.036),
        "Aficionado": (fist, 0.051),
        "Animadora": (clap, 0.028),
    }[a.name]
    roll, pitch, yaw = motor(t - lag, film)
    _, old_pitch, old_yaw = motor(t - lag - 0.033, film)
    spin = tanh((yaw - old_yaw) / 32)
    jolt = tanh(((pitch - old_pitch) ** 2 / 190 + spin * spin) * 0.82)
    performer(a, t, roll / 7, pitch / 16, spin, jolt)
