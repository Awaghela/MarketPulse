
import React from 'react'
import useLiveTicks from './useLiveTicks'
import TickerChart from './components/TickerChart'

export default function App() {
  const { points, latestPrice } = useLiveTicks('AAPL')

  return (
    <main style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '2rem',
      padding: '2rem',
      minHeight: '100vh',
      backgroundColor: '#0f172a',
      color: '#f8fafc',
      boxSizing: 'border-box',
    }}>
      <header className="card" style={{
        width: '100%',
        maxWidth: '800px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        rowGap: '1rem',
      }}>
        <div className="ticker-header">
          <div className="pill">LIVE • AAPL</div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            MarketPulse Real‑Time Feed
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            ws://localhost:5000
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div className="price">
            {latestPrice ? latestPrice.toFixed(2) : '--.--'}
          </div>
          <div className="subtext">
            Last update in real time
          </div>
        </div>
      </header>

      <section style={{ width: '100%', maxWidth: '800px' }}>
        <TickerChart data={points} />
      </section>

      <section className="card" style={{
        width: '100%',
        maxWidth: '800px',
        fontSize: '0.9rem',
        lineHeight: '1.4rem',
        color: '#94a3b8',
      }}>
        <div style={{ fontWeight: 600, fontSize: '0.8rem', color: '#f8fafc', marginBottom: '0.5rem' }}>
          System Status
        </div>
        <ul style={{ margin: 0, paddingLeft: '1rem' }}>
          <li>Frontend connected to ws://localhost:5000</li>
          <li>Node.js server ingesting ticks → PostgreSQL</li>
          <li>C++ engine simulating live feed (AAPL, MSFT, META)</li>
        </ul>
      </section>
    </main>
  )
}
