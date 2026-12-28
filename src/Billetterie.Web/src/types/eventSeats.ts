export type EventSeatDto = {
    id: string
    label: string
    rowId: string
    rowName: string
    sectionId: string
    sectionName: string
    price: number | null
    currency: string | null
    isAvailable: boolean
}
