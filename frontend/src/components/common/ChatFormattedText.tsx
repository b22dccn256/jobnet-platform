'use client';

import React from 'react';

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function ChatFormattedText({ content }: { content: string }) {
  if (!content) return null;

  const rawLines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const trimmed = rawLines[i].trim();

    if (!trimmed) {
      continue;
    }

    // Skip markdown horizontal dividers or table separator rows (|---|---|)
    if (/^[-*_]{3,}$/.test(trimmed) || /^\|[\s\-:|]+\|$/.test(trimmed)) {
      continue;
    }

    // Convert markdown headings (#, ##, ###) into compact bold labels
    const headingMatch = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      elements.push(
        <div key={i} style={{ fontWeight: 700, marginTop: elements.length ? 8 : 0, marginBottom: 2 }}>
          {renderInlineBold(headingMatch[1])}
        </div>,
      );
      continue;
    }

    // Convert legacy markdown table rows into compact inline bullet lines
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length > 0) {
        elements.push(
          <div key={i} style={{ paddingLeft: 10, fontSize: '0.95em', marginBottom: 3 }}>
            • {renderInlineBold(cells.join(' — '))}
          </div>,
        );
      }
      continue;
    }

    // Bullet points (-, *, •)
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      elements.push(
        <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginBottom: 4 }}>
          <span style={{ opacity: 0.75, userSelect: 'none' }}>•</span>
          <span style={{ flex: 1 }}>{renderInlineBold(bulletMatch[1])}</span>
        </div>,
      );
      continue;
    }

    // Regular paragraph or numbered item
    elements.push(
      <div key={i} style={{ marginBottom: 6, lineHeight: 1.55 }}>
        {renderInlineBold(trimmed)}
      </div>,
    );
  }

  return <div style={{ lineHeight: 1.55 }}>{elements}</div>;
}
