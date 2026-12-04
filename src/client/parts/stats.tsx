/** Compact statistics cards shown above the archive / trash content. */

import * as React from 'react'

export interface StatItem {
  label: string
  value: string
  hint?: string
}

/** Render one row of statistics cards; returns null when there is nothing to show. */
export function StatsBar({ items, label }: { items: readonly StatItem[]; label: string }): React.ReactElement | null {
  if (items.length === 0) return null
  return React.createElement('section', { className: 'tw-stats', 'aria-label': label },
    ...items.map(item => React.createElement('div', { className: 'tw-stat', key: item.label },
      React.createElement('span', { className: 'tw-stat-label' }, item.label),
      React.createElement('span', { className: 'tw-stat-value' }, item.value),
      item.hint !== undefined ? React.createElement('span', { className: 'tw-stat-hint' }, item.hint) : null)))
}
