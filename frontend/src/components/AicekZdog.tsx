import { useEffect, useRef } from "react"
import Zdog, { type Anchor, type Group, type Illustration, type Shape } from "zdog"
import type { AicekSkinId } from "@/lib/aicekSkins"

export type AicekZdogMode = "chase" | "ball" | "reading" | "idle"

interface Props {
  mode: AicekZdogMode
  skin?: AicekSkinId
  dragRotate?: boolean
  width?: number
  height?: number
  className?: string
}

function addSkinAccessories(skinAnchor: Anchor, skin: AicekSkinId) {
  switch (skin) {
    case "cap": {
      const cap = new Zdog.Anchor({
        addTo: skinAnchor,
        translate: { y: -14, z: 1 },
      })
      new Zdog.Hemisphere({
        addTo: cap,
        diameter: 31,
        rotate: { x: Zdog.TAU / 4 },
        color: "#2563eb",
        backface: "#1d4ed8",
        stroke: false,
      })
      // Curved brim forward
      new Zdog.Ellipse({
        addTo: cap,
        width: 22,
        height: 15,
        translate: { y: 1, z: 14 },
        rotate: { x: Zdog.TAU / 4 + 0.14 },
        fill: true,
        color: "#1d4ed8",
        stroke: 3,
      })
      new Zdog.Shape({
        addTo: cap,
        translate: { y: -6, z: 15.5 },
        stroke: 5,
        color: "#FFD621",
      })
      break
    }

    case "headphones": {
      new Zdog.Ellipse({
        addTo: skinAnchor,
        diameter: 43,
        quarters: 2,
        translate: { y: -2, z: 0 },
        rotate: { z: -Zdog.TAU / 4 },
        color: "#334155",
        stroke: 5.2,
      })
      for (const side of [-1, 1]) {
        new Zdog.Cylinder({
          addTo: skinAnchor,
          diameter: 15.5,
          length: 6,
          translate: { x: side * 23, y: 0, z: 0 },
          rotate: { y: Zdog.TAU / 4 },
          color: "#1e293b",
          frontFace: "#FFD621",
          backface: "#334155",
          stroke: false,
        })
      }
      break
    }

    case "detective": {
      const hat = new Zdog.Anchor({
        addTo: skinAnchor,
        translate: { y: -16.5, z: 0 },
      })
      new Zdog.Ellipse({
        addTo: hat,
        width: 43,
        height: 39,
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#78350f",
        stroke: 3,
      })
      new Zdog.Cylinder({
        addTo: hat,
        diameter: 23,
        length: 13.5,
        translate: { y: -7 },
        rotate: { x: Zdog.TAU / 4 },
        color: "#92400e",
        frontFace: "#78350f",
        backface: "#78350f",
        stroke: false,
      })
      new Zdog.Ellipse({
        addTo: hat,
        diameter: 23.8,
        translate: { y: -2 },
        rotate: { x: Zdog.TAU / 4 },
        color: "#FFD621",
        stroke: 3,
      })
      break
    }

    case "sunglasses": {
      const shades = new Zdog.Group({
        addTo: skinAnchor,
        translate: { y: -0.5, z: 21 },
      })
      for (const side of [-1, 1]) {
        new Zdog.RoundedRect({
          addTo: shades,
          width: 11,
          height: 7.5,
          cornerRadius: 2.5,
          translate: { x: side * 7.2 },
          fill: true,
          color: "#090b10",
          stroke: 2.2,
        })
      }
      new Zdog.Shape({
        addTo: shades,
        path: [{ x: -2 }, { x: 2 }],
        stroke: 2,
        color: "#FFD621",
      })
      break
    }

    case "crown": {
      const crown = new Zdog.Anchor({
        addTo: skinAnchor,
        translate: { y: -20.5, z: 1 },
      })
      new Zdog.Cylinder({
        addTo: crown,
        diameter: 21,
        length: 6.5,
        rotate: { x: Zdog.TAU / 4 },
        color: "#facc15",
        frontFace: "#eab308",
        backface: "#eab308",
        stroke: false,
      })
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Zdog.TAU
        new Zdog.Cone({
          addTo: crown,
          diameter: 6.2,
          length: 8.5,
          translate: {
            x: Math.sin(angle) * 8.5,
            y: -3.8,
            z: Math.cos(angle) * 8.5,
          },
          rotate: { x: -Zdog.TAU / 4 },
          color: "#facc15",
          backface: "#ca8a04",
          stroke: false,
        })
      }
      new Zdog.Shape({
        addTo: crown,
        translate: { y: -1, z: 10.5 },
        stroke: 4.2,
        color: "#ef4444",
      })
      break
    }

    default:
      break
  }
}

