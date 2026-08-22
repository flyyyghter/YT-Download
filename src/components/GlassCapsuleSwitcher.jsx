import React from 'react';
import './GlassCapsuleSwitcher.css';

/**
 * GlassCapsuleSwitcher - Reusable Ultra-Smooth Frosted Glass Capsule Tab Switcher
 * 
 * @param {Array} items - Array of items: [{ id: '1', name: 'Tab 1', icon: IconComponent }, ...]
 * @param {string} activeId - Currently active item id
 * @param {function} onChange - Callback function triggered on tab selection (id) => void
 * @param {string} className - Optional additional CSS class
 * @param {number} maxWidth - Optional max width in px (default: 520)
 */
export default function GlassCapsuleSwitcher({
  items = [],
  activeId,
  onChange,
  className = '',
  maxWidth = 520
}) {
  const activeIndex = items.findIndex(item => item.id === activeId);
  const safeIndex = activeIndex >= 0 ? activeIndex : 0;
  const itemCount = items.length || 1;

  return (
    <div className={`glass-capsule-container ${className}`} style={{ maxWidth: `${maxWidth}px` }}>
      <div className="glass-capsule-track">
        {/* Animated Sliding Indicator Pill */}
        <div 
          className="glass-capsule-indicator"
          style={{
            width: `calc(100% / ${itemCount})`,
            transform: `translateX(${safeIndex * 100}%)`
          }}
        />

        {/* Tab Buttons */}
        {items.map((item) => {
          const isActive = item.id === activeId;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              className={`glass-capsule-btn ${isActive ? 'active' : ''}`}
              onClick={() => onChange && onChange(item.id)}
            >
              {Icon && <Icon size={16} className="glass-capsule-icon" />}
              <span className="glass-capsule-label">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
