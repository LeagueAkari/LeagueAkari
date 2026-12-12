export interface SkinVariant {
  id: number
  name: string
  image: string
}

export interface SkinOption extends SkinVariant {
  disabled: boolean
  chromas: (SkinVariant & { color: string })[]
}
