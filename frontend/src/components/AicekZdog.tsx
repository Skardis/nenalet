import { useEffect, useRef } from "react"
import Zdog, { type Anchor, type Group, type Shape } from "zdog"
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

function addSkinAccessories(headAnchor: Anchor, skin: AicekSkinId) {
  switch (skin) {
    case "cap": {
      const cap = new Zdog.Anchor({
        addTo: headAnchor,
        translate: { y: -15, z: 2 },
      })
      new Zdog.Hemisphere({
        addTo: cap,
        diameter: 32,
        rotate: { x: Zdog.TAU / 4 },
        color: "#2563eb",
        backface: "#1d4ed8",
        stroke: false,
      })
      // Brim sticking forward
      new Zdog.Ellipse({
        addTo: cap,
        width: 24,
        height: 16,
        translate: { y: 1, z: 14 },
        rotate: { x: Zdog.TAU / 4 + 0.15 },
        fill: true,
        color: "#1d4ed8",
        stroke: 3,
      })
      // Yellow front emblem button
      new Zdog.Shape({
        addTo: cap,
        translate: { y: -6, z: 16 },
        stroke: 5,
        color: "#FFD621",
      })
      break
    }

    case "headphones": {
      // Top headband arc
      new Zdog.Ellipse({
        addTo: headAnchor,
        diameter: 44,
        quarters: 2,
        translate: { y: -2, z: 0 },
        rotate: { z: -Zdog.TAU / 4 },
        color: "#334155",
        stroke: 5.5,
      })
      // Left & Right earcups
      for (const side of [-1, 1]) {
        new Zdog.Cylinder({
          addTo: headAnchor,
          diameter: 16,
          length: 6,
          translate: { x: side * 24, y: 0, z: 1 },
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
        addTo: headAnchor,
        translate: { y: -17, z: 0 },
      })
      // Brim
      new Zdog.Ellipse({
        addTo: hat,
        width: 44,
        height: 40,
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#78350f",
        stroke: 3,
      })
      // Crown
      new Zdog.Cylinder({
        addTo: hat,
        diameter: 24,
        length: 14,
        translate: { y: -7 },
        rotate: { x: Zdog.TAU / 4 },
        color: "#92400e",
        frontFace: "#78350f",
        backface: "#78350f",
        stroke: false,
      })
      // Hat band
      new Zdog.Ellipse({
        addTo: hat,
        diameter: 24.5,
        translate: { y: -2 },
        rotate: { x: Zdog.TAU / 4 },
        color: "#FFD621",
        stroke: 3,
      })
      break
    }

    case "sunglasses": {
      const shades = new Zdog.Group({
        addTo: headAnchor,
        translate: { y: -1, z: 22.5 },
      })
      for (const side of [-1, 1]) {
        new Zdog.RoundedRect({
          addTo: shades,
          width: 11,
          height: 7.5,
          cornerRadius: 2.5,
          translate: { x: side * 7.5 },
          fill: true,
          color: "#090b10",
          stroke: 2.2,
        })
      }
      // Gold bridge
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
        addTo: headAnchor,
        translate: { y: -22, z: 2 },
      })
      new Zdog.Cylinder({
        addTo: crown,
        diameter: 22,
        length: 7,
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
          diameter: 6.5,
          length: 9,
          translate: {
            x: Math.sin(angle) * 9,
            y: -4,
            z: Math.cos(angle) * 9,
          },
          rotate: { x: -Zdog.TAU / 4 },
          color: "#facc15",
          backface: "#ca8a04",
          stroke: false,
        })
      }
      // Center ruby gem
      new Zdog.Shape({
        addTo: crown,
        translate: { y: -1, z: 11 },
        stroke: 4.5,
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
  bodyAnchor: Anchor
  headAnchor: Anchor
  uprightHeadPivot: Anchor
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
  skin: AicekSkinId,
  mode: AicekZdogMode
): PuppyRig {
  const dogAnchor = new Zdog.Anchor({ addTo: parent })
  const bodyAnchor = new Zdog.Anchor({ addTo: dogAnchor })

  // White chubby robot body oriented along Z (+Z is front, -Z is tail)
  new Zdog.Shape({
    addTo: bodyAnchor,
    path: [{ z: -9 }, { z: 9 }],
    stroke: 29,
    color: "#f8fafc",
  })
  // Subtle underside belly shadow
  new Zdog.Shape({
    addTo: bodyAnchor,
    path: [{ z: -6 }, { z: 6 }],
    translate: { y: 4 },
    stroke: 24,
    color: "#dbe4f0",
  })

  // Teal collar around front neck (+Z)
  new Zdog.Ellipse({
    addTo: bodyAnchor,
    diameter: 24,
    translate: { y: -4, z: 11 },
    rotate: { x: Zdog.TAU / 4 - 0.35 },
    color: "#3c8d94",
    stroke: 5.5,
  })
  // Gold Aiček medal (circle only - never mirrors backwards!)
  const tag = new Zdog.Group({
    addTo: bodyAnchor,
    translate: { y: 4, z: 22 },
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
    translate: { y: -1, z: 1.5 },
    stroke: 2.5,
    color: "#fff7ae",
  })

  // 4 Articulated Robot Legs
  const makeLeg = (x: number, z: number) => {
    const leg = new Zdog.Anchor({
      addTo: bodyAnchor,
      translate: { x, y: 11, z },
    })
    // Mechanical grey joint disc
    new Zdog.Shape({
      addTo: leg,
      translate: { y: 0 },
      stroke: 7.5,
      color: "#525a62",
    })
    // White leg + paw pill
    new Zdog.Shape({
      addTo: leg,
      path: [{ y: 1 }, { y: 12 }],
      stroke: 9.5,
      color: "#f8fafc",
    })
    return leg
  }

  const flLeg = makeLeg(-10, 9)
  const frLeg = makeLeg(10, 9)
  const blLeg = makeLeg(-10, -9)
  const brLeg = makeLeg(10, -9)

  // Curled Wagging Tail at back (-Z)
  const tailAnchor = new Zdog.Anchor({
    addTo: bodyAnchor,
    translate: { y: -4, z: -18 },
  })
  new Zdog.Shape({
    addTo: tailAnchor,
    path: [
      { y: 2, z: 4 },
      { bezier: [{ y: -4, z: -7 }, { y: -16, z: -8 }, { y: -19, z: -1 }] },
    ],
    closed: false,
    stroke: 7.2,
    color: "#f8fafc",
  })

  // Head Pivot (supports upright neck + back-lying head tilt in Ball mode)
  const uprightHeadPivot = new Zdog.Anchor({
    addTo: dogAnchor,
    translate: { y: -17, z: 14 },
  })
  const headAnchor = new Zdog.Anchor({
    addTo: uprightHeadPivot,
  })

  // Main chubby white robot head
  new Zdog.Shape({
    addTo: headAnchor,
    path: [{ x: -5 }, { x: 5 }],
    stroke: 38,
    color: "#f8fafc",
  })

  // Dark Floppy Ears on both sides
  const makeEar = (side: -1 | 1) => {
    const ear = new Zdog.Anchor({
      addTo: headAnchor,
      translate: { x: side * 20, y: -4, z: -1 },
    })
    new Zdog.Shape({
      addTo: ear,
      path: [
        { x: 0, y: 0, z: 0 },
        { x: side * 2, y: 14, z: 1 },
      ],
      stroke: 10.5,
      color: "#3f434c",
    })
    return ear
  }
  const leftEar = makeEar(-1)
  const rightEar = makeEar(1)

  // Visor & Face Group (pushed out to z: +19.5 so Zdog keeps face cleanly in front when facing camera)
  const faceGroup = new Zdog.Group({
    addTo: headAnchor,
    translate: { y: 1, z: 19.5 },
  })
  new Zdog.RoundedRect({
    addTo: faceGroup,
    width: 26,
    height: 13.5,
    cornerRadius: 6,
    fill: true,
    stroke: 2.6,
    color: "#13161f",
  })

  // LED Eyes inside Visor
  for (const side of [-1, 1]) {
    if (mode === "chase" || mode === "ball") {
      // Happy glowing arc eyes
      new Zdog.Shape({
        addTo: faceGroup,
        path: [
          { x: side * 6.5 - 3, y: 0.5 },
          { arc: [{ x: side * 6.5, y: -3.2 }, { x: side * 6.5 + 3, y: 0.5 }] },
        ],
        closed: false,
        translate: { z: 2 },
        stroke: 2.6,
        color: "#FFE033",
      })
    } else {
      new Zdog.Shape({
        addTo: faceGroup,
        path: [{ y: -1.6 }, { y: 1.4 }],
        translate: { x: side * 6.5, z: 2 },
        stroke: 3.6,
        color: "#FFE033",
      })
    }
  }

  // Glossy Dark Nose & Smile
  new Zdog.Shape({
    addTo: faceGroup,
    translate: { y: 9.5, z: 2.5 },
    stroke: 6,
    color: "#181a20",
  })
  new Zdog.Shape({
    addTo: faceGroup,
    translate: { x: -1.2, y: 8.8, z: 4.5 },
    stroke: 1.6,
    color: "#ffffff",
  })
  new Zdog.Shape({
    addTo: faceGroup,
    path: [
      { x: -4, y: 12.5 },
      { arc: [{ x: 0, y: 15.5 }, { x: 4, y: 12.5 }] },
    ],
    closed: false,
    translate: { z: 2 },
    stroke: 2,
    color: "#2b2126",
  })

  // Reading Glasses (shown only in reading mode)
  const glassesGroup = new Zdog.Group({
    addTo: headAnchor,
    translate: { y: 0.5, z: 22.5 },
    visible: mode === "reading",
  })
  for (const side of [-1, 1]) {
    new Zdog.Ellipse({
      addTo: glassesGroup,
      diameter: 9,
      translate: { x: side * 6.8 },
      color: "#FFD621",
      stroke: 1.8,
    })
  }
  new Zdog.Shape({
    addTo: glassesGroup,
    path: [{ x: -2.2 }, { x: 2.2 }],
    stroke: 1.8,
    color: "#FFD621",
  })

  // Open 3D Cyber Handbook (shown only in reading mode)
  const bookGroup = new Zdog.Group({
    addTo: dogAnchor,
    translate: { y: 5, z: 32 },
    rotate: { x: 0.55 },
    visible: mode === "reading",
  })
  new Zdog.Box({
    addTo: bookGroup,
    width: 34,
    height: 22,
    depth: 3,
    color: "#3730a3",
    frontFace: "#1e1b4b",
    rearFace: "#312e81",
    stroke: false,
  })
  new Zdog.Rect({
    addTo: bookGroup,
    width: 14,
    height: 18,
    translate: { x: -8, z: 2.2 },
    fill: true,
    color: "#f8fafc",
    stroke: 1,
  })
  new Zdog.Rect({
    addTo: bookGroup,
    width: 14,
    height: 18,
    translate: { x: 8, z: 2.2 },
    fill: true,
    color: "#e2e8f0",
    stroke: 1,
  })

  // Apply 3D Skin Accessories
  addSkinAccessories(headAnchor, skin)

  return {
    dogAnchor,
    bodyAnchor,
    headAnchor,
    uprightHeadPivot,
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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const illo = new Zdog.Illustration({
      element: canvas,
      zoom: mode === "chase" ? 1.32 : 1.78,
      dragRotate,
    })

    // Initial camera perspective per mode
    if (mode === "chase") {
      illo.rotate.x = -0.46
      illo.rotate.y = 0.15
    } else if (mode === "ball") {
      illo.rotate.x = -0.22
      illo.rotate.y = -0.82
    } else if (mode === "reading") {
      illo.rotate.x = -0.18
      illo.rotate.y = -0.35
    } else {
      illo.rotate.x = -0.14
      illo.rotate.y = -0.28
    }

    let rig: PuppyRig
    let orbitAnchor: Anchor | null = null
    let ballAnchor: Anchor | null = null
    let chaseShadow: Anchor | null = null
    let ballShadow: Shape | null = null

    if (mode === "chase") {
      // Perspective circular floor track
      new Zdog.Ellipse({
        addTo: illo,
        diameter: 96,
        translate: { y: 24 },
        rotate: { x: Zdog.TAU / 4 },
        color: "#6366f1",
        stroke: 3,
      })

      orbitAnchor = new Zdog.Anchor({ addTo: illo })
      const runnerOffset = new Zdog.Anchor({
        addTo: orbitAnchor,
        translate: { x: 46, y: 0, z: 0 },
      })

      // Soft shadow beneath Aiček on the floor
      chaseShadow = new Zdog.Ellipse({
        addTo: runnerOffset,
        width: 34,
        height: 44,
        translate: { y: 24 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })

      // Small dust puff behind hind paws
      new Zdog.Shape({
        addTo: runnerOffset,
        translate: { y: 20, z: -28 },
        stroke: 9,
        color: "#818cf8",
      })
      new Zdog.Shape({
        addTo: runnerOffset,
        translate: { y: 19, z: -36 },
        stroke: 5.5,
        color: "#a5b4fc",
      })

      rig = buildZdogPuppy(runnerOffset, skin, mode)
      // Bank inward toward the center of the circle & peek back at tail
      rig.dogAnchor.rotate.z = -0.16
      rig.headAnchor.rotate.y = 0.48
    } else if (mode === "ball") {
      // Ground shadow under back-lying dog
      new Zdog.Ellipse({
        addTo: illo,
        width: 44,
        height: 62,
        translate: { y: 24 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })

      rig = buildZdogPuppy(illo, skin, mode)
      // Flip puppy onto its back (+Y paws now point -Y skyward!)
      rig.dogAnchor.rotate.z = Math.PI
      rig.dogAnchor.translate.y = 9
      // Counter-flip head upright inside dogAnchor and tilt nose upward toward ball
      rig.uprightHeadPivot.rotate.z = Math.PI
      rig.uprightHeadPivot.translate.y = -2
      rig.uprightHeadPivot.translate.z = 22
      rig.headAnchor.rotate.x = 0.72

      // Ball shadow on belly
      ballShadow = new Zdog.Ellipse({
        addTo: illo,
        diameter: 18,
        translate: { y: -6, z: 0 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })

      // 3D Yellow Striped Ball tossed up and down above raised front paws
      ballAnchor = new Zdog.Anchor({
        addTo: illo,
        translate: { y: -32, z: -2 },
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
        stroke: 2.5,
      })
      new Zdog.Ellipse({
        addTo: ballAnchor,
        diameter: 24.5,
        rotate: { y: Zdog.TAU / 4 },
        color: "#4f46e5",
        stroke: 2.5,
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
        width: 46,
        height: 54,
        translate: { y: 24 },
        rotate: { x: Zdog.TAU / 4 },
        fill: true,
        color: "#030021",
        stroke: false,
      })
      rig = buildZdogPuppy(illo, skin, mode)
    }

    let rafId = 0
    const t0 = performance.now()

    const renderFrame = (now: number) => {
      const sec = reducedMotion ? 0.35 : (now - t0) / 1000

      if (mode === "chase" && orbitAnchor) {
        orbitAnchor.rotate.y = sec * 2.5
        const stride = Math.sin(sec * 12) * 0.68
        rig.flLeg.rotate.x = stride
        rig.brLeg.rotate.x = stride
        rig.frLeg.rotate.x = -stride
        rig.blLeg.rotate.x = -stride
        const hop = Math.abs(Math.sin(sec * 6)) * -4.5
        rig.dogAnchor.translate.y = hop
        rig.tailAnchor.rotate.y = Math.sin(sec * 10) * 0.45
        rig.leftEar.rotate.z = 0.14 + Math.sin(sec * 12) * 0.12
        rig.rightEar.rotate.z = -0.14 - Math.sin(sec * 12) * 0.12
        if (chaseShadow) {
          chaseShadow.scale.set({ x: 1 + hop * 0.03, y: 1, z: 1 + hop * 0.03 })
        }
      } else if (mode === "ball" && ballAnchor) {
        const cycle = (sec * 0.8) % 1
        const flight = Math.sin(cycle * Math.PI) // 0 at paws, 1 at top
        const impact = Math.max(0, 1 - flight * 4.5)

        ballAnchor.translate.y = -29 - flight * 34
        ballAnchor.rotate.x = sec * 2.8
        ballAnchor.rotate.y = sec * 2.1

        if (ballShadow) {
          const s = 1 - flight * 0.45
          ballShadow.scale.set({ x: s, y: s, z: 1 })
        }

        // Front paws push up to bounce ball, hind legs kick playfully in air
        const frontPush = -impact * 0.38 + 0.18
        rig.flLeg.rotate.x = frontPush
        rig.frLeg.rotate.x = frontPush
        const kick = Math.sin(sec * 7) * 0.35
        rig.blLeg.rotate.x = kick
        rig.brLeg.rotate.x = -kick
        rig.tailAnchor.rotate.y = Math.sin(sec * 8) * 0.35
        rig.headAnchor.rotate.x = 0.68 + flight * 0.16
      } else if (mode === "reading") {
        rig.headAnchor.rotate.y = Math.sin(sec * 1.9) * 0.16
        rig.headAnchor.rotate.x = -0.22 + Math.sin(sec * 1.2) * 0.04
        rig.leftEar.rotate.z = 0.08 + Math.sin(sec * 1.4) * 0.04
        rig.rightEar.rotate.z = -0.08 - Math.sin(sec * 1.4) * 0.04
        rig.tailAnchor.rotate.y = Math.sin(sec * 2.4) * 0.22
      } else {
        rig.dogAnchor.translate.y = Math.sin(sec * 2) * 1.6
        rig.headAnchor.rotate.y = Math.sin(sec * 1.1) * 0.14
        rig.leftEar.rotate.z = 0.1 + Math.sin(sec * 2) * 0.06
        rig.rightEar.rotate.z = -0.1 - Math.sin(sec * 2) * 0.06
        rig.tailAnchor.rotate.y = Math.sin(sec * 4.5) * 0.3
      }

      illo.updateRenderGraph()
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [mode, skin, dragRotate])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`${className} ${dragRotate ? "cursor-grab active:cursor-grabbing touch-none" : ""}`}
    />
  )
}