interface PuppyRig {
  dogAnchor: Anchor
  frontBody: Anchor
  waistAnchor: Anchor
  uprightHeadPivot: Anchor
  headAnchor: Anchor
  skinAnchor: Anchor
  leftEar: Anchor
  rightEar: Anchor
  tailAnchor: Anchor
  flLeg: Anchor
  frLeg: Anchor
  blLeg: Anchor
  brLeg: Anchor
  glassesGroup: Group
  bookGroup: Group
}

function buildZdogPuppy(
  parent: Anchor,
  mode: AicekZdogMode
): PuppyRig {
  const dogAnchor = new Zdog.Anchor({ addTo: parent })
  const frontBody = new Zdog.Anchor({ addTo: dogAnchor })

  // Longer two-segment puppy torso (+Z is chest/front, -Z is waist/hips)
  // Segment 1: Front chest & shoulders
  new Zdog.Shape({
    addTo: frontBody,
    path: [{ z: 0 }, { z: 13 }],
    stroke: 27,
    color: "#f8fafc",
  })
  // Soft cool-grey underbelly shading on chest
  new Zdog.Shape({
    addTo: frontBody,
    path: [{ z: 1 }, { z: 11 }],
    translate: { y: 4.5 },
    stroke: 21,
    color: "#d9e3f0",
  })

  // Segment 2: Articulated waist & rear torso (allows real curved C-bend when chasing tail!)
  const waistAnchor = new Zdog.Anchor({
    addTo: frontBody,
    translate: { y: 0, z: -2 },
  })
  new Zdog.Shape({
    addTo: waistAnchor,
    path: [{ z: -1 }, { z: -15 }],
    stroke: 26,
    color: "#f8fafc",
  })
  new Zdog.Shape({
    addTo: waistAnchor,
    path: [{ z: -2 }, { z: -13 }],
    translate: { y: 4.5 },
    stroke: 20,
    color: "#d9e3f0",
  })

  // Teal collar around front neck (+Z)
  new Zdog.Ellipse({
    addTo: frontBody,
    diameter: 23,
    translate: { y: -4.5, z: 15.5 },
    rotate: { x: Zdog.TAU / 4 - 0.35 },
    color: "#2ea0a8",
    stroke: 5.2,
  })
  // Shiny gold Aiček medal (icon disc only - clean from all 360 angles)
  const tag = new Zdog.Group({
    addTo: frontBody,
    translate: { y: 3.5, z: 26.5 },
  })
  new Zdog.Ellipse({
    addTo: tag,
    diameter: 9,
    fill: true,
    color: "#f5c842",
    stroke: 2,
  })
  new Zdog.Shape({
    addTo: tag,
    translate: { x: -1, y: -1.2, z: 1.4 },
    stroke: 2.5,
    color: "#fff7ae",
  })

  // Articulated robot legs with visible grey hip/shoulder joints & paws
  const makeLeg = (parentAnchor: Anchor, x: number, z: number) => {
    const leg = new Zdog.Anchor({
      addTo: parentAnchor,
      translate: { x, y: 10, z },
    })
    // Mechanical grey joint disc
    new Zdog.Shape({
      addTo: leg,
      translate: { x: x < 0 ? -2.2 : 2.2, y: 0 },
      stroke: 7.5,
      color: "#475569",
    })
    // Upper/lower white leg
    new Zdog.Shape({
      addTo: leg,
      path: [{ y: 1 }, { y: 12.5 }],
      stroke: 9.2,
      color: "#f8fafc",
    })
    // Slight forward paw pad with darker underside contrast
    new Zdog.Shape({
      addTo: leg,
      path: [{ y: 13.5, z: 0 }, { y: 13.5, z: 3.5 }],
      stroke: 8.6,
      color: "#e2e8f0",
    })
    return leg
  }

  const flLeg = makeLeg(frontBody, -9.5, 11)
  const frLeg = makeLeg(frontBody, 9.5, 11)
  const blLeg = makeLeg(waistAnchor, -9.5, -13.5)
  const brLeg = makeLeg(waistAnchor, 9.5, -13.5)

  // Longer Curled Wagging Tail mounted on the rear hip
  const tailAnchor = new Zdog.Anchor({
    addTo: waistAnchor,
    translate: { y: -4, z: -22 },
  })
  new Zdog.Shape({
    addTo: tailAnchor,
    path: [
      { y: 2, z: 3 },
      { bezier: [{ y: -4, z: -9 }, { y: -17, z: -11 }, { y: -21, z: -2 }] },
    ],
    closed: false,
    stroke: 7.4,
    color: "#f8fafc",
  })
  // Cute slightly brighter tail tip highlight
  new Zdog.Shape({
    addTo: tailAnchor,
    translate: { y: -20.5, z: -2.2 },
    stroke: 7.6,
    color: "#ffffff",
  })

  // Head Pivot mounted cleanly forward on the longer chest
  const uprightHeadPivot = new Zdog.Anchor({
    addTo: frontBody,
    translate: { y: -16.5, z: 18 },
  })
  const headAnchor = new Zdog.Anchor({
    addTo: uprightHeadPivot,
  })

  // Main chubby white robot head (radius 17.5 + 3.5 half-span = outer edge +/-21)
  new Zdog.Shape({
    addTo: headAnchor,
    path: [{ x: -3.5 }, { x: 3.5 }],
    stroke: 35,
    color: "#f8fafc",
  })
  // Soft lower cheek shading
  new Zdog.Shape({
    addTo: headAnchor,
    path: [{ x: -3 }, { x: 3 }],
    translate: { y: 4.5, z: -1 },
    stroke: 29,
    color: "#dbe4f0",
  })

  // Two-segment Floppy Charcoal Ears placed OUTSIDE head silhouette (+/-21.5 -> +/-25.5)
  // so ears emerge smoothly around the head contour instead of popping from inside the skull!
  const makeEar = (side: -1 | 1) => {
    const ear = new Zdog.Anchor({
      addTo: headAnchor,
      translate: { x: side * 21.5, y: -5, z: -2 },
    })
    // Upper ear root (curves outward past cheek)
    new Zdog.Shape({
      addTo: ear,
      path: [
        { x: 0, y: 0, z: 0 },
        { x: side * 2.5, y: 6.5, z: 0.5 },
      ],
      stroke: 9.8,
      color: "#4b505b",
    })
    // Lower floppy ear tip (independent Z-sort center for smoother turn transition)
    new Zdog.Shape({
      addTo: ear,
      path: [
        { x: side * 2.5, y: 7.5, z: 0.8 },
        { x: side * 3.8, y: 15, z: 1.8 },
      ],
      stroke: 9.2,
      color: "#383c45",
    })
    return ear
  }
  const leftEar = makeEar(-1)
  const rightEar = makeEar(1)

  // Visor & Face Group (pushed proudly to z: +18.2 so face sorts cleanly in front when facing camera)
  const faceGroup = new Zdog.Group({
    addTo: headAnchor,
    translate: { y: 1, z: 18.2 },
  })
  new Zdog.RoundedRect({
    addTo: faceGroup,
    width: 25,
    height: 13,
    cornerRadius: 6,
    fill: true,
    stroke: 2.6,
    color: "#11141d",
  })

  // Glowing Yellow LED Eyes
  for (const side of [-1, 1]) {
    if (mode === "chase" || mode === "ball") {
      new Zdog.Shape({
        addTo: faceGroup,
        path: [
          { x: side * 6.2 - 3, y: 0.6 },
          { arc: [{ x: side * 6.2, y: -3.2 }, { x: side * 6.2 + 3, y: 0.6 }] },
        ],
        closed: false,
        translate: { z: 2 },
        stroke: 2.8,
        color: "#FFE033",
      })
    } else {
      new Zdog.Shape({
        addTo: faceGroup,
        path: [{ y: -1.7 }, { y: 1.5 }],
        translate: { x: side * 6.2, z: 2 },
        stroke: 3.8,
        color: "#FFE033",
      })
    }
  }

  // Glossy Dark Nose & Smile
  new Zdog.Shape({
    addTo: faceGroup,
    translate: { y: 9.2, z: 2.5 },
    stroke: 5.8,
    color: "#161820",
  })
  new Zdog.Shape({
    addTo: faceGroup,
    translate: { x: -1.2, y: 8.5, z: 4.3 },
    stroke: 1.5,
    color: "#ffffff",
  })
  new Zdog.Shape({
    addTo: faceGroup,
    path: [
      { x: -3.8, y: 12.2 },
      { arc: [{ x: 0, y: 15 }, { x: 3.8, y: 12.2 }] },
    ],
    closed: false,
    translate: { z: 2 },
    stroke: 2,
    color: "#2b2126",
  })

  // Dedicated skin anchor so skin switching NEVER recreates Illustration/canvas!
  const skinAnchor = new Zdog.Anchor({ addTo: headAnchor })

  // Reading Glasses (shown only in reading mode)
  const glassesGroup = new Zdog.Group({
    addTo: headAnchor,
    translate: { y: 0.5, z: 21 },
    visible: mode === "reading",
  })
  for (const side of [-1, 1]) {
    new Zdog.Ellipse({
      addTo: glassesGroup,
      diameter: 8.8,
      translate: { x: side * 6.4 },
      color: "#FFD621",
      stroke: 1.8,
    })
  }
  new Zdog.Shape({
    addTo: glassesGroup,
    path: [{ x: -2 }, { x: 2 }],
    stroke: 1.8,
    color: "#FFD621",
  })

  // Open 3D Cyber Handbook (shown only in reading mode)
  const bookGroup = new Zdog.Group({
    addTo: frontBody,
    translate: { y: 4, z: 36 },
    rotate: { x: 0.52 },
    visible: mode === "reading",
  })
  new Zdog.Box({
    addTo: bookGroup,
    width: 34,
    height: 22,
    depth: 3.5,
    color: "#3730a3",
    frontFace: "#1e1b4b",
    rearFace: "#312e81",
    stroke: false,
  })
  new Zdog.Rect({
    addTo: bookGroup,
    width: 14,
    height: 18,
    translate: { x: -8, z: 2.3 },
    fill: true,
    color: "#f8fafc",
    stroke: 1,
  })
  new Zdog.Rect({
    addTo: bookGroup,
    width: 14,
    height: 18,
    translate: { x: 8, z: 2.3 },
    fill: true,
    color: "#e2e8f0",
    stroke: 1,
  })

  return {
    dogAnchor,
    frontBody,
    waistAnchor,
    uprightHeadPivot,
    headAnchor,
    skinAnchor,
    leftEar,
    rightEar,
    tailAnchor,
    flLeg,
    frLeg,
    blLeg,
    brLeg,
    glassesGroup,
    bookGroup,
  }
}

