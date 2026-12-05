/** Gráficos da Dashboard. */
import { useState } from 'react';
import { Card } from '../ui/Card';

export interface ChartSlice {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartCardProps {
  title: string;
  subtitle?: string;
  data: ChartSlice[];
  emptyMessage: string;
}

export function DonutChartCard({
  title,
  subtitle = 'Distribuição',
  data,
  emptyMessage,
}: DonutChartCardProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <Card title={title} subtitle={subtitle}>
      {total === 0 ? (
        <p
          style={{
            margin: 0,
            padding: 'var(--space-6) 0',
            color: 'var(--color-text-secondary)',
            fontSize: 'var(--text-sm)',
            textAlign: 'center',
          }}
        >
          {emptyMessage}
        </p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 'var(--space-4)',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <svg
              width="156"
              height="156"
              viewBox="0 0 156 156"
              role="img"
              aria-label={`Gráfico de ${title}`}
            >
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="#eeede2"
                strokeWidth="22"
              />
              {data.map((slice, idx) => {
                if (slice.value === 0) return null;
                const fraction = slice.value / total;
                const dash = fraction * circumference;
                const dashArray = `${dash} ${circumference - dash}`;
                const dashOffset = -cumulativeOffset;
                cumulativeOffset += dash;
                const isActive = activeIndex === idx;

                return (
                  <circle
                    key={slice.label}
                    cx="78"
                    cy="78"
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isActive ? 26 : 22}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 78 78)"
                    style={{
                      cursor: 'pointer',
                      transition: 'stroke-width 150ms ease',
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    <title>{`${slice.label}: ${slice.value} (${Math.round(
                      fraction * 100
                    )}%)`}</title>
                  </circle>
                );
              })}
              <text
                x="78"
                y="74"
                textAnchor="middle"
                fill="#34495e"
                fontSize="22"
                fontWeight="700"
              >
                {activeIndex !== null ? data[activeIndex].value : total}
              </text>
              <text
                x="78"
                y="94"
                textAnchor="middle"
                fill="#475569"
                fontSize="11"
                fontWeight="600"
              >
                {activeIndex !== null ? 'selecionado' : 'total'}
              </text>
            </svg>
          </div>

          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-2)',
            }}
          >
            {data.map((slice, idx) => {
              const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
              const isActive = activeIndex === idx;
              return (
                <li key={slice.label}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onFocus={() => setActiveIndex(idx)}
                    onBlur={() => setActiveIndex(null)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-2)',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid',
                      borderColor: isActive ? '#34495e' : 'transparent',
                      backgroundColor: isActive ? '#faf9f4' : 'transparent',
                      textAlign: 'left',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: 3,
                          backgroundColor: slice.color,
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ fontWeight: 600, color: '#111822' }}>
                        {slice.label}
                      </span>
                    </span>
                    <span style={{ color: '#475569', fontWeight: 600 }}>
                      {slice.value} ({pct}%)
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}

export interface VerticalBarChartCardProps {
  title: string;
  subtitle?: string;
  data: ChartSlice[];
}

export function VerticalBarChartCard({
  title,
  subtitle = 'Pacientes por status',
  data,
}: VerticalBarChartCardProps) {
  const maxVal = Math.max(4, ...data.map((d) => d.value));

  return (
    <Card title={title} subtitle={subtitle}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-4)',
            justifyContent: 'center',
          }}
        >
          {data.map((item) => (
            <div
              key={item.label}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                color: 'var(--color-text-heading)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: item.color,
                }}
              />
              <span>
                {item.label}: {item.value}
              </span>
            </div>
          ))}
        </div>

        <div
          role="img"
          aria-label={`Gráfico de barras de ${title}`}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(72px, 1fr))`,
            gap: 'var(--space-4)',
            alignItems: 'end',
            minHeight: 190,
            padding: 'var(--space-4) var(--space-3) var(--space-2)',
            borderBottom: '2px solid var(--color-border-strong)',
            backgroundImage:
              'repeating-linear-gradient(to top, transparent, transparent 36px, rgba(52,73,94,0.08) 36px, rgba(52,73,94,0.08) 37px)',
          }}
        >
          {data.map((item) => {
            const heightPct = maxVal > 0 ? Math.round((item.value / maxVal) * 100) : 0;
            return (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: '100%',
                  gap: 'var(--space-2)',
                }}
              >
                <span
                  style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: 700,
                    color: 'var(--color-text-heading)',
                  }}
                >
                  {item.value}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 88,
                    height: `${Math.max(8, Math.round(heightPct * 1.25))}px`,
                    backgroundColor: item.color,
                    borderRadius: '8px 8px 0 0',
                    transition: 'height 220ms ease',
                  }}
                />
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    color: 'var(--color-text-secondary)',
                    textAlign: 'center',
                  }}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
