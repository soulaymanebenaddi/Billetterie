import { useEffect, useId, useState } from 'react'
import { getEventSeats } from '../../api/events'
import type { EventSeatDto } from '../../types/eventSeats'
import { formatSectionPrice } from '../../utils/formatters'
import { Icon } from '../ui/Icon'
import './EventSeatMap.css'

const seatLabelCollator = new Intl.Collator('fr-CA', { numeric: true })

type SeatMapResult =
  | { eventId: string; status: 'ready'; seats: EventSeatDto[] }
  | { eventId: string; status: 'error' }

type SeatRow = {
  name: string
  seats: EventSeatDto[]
}

type SeatSection = {
  name: string
  price: number | null
  currency: string | null
  rows: Map<string, SeatRow>
}

function groupSeats(seats: EventSeatDto[]) {
  const sections = new Map<string, SeatSection>()

  for (const seat of seats) {
    let section = sections.get(seat.sectionId)
    if (!section) {
      section = {
        name: seat.sectionName,
        price: seat.price,
        currency: seat.currency,
        rows: new Map(),
      }
      sections.set(seat.sectionId, section)
    }

    let row = section.rows.get(seat.rowId)
    if (!row) {
      row = { name: seat.rowName, seats: [] }
      section.rows.set(seat.rowId, row)
    }

    row.seats.push(seat)
  }

  return sections
}

export function EventSeatMap({ eventId }: { eventId: string }) {
  const headingId = useId()
  const [result, setResult] = useState<SeatMapResult | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadSeats() {
      try {
        const seats = await getEventSeats(eventId, controller.signal)
        if (!controller.signal.aborted) setResult({ eventId, status: 'ready', seats })
      } catch {
        if (!controller.signal.aborted) setResult({ eventId, status: 'error' })
      }
    }

    void loadSeats()
    return () => controller.abort()
  }, [eventId, retryCount])

  function retry() {
    setResult(null)
    setRetryCount((count) => count + 1)
  }

  const currentResult = result?.eventId === eventId ? result : null
  const sections = currentResult?.status === 'ready' ? groupSeats(currentResult.seats) : null

  return (
    <section className="event-seat-map" aria-labelledby={headingId}>
      <h2 id={headingId}>Places de la salle</h2>

      {currentResult === null && <p role="status">Chargement des sièges…</p>}

      {currentResult?.status === 'error' && (
        <div className="event-seat-map__error">
          <p role="alert">Impossible de charger les sièges.</p>
          <button className="button button--primary" type="button" onClick={retry}>
            <Icon name="refresh" /> Réessayer
          </button>
        </div>
      )}

      {sections?.size === 0 && <p role="status">Aucun siège à afficher pour cet événement.</p>}

      {sections && sections.size > 0 && (
        <div className="event-seat-map__sections">
          {Array.from(sections, ([sectionId, section]) => (
            <section key={sectionId} className="event-seat-map__section">
              <div className="event-seat-map__section-heading">
                <h3>{section.name}</h3>
                <p>{formatSectionPrice(section.price, section.currency)}</p>
              </div>
              <div
                className="event-seat-map__rows"
                role="region"
                aria-label={`Rangées de la section ${section.name}`}
                tabIndex={0}
              >
                {Array.from(section.rows, ([rowId, row]) => (
                  <div key={rowId} className="event-seat-map__row">
                    <h4>Rangée {row.name}</h4>
                    <ul className="event-seat-map__seats" role="list">
                      {row.seats
                        .toSorted((left, right) => seatLabelCollator.compare(left.label, right.label))
                        .map((seat) => (
                          <li key={seat.id} className="event-seat-map__seat">
                            <Icon name="seat" />
                            <span>{seat.label}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  )
}
