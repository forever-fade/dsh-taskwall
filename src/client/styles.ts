/** TaskWall styles. Only host theme tokens (with safe fallbacks) and a task-color palette are used. */

export const CSS = String.raw`
[data-tw-root] {
  --tw-radius: 12px;
  --tw-note-radius: 12px;
  --tw-note-bg: var(--dsw-alias-bg-layer-1, #ffffff);
  --tw-note-border: var(--dsw-alias-border-l1, #e5e7eb);
  --tw-note-strip: #b7bec7;
  --tw-note-text: var(--dsw-alias-label-primary, #111827);
  --tw-note-notes: var(--dsw-alias-label-secondary, #6b7280);
}

[data-tw-root].tw-page {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-base, #ffffff);
  font-size: 14px;
  line-height: 1.6;
}

[data-tw-root] .tw-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
}

[data-tw-root] .tw-content {
  /* Same first-level page column as the Plugins / Automation tasks pages. */
  max-width: 960px;
  margin: 0 auto;
  padding: 0 clamp(24px, 4vw, 48px) 120px;
}

[data-tw-root] .tw-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 28px;
  margin-bottom: 10px;
}

[data-tw-root] .tw-heading h1 {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: 500;
}

[data-platform='darwin'] [data-tw-root] .tw-heading {
  padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px));
}

[data-tw-root] .tw-heading-right {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
}

[data-tw-root] .tw-data {
  position: relative;
}

[data-tw-root] .tw-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 170px;
  padding: 4px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18);
}

[data-tw-root] .tw-menu button {
  padding: 7px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 12px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}

[data-tw-root] .tw-menu button:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06));
}

[data-tw-root] .tw-backup-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 320px;
  overflow: auto;
}

[data-tw-root] .tw-backup-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 8px;
  background: var(--dsw-alias-bg-base, #ffffff);
}

[data-tw-root] .tw-backup-date {
  flex: 1;
  font-size: 12px;
  color: var(--dsw-alias-label-primary, #111827);
}

[data-tw-root] .tw-backup-size {
  font-size: 11px;
  color: var(--dsw-alias-label-caption, #9ca3af);
}

[data-tw-root] .tw-kv-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 14px;
}

[data-tw-root] .tw-kv {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #6b7280);
}

[data-tw-root] .tw-kv strong {
  color: var(--dsw-alias-label-primary, #111827);
  font-weight: 600;
}

[data-tw-root] .tw-path-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

[data-tw-root] .tw-path {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-family: var(--dsw-font-family-code, ui-monospace, SFMono-Regular, Consolas, monospace);
  font-size: 11px;
  overflow-wrap: anywhere;
}

[data-tw-root] .tw-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
}

[data-tw-root] .tw-seg button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

[data-tw-root] .tw-seg button[aria-pressed='true'] {
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

[data-tw-root] .tw-seg button:hover:not([aria-pressed='true']) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06));
}

[data-tw-root] .tw-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 6px 0 14px;
}

[data-tw-root] .tw-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

[data-tw-root] .tw-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 14px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

[data-tw-root] .tw-tab:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06));
}

[data-tw-root] .tw-tab[aria-selected='true'] {
  background: var(--dsw-alias-interactive-bg-active, rgba(15, 23, 42, 0.1));
  color: var(--dsw-alias-label-primary, #111827);
  font-weight: 500;
}

[data-tw-root] .tw-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, #eef0f3);
  color: var(--dsw-alias-label-caption, #9ca3af);
  font-size: 11px;
  line-height: 18px;
  text-align: center;
}

[data-tw-root] .tw-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

[data-tw-root] .tw-select {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 12px;
}

[data-tw-root] .tw-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  margin-bottom: 16px;
}

[data-tw-root] .tw-search:focus-within {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe));
}

[data-tw-root] .tw-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 13px;
}

[data-tw-root] .tw-search input::placeholder {
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}

[data-tw-root] .tw-search-hint {
  flex: none;
  padding: 0 6px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 5px;
  color: var(--dsw-alias-label-caption, #9ca3af);
  font-size: 10px;
  line-height: 18px;
}

[data-tw-root] .tw-warning {
  margin: 0 0 12px;
  padding: 8px 12px;
  border: 1px solid var(--dsw-alias-state-warn-tertiary, #f3d19e);
  border-radius: 8px;
  background: var(--dsw-alias-state-warn-tertiary, #fff7e6);
  color: var(--dsw-alias-state-warn-label, #8a5a00);
  font-size: 12px;
}

[data-tw-root] .tw-warning--danger {
  border-color: var(--dsw-alias-state-error-primary, #d0354f);
  background: rgba(208, 53, 79, 0.08);
  color: var(--dsw-alias-state-error-primary, #d0354f);
}

[data-tw-root] .tw-wall {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
  align-items: start;
}

[data-tw-root] .tw-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

[data-tw-root] .tw-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
}

[data-tw-root] .tw-stat-label {
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
}

[data-tw-root] .tw-stat-value {
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 20px;
  font-weight: 600;
  line-height: 1.25;
}

[data-tw-root] .tw-stat-hint {
  color: var(--dsw-alias-label-caption, #9ca3af);
  font-size: 10px;
}

[data-tw-root] .tw-note {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 132px;
  padding: 14px 14px 10px;
  border: 1px solid var(--tw-note-border);
  border-radius: var(--tw-note-radius);
  background: var(--tw-note-bg);
  color: var(--tw-note-text);
  text-align: left;
  cursor: pointer;
  transition: box-shadow 120ms ease, border-color 120ms ease;
}

[data-tw-root] .tw-note:hover {
  border-color: var(--dsw-alias-border-l3, #c8cdd6);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
}

[data-tw-root] .tw-note[data-phase='archive'] {
  filter: saturate(0.72);
}

[data-tw-root] .tw-note[data-phase='trash'] {
  filter: saturate(0.55);
  opacity: 0.92;
}

[data-tw-root] .tw-note[data-highlight='true'] {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}

[data-tw-root] .tw-note:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}

[data-tw-root] .tw-note-strip {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: var(--tw-note-strip);
}

[data-tw-root] .tw-note-title {
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
  font-weight: 600;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}

[data-tw-root] .tw-note-notes {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: var(--tw-note-notes);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

[data-tw-root] .tw-note-dates {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--tw-note-notes);
}

[data-tw-root] .tw-overdue {
  color: var(--dsw-alias-state-error-primary, #d0354f);
  font-weight: 500;
}

[data-tw-root] .tw-note-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

[data-tw-root] .tw-note-badge {
  padding: 0 6px;
  border: 1px solid var(--tw-note-border);
  border-radius: 999px;
  font-size: 10px;
  line-height: 17px;
  color: var(--tw-note-notes);
}

[data-tw-root] .tw-note-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 4px;
}

[data-tw-root] .tw-note-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

[data-tw-root] .tw-icon-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 7px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--tw-note-notes);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

[data-tw-root] .tw-icon-btn:hover {
  background: rgba(15, 23, 42, 0.08);
  color: var(--tw-note-text);
}

[data-tw-root] .tw-icon-btn--danger:hover {
  background: rgba(208, 53, 79, 0.12);
  color: var(--dsw-alias-state-error-primary, #d0354f);
}

[data-tw-root] .tw-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 72px 24px;
  text-align: center;
  color: var(--dsw-alias-label-secondary, #6b7280);
}

[data-tw-root] .tw-empty h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, #111827);
}

[data-tw-root] .tw-empty p {
  margin: 0;
  max-width: 420px;
  font-size: 13px;
}

[data-tw-root] .tw-skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
}

[data-tw-root] .tw-skeleton {
  height: 142px;
  border-radius: var(--tw-note-radius);
  background: var(--dsw-alias-bg-skeleton, #eceef2);
  animation: tw-pulse 1.6s ease-in-out infinite;
}

@keyframes tw-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

[data-tw-root] .tw-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 24px;
  text-align: center;
  color: var(--dsw-alias-label-secondary, #6b7280);
}

[data-tw-root] .tw-error h3 {
  margin: 0;
  font-size: 15px;
  color: var(--dsw-alias-state-error-primary, #d0354f);
}

[data-tw-root] .tw-error p {
  margin: 0;
  max-width: 460px;
  font-size: 12px;
  overflow-wrap: anywhere;
}

[data-tw-root] .tw-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  margin-top: 28px;
  padding-top: 12px;
  border-top: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  color: var(--dsw-alias-label-caption, #9ca3af);
  font-size: 11px;
}

[data-tw-root] .tw-footer code {
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font-family: var(--dsw-font-family-code, ui-monospace, SFMono-Regular, Consolas, monospace);
  font-size: 11px;
  overflow-wrap: anywhere;
}

[data-tw-root] .tw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2, #d6d9e0);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

[data-tw-root] .tw-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06));
}

[data-tw-root] .tw-btn--primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, #4d6bfe);
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
}

[data-tw-root] .tw-btn--primary:hover {
  background: var(--dsw-alias-button-primary-hover, #3f59e0);
}

[data-tw-root] .tw-btn--danger {
  border-color: var(--dsw-alias-state-error-primary, #d0354f);
  color: var(--dsw-alias-state-error-primary, #d0354f);
}

[data-tw-root] .tw-btn--ghost {
  border-color: transparent;
  background: transparent;
}

[data-tw-root] .tw-fab {
  position: fixed;
  right: 32px;
  bottom: 32px;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border: 0;
  border-radius: 50%;
  background: var(--dsw-alias-button-primary-fill, #4d6bfe);
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.22);
  cursor: pointer;
  transition: background 120ms ease, transform 120ms ease;
}

[data-tw-root] .tw-fab:hover {
  background: var(--dsw-alias-button-primary-hover, #3f59e0);
  transform: translateY(-1px);
}

[data-tw-root] .tw-fab:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 3px;
}

[data-tw-root] .tw-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-mask-1, rgba(15, 23, 42, 0.36));
}

[data-tw-root] .tw-dialog {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: min(520px, 100%);
  max-height: calc(100vh - 96px);
  overflow: auto;
  padding: 20px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 18px 60px rgba(15, 23, 42, 0.3);
}

[data-tw-root] .tw-dialog h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

[data-tw-root] .tw-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

[data-tw-root] .tw-field label {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #6b7280);
}

[data-tw-root] .tw-input,
[data-tw-root] .tw-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l2, #d6d9e0);
  border-radius: 8px;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 13px;
}

[data-tw-root] .tw-textarea {
  min-height: 96px;
  resize: vertical;
}

[data-tw-root] .tw-input:focus,
[data-tw-root] .tw-textarea:focus {
  outline: none;
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: 0 0 0 2px rgba(77, 107, 254, 0.16);
}

[data-tw-root] .tw-dialog-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

[data-tw-root] .tw-hint {
  font-size: 11px;
  color: var(--dsw-alias-label-caption, #9ca3af);
}

[data-tw-root] .tw-error-text {
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary, #d0354f);
}

[data-tw-root] .tw-color-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

[data-tw-root] .tw-color-dot {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 50%;
  cursor: pointer;
}

[data-tw-root] .tw-color-dot[aria-pressed='true'] {
  border-color: var(--dsw-alias-label-primary, #111827);
  outline: 2px solid var(--dsw-alias-bg-layer-1, #ffffff);
  outline-offset: -3px;
}

[data-tw-root] .tw-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

[data-tw-root] .tw-toast {
  position: fixed;
  left: 50%;
  top: 40px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--dsw-alias-toast-bg, #1f2329);
  color: var(--dsw-alias-toast-label, #ffffff);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  transform: translateX(-50%);
  font-size: 13px;
}

[data-tw-root] .tw-toast button {
  border: 0;
  background: transparent;
  color: var(--dsw-alias-toast-action, #8fb3ff);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

[data-tw-root] .tw-toast button:hover {
  text-decoration: underline;
}

[data-tw-root] .tw-gantt {
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: var(--tw-radius);
  overflow-x: auto;
  overflow-y: hidden;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
}

[data-tw-root] .tw-gantt-body {
  min-width: 0;
}

[data-tw-root] .tw-gantt-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
}

[data-tw-root] .tw-gantt-head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

[data-tw-root] .tw-gantt-head-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

[data-tw-root] .tw-gantt-head p {
  margin: 0;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font-size: 11px;
}

[data-tw-root] .tw-gantt-row {
  display: grid;
  grid-template-columns: 200px 1fr;
  min-height: 44px;
  border-top: 1px solid var(--dsw-alias-border-l1, #f1f2f4);
}

[data-tw-root] .tw-gantt-row:first-of-type {
  border-top: 0;
}

[data-tw-root] .tw-gantt-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  justify-content: center;
  padding: 6px 12px;
  border-right: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  overflow: hidden;
}

[data-tw-root] .tw-gantt-label[data-clickable='true'] {
  cursor: pointer;
}

[data-tw-root] .tw-gantt-label[data-clickable='true']:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06));
}

[data-tw-root] .tw-gantt-label span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
}

[data-tw-root] .tw-gantt-label small {
  color: var(--dsw-alias-label-caption, #9ca3af);
  font-size: 10px;
}

[data-tw-root] .tw-gantt-track {
  position: relative;
  min-width: 0;
  touch-action: none;
  user-select: none;
  background-image: linear-gradient(to right, transparent calc(100% - 1px), var(--dsw-alias-border-l1, #f1f2f4) 0);
  background-size: calc(100% / var(--tw-gantt-days, 14)) 100%;
}

[data-tw-root] .tw-gantt-bar {
  position: absolute;
  top: 50%;
  height: 20px;
  min-width: 8px;
  border: 1px solid var(--tw-note-border);
  border-radius: 6px;
  background: var(--tw-note-bg);
  transform: translateY(-50%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
  touch-action: none;
  user-select: none;
}

[data-tw-root] .tw-gantt-bar[data-draggable='true'] {
  cursor: grab;
}

[data-tw-root] .tw-gantt-bar[data-dragging='true'] {
  cursor: grabbing;
  z-index: 2;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.25);
}

[data-tw-root] .tw-gantt-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 8px;
  border-radius: 3px;
  background: transparent;
}

[data-tw-root] .tw-gantt-handle--start {
  left: -2px;
  cursor: ew-resize;
}

[data-tw-root] .tw-gantt-handle--end {
  right: -2px;
  cursor: ew-resize;
}

[data-tw-root] .tw-gantt-bar:hover .tw-gantt-handle {
  background: rgba(15, 23, 42, 0.18);
}

[data-tw-root] .tw-gantt-marker {
  position: absolute;
  top: 50%;
  z-index: 3;
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--dsw-alias-state-success-primary, #22c55e);
  transform: translate(-50%, -50%) rotate(45deg);
  pointer-events: none;
}

[data-tw-root] .tw-gantt-marker[data-kind='cancelled'],
[data-tw-root] .tw-gantt-marker[data-kind='deleted'] {
  background: var(--dsw-alias-label-caption, #9ca3af);
}

[data-tw-root] .tw-gantt-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 8px 16px;
  border-top: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 10px;
}

[data-tw-root] .tw-gantt-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

[data-tw-root] .tw-gantt-legend-item i {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 3px;
  border: 1px solid var(--dsw-alias-border-l2, #d6d9e0);
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
}

[data-tw-root] .tw-gantt-legend-item i[data-kind='completed'] {
  border-color: transparent;
  border-radius: 2px;
  background: var(--dsw-alias-state-success-primary, #22c55e);
  transform: rotate(45deg);
}

[data-tw-root] .tw-gantt-legend-item i[data-kind='cancelled'],
[data-tw-root] .tw-gantt-legend-item i[data-kind='deleted'] {
  border-color: transparent;
  border-radius: 2px;
  background: var(--dsw-alias-label-caption, #9ca3af);
  transform: rotate(45deg);
}

[data-tw-root] .tw-gantt-legend-item i[data-kind='today'] {
  width: 2px;
  height: 12px;
  border: 0;
  border-radius: 0;
  background: var(--dsw-alias-state-error-primary, #ef4444);
}

[data-tw-root] .tw-gantt-bar[data-overdue='true'] {
  border-color: var(--dsw-alias-state-error-primary, #d0354f);
  background: rgba(208, 53, 79, 0.16);
}

[data-tw-root] .tw-gantt-bar[data-done='true']::after {
  content: '';
  position: absolute;
  top: 50%;
  right: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary, #22c55e);
  transform: translateY(-50%);
}

[data-tw-root] .tw-gantt-today {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--dsw-alias-state-error-primary, #ef4444);
  opacity: 0.8;
}

[data-tw-root] .tw-gantt-today-label {
  position: absolute;
  top: 2px;
  padding-left: 4px;
  color: var(--dsw-alias-state-error-primary, #ef4444);
  font-size: 9px;
  white-space: nowrap;
}

[data-tw-root] .tw-gantt-days {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  padding: 4px 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  color: var(--dsw-alias-label-caption, #9ca3af);
  font-size: 9px;
  text-align: center;
}

[data-tw-root] .tw-gantt-days span {
  overflow: hidden;
}

[data-tw-root] .tw-gantt-unscheduled {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-top: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 12px;
}

[data-tw-root] .tw-gantt-chip {
  padding: 2px 8px;
  border: 1px solid var(--dsw-alias-border-l2, #d6d9e0);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

[data-tw-root] .tw-gantt-chip:hover:not(:disabled) {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-label-primary, #111827);
}

[data-tw-root] .tw-gantt-chip:disabled {
  cursor: default;
  opacity: 0.7;
}

[data-tw-root] .tw-gantt-empty {
  padding: 56px 24px;
  text-align: center;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font-size: 12px;
}

@media (max-width: 720px) {
  [data-tw-root] .tw-gantt-row {
    grid-template-columns: 130px 1fr;
  }
  [data-tw-root] .tw-fab {
    right: 20px;
    bottom: 20px;
  }
  [data-tw-root] .tw-content {
    padding-inline: 16px;
  }
  [data-tw-root] .tw-dialog-row {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-tw-root] .tw-note,
  [data-tw-root] .tw-fab {
    transition: none;
  }
  [data-tw-root] .tw-skeleton {
    animation: none;
  }
}

/* Task color palette: light theme. */
[data-tw-root] .tw-note[data-color='amber'] { --tw-note-bg: #fff8e6; --tw-note-border: #f0dcae; --tw-note-strip: #f0c96b; --tw-note-text: #3f3421; --tw-note-notes: #7a6a48; }
[data-tw-root] .tw-note[data-color='rose'] { --tw-note-bg: #ffeef0; --tw-note-border: #f4cdd4; --tw-note-strip: #ec93a4; --tw-note-text: #4a2530; --tw-note-notes: #7f5460; }
[data-tw-root] .tw-note[data-color='mint'] { --tw-note-bg: #eaf7ef; --tw-note-border: #c3e3d2; --tw-note-strip: #7fc9a1; --tw-note-text: #1f3b2c; --tw-note-notes: #486b58; }
[data-tw-root] .tw-note[data-color='blue'] { --tw-note-bg: #eef4ff; --tw-note-border: #cfdbf7; --tw-note-strip: #8aa4ec; --tw-note-text: #26324d; --tw-note-notes: #54637f; }
[data-tw-root] .tw-note[data-color='violet'] { --tw-note-bg: #f3f0ff; --tw-note-border: #ddd3f4; --tw-note-strip: #a998e0; --tw-note-text: #312a4a; --tw-note-notes: #5f5678; }
[data-tw-root] .tw-note[data-color='slate'] { --tw-note-bg: #f3f4f6; --tw-note-border: #e2e5e9; --tw-note-strip: #b7bec7; --tw-note-text: #2d3238; --tw-note-notes: #5d6670; }

/* Task color palette: dark theme. */
body[data-ds-dark-theme] [data-tw-root] .tw-note[data-color='amber'] { --tw-note-bg: #2c2517; --tw-note-border: #4a3f22; --tw-note-strip: #b08b3c; --tw-note-text: #f2e7cb; --tw-note-notes: #c7b98f; }
body[data-ds-dark-theme] [data-tw-root] .tw-note[data-color='rose'] { --tw-note-bg: #2f1d22; --tw-note-border: #4d2a33; --tw-note-strip: #c06a7c; --tw-note-text: #f5dde2; --tw-note-notes: #cfa0ab; }
body[data-ds-dark-theme] [data-tw-root] .tw-note[data-color='mint'] { --tw-note-bg: #17281f; --tw-note-border: #26422f; --tw-note-strip: #5da37d; --tw-note-text: #d9f0e3; --tw-note-notes: #93bfa9; }
body[data-ds-dark-theme] [data-tw-root] .tw-note[data-color='blue'] { --tw-note-bg: #1a2236; --tw-note-border: #2a3854; --tw-note-strip: #5f7fd0; --tw-note-text: #dce6ff; --tw-note-notes: #9fb0d4; }
body[data-ds-dark-theme] [data-tw-root] .tw-note[data-color='violet'] { --tw-note-bg: #241f35; --tw-note-border: #38304f; --tw-note-strip: #8573bd; --tw-note-text: #e8e0ff; --tw-note-notes: #b3a6d4; }
body[data-ds-dark-theme] [data-tw-root] .tw-note[data-color='slate'] { --tw-note-bg: #23262b; --tw-note-border: #363b42; --tw-note-strip: #6d7681; --tw-note-text: #e5e8ec; --tw-note-notes: #a0a8b2; }

/* Color dots reuse the same palette. */
[data-tw-root] .tw-color-dot[data-color='amber'] { background: #f0c96b; }
[data-tw-root] .tw-color-dot[data-color='rose'] { background: #ec93a4; }
[data-tw-root] .tw-color-dot[data-color='mint'] { background: #7fc9a1; }
[data-tw-root] .tw-color-dot[data-color='blue'] { background: #8aa4ec; }
[data-tw-root] .tw-color-dot[data-color='violet'] { background: #a998e0; }
[data-tw-root] .tw-color-dot[data-color='slate'] { background: #b7bec7; }

/* Gantt bars reuse the sticky-note palette. */
[data-tw-root] .tw-gantt-bar[data-color='amber'] { --tw-note-bg: #fdf1cf; --tw-note-border: #e2c47a; }
[data-tw-root] .tw-gantt-bar[data-color='rose'] { --tw-note-bg: #fbdde2; --tw-note-border: #e7a5b2; }
[data-tw-root] .tw-gantt-bar[data-color='mint'] { --tw-note-bg: #d9f0e3; --tw-note-border: #9ccfb4; }
[data-tw-root] .tw-gantt-bar[data-color='blue'] { --tw-note-bg: #dfe8ff; --tw-note-border: #a9bdf0; }
[data-tw-root] .tw-gantt-bar[data-color='violet'] { --tw-note-bg: #e9e2fb; --tw-note-border: #b9a9e5; }
[data-tw-root] .tw-gantt-bar[data-color='slate'] { --tw-note-bg: #e9ecef; --tw-note-border: #c3c9d1; }
body[data-ds-dark-theme] [data-tw-root] .tw-gantt-bar[data-color='amber'] { --tw-note-bg: #3a301c; --tw-note-border: #6b5728; }
body[data-ds-dark-theme] [data-tw-root] .tw-gantt-bar[data-color='rose'] { --tw-note-bg: #3a2429; --tw-note-border: #6d3a46; }
body[data-ds-dark-theme] [data-tw-root] .tw-gantt-bar[data-color='mint'] { --tw-note-bg: #1d3327; --tw-note-border: #356b4d; }
body[data-ds-dark-theme] [data-tw-root] .tw-gantt-bar[data-color='blue'] { --tw-note-bg: #202b45; --tw-note-border: #3b548c; }
body[data-ds-dark-theme] [data-tw-root] .tw-gantt-bar[data-color='violet'] { --tw-note-bg: #2b2440; --tw-note-border: #4c3d72; }
body[data-ds-dark-theme] [data-tw-root] .tw-gantt-bar[data-color='slate'] { --tw-note-bg: #2b2f35; --tw-note-border: #4a525c; }
`
