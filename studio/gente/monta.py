"""Coreografía local al asiento. El tiempo lo proporciona el scroll o la cámara."""

from math import degrees, exp, pi, sin, tanh
from types import SimpleNamespace

START, END = 6.42, 8.45
WEB_FRAMES = 169
FILM_FRAMES = 144


def ease(x, a, b):
    x = min(1, max(0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def motor(t, film):
    """Balanceo, cabeceo y giro del plato en grados, en coordenadas de Blender."""
    t = min(1, max(0, t))
    if film:
        w = sin(pi * t) ** 1.3
        return (
            w * 6.9 * sin(9 * pi * t),
            w * (13.6 * sin(12 * pi * t) + 3.3 * sin(24 * pi * t)) + 0.8,
            48 * exp(-((143 * t / 20) ** 2)) + w * (56 * sin(5 * pi * t) - 10 * sin(10 * pi * t)),
        )

    # El comienzo deja un instante para cerrar la mano antes de la primera sacudida.
    p = START + t * (END - START)
    w = ease(p, 6.80, 7.04) * (1 - 0.71 * ease(p, 7.97, 8.45))
    phase = (p - 6.62) * pi
    swing = phase * 3.14 - 0.59 * sin(phase * 2.2)
    return (
        degrees(w * 0.109 * sin(phase * 3.2 + 0.72)),
        degrees(-w * (0.24 * sin(phase * 4.86 + 0.44) + 0.063 * sin(phase * 9.72))),
        degrees(w * (0.94 * sin(swing) - 0.17 * sin(phase * 5.1) - 0.22)),
    )


def response(t, film):
    # Muestrear el historial del plato, no el tiempo del navegador. Así se puede
    # avanzar un solo fotograma o rebobinar sin desviar la mano de la montura.
    dt = 1 / (143 if film else WEB_FRAMES - 1)
    roll, pitch, yaw = motor(t, film)
    r1, p1, y1 = motor(t - 3 * dt, film)
    r2, p2, y2 = motor(t - 6 * dt, film)
    _, p3, y3 = motor(t - 9 * dt, film)
    _, next_p, next_y = motor(t + 3 * dt, film)
    p = START + t * (END - START)
    reach = 1 - ease(t, 0, 0.064) if film else 1 - ease(p, 6.63, 6.816)
    open_hand = 1 - ease(t, 0.016, 0.11) if film else 1 - ease(p, 6.728, 6.881)
    raise_arm = ease(t, 0.05, 0.17) if film else ease(p, 6.754, 7.035)
    release = ease(t, 0.89, 1)
    tuck = (1 - raise_arm) * (1 - reach)
    # La pelvis sigue la silla. El pecho corrige la inclinación y los hombros
    # absorben la inversión del giro con retraso. La mirada anticipa la salida.
    # Velocidad y frenado por diferencias finitas en el reloj de 24 fps.
    # El antebrazo recoge la inercia lateral después del hombro. La cabeza
    # busca el nuevo rumbo antes de que termine de rotar el tronco.
    impact = tanh((pitch - p1) / 10.5)
    heave = tanh((p1 - p2) / 10.5)
    spin = tanh((yaw - y1) / 19)
    trail = tanh((y1 - y2) / 19)
    brake = tanh((yaw - 2 * y1 + y2) / 9.5)
    sway = tanh((roll - r1) / 4)
    shock = tanh((pitch - 2 * p1 + p2) / 6.3)
    drive = min(1, abs(pitch) / 24 + abs(spin) + abs(sway) * 0.55) * raise_arm
    brace = min(1, abs(0.45 * heave + 0.68 * impact) + 0.38 * abs(brake))
    # Dos recuperaciones de distinta amplitud, coincidiendo con las inversiones.
    catch = exp(-((t - 0.437) / 0.069) ** 2) + 0.83 * exp(-((t - 0.741) / 0.052) ** 2)
    swing = tanh((y2 - y3) / 19)
    push = tanh((p2 - p3) / 10.5)
    relax = ease(t, 0.83, 0.985)
    return SimpleNamespace(
        brace=brace, reach=reach, loose=open_hand, high=raise_arm,
        lift=0.036 * max(0, heave) ** 2 - 0.014 * max(0, -impact) - 0.010 * tuck,
        hips=0.023 * spin - 0.018 * sway,
        slide=0.024 * impact - 0.021 * tuck + 0.012 * shock,
        lean=24 + 15 * tuck + 21 * tanh((0.73 * pitch + 14 * impact + 10 * heave) / 17)
             + 5 * brake + 6 * catch - 5 * release,
        side=-0.84 * roll - 14 * spin + 7 * brake + 6 * sway + 4 * tuck,
        twist=-5 - 14 * spin - 7 * trail - 7 * tuck + 9 * release + 4 * sway,
        nod=0.5 * p2 + 0.45 * (p2 - p3) + 12 * brace + 34 * (1 - raise_arm) - 7 * release,
        glance=4 + 10 * spin + 6 * trail + 13 * release - 9 * (1 - raise_arm),
        bank=-0.72 * r2 - 9 * trail,
        kick=tanh((pitch - p2) / 18), turn=spin, sway=sway,
        sweep=0.61 * trail + 0.52 * swing + 0.52 * push,
        flare=0.51 * r2 / 7 + 0.42 * brake + 0.41 * (p1 - p3) / 23,
        effort=drive, release=release, catch=catch, relax=relax,
        lash=0.54 * shock + 0.45 * swing, heave=heave,
        eyes=tanh((next_y - yaw) / 20), focus=tanh((next_p - pitch) / 11),
        blink=sum(exp(-((t - when) / 0.010) ** 2) for when in (0.155, 0.492, 0.801)),
    )


def reaction(t, film=False):
    pose = response(t, film)
    # Suavizar el cambio de sentido y dejar que el brazo libre termine su
    # recorrido después de la frenada. Nunca filtrar el punto de agarre.
    dt = 1 / (143 if film else WEB_FRAMES - 1)
    trail = [(response(t + i * dt, film), exp(-(((i + 0.8) / 2.65) ** 2))) for i in range(-6, 5)]
    total = sum(w for _, w in trail)
    for channel in ("brace", "flare", "sweep", "effort", "nod", "kick", "glance", "side", "twist", "lean", "bank", "lash", "heave", "lift", "hips", "slide"):
        value = sum(getattr(other, channel) * w for other, w in trail) / total
        setattr(pose, channel, value)
    return pose
