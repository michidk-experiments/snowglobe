import { Mesh, type Object3D } from 'three'

// Rasterize the baked village once from above. Snow lands on the actual
// irregular branches, roofs and banks without raycasting every flake.
export function snowSurface(village: Object3D, width = 4) {
  const n = 192,
    scale = n / width
  const heights = new Float32Array(n * n)
  village.traverse((part) => {
    if (!(part instanceof Mesh) || part.material.transparent) return
    const p = part.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i += 3) {
      const ax = p.getX(i) * scale + n / 2,
        az = p.getZ(i) * scale + n / 2
      const bx = p.getX(i + 1) * scale + n / 2,
        bz = p.getZ(i + 1) * scale + n / 2
      const cx = p.getX(i + 2) * scale + n / 2,
        cz = p.getZ(i + 2) * scale + n / 2
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      if (Math.abs(det) < 0.00001) continue
      const xmin = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        xmax = Math.min(n - 1, Math.max(ax, bx, cx))
      const zmin = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
        zmax = Math.min(n - 1, Math.max(az, bz, cz))
      for (let z = zmin; z <= zmax; z++)
        for (let x = xmin; x <= xmax; x++) {
          const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det
          const v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det
          if (u < 0 || v < 0 || u + v > 1) continue
          const h = (1 - u - v) * p.getY(i) + u * p.getY(i + 1) + v * p.getY(i + 2)
          heights[x + z * n] = Math.max(heights[x + z * n], h)
        }
    }
  })
  return (x: number, z: number) => {
    const col = Math.round(x * scale + n / 2),
      row = Math.round(z * scale + n / 2)
    if (col < 0 || col >= n || row < 0 || row >= n) return 0
    return heights[col + row * n]
  }
}
