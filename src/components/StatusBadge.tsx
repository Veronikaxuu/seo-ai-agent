type StatusBadgeProps = {
  label: string
  tone: 'green' | 'purple' | 'yellow' | 'gray' | 'pink'
}

function StatusBadge({ label, tone }: StatusBadgeProps) {
  return <span className={`status-badge status-badge--${tone}`}>{label}</span>
}

export default StatusBadge
