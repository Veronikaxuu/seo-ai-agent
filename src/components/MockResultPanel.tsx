import type { ParsedResultItem } from '../data/mockData'
import StatusBadge from './StatusBadge'

type MockResultPanelProps = {
  title: string
  description: string
  statusLabel: string
  statusTone: 'green' | 'purple' | 'yellow' | 'gray' | 'pink'
  items: ParsedResultItem[]
}

function MockResultPanel({
  title,
  description,
  statusLabel,
  statusTone,
  items,
}: MockResultPanelProps) {
  return (
    <div className="mock-result-panel">
      <div className="mock-result-panel__header">
        <div>
          <h4>{title}</h4>
          <p>{description}</p>
        </div>
        <StatusBadge label={statusLabel} tone={statusTone} />
      </div>

      <div className="mock-result-panel__body">
        {items.map((item) => (
          <div key={item.label} className="mock-result-panel__item">
            <span>{item.label}</span>
            {Array.isArray(item.value) ? (
              <div className="chip-group">
                {item.value.map((value) => (
                  <span key={value} className="chip">
                    {value}
                  </span>
                ))}
              </div>
            ) : (
              <strong>{item.value}</strong>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default MockResultPanel
