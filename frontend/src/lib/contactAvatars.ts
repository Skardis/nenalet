import { resolveMediaUrl } from "@/lib/api"

const FEMALE_CUES =
  /(tereza|eliška|eliska|klára|klara|lucie|anna|sára|sara|natál|natal|karolín|karolin|nikol|veronik|adél|adel|bára|bara|kristýn|kristyn|katk|míša|misa|jana|petra|eva|markét|market|lenka|katerin|kateřin|denis|simona|anežk|anezk|barbora|marie|hana)\b/i

const CZECH_FIRST_NAMES =
  /(jakub|honza|tomáš|tomas|lukáš|lukas|marek|filip|ondra|matěj|matej|petr|martin|adam|david|kub|vojta|jan|pavel|tereza|eliška|klára|lucie|anna|sára|natálie|karolína|nikola|veronika|adéla|bára|jana|petra|eva|lenka)/i

/**
 * Selects a realistic synthetic portrait matching the platform and contact persona.
 * Returns null for institutional contacts (banks / police / official hotlines).
 */
export function resolveContactAvatarUrl(
  platform: string,
  displayName: string,
  handle?: string
): string | null {
  const combined = `${displayName} ${handle || ""}`.toLowerCase()

  if (
    platform === "banka" ||
    /\b(banka|bankabohemia|pčr|policie|oficiální linka|podpora|úřad)\b/i.test(combined)
  ) {
    return null
  }

  if (/\b(máma|mamka|maminka|rodič)\b/i.test(combined)) {
    return resolveMediaUrl("photos/avatars/woman-mom.jpg")
  }

  if (/(giveaway|soutěž|soutez|výhra|vyhra|tech|drop|shop|store|official)/i.test(combined)) {
    return resolveMediaUrl("photos/avatars/shop-giveaway.jpg")
  }

  if (platform === "stream") {
    return resolveMediaUrl("photos/avatars/gamer-avatar.jpg")
  }

  if (platform === "diecord" && !CZECH_FIRST_NAMES.test(combined)) {
    return resolveMediaUrl("photos/avatars/gamer-avatar.jpg")
  }

  const isTeenContext =
    platform === "diecord" ||
    platform === "instakram" ||
    platform === "whatzapp" ||
    /(spolužák|spoluzak|spolužač|tříd|trid|7\.b|8\.a|9\.a)/i.test(combined)

  const cleanFirst = displayName.trim().split(/[\s(]+/)[0] || ""
  const isFemale =
    FEMALE_CUES.test(combined) ||
    (!platform.includes("stream") && cleanFirst.length >= 3 && cleanFirst.toLowerCase().endsWith("a") && !/honza|jirka|míra|láďa|kuba/i.test(cleanFirst))

  if (isTeenContext) {
    return resolveMediaUrl(
      isFemale ? "photos/avatars/teen-girl.jpg" : "photos/avatars/teen-boy.jpg"
    )
  }

  if (isFemale) {
    return resolveMediaUrl("photos/avatars/woman-casual.jpg")
  }

  let hash = 0
  for (let i = 0; i < displayName.length; i++) {
    hash = (hash * 31 + displayName.charCodeAt(i)) | 0
  }
  return resolveMediaUrl(
    Math.abs(hash) % 2 === 0
      ? "photos/avatars/man-casual.jpg"
      : "photos/avatars/man-adult.jpg"
  )
}
