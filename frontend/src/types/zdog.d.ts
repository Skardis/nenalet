declare module "zdog" {
  export const TAU: number

  export interface VectorOptions {
    x?: number
    y?: number
    z?: number
  }

  export class Vector {
    x: number
    y: number
    z: number
    constructor(opts?: VectorOptions)
    set(opts?: VectorOptions): this
  }

  export interface AnchorOptions {
    addTo?: Anchor
    translate?: VectorOptions
    rotate?: VectorOptions
    scale?: VectorOptions | number
    visible?: boolean
  }

  export class Anchor {
    children: Anchor[]
    translate: Vector
    rotate: Vector
    scale: Vector
    visible: boolean
    constructor(opts?: AnchorOptions)
    addChild(child: Anchor): void
    removeChild(child: Anchor): void
    remove(): void
    updateGraph(): void
    updateFlatGraph(): void
    renderGraphCanvas(ctx: CanvasRenderingContext2D): void
  }

  export interface GroupOptions extends AnchorOptions {
    updateSort?: boolean
  }

  export class Group extends Anchor {
    constructor(opts?: GroupOptions)
  }

  export type PathCommand =
    | VectorOptions
    | { line: VectorOptions }
    | { move: VectorOptions }
    | { bezier: [VectorOptions, VectorOptions, VectorOptions] }
    | { arc: [VectorOptions, VectorOptions] }

  export interface ShapeOptions extends AnchorOptions {
    path?: PathCommand[]
    closed?: boolean
    stroke?: number | boolean
    fill?: boolean
    color?: string
    backface?: string | boolean
    front?: VectorOptions
    visible?: boolean
  }

  export class Shape extends Anchor {
    color: string
    stroke: number
    fill: boolean
    constructor(opts?: ShapeOptions)
  }

  export interface EllipseOptions extends ShapeOptions {
    diameter?: number
    width?: number
    height?: number
    quarters?: number
  }

  export class Ellipse extends Shape {
    constructor(opts?: EllipseOptions)
  }

  export interface RectOptions extends ShapeOptions {
    width?: number
    height?: number
  }

  export class Rect extends Shape {
    constructor(opts?: RectOptions)
  }

  export interface RoundedRectOptions extends RectOptions {
    cornerRadius?: number
  }

  export class RoundedRect extends Shape {
    constructor(opts?: RoundedRectOptions)
  }

  export interface PolygonOptions extends ShapeOptions {
    sides?: number
    radius?: number
  }

  export class Polygon extends Shape {
    constructor(opts?: PolygonOptions)
  }

  export interface HemisphereOptions extends ShapeOptions {
    diameter?: number
  }

  export class Hemisphere extends Shape {
    constructor(opts?: HemisphereOptions)
  }

  export interface ConeOptions extends ShapeOptions {
    diameter?: number
    length?: number
  }

  export class Cone extends Shape {
    constructor(opts?: ConeOptions)
  }

  export interface CylinderOptions extends ShapeOptions {
    diameter?: number
    length?: number
    frontFace?: string | boolean
    backface?: string | boolean
  }

  export class Cylinder extends Shape {
    constructor(opts?: CylinderOptions)
  }

  export interface BoxOptions extends ShapeOptions {
    width?: number
    height?: number
    depth?: number
    frontFace?: string | boolean
    rearFace?: string | boolean
    leftFace?: string | boolean
    rightFace?: string | boolean
    topFace?: string | boolean
    bottomFace?: string | boolean
  }

  export class Box extends Shape {
    constructor(opts?: BoxOptions)
  }

  export interface IllustrationOptions extends AnchorOptions {
    element: string | HTMLCanvasElement | SVGSVGElement
    zoom?: number
    centered?: boolean
    resize?: boolean | "fullscreen"
    dragRotate?: boolean | Anchor
    onDragStart?: (pointer: unknown) => void
    onDragMove?: (pointer: unknown, moveX: number, moveY: number) => void
    onDragEnd?: () => void
  }

  export class Illustration extends Anchor {
    zoom: number
    dragRotate: boolean | Anchor
    constructor(opts: IllustrationOptions)
    updateRenderGraph(): void
    setSize(width: number, height: number): void
  }

  const ZdogDefault: {
    TAU: typeof TAU
    Vector: typeof Vector
    Anchor: typeof Anchor
    Group: typeof Group
    Shape: typeof Shape
    Ellipse: typeof Ellipse
    Rect: typeof Rect
    RoundedRect: typeof RoundedRect
    Polygon: typeof Polygon
    Hemisphere: typeof Hemisphere
    Cone: typeof Cone
    Cylinder: typeof Cylinder
    Box: typeof Box
    Illustration: typeof Illustration
  }

  export default ZdogDefault
}
