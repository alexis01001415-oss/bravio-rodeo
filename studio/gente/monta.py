"""Coreografía local al asiento. El tiempo lo proporciona el scroll o la cámara."""

from math import degrees, exp, pi, sin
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
    r3, p3, y3 = motor(t - 9 * dt, film)
    p = START + t * (END - START)
    reach = 1 - ease(t, 0, 0.064) if film else 1 - ease(p, 6.664, 6.84)
    open_hand = 1 - ease(t, 0.033, 0.091) if film else 1 - ease(p, 6.77, 6.886)
    raise_arm = ease(t, 0.05, 0.17) if film else ease(p, 6.76, 6.995)
    release = ease(t, 0.89, 1)
    tuck = (1 - raise_arm) * (1 - reach)
    # La pelvis sigue la silla. El pecho corrige la inclinación y los hombros
    # absorben la inversión del giro con retraso. La mirada anticipa la salida.
    impact = (pitch - p1) / 14
    heave = (p1 - p2) / 14
    spin = (yaw - y1) / 24
    trail = (y1 - y2) / 24
    brake = spin - trail
    sway = (roll - r1) / 5
    drive = min(1, (abs(pitch) / 18 + abs(spin) + abs(sway) * 0.4)) * raise_arm
    brace = min(1, abs(0.56 * heave + 0.79 * impact) + 0.35 * abs(brake))
    return SimpleNamespace(
        brace=brace,
        reach=reach,
        loose=open_hand,
        high=raise_arm,
        lift=0.023 * max(0, heave) ** 2 - 0.009 * max(0, -impact),
        hips=0.016 * spin - 0.013 * sway,
        slide=0.022 * impact - 0.018 * tuck,
        lean=max(
            4, 22 + 16 * tuck + 0.71 * pitch + 12 * impact + 7 * heave + 7 * brake - 6 * release
        ),
        side=-0.78 * roll - 11 * spin + 6 * brake + 4 * sway + 4 * tuck,
        twist=-6 - 12 * spin - 5 * trail - 7 * tuck + 6 * release,
        nod=0.45 * p2 + 0.4 * (p2 - p3) + 13 * brace + 27 * (1 - raise_arm) - 7 * release,
        glance=7 + 6 * spin + 3 * trail + 13 * release,
        bank=-0.44 * r2 - 7 * trail,
        kick=(pitch - p2) / 22,
        turn=spin,
        sway=sway,
        # Retraso distinto en hombro, mano y botas. Al frenar, la mano barre el
        # arco de vuelta antes de recuperar la postura vertical.
        sweep=0.55 * trail + 0.46 * (y2 - y3) / 24 + 0.43 * (p2 - p3) / 14,
        flare=0.43 * r3 / 7 + 0.35 * brake + 0.35 * (p1 - p3) / 25,
        effort=drive,
        release=release,
    )


def reaction(t, film=False):
    pose = response(t, film)
    # Suavizar el cambio de sentido y dejar que el brazo libre termine su
    # recorrido después de la frenada. Nunca filtrar el punto de agarre.
    dt = 1 / (143 if film else WEB_FRAMES - 1)
    trail = [(response(t + i * dt, film), exp(-(((i + 0.8) / 2.65) ** 2))) for i in range(-6, 5)]
    total = sum(w for _, w in trail)
    for channel in ("brace", "flare", "sweep", "effort", "nod", "kick", "glance"):
        value = sum(getattr(other, channel) * w for other, w in trail) / total
        setattr(pose, channel, value)
    return pose