export function AicekZdog({
  mode,
  skin = "default",
  dragRotate = false,
  width = 270,
  height = 200,
  className = "w-full h-auto",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const illoRef = useRef<Illustration | null>(null)
  const skinAnchorRef = useRef<Anchor | null>(null)
  const latestSkinRef = useRef<AicekSkinId>(skin)
  latestSkinRef.current = skin

  // Mount Zdog Illustration ONCE per scene mode/size (never recreate on skin changes!)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Reset raw canvas dimensions before Zdog multiplies by devicePixelRatio
    canvas.width = width
    canvas.height = height
    canvas.style.width = ""
    canvas.style.height = ""

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const baseScale = Math.min(width / 270, height / 200)
    const zoom =
      mode === "chase"
        ? 1.92 * baseScale
        : mode === "ball"
        ? 1.88 * baseScale
        : 1.92 * baseScale

    const illo = new Zdog.Illustration({
      element: canvas,
      zoom,
      dragRotate,
    })
    illoRef.current = illo

    // Initial camera perspective per mode
    if (mode === "chase") {
      illo.rotate.x = -0.56
      illo.rotate.y = 0.2
    } else if (mode === "ball") {
      illo.rotate.x = -0.22
      illo.rotate.y = -0.82
    } else if (mode === "reading") {
      illo.rotate.x = -0.18
      illo.rotate.y = -0.36
    } else {
      illo.rotate.x = -0.16
      illo.rotate.y = -0.42
    }

    let rig: PuppyRig
    let orbitAnchor: Anchor | null = null
    let ballAnchor: Anchor | null = null
    let ballShadow: Shape | null = null

    if (mode === "chase") {
      // Soft ground shadow right beneath tight tail-chasing circle
      new Zdog.Ellipse({
        addTo: illo,
        diameter: 76,
        translate: { y: 24 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })
      // Subtle swirl motion ring hugging closely around Aiček's own feet
      new Zdog.Ellipse({
        addTo: illo,
        diameter: 74,
        quarters: 3,
        translate: { y: 23 },
        rotate: { x: Zdog.TAU / 4 },
        color: "#6366f1",
        stroke: 3,
      })

      orbitAnchor = new Zdog.Anchor({ addTo: illo })
      // Tight personal radius so he chases his own tail right around his own center!
      const runnerOffset = new Zdog.Anchor({
        addTo: orbitAnchor,
        translate: { x: 13, y: 0, z: 0 },
      })

      // Cute trailing dust puffs behind hind paws
      new Zdog.Shape({
        addTo: runnerOffset,
        translate: { x: -12, y: 20, z: -24 },
        stroke: 8,
        color: "#818cf8",
      })
      new Zdog.Shape({
        addTo: runnerOffset,
        translate: { x: -20, y: 19, z: -18 },
        stroke: 5,
        color: "#a5b4fc",
      })

      rig = buildZdogPuppy(runnerOffset, mode)
      // All 3 curve INWARD toward -X (true C-shape looking directly at his own tail!)
      rig.dogAnchor.rotate.z = -0.14
      rig.headAnchor.rotate.y = 0.68
      rig.waistAnchor.rotate.y = -0.62
      rig.tailAnchor.rotate.y = -0.45
    } else if (mode === "ball") {
      // Wide soft ground shadow under longer back-lying puppy
      new Zdog.Ellipse({
        addTo: illo,
        width: 48,
        height: 78,
        translate: { y: 25 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })

      rig = buildZdogPuppy(illo, mode)
      // Flip puppy onto its back so belly & paws face skyward (-Y)
      rig.dogAnchor.rotate.z = Math.PI
      rig.dogAnchor.translate.y = 10
      // Counter-flip head upright & tilt nose up watching the ball over front paws
      rig.uprightHeadPivot.rotate.z = Math.PI
      rig.uprightHeadPivot.translate.y = -1
      rig.uprightHeadPivot.translate.z = 24
      rig.headAnchor.rotate.x = 0.68

      // Ball shadow directly on chest between raised front paws
      ballShadow = new Zdog.Ellipse({
        addTo: illo,
        diameter: 18,
        translate: { y: -6, z: 8 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })

      // 3D Yellow-Indigo Ball hovering directly above front paws (z: +8)
      ballAnchor = new Zdog.Anchor({
        addTo: illo,
        translate: { y: -30, z: 8 },
      })
      new Zdog.Shape({
        addTo: ballAnchor,
        stroke: 24,
        color: "#FFD621",
      })
      new Zdog.Ellipse({
        addTo: ballAnchor,
        diameter: 24.5,
        color: "#4f46e5",
        stroke: 2.6,
      })
      new Zdog.Ellipse({
        addTo: ballAnchor,
        diameter: 24.5,
        rotate: { y: Zdog.TAU / 4 },
        color: "#4f46e5",
        stroke: 2.6,
      })
      new Zdog.Shape({
        addTo: ballAnchor,
        translate: { x: -4, y: -5, z: 9 },
        stroke: 4,
        color: "#fff7ae",
      })
    } else {
      new Zdog.Ellipse({
        addTo: illo,
        width: 48,
        height: 72,
        translate: { y: 24, z: 0 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })
      rig = buildZdogPuppy(illo, mode)
    }

    skinAnchorRef.current = rig.skinAnchor
    addSkinAccessories(rig.skinAnchor, latestSkinRef.current)

    let rafId = 0
    const t0 = performance.now()

    const renderFrame = (now: number) => {
      const sec = reducedMotion ? 0.35 : (now - t0) / 1000

      if (mode === "chase" && orbitAnchor) {
        orbitAnchor.rotate.y = sec * 3.0
        const stride = Math.sin(sec * 15) * 0.72
        rig.flLeg.rotate.x = stride
        rig.brLeg.rotate.x = stride
        rig.frLeg.rotate.x = -stride
        rig.blLeg.rotate.x = -stride
        rig.dogAnchor.translate.y = Math.abs(Math.sin(sec * 7.5)) * -3.8
        rig.waistAnchor.rotate.y = -0.62 + Math.sin(sec * 7.5) * 0.1
        rig.tailAnchor.rotate.y = -0.45 + Math.sin(sec * 14) * 0.35
        rig.leftEar.rotate.z = 0.16 + Math.sin(sec * 15) * 0.12
        rig.rightEar.rotate.z = -0.16 - Math.sin(sec * 15) * 0.12
      } else if (mode === "ball" && ballAnchor) {
        const cycle = (sec * 0.82) % 1
        const flight = Math.sin(cycle * Math.PI)
        const impact = Math.max(0, 1 - flight * 4.5)

        ballAnchor.translate.y = -28 - flight * 34
        ballAnchor.rotate.x = sec * 2.8
        ballAnchor.rotate.y = sec * 2.1

        if (ballShadow) {
          const s = 1 - flight * 0.45
          ballShadow.scale.set({ x: s, y: s, z: 1 })
        }

        const frontPush = -impact * 0.42 + 0.16
        rig.flLeg.rotate.x = frontPush
        rig.frLeg.rotate.x = frontPush
        const kick = Math.sin(sec * 7) * 0.38
        rig.blLeg.rotate.x = kick
        rig.brLeg.rotate.x = -kick
        rig.tailAnchor.rotate.y = Math.sin(sec * 8) * 0.36
        rig.headAnchor.rotate.x = 0.62 + flight * 0.2
      } else if (mode === "reading") {
        rig.headAnchor.rotate.y = Math.sin(sec * 1.9) * 0.16
        rig.headAnchor.rotate.x = -0.2 + Math.sin(sec * 1.2) * 0.04
        rig.leftEar.rotate.z = 0.08 + Math.sin(sec * 1.4) * 0.04
        rig.rightEar.rotate.z = -0.08 - Math.sin(sec * 1.4) * 0.04
        rig.tailAnchor.rotate.y = Math.sin(sec * 2.4) * 0.22
      } else {
        rig.dogAnchor.translate.y = Math.sin(sec * 2) * 1.5
        rig.headAnchor.rotate.y = Math.sin(sec * 1.1) * 0.15
        rig.waistAnchor.rotate.y = Math.sin(sec * 2.2) * 0.05
        rig.leftEar.rotate.z = 0.1 + Math.sin(sec * 2) * 0.06
        rig.rightEar.rotate.z = -0.1 - Math.sin(sec * 2) * 0.06
        rig.tailAnchor.rotate.y = Math.sin(sec * 4.8) * 0.32
      }

      illo.updateRenderGraph()
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      illoRef.current = null
      skinAnchorRef.current = null
    }
  }, [mode, dragRotate, width, height])

  // Lightweight live skin swap (0 canvas resize, 0 listener leak, 0 lag!)
  useEffect(() => {
    const sa = skinAnchorRef.current
    if (!sa) return
    while (sa.children.length > 0) {
      sa.removeChild(sa.children[0])
    }
    addSkinAccessories(sa, skin)
    illoRef.current?.updateRenderGraph()
  }, [skin])

  return (
    <canvas
      key={`${mode}-${dragRotate}-${width}-${height}`}
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width: "100%", maxWidth: `${width}px`, aspectRatio: `${width} / ${height}` }}
      className={`block ${className} ${dragRotate ? "cursor-grab active:cursor-grabbing touch-none" : ""}`}
    />
  )
}
