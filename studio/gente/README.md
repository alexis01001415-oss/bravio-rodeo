# El público de Bravío

Los tres avatares adultos proceden de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults). Se conserva la [licencia MIT de Microsoft](LICENSE-ROCKETBOX.md) tanto en este directorio como en el campo `asset.copyright` de [gente.glb](../../public/3d/gente.glb). Los sombreros, el ajuste de las posturas y los gestos se hicieron para esta escena.

| Nodo | Avatar | Pivote en Three.js (m) | Gesto |
| --- | --- | --- | --- |
| `Jinete` | Male_Adult_07 | (0, 1.02, 0) | Inclina el torso y eleva el brazo derecho. La mano izquierda se mantiene en la cuerda. |
| `Operador` | Male_Adult_08 | (2.973, 0, 1.59) | Gira la cabeza entre la consola y la pista. |
| `Publico` | Female_Adult_17 | (−3.03, 0, 0.56) | Extiende los brazos y cambia el peso del torso. |

## Probar las poses

En Blender, importa el GLB, elige una malla y mueve el valor de la clave de forma `Gesto` entre 0 y 1. El eje vertical es Z en Blender e Y en Three.js. La conversión ya va incluida en el GLB.

En Three.js se puede sincronizar el jinete con el pivote del toro y variar el gesto en todas las piezas, incluido el sombrero.

```js
const rider = people.getObjectByName('Jinete')
const bull = equipment.getObjectByName('Toro')
rider.quaternion.copy(bull.quaternion)
rider.traverse((part) => {
  const index = part.morphTargetDictionary?.Gesto
  if (index !== undefined) part.morphTargetInfluences[index] = progress
})
```

El archivo contiene 26 924 triángulos y pesa 1,66 MB. Se exportan dos poses interpolables por persona. Para editar los ángulos de los codos, los dedos o la postura sobre la montura, ajusta las funciones `rider`, `handler` y `audience` de [actores.py](actores.py). La función `ik` calcula el codo y la posición de la muñeca antes de evaluar la malla con el esqueleto original.

## Regenerar

Desde la raíz del repositorio en PowerShell con Blender 5.1, ejecuta estos comandos. [originales.ps1](originales.ps1) descarga los tres FBX y nueve texturas de Microsoft a `tmp/gente/`. La segunda orden vuelve a escribir `public/3d/gente.glb`.

```powershell
& .\studio\gente\originales.ps1
& 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe' --background --factory-startup --python-exit-code 1 --python studio/gente/actores.py
```
