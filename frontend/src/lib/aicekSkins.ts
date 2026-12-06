import { useEffect, useState } from "react"

export type AicekSkinId =
  | "default"
  | "cap"
  | "headphones"
  | "detective"
  | "sunglasses"
  | "glasses3d"
  | "hardhat"
  | "mask"
  | "chef"
  | "santa"
  | "eyepatch"
  | "pirate"
  | "laurel"
  | "tophat"
  | "grad"
  | "hockey"
  | "tiara"
  | "knight"
  | "snake"
  | "crown"

export interface AicekSkinMeta {
  id: AicekSkinId
  name: string
  unlockLevel: number
  description: string
}

export const AICEK_SKINS: AicekSkinMeta[] = [
  { id: "default", name: "Klasický Aiček", unlockLevel: 1, description: "Základní kyber-průvodce připravený do akce" },
  { id: "cap", name: "Kšiltovka", unlockLevel: 2, description: "Uvolněný street styl pro pozorné nováčky" },
  { id: "headphones", name: "Herní sluchátka", unlockLevel: 3, description: "Pro dlouhé hlídky na Diecordu a Streamu" },
  { id: "detective", name: "Detektivní klobouk", unlockLevel: 4, description: "Pátrá po každém podvodníkovi v inzerátech" },
  { id: "sunglasses", name: "Sluneční brýle", unlockLevel: 5, description: "Cool pohled, co prohlédne každý nátlak" },
  { id: "glasses3d", name: "3D brýle", unlockLevel: 6, description: "Vidí triky podvodníků ze všech úhlů" },
  { id: "hardhat", name: "Stavební helma", unlockLevel: 7, description: "Ochrana před pádem do falešných odkazů" },
  { id: "mask", name: "Rouška", unlockLevel: 8, description: "Digitální hygiena proti virům a phishingu" },
  { id: "chef", name: "Šéfkuchař", unlockLevel: 9, description: "Vaří podvodníkům horkou chvilku (včetně zástěrky)" },
  { id: "santa", name: "Vánoční čepice", unlockLevel: 10, description: "Hlídá slevové pasti nejen před Vánoci" },
  { id: "eyepatch", name: "Pirátská páska", unlockLevel: 11, description: "Jedno oko stačí k odhalení kradené fotky" },
  { id: "pirate", name: "Pirátský šátek", unlockLevel: 12, description: "Nedovolí nikomu vykrást tvůj účet" },
  { id: "laurel", name: "Vavřínový věnec", unlockLevel: 13, description: "Odměna pro šampióny kritického myšlení" },
  { id: "tophat", name: "Cylindr", unlockLevel: 14, description: "Elegance a chladná hlava při vyjednávání" },
  { id: "grad", name: "Akademik", unlockLevel: 15, description: "Promovaný expert na Reverse Image Search" },
  { id: "hockey", name: "Brankářská maska", unlockLevel: 16, description: "Vychytá každý falešný platební odkaz" },
  { id: "tiara", name: "Královská tiára", unlockLevel: 17, description: "Blyštivá korunka pro opravdové mistry" },
  { id: "knight", name: "Rytířská přilba", unlockLevel: 18, description: "Obrněná ochrana celé třídy" },
  { id: "snake", name: "Kamarád hadík", unlockLevel: 19, description: "Věrný malý parťák co větří každou lest" },
  { id: "crown", name: "Zlatá koruna", unlockLevel: 20, description: "Nejvyšší trofej pro Anti-Scam Legendy" },
]

const SKIN_STORAGE_PREFIX = "nenalet_aicek_skin_v2_"
const SKIN_EVENT_NAME = "nenalet-aicek-skin-changed"

let activeUserId: string | null = null
let activeUserLevel = 1
let activeDemoUnlock = false

function storageKeyForUser(uid: string | null): string {
  return `${SKIN_STORAGE_PREFIX}${uid || "anon"}`
}

export function getSkinById(id: string | null | undefined): AicekSkinMeta {
  return AICEK_SKINS.find((s) => s.id === id) || AICEK_SKINS[0]
}

export function getSkinUnlockedAtLevel(level: number): AicekSkinMeta | undefined {
  return AICEK_SKINS.find((s) => s.unlockLevel === level && s.id !== "default")
}

export function isSkinUnlocked(id: AicekSkinId): boolean {
  if (activeDemoUnlock) return true
  return activeUserLevel >= getSkinById(id).unlockLevel
}

export function getEquippedAicekSkin(): AicekSkinId {
  if (!activeUserId) return "default"
  try {
    const raw = localStorage.getItem(storageKeyForUser(activeUserId))
    if (raw && AICEK_SKINS.some((s) => s.id === raw)) {
      const candidate = raw as AicekSkinId
      return isSkinUnlocked(candidate) ? candidate : "default"
    }
  } catch {
    // ignore storage errors
  }
  return "default"
}

export function setEquippedAicekSkin(id: AicekSkinId) {
  const safeId: AicekSkinId = isSkinUnlocked(id) ? id : "default"
  if (activeUserId) {
    try {
      localStorage.setItem(storageKeyForUser(activeUserId), safeId)
    } catch {
      // ignore storage errors
    }
  }
  window.dispatchEvent(new CustomEvent<AicekSkinId>(SKIN_EVENT_NAME, { detail: safeId }))
}

export function syncAicekSkinAccess(userId: string | null, userLevel: number, demoUnlockAll: boolean) {
  activeUserId = userId
  activeUserLevel = Math.max(1, userLevel || 1)
  activeDemoUnlock = demoUnlockAll
  const effective = getEquippedAicekSkin()
  window.dispatchEvent(new CustomEvent<AicekSkinId>(SKIN_EVENT_NAME, { detail: effective }))
}

export function hydrateAicekSkinFromServer(
  userId: string | null,
  serverSkin?: string | null,
  userLevel = 1,
  demoUnlockAll = false
) {
  if (!userId || !serverSkin) return
  activeUserId = userId
  activeUserLevel = Math.max(1, userLevel || 1)
  activeDemoUnlock = demoUnlockAll
  const candidate = serverSkin.trim() as AicekSkinId
  if (!AICEK_SKINS.some((s) => s.id === candidate)) return
  if (!isSkinUnlocked(candidate)) return
  try {
    const existing = localStorage.getItem(storageKeyForUser(userId))
    if (existing !== candidate) {
      localStorage.setItem(storageKeyForUser(userId), candidate)
      window.dispatchEvent(new CustomEvent<AicekSkinId>(SKIN_EVENT_NAME, { detail: candidate }))
    }
  } catch {
    // ignore storage errors
  }
}

export function useEquippedAicekSkin(): AicekSkinId {
  const [skin, setSkin] = useState<AicekSkinId>(() => getEquippedAicekSkin())

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<AicekSkinId>).detail
      if (detail && isSkinUnlocked(detail)) {
        setSkin(detail)
      } else {
        setSkin(getEquippedAicekSkin())
      }
    }
    const onStorage = () => {
      setSkin(getEquippedAicekSkin())
    }
    window.addEventListener(SKIN_EVENT_NAME, onCustom)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener(SKIN_EVENT_NAME, onCustom)
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  return skin
}
