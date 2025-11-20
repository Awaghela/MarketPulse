
import { useEffect, useState, useRef } from 'react'

export interface TickPoint {
  timestamp: number
  price: number
}

export default function useLiveTicks(symbol: string = 'AAPL') {
  const [points, setPoints] = useState<TickPoint[]>([])
  const latestPriceRef = useRef<number | null>(null)

  useEffect(() => {
    let ws: WebSocket | null = null

    async function init() {
      try {
        const resp = await fetch(`http://localhost:5000/api/history/${symbol}`)
        const data = await resp.json()
        if (Array.isArray(data.points)) {
          setPoints(data.points)
          if (data.points.length > 0) {
            latestPriceRef.current = data.points[data.points.length - 1].price
          }
        }
      } catch (err) {
        console.error('Failed to load history:', err)
      }

      ws = new WebSocket('ws://localhost:5000')
      ws.onmessage = (msg) => {
        try {
          const tick = JSON.parse(msg.data)
          if (tick.symbol !== symbol) return

          const newPoint = {
            timestamp: Number(tick.timestamp),
            price: Number(tick.price),
          }

          latestPriceRef.current = newPoint.price

          setPoints(prev => {
            const next = [...prev, newPoint]
            if (next.length > 100) {
              return next.slice(next.length - 100)
            }
            return next
          })
        } catch (err) {
          console.error('WS parse error:', err)
        }
      }
    }

    init()

    return () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close()
      }
    }
  }, [symbol])

  return {
    points,
    latestPrice: latestPriceRef.current,
  }
}
