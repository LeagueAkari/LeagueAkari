export const GTIMG_BASE_URL = 'https://game.gtimg.cn/'

const imageBase = `${GTIMG_BASE_URL}images/lol/act/img`

export const gtimgUrl = {
  championIcon: (alias: string) => `${imageBase}/champion/${alias}.png`,
  championSplash: (id: number) => `${imageBase}/skin/big${id}000.jpg`
}

export function isGtimgUrl(source: string) {
  try {
    const { hostname } = new URL(source, 'https://localhost')
    return (
      hostname === 'gtimg.cn' ||
      hostname.endsWith('.gtimg.cn') ||
      hostname === 'gtimg.com' ||
      hostname.endsWith('.gtimg.com')
    )
  } catch {
    return false
  }
}
