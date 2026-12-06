import { useEffect, useRef } from "react"
import * as THREE from "three"
import type { AicekSkinId } from "@/lib/aicekSkins"

export type AicekThreeMode = "chase" | "ball" | "reading" | "idle"

interface AicekThreeProps {
  mode: AicekThreeMode
  skin?: AicekSkinId
  width?: number
  height?: number
  dragRotate?: boolean
  className?: string
}

const OUTLINE_COLOR = "#2b2126"

/**
 * Crisp 2-band cel-shaded gradient texture so white surfaces stay pure bright white
 * with only a subtle cool cartoon shadow on the unlit underside.
 */
function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([
    226, 234, 248, 255,
    255, 255, 255, 255,
    255, 255, 255, 255,
    255, 255, 255, 255,
  ])
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

/**
 * Generates a watertight ink-outline geometry by inflating vertices outward along
 * position-averaged smooth normals.
 */
function createOutlineGeometry(
  sourceGeom: THREE.BufferGeometry,
  thickness: number
): THREE.BufferGeometry {
  const geom = sourceGeom.clone()
  if (!geom.attributes.normal) {
    geom.computeVertexNormals()
  }

  const pos = geom.attributes.position
  const norm = geom.attributes.normal
  const avgMap = new Map<string, THREE.Vector3>()

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)}_${Math.round(pos.getY(i) * 1000)}_${Math.round(pos.getZ(i) * 1000)}`
    let acc = avgMap.get(key)
    if (!acc) {
      acc = new THREE.Vector3()
      avgMap.set(key, acc)
    }
    acc.x += norm.getX(i)
    acc.y += norm.getY(i)
    acc.z += norm.getZ(i)
  }

  for (const acc of avgMap.values()) {
    if (acc.lengthSq() > 1e-8) {
      acc.normalize()
    }
  }

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)}_${Math.round(pos.getY(i) * 1000)}_${Math.round(pos.getZ(i) * 1000)}`
    const dir = avgMap.get(key)
    if (dir) {
      pos.setXYZ(
        i,
        pos.getX(i) + dir.x * thickness,
        pos.getY(i) + dir.y * thickness,
        pos.getZ(i) + dir.z * thickness
      )
    }
  }

  pos.needsUpdate = true
  return geom
}

/**
 * Smoothly bends a Z-aligned torso geometry into a C-curve inward toward -X.
 */
function bendGeometryAlongSpine(geom: THREE.BufferGeometry, bendRadius: number) {
  const pos = geom.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const angle = z / bendRadius
    const nx = -bendRadius + (bendRadius + x) * Math.cos(angle)
    const nz = (bendRadius + x) * Math.sin(angle)
    pos.setXYZ(i, nx, y, nz)
  }
  pos.needsUpdate = true
  geom.computeVertexNormals()
}

function spineTransform(z0: number, bendRadius: number | null) {
  if (!bendRadius) {
    return { x: 0, z: z0, yaw: 0 }
  }
  const angle = z0 / bendRadius
  return {
    x: -bendRadius + bendRadius * Math.cos(angle),
    z: bendRadius * Math.sin(angle),
    yaw: -angle,
  }
}

function headSurfaceZ(
  x: number,
  y: number,
  rx: number,
  ry: number,
  rz: number,
  lift: number
): number {
  const inside = Math.max(0.02, 1 - (x / rx) ** 2 - (y / ry) ** 2)
  return rz * Math.sqrt(inside) + lift
}

/**
 * Builds a rounded-rectangle visor mesh projected cleanly onto the head ellipsoid.
 */
function createCurvedVisorGeometry(
  width: number,
  height: number,
  cornerRadius: number,
  headRx: number,
  headRy: number,
  headRz: number,
  yOffset: number,
  lift: number
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, height, 28, 14)
  const pos = geom.attributes.position
  const rx = width / 2
  const ry = height / 2
  const innerX = rx - cornerRadius
  const innerY = ry - cornerRadius

  for (let i = 0; i < pos.count; i++) {
    const px0 = pos.getX(i)
    const py0 = pos.getY(i)
    const u = px0 / rx
    const v = py0 / ry
    const t = Math.max(Math.abs(u), Math.abs(v))

    let x = 0
    let y = 0
    if (t > 1e-6) {
      const bx = px0 / t
      const by = py0 / t
      const dx = Math.max(0, Math.abs(bx) - innerX)
      const dy = Math.max(0, Math.abs(by) - innerY)
      let cx = bx
      let cy = by
      if (dx > 0 && dy > 0) {
        const d = Math.hypot(dx, dy)
        if (d > cornerRadius) {
          cx = Math.sign(bx) * (innerX + (dx / d) * cornerRadius)
          cy = Math.sign(by) * (innerY + (dy / d) * cornerRadius)
        }
      }
      x = cx * t
      y = cy * t
    }

    const headY = y + yOffset
    const z = headSurfaceZ(x, headY, headRx, headRy, headRz, lift)
    pos.setXYZ(i, x, headY, z)
  }

  pos.needsUpdate = true
  geom.computeVertexNormals()
  return geom
}

function createMedalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "#FFD621"
    ctx.fillRect(0, 0, 128, 128)

    ctx.strokeStyle = "#d99b08"
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.arc(64, 64, 54, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = "#5c3b00"
    ctx.font = "900 26px system-ui, -apple-system, sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("Aiček", 64, 66)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function createBookPageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 128
  canvas.height = 160
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "#f8fafc"
    ctx.fillRect(0, 0, 128, 160)

    ctx.fillStyle = "#6366f1"
    ctx.fillRect(16, 18, 56, 10)

    ctx.fillStyle = "#cbd5e1"
    const widths = [92, 82, 94, 70, 88, 60, 90, 76]
    widths.forEach((w, idx) => {
      ctx.fillRect(16, 38 + idx * 14, w, 6)
    })
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose())
      } else {
        obj.material.dispose()
      }
    }
  })
}

export function AicekThree({
  mode,
  skin = "default",
  width = 360,
  height = 250,
  dragRotate = false,
  className = "",
}: AicekThreeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const skinGroupRef = useRef<THREE.Group | null>(null)
  const gradientMapRef = useRef<THREE.DataTexture | null>(null)
  const outlineMatRef = useRef<THREE.MeshBasicMaterial | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NoToneMapping

    const scene = new THREE.Scene()
    // Tight near/far frustum for rock-solid Z-buffer precision
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.5, 20)

    if (mode === "chase") {
      camera.position.set(0, 3.15, 4.35)
      camera.lookAt(0, 0.08, 0)
    } else if (mode === "ball") {
      camera.position.set(2.2, 1.75, 4.35)
      camera.lookAt(0, 0.45, 0.1)
    } else if (mode === "reading") {
      camera.position.set(0.95, 1.08, 4.35)
      camera.lookAt(0, 0.18, 0.25)
    } else {
      camera.position.set(0, 1.08, 4.35)
      camera.lookAt(0, 0.18, 0.05)
    }

    const ambient = new THREE.AmbientLight(0xffffff, 2.35)
    const dir = new THREE.DirectionalLight(0xffffff, 1.55)
    dir.position.set(2.8, 5.2, 5.5)
    scene.add(ambient, dir)

    const gradientMap = createToonGradientMap()
    gradientMapRef.current = gradientMap

    const outlineMat = new THREE.MeshBasicMaterial({
      color: OUTLINE_COLOR,
      side: THREE.BackSide,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
    outlineMatRef.current = outlineMat

    const toon = (color: string | number) =>
      new THREE.MeshToonMaterial({ color, gradientMap })

    const whiteMat = toon("#ffffff")
    const earMat = toon("#4b515e")
    const earHighlightMat = new THREE.MeshBasicMaterial({ color: "#687082" })
    const jointMat = new THREE.MeshBasicMaterial({ color: "#525c6e" })
    const jointRimMat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR })
    const jointScrewMat = new THREE.MeshBasicMaterial({ color: "#7c879b" })
    const collarMat = toon("#2ea0a8")
    const medalMat = toon("#FFD621")
    const medalTex = createMedalTexture()
    const medalFaceMat = new THREE.MeshBasicMaterial({ map: medalTex })
    const pageTex = createBookPageTexture()
    const pageTexMat = new THREE.MeshBasicMaterial({ map: pageTex })
    const visorMat = new THREE.MeshBasicMaterial({ color: "#121622" })
    const visorOutlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR })
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: "#FFE033" })
    const eyeHaloMat = new THREE.MeshBasicMaterial({
      color: "#FFE033",
      transparent: true,
      opacity: 0.3,
    })
    const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: "#ffffff" })
    const noseMat = new THREE.MeshBasicMaterial({ color: "#181d29" })
    const smileMat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR })

    const addCartoonMesh = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      opts?: {
        pos?: [number, number, number]
        rot?: [number, number, number]
        outlineThickness?: number
      }
    ) => {
      const holder = new THREE.Group()
      if (opts?.pos) holder.position.set(...opts.pos)
      if (opts?.rot) holder.rotation.set(...opts.rot)

      const mesh = new THREE.Mesh(geometry, material)
      const thick = opts?.outlineThickness ?? 0.032
      if (thick > 0) {
        const outlineGeom = createOutlineGeometry(geometry, thick)
        const outline = new THREE.Mesh(outlineGeom, outlineMat)
        holder.add(mesh, outline)
      } else {
        holder.add(mesh)
      }
      parent.add(holder)
      return holder
    }

    const userOrbitGroup = new THREE.Group()
    scene.add(userOrbitGroup)

    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(mode === "chase" ? 1.48 : 1.02, 32),
      new THREE.MeshBasicMaterial({
        color: "#040122",
        transparent: true,
        opacity: 0.36,
      })
    )
    shadowDisc.rotation.x = -Math.PI / 2
    shadowDisc.position.y = -0.82
    userOrbitGroup.add(shadowDisc)

    const orbitDots: THREE.Mesh[] = []
    if (mode === "chase") {
      const trackRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.022, 8, 48),
        new THREE.MeshBasicMaterial({
          color: "#6366f1",
          transparent: true,
          opacity: 0.45,
        })
      )
      trackRing.rotation.x = Math.PI / 2
      trackRing.position.y = -0.8
      userOrbitGroup.add(trackRing)

      const dotMat = new THREE.MeshBasicMaterial({
        color: "#a5b4fc",
        transparent: true,
        opacity: 0.7,
      })
      for (let i = 0; i < 6; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), dotMat)
        dot.position.y = -0.75
        orbitDots.push(dot)
        userOrbitGroup.add(dot)
      }
    }

    const orbitGroup = new THREE.Group()
    userOrbitGroup.add(orbitGroup)

    const runnerOffset = new THREE.Group()
    if (mode === "chase") {
      runnerOffset.position.set(0.5, 0, 0)
    }
    orbitGroup.add(runnerOffset)

    const dogGroup = new THREE.Group()
    runnerOffset.add(dogGroup)

    // Seamless single connected capsule torso
    const bendRadius = mode === "chase" ? 1.48 : null
    const bodyGeom = new THREE.CapsuleGeometry(0.45, 0.9, 16, 32)
    bodyGeom.rotateX(Math.PI / 2)
    bodyGeom.scale(0.98, 0.92, 1.0)
    if (bendRadius) {
      bendGeometryAlongSpine(bodyGeom, bendRadius)
    } else {
      bodyGeom.computeVertexNormals()
    }
    addCartoonMesh(dogGroup, bodyGeom, whiteMat, {
      pos: [0, -0.02, 0],
      outlineThickness: 0.032,
    })

    const neckAnchor = spineTransform(0.5, bendRadius)
    const frontLegPos = spineTransform(0.38, bendRadius)
    const hindLegPos = spineTransform(-0.4, bendRadius)
    const tailAnchor = spineTransform(-0.7, bendRadius)

    // Clearly visible teal collar + golden "Aiček" medal sitting cleanly outside the chest
    const collarPivot = new THREE.Group()
    collarPivot.position.set(neckAnchor.x, 0.21, neckAnchor.z + 0.08)
    collarPivot.rotation.y = neckAnchor.yaw
    dogGroup.add(collarPivot)

    const collarRing = new THREE.Group()
    collarRing.rotation.x = 0.6
    collarPivot.add(collarRing)
    addCartoonMesh(collarRing, new THREE.TorusGeometry(0.47, 0.085, 16, 32), collarMat, {
      rot: [Math.PI / 2, 0, 0],
      outlineThickness: 0.022,
    })

    const medalHolder = new THREE.Group()
    medalHolder.position.set(0, -0.06, 0.56)
    medalHolder.rotation.x = -0.58
    collarRing.add(medalHolder)
    addCartoonMesh(medalHolder, new THREE.CylinderGeometry(0.16, 0.16, 0.052, 24), medalMat, {
      rot: [Math.PI / 2, 0, 0],
      outlineThickness: 0.022,
    })
    const medalFrontDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 24),
      medalFaceMat
    )
    medalFrontDisc.position.z = 0.029
    medalHolder.add(medalFrontDisc)

    // 4 cute white legs with solid non-glitching outer mechanical joint medallions
    const makeLeg = (anchor: { x: number; z: number; yaw: number }, side: -1 | 1) => {
      const hipMount = new THREE.Group()
      hipMount.position.set(anchor.x, -0.22, anchor.z)
      hipMount.rotation.y = anchor.yaw
      dogGroup.add(hipMount)

      const pivot = new THREE.Group()
      pivot.position.set(side * 0.34, 0, 0)
      hipMount.add(pivot)

      // Solid recessed-rim mechanical joint medallion cleanly on outer leg (zero BackSide glitch)
      const jointGroup = new THREE.Group()
      jointGroup.position.set(side * 0.138, -0.1, 0)
      pivot.add(jointGroup)

      const rimCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.118, 0.118, 0.028, 24),
        jointRimMat
      )
      rimCyl.rotation.z = Math.PI / 2
      const faceCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.034, 24),
        jointMat
      )
      faceCyl.rotation.z = Math.PI / 2
      faceCyl.position.x = side * 0.004
      const screwDot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.038, 12),
        jointScrewMat
      )
      screwDot.rotation.z = Math.PI / 2
      screwDot.position.x = side * 0.005
      jointGroup.add(rimCyl, faceCyl, screwDot)

      // Chubby white leg + white rounded paw
      addCartoonMesh(pivot, new THREE.CapsuleGeometry(0.15, 0.24, 12, 20), whiteMat, {
        pos: [0, -0.26, 0],
        outlineThickness: 0.026,
      })

      const pawGeom = new THREE.SphereGeometry(0.155, 16, 12)
      pawGeom.scale(1.04, 0.68, 1.24)
      addCartoonMesh(pivot, pawGeom, whiteMat, {
        pos: [0, -0.44, 0.048],
        outlineThickness: 0.024,
      })

      return pivot
    }

    const frontLeftLeg = makeLeg(frontLegPos, 1)
    const frontRightLeg = makeLeg(frontLegPos, -1)
    const backLeftLeg = makeLeg(hindLegPos, 1)
    const backRightLeg = makeLeg(hindLegPos, -1)

    // Curved wagging tail rooted deeply inside the rear torso so it never detaches
    const tailPivot = new THREE.Group()
    tailPivot.position.set(tailAnchor.x, 0.15, tailAnchor.z)
    tailPivot.rotation.y = tailAnchor.yaw
    dogGroup.add(tailPivot)

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0.12),
      new THREE.Vector3(0, 0.08, -0.22),
      new THREE.Vector3(0, 0.42, -0.34),
      new THREE.Vector3(0, 0.68, -0.14),
    ])
    const tailTubeGeom = new THREE.TubeGeometry(tailCurve, 22, 0.095, 14, false)
    addCartoonMesh(tailPivot, tailTubeGeom, whiteMat, { outlineThickness: 0.026 })
    addCartoonMesh(tailPivot, new THREE.SphereGeometry(0.105, 14, 12), whiteMat, {
      pos: [0, 0.68, -0.14],
      outlineThickness: 0.026,
    })

    // Compact cute SVG-faithful Head
    const HEAD_RX = 0.66 * 1.14
    const HEAD_RY = 0.66 * 0.94
    const HEAD_RZ = 0.66 * 0.94

    const headPivot = new THREE.Group()
    headPivot.position.set(neckAnchor.x, 0.57, neckAnchor.z + 0.15)
    dogGroup.add(headPivot)

    const headGeom = new THREE.SphereGeometry(0.66, 32, 24)
    headGeom.scale(1.14, 0.94, 0.94)
    headGeom.computeVertexNormals()
    addCartoonMesh(headPivot, headGeom, whiteMat, { outlineThickness: 0.032 })

    // Clean curved rounded-rectangle visor molded flush onto face (no eyebrow line)
    const VISOR_Y = 0.03
    const visorOutlineGeom = createCurvedVisorGeometry(
      1.04,
      0.49,
      0.175,
      HEAD_RX,
      HEAD_RY,
      HEAD_RZ,
      VISOR_Y,
      0.011
    )
    const visorBaseGeom = createCurvedVisorGeometry(
      0.98,
      0.44,
      0.155,
      HEAD_RX,
      HEAD_RY,
      HEAD_RZ,
      VISOR_Y,
      0.016
    )
    headPivot.add(
      new THREE.Mesh(visorOutlineGeom, visorOutlineMat),
      new THREE.Mesh(visorBaseGeom, visorMat)
    )

    // Glowing yellow LED eyes hugging the visor ellipsoid flush
    const eyesGroup = new THREE.Group()
    headPivot.add(eyesGroup)

    if (mode === "reading") {
      for (const side of [-1, 1]) {
        const ex = side * 0.21
        const pillCurve = new THREE.CatmullRomCurve3(
          [-0.045, 0, 0.045].map(
            (dy) =>
              new THREE.Vector3(
                ex,
                0.035 + dy,
                headSurfaceZ(ex, 0.035 + dy, HEAD_RX, HEAD_RY, HEAD_RZ, 0.026)
              )
          )
        )
        eyesGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(pillCurve, 8, 0.072, 10, false), eyeHaloMat),
          new THREE.Mesh(new THREE.TubeGeometry(pillCurve, 8, 0.046, 10, false), eyeGlowMat)
        )
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeHighlightMat)
        hl.position.set(
          ex - 0.018,
          0.075,
          headSurfaceZ(ex - 0.018, 0.075, HEAD_RX, HEAD_RY, HEAD_RZ, 0.072)
        )
        eyesGroup.add(hl)
      }
    } else {
      for (const side of [-1, 1]) {
        const cx = side * 0.21
        const archPts: THREE.Vector3[] = []
        for (let k = 0; k <= 10; k++) {
          const t = k / 10
          const px = cx + (t - 0.5) * 0.18
          const py = -0.01 + Math.sin(t * Math.PI) * 0.095
          const pz = headSurfaceZ(px, py, HEAD_RX, HEAD_RY, HEAD_RZ, 0.026)
          archPts.push(new THREE.Vector3(px, py, pz))
        }
        const archCurve = new THREE.CatmullRomCurve3(archPts)
        eyesGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.062, 8, false), eyeHaloMat),
          new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.036, 8, false), eyeGlowMat)
        )
        for (const endIdx of [0, archPts.length - 1]) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeGlowMat)
          cap.position.copy(archPts[endIdx])
          eyesGroup.add(cap)
        }
      }
    }

    // Glossy button nose + tiny specular dot + bold happy cartoon smile
    const noseY = -0.2
    const noseZ = headSurfaceZ(0, noseY, HEAD_RX, HEAD_RY, HEAD_RZ, 0.036)
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), noseMat)
    nose.scale.set(1.25, 0.85, 0.82)
    nose.position.set(0, noseY, noseZ)
    headPivot.add(nose)

    const noseDot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeHighlightMat)
    noseDot.position.set(-0.025, noseY + 0.025, noseZ + 0.056)
    headPivot.add(noseDot)

    const buildSmilePts = (sideSign: number) =>
      [0, 0.04, 0.08, 0.12].map((dx) => {
        const sx = sideSign * dx
        const sy = -0.27 - Math.sin((dx / 0.12) * Math.PI) * 0.04
        return new THREE.Vector3(
          sx,
          sy,
          headSurfaceZ(sx, sy, HEAD_RX, HEAD_RY, HEAD_RZ, 0.034)
        )
      })
    headPivot.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(buildSmilePts(-1)), 10, 0.024, 8, false),
        smileMat
      ),
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(buildSmilePts(1)), 10, 0.024, 8, false),
        smileMat
      )
    )

    // Two-tone floppy charcoal ears
    const makeEar = (side: -1 | 1) => {
      const earPivot = new THREE.Group()
      earPivot.position.set(side * 0.77, 0.15, 0.02)
      earPivot.rotation.z = side * 0.14
      headPivot.add(earPivot)

      const earGeom = new THREE.CapsuleGeometry(0.185, 0.38, 10, 18)
      earGeom.scale(0.62, 1.0, 1.04)
      earGeom.computeVertexNormals()
      addCartoonMesh(earPivot, earGeom, earMat, {
        pos: [0, -0.19, 0],
        outlineThickness: 0.026,
      })

      const earAccent = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.24, 6, 10),
        earHighlightMat
      )
      earAccent.scale.set(0.45, 0.9, 0.8)
      earAccent.position.set(side * 0.09, -0.19, 0.04)
      earPivot.add(earAccent)

      return earPivot
    }

    const leftEarPivot = makeEar(-1)
    const rightEarPivot = makeEar(1)

    // Reading glasses + open book with true spine Z-axis page turn
    let turningPagePivot: THREE.Group | null = null
    if (mode === "reading") {
      const goldFrameMat = toon("#FFD621")
      const glasses = new THREE.Group()
      headPivot.add(glasses)

      for (const side of [-1, 1]) {
        const gx = side * 0.21
        const gz = headSurfaceZ(gx, 0.03, HEAD_RX, HEAD_RY, HEAD_RZ, 0.065)
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 24), goldFrameMat)
        rim.position.set(gx, 0.03, gz)
        rim.rotation.y = side * -0.18
        glasses.add(rim)
      }
      const bridge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.15, 10),
        goldFrameMat
      )
      bridge.rotation.z = Math.PI / 2
      bridge.position.set(0, 0.03, headSurfaceZ(0, 0.03, HEAD_RX, HEAD_RY, HEAD_RZ, 0.075))
      glasses.add(bridge)

      const bookGroup = new THREE.Group()
      bookGroup.position.set(0, -0.14, 1.46)
      bookGroup.rotation.set(0.55, 0, 0)
      dogGroup.add(bookGroup)

      const coverMat = toon("#434bb8")
      const pageSideMat = toon("#e2e8f0")
      const pageMats = [
        pageSideMat,
        pageSideMat,
        pageTexMat,
        pageSideMat,
        pageSideMat,
        pageSideMat,
      ]

      addCartoonMesh(bookGroup, new THREE.BoxGeometry(0.56, 0.05, 0.68), coverMat, {
        pos: [-0.27, -0.02, 0],
        rot: [0, 0, -0.22],
        outlineThickness: 0.018,
      })
      addCartoonMesh(bookGroup, new THREE.BoxGeometry(0.56, 0.05, 0.68), coverMat, {
        pos: [0.27, -0.02, 0],
        rot: [0, 0, 0.22],
        outlineThickness: 0.018,
      })

      const leftPages = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.62), pageMats)
      leftPages.position.set(-0.25, 0.03, 0)
      leftPages.rotation.z = -0.22
      const rightPages = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.62), pageMats)
      rightPages.position.set(0.25, 0.03, 0)
      rightPages.rotation.z = 0.22

      // Spine center pivot along Z axis so pages flip smoothly right-to-left over the spine
      turningPagePivot = new THREE.Group()
      turningPagePivot.position.set(0, 0.055, 0)
      const turningPage = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.6), pageMats)
      turningPage.position.set(0.23, 0.015, 0)
      turningPagePivot.add(turningPage)

      bookGroup.add(leftPages, rightPages, turningPagePivot)
    }

    // Striped 3D ball in ball mode
    let ballGroup: THREE.Group | null = null
    if (mode === "ball") {
      ballGroup = new THREE.Group()
      userOrbitGroup.add(ballGroup)

      addCartoonMesh(ballGroup, new THREE.SphereGeometry(0.3, 22, 18), toon("#6366f1"), {
        outlineThickness: 0.024,
      })
      const stripeMat = toon("#FFD621")
      const stripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.286, 0.035, 10, 28), stripeMat)
      const stripe2 = new THREE.Mesh(new THREE.TorusGeometry(0.286, 0.035, 10, 28), stripeMat)
      stripe2.rotation.y = Math.PI / 2
      ballGroup.add(stripe1, stripe2)
    }

    const skinGroup = new THREE.Group()
    headPivot.add(skinGroup)
    skinGroupRef.current = skinGroup

    let isDragging = false
    let prevX = 0
    let prevY = 0
    let targetYaw = mode === "idle" ? 0.42 : mode === "reading" ? -0.14 : 0
    let targetPitch = 0
    let currentYaw = targetYaw
    let currentPitch = targetPitch

    const onPointerDown = (e: PointerEvent) => {
      if (!dragRotate) return
      isDragging = true
      prevX = e.clientX
      prevY = e.clientY
      canvas.setPointerCapture(e.pointerId)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !dragRotate) return
      const dx = e.clientX - prevX
      const dy = e.clientY - prevY
      prevX = e.clientX
      prevY = e.clientY
      targetYaw += dx * 0.012
      targetPitch = Math.max(-0.85, Math.min(0.85, targetPitch + dy * 0.01))
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return
      isDragging = false
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId)
      }
    }

    if (dragRotate) {
      canvas.addEventListener("pointerdown", onPointerDown)
      canvas.addEventListener("pointermove", onPointerMove)
      canvas.addEventListener("pointerup", onPointerUp)
      canvas.addEventListener("pointercancel", onPointerUp)
    }

    let rafId = 0
    const startTime = performance.now()

    const animate = (now: number) => {
      const sec = (now - startTime) * 0.001

      currentYaw += (targetYaw - currentYaw) * 0.16
      currentPitch += (targetPitch - currentPitch) * 0.16
      userOrbitGroup.rotation.y = currentYaw
      userOrbitGroup.rotation.x = currentPitch

      const blinkCycle = sec % 3.8
      const blinkScale =
        blinkCycle > 3.64 ? Math.max(0.14, Math.abs(Math.sin((blinkCycle - 3.64) * 19.6))) : 1
      eyesGroup.scale.y = blinkScale

      if (mode === "chase") {
        const theta = sec * 3.1
        orbitGroup.rotation.y = -theta

        dogGroup.position.set(0, Math.abs(Math.sin(sec * 12.4)) * 0.08, 0)
        dogGroup.rotation.set(0, 0, 0.18)

        headPivot.position.set(neckAnchor.x, 0.55, neckAnchor.z + 0.12)
        headPivot.rotation.set(-0.08, neckAnchor.yaw - 0.56, -0.1)

        tailPivot.rotation.y = tailAnchor.yaw + 0.34 + Math.sin(sec * 16) * 0.28
        tailPivot.rotation.x = 0.12 + Math.cos(sec * 14) * 0.08

        const stride = Math.sin(sec * 12.4)
        frontLeftLeg.rotation.x = stride * 0.65
        frontRightLeg.rotation.x = -stride * 0.65
        backLeftLeg.rotation.x = -stride * 0.68
        backRightLeg.rotation.x = stride * 0.68

        leftEarPivot.rotation.z = -0.22 - Math.sin(sec * 12.4) * 0.12
        rightEarPivot.rotation.z = 0.22 + Math.sin(sec * 12.4) * 0.12

        orbitDots.forEach((dot, idx) => {
          const lag = theta - 0.55 - idx * 0.38
          dot.position.x = 0.52 * Math.cos(lag)
          dot.position.z = 0.52 * Math.sin(lag)
          dot.scale.setScalar(Math.max(0.2, 1 - idx * 0.14))
        })
      } else if (mode === "ball") {
        // Puppy lying playfully on back juggling ball from one front paw to the other
        dogGroup.rotation.set(0, 0, Math.PI)
        dogGroup.position.set(0, -0.14 + Math.sin(sec * 3.4) * 0.025, 0)

        const cycle = (sec * 1.1) % 2
        const beat = cycle < 1 ? 0 : 1
        const u = beat === 0 ? cycle : cycle - 1
        // Beat 0: right paw (+0.34 world X) -> left paw (-0.34 world X)
        // Beat 1: left paw (-0.34 world X) -> right paw (+0.34 world X)
        const dirSign = beat === 0 ? 1 : -1
        const ballX = dirSign * 0.34 * (1 - 2 * u)
        const ballY = 0.8 + Math.sin(u * Math.PI) * 1.02

        // Independent per-paw bat pulses synced to ball arrival/launch at each paw
        const rightBat =
          cycle < 0.24
            ? Math.sin((1 - cycle / 0.24) * (Math.PI / 2))
            : cycle > 1.88
            ? Math.sin(((cycle - 1.88) / 0.12) * (Math.PI / 2))
            : 0
        const leftBat =
          cycle >= 0.88 && cycle < 1.0
            ? Math.sin(((cycle - 0.88) / 0.12) * (Math.PI / 2))
            : cycle >= 1.0 && cycle < 1.24
            ? Math.sin((1 - (cycle - 1.0) / 0.24) * (Math.PI / 2))
            : 0

        // World +Y = local -Y inside dogGroup rotated Math.PI around Z
        frontRightLeg.position.set(-0.34, -rightBat * 0.15, 0)
        frontRightLeg.rotation.set(-0.18 - rightBat * 0.42, 0, rightBat * 0.14)

        frontLeftLeg.position.set(0.34, -leftBat * 0.15, 0)
        frontLeftLeg.rotation.set(-0.18 - leftBat * 0.42, 0, -leftBat * 0.14)

        backLeftLeg.rotation.x = Math.sin(sec * 8) * 0.26
        backRightLeg.rotation.x = -Math.sin(sec * 8) * 0.26

        // Head tracks the ball side-to-side between paws
        headPivot.position.set(0, 0.2, 0.66)
        headPivot.rotation.set(
          0.92 + Math.sin(u * Math.PI) * 0.1,
          -ballX * 0.55,
          -ballX * 0.18
        )
        tailPivot.rotation.y = Math.sin(sec * 9) * 0.32

        leftEarPivot.rotation.z = -0.32 - Math.sin(sec * 4) * 0.08
        rightEarPivot.rotation.z = 0.32 + Math.sin(sec * 4) * 0.08

        if (ballGroup) {
          ballGroup.position.set(ballX, ballY, 0.42)
          ballGroup.rotation.z += dirSign * 0.05
          ballGroup.rotation.x = sec * 2.1
          const squash = Math.max(rightBat, leftBat) * 0.16
          ballGroup.scale.set(1 + squash, 1 - squash, 1 + squash)
        }
      } else if (mode === "reading") {
        dogGroup.position.set(0, Math.sin(sec * 2.2) * 0.03, 0)
        dogGroup.rotation.set(0, 0, 0)
        headPivot.position.set(0, 0.57, 0.65)
        headPivot.rotation.set(0.24 + Math.sin(sec * 1.7) * 0.04, Math.sin(sec * 1.1) * 0.08, 0)
        tailPivot.rotation.y = Math.sin(sec * 4.5) * 0.22

        frontLeftLeg.rotation.x = -0.2
        frontRightLeg.rotation.x = -0.2
        backLeftLeg.rotation.x = 0.05
        backRightLeg.rotation.x = 0.05

        leftEarPivot.rotation.z = -0.14 + Math.sin(sec * 2.2) * 0.04
        rightEarPivot.rotation.z = 0.14 - Math.sin(sec * 2.2) * 0.04

        if (turningPagePivot) {
          // Flip smoothly around spine Z-axis from right page (+0.22) to left page (PI - 0.22)
          const flipCycle = (sec * 0.55) % 1
          const progress =
            flipCycle < 0.52
              ? 0.5 - 0.5 * Math.cos((flipCycle / 0.52) * Math.PI)
              : flipCycle < 0.78
              ? 1
              : 0
          turningPagePivot.rotation.z = 0.22 + progress * (Math.PI - 0.44)
        }
      } else {
        dogGroup.position.set(0, Math.sin(sec * 2.6) * 0.04, 0)
        dogGroup.rotation.set(0, 0, 0)
        headPivot.position.set(0, 0.57, 0.65)
        headPivot.rotation.set(
          Math.sin(sec * 1.8) * 0.06,
          Math.sin(sec * 1.2) * 0.14,
          Math.sin(sec * 1.2) * 0.05
        )
        tailPivot.rotation.y = Math.sin(sec * 7.5) * 0.32
        tailPivot.rotation.x = 0.1 + Math.sin(sec * 3.8) * 0.06

        leftEarPivot.rotation.z = -0.15 + Math.sin(sec * 3.1) * 0.06
        rightEarPivot.rotation.z = 0.15 - Math.sin(sec * 3.1) * 0.06
      }

      renderer.render(scene, camera)
      rafId = requestAnimationFrame(animate)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      if (dragRotate) {
        canvas.removeEventListener("pointerdown", onPointerDown)
        canvas.removeEventListener("pointermove", onPointerMove)
        canvas.removeEventListener("pointerup", onPointerUp)
        canvas.removeEventListener("pointercancel", onPointerUp)
      }
      disposeObjectTree(scene)
      gradientMap.dispose()
      medalTex.dispose()
      pageTex.dispose()
      outlineMat.dispose()
      renderer.dispose()
      skinGroupRef.current = null
      gradientMapRef.current = null
      outlineMatRef.current = null
    }
  }, [mode, dragRotate, width, height])

  // Swap SVG-faithful 3D skin accessories without rebuilding WebGLRenderer
  useEffect(() => {
    const skinGroup = skinGroupRef.current
    const gradientMap = gradientMapRef.current
    const outlineMat = outlineMatRef.current
    if (!skinGroup || !gradientMap || !outlineMat) return

    while (skinGroup.children.length > 0) {
      const child = skinGroup.children[0]
      skinGroup.remove(child)
      disposeObjectTree(child)
    }

    const toon = (color: string | number) =>
      new THREE.MeshToonMaterial({ color, gradientMap })

    const addPart = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      opts?: {
        pos?: [number, number, number]
        rot?: [number, number, number]
        outlineThickness?: number
      }
    ) => {
      const holder = new THREE.Group()
      if (opts?.pos) holder.position.set(...opts.pos)
      if (opts?.rot) holder.rotation.set(...opts.rot)

      const mesh = new THREE.Mesh(geometry, material)
      const outline = new THREE.Mesh(
        createOutlineGeometry(geometry, opts?.outlineThickness ?? 0.026),
        outlineMat
      )
      holder.add(mesh, outline)
      parent.add(holder)
      return holder
    }

    if (skin === "cap") {
      const capRed = toon("#ef4444")
      const capBlue = toon("#3b82f6")
      const domeGeom = new THREE.SphereGeometry(0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)
      domeGeom.scale(1.06, 0.84, 1.0)
      domeGeom.computeVertexNormals()
      addPart(skinGroup, domeGeom, capRed, {
        pos: [0, 0.34, -0.02],
      })

      const brimGeom = new THREE.CylinderGeometry(
        0.44,
        0.48,
        0.05,
        22,
        1,
        false,
        -Math.PI * 0.4,
        Math.PI * 0.8
      )
      brimGeom.scale(1.02, 1, 1.15)
      brimGeom.computeVertexNormals()
      addPart(skinGroup, brimGeom, capBlue, {
        pos: [0, 0.39, 0.4],
        rot: [0.16, 0, 0],
      })
      addPart(skinGroup, new THREE.SphereGeometry(0.065, 12, 10), capRed, {
        pos: [0, 0.76, -0.02],
      })
    } else if (skin === "headphones") {
      const bandMat = toon("#334155")
      const cupDark = toon("#1e293b")
      const cupAccent = new THREE.MeshBasicMaterial({ color: "#FFD621" })

      addPart(skinGroup, new THREE.TorusGeometry(0.75, 0.06, 12, 30, Math.PI), bandMat, {
        pos: [0, 0.06, 0.02],
      })

      for (const side of [-1, 1]) {
        addPart(skinGroup, new THREE.CylinderGeometry(0.22, 0.22, 0.14, 22), cupDark, {
          pos: [side * 0.79, 0.06, 0.02],
          rot: [0, 0, Math.PI / 2],
        })
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 22), cupAccent)
        ring.position.set(side * 0.865, 0.06, 0.02)
        ring.rotation.y = Math.PI / 2
        skinGroup.add(ring)
      }
    } else if (skin === "detective") {
      const hatBrown = toon("#8b5a2b")
      const bandGold = toon("#FFD621")
      addPart(skinGroup, new THREE.CylinderGeometry(0.4, 0.45, 0.34, 24), hatBrown, {
        pos: [0, 0.68, -0.02],
        rot: [-0.08, 0, 0],
      })
      const brimGeom = new THREE.CylinderGeometry(0.68, 0.7, 0.05, 26)
      brimGeom.scale(1.04, 1, 1.1)
      brimGeom.computeVertexNormals()
      addPart(skinGroup, brimGeom, hatBrown, {
        pos: [0, 0.53, 0.02],
        rot: [-0.08, 0, 0],
      })
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.456, 0.464, 0.075, 24), bandGold)
      band.position.set(0, 0.58, 0)
      band.rotation.x = -0.08
      skinGroup.add(band)
    } else if (skin === "sunglasses") {
      const frameGold = toon("#FFD621")
      const lensDark = new THREE.MeshBasicMaterial({ color: "#0b0f1c" })
      const glassReflect = new THREE.MeshBasicMaterial({
        color: "#38bdf8",
        transparent: true,
        opacity: 0.45,
      })
      const shades = new THREE.Group()
      shades.position.set(0, 0.03, 0.69)
      skinGroup.add(shades)

      for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.05), frameGold)
        frame.position.set(side * 0.21, 0, 0)
        frame.rotation.y = side * -0.18
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.065), lensDark)
        lens.position.set(side * 0.21, 0, 0.005)
        lens.rotation.y = side * -0.18
        const streak = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.07), glassReflect)
        streak.position.set(side * 0.21 - 0.035, 0, 0.01)
        streak.rotation.set(0, side * -0.18, 0.35)
        shades.add(frame, lens, streak)
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.045), frameGold)
      bridge.position.set(0, 0.035, 0.01)
      shades.add(bridge)
    } else if (skin === "crown") {
      const goldMat = toon("#FFD621")
      const rubyMat = new THREE.MeshBasicMaterial({ color: "#ef4444" })
      const cyanMat = new THREE.MeshBasicMaterial({ color: "#38bdf8" })

      const crown = new THREE.Group()
      crown.position.set(0, 0.59, 0.02)
      crown.rotation.x = -0.1
      skinGroup.add(crown)

      addPart(crown, new THREE.CylinderGeometry(0.35, 0.3, 0.16, 22), goldMat)
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2
        const px = Math.sin(angle) * 0.3
        const pz = Math.cos(angle) * 0.3
        addPart(crown, new THREE.ConeGeometry(0.09, 0.24, 10), goldMat, {
          pos: [px, 0.18, pz],
        })
        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 10, 8),
          i % 2 === 0 ? rubyMat : cyanMat
        )
        gem.position.set(px * 1.15, 0.02, pz * 1.15)
        crown.add(gem)
      }
    }
  }, [skin])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`${dragRotate ? "cursor-grab active:cursor-grabbing touch-none" : ""} ${className}`}
    />
  )
}
