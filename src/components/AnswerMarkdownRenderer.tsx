import React, { useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';

const containsArabicScript = (value: string): boolean => /[\u0600-\u06FF]/.test(value);

const CITATION_RE = /(\((?:Surah\s+[^)]*\d+:\d+|\d+:\d+)\))/gi;

interface MarkdownImageProps {
  src: string;
  alt: string;
  isCorrect?: boolean;
}

const MarkdownImage: React.FC<MarkdownImageProps> = ({ src, alt, isCorrect }) => {
  const { t } = useLanguage();
  const [hasError, setHasError] = useState(false);

  // If placeholder URL or errored, render a tailored schematic representation
  if (hasError || src === 'image_placeholder_url' || !src || src.includes('placeholder')) {
    return (
      <div
        className={`w-full h-48 sm:h-56 rounded-xl flex flex-col items-center justify-center p-4 text-center border relative overflow-hidden ${
          isCorrect
            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
            : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
        }`}
      >
        <div className="w-12 h-12 rounded-full flex items-center justify-center mb-2 bg-stone-900/80 border border-stone-700">
          {isCorrect ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          ) : (
            <XCircle className="w-6 h-6 text-rose-400" />
          )}
        </div>
        <div className="text-xs font-bold uppercase tracking-wider mb-1 break-words">
          {isCorrect ? `✅ ${t('Sunnah Posture Diagram')}` : `❌ ${t('Incorrect Alignment Diagram')}`}
        </div>
        <div className="text-[11px] text-stone-300 max-w-xs leading-relaxed break-words">
          {alt || (isCorrect ? t('Visual posture alignment (Sahi)') : t('Common mistake alignment (Ghalat)'))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full rounded-xl overflow-hidden border ${
        isCorrect ? 'border-emerald-500/40 bg-slate-950' : 'border-rose-500/40 bg-slate-950'
      }`}
    >
      <img
        src={src}
        alt={alt}
        onError={() => setHasError(true)}
        className="block h-auto w-full object-contain mx-auto"
        loading="lazy"
      />
      <div
        className={`px-3 py-1 text-[11px] font-semibold text-center border-t flex items-center justify-center gap-1.5 ${
          isCorrect
            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-900/60'
            : 'bg-rose-950/80 text-rose-300 border-rose-900/60'
        }`}
      >
        {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
        <span className="min-w-0 break-words">{alt || (isCorrect ? t('Correct Posture (Sahi)') : t('Incorrect Posture (Ghalat)'))}</span>
      </div>
    </div>
  );
};

// Helper to render inline markdown styles like bold, linebreaks, italic
const renderFormattedText = (rawText: string) => {
  // Normalize <br/>, <br>, \n
  const lines = rawText.split(/<br\s*\/?>|\n/gi);

  return lines.map((line, lineIdx) => {
    // Parse bold **text**
    const parts = line.split(/(\*\*.*?\*\*)/g);

    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIdx} className="font-bold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*')) {
            return (
              <em key={partIdx} className="italic text-stone-300">
                {part.slice(1, -1)}
              </em>
            );
          }
          // Preserve LTR direction for inline Quranic citations like (20:114) or (Surah 2:155)
          const subParts = part.split(CITATION_RE);
          if (subParts.length === 1) return part;
          return (
            <React.Fragment key={partIdx}>
              {subParts.map((sub, subIdx) =>
                subIdx % 2 === 1 ? (
                  <span key={subIdx} dir="ltr" className="inline-block">
                    {sub}
                  </span>
                ) : (
                  sub
                )
              )}
            </React.Fragment>
          );
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
};

interface ParsedTableCell {
  text: string;
  image?: { alt: string; src: string };
}

interface ParsedTable {
  headers: string[];
  rows: ParsedTableCell[][];
  isPostureComparison: boolean;
}

export const AnswerMarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const { t } = useLanguage();
  if (!content) return null;

  // Split content into blocks: text blocks and table blocks
  const rawLines = content.split('\n');
  const blocks: Array<{ type: 'text' | 'table'; content: string | ParsedTable }> = [];

  let currentTableLines: string[] = [];

  const flushTable = () => {
    if (currentTableLines.length < 2) {
      if (currentTableLines.length > 0) {
        blocks.push({ type: 'text', content: currentTableLines.join('\n') });
      }
      currentTableLines = [];
      return;
    }

    // Parse table
    const headerLine = currentTableLines[0];
    const headers = headerLine
      .split('|')
      .map((s) => s.trim())
      .filter((s, idx, arr) => idx > 0 && idx < arr.length - 1);

    const rows: ParsedTableCell[][] = [];

    // Skip separator line at index 1
    for (let r = 2; r < currentTableLines.length; r++) {
      const line = currentTableLines[r];
      if (!line.includes('|')) continue;

      const cells = line
        .split('|')
        .map((s) => s.trim())
        .filter((s, idx, arr) => idx > 0 && idx < arr.length - 1);

      if (cells.length === 0) continue;

      const parsedRow: ParsedTableCell[] = cells.map((cellText) => {
        const imgMatch = cellText.match(/!\[(.*?)\]\((.*?)\)/);
        if (imgMatch) {
          const image = { alt: imgMatch[1], src: imgMatch[2] };
          const text = cellText.replace(/!\[(.*?)\]\((.*?)\)/, '').trim();
          return { text, image };
        }
        return { text: cellText };
      });

      rows.push(parsedRow);
    }

    const isPostureComparison =
      headers.length === 2 &&
      (headers[0].toLowerCase().includes('correct') ||
        headers[0].toLowerCase().includes('sahi') ||
        headers[0].includes('✅')) &&
      (headers[1].toLowerCase().includes('incorrect') ||
        headers[1].toLowerCase().includes('ghalat') ||
        headers[1].includes('❌'));

    blocks.push({
      type: 'table',
      content: {
        headers,
        rows,
        isPostureComparison,
      },
    });

    currentTableLines = [];
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();

    if (line.startsWith('|') && line.endsWith('|')) {
      currentTableLines.push(line);
    } else {
      if (currentTableLines.length > 0) {
        flushTable();
      }
      // Add text line
      if (blocks.length > 0 && blocks[blocks.length - 1].type === 'text') {
        blocks[blocks.length - 1].content = (blocks[blocks.length - 1].content as string) + '\n' + rawLines[i];
      } else {
        blocks.push({ type: 'text', content: rawLines[i] });
      }
    }
  }

  if (currentTableLines.length > 0) {
    flushTable();
  }

  return (
    <div dir="auto" className="space-y-4 text-stone-200 text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (block.type === 'text') {
          const textBlock = block.content as string;
          if (!textBlock.trim()) return null;

          const lines = textBlock.split('\n');

          return (
            <div key={bIdx} className="space-y-2">
              {lines.map((line, lIdx) => {
                const trimmed = line.trim();

                // Standalone image
                const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
                if (imgMatch) {
                  return (
                    <div key={lIdx} className="my-3 max-w-md mx-auto">
                      <MarkdownImage alt={imgMatch[1]} src={imgMatch[2]} />
                    </div>
                  );
                }

                const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
                if (headingMatch) {
                  const headingClass =
                    headingMatch[1].length <= 2
                      ? 'text-lg sm:text-xl font-extrabold text-white pt-3 pb-1 border-b border-stone-800'
                      : 'text-base sm:text-lg font-bold text-emerald-300 pt-2 pb-1 border-b border-stone-800';
                  return (
                    <h3
                      key={lIdx}
                      dir="auto"
                      className={headingClass}
                    >
                      {renderFormattedText(headingMatch[2])}
                    </h3>
                  );
                }

                if (!trimmed) {
                  return <div key={lIdx} className="h-1.5" />;
                }

                const unorderedItem = trimmed.match(/^[-*+]\s+(.+)$/);
                const orderedItem = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
                if (unorderedItem || orderedItem) {
                  const itemText = unorderedItem ? unorderedItem[1] : orderedItem![2];
                  return (
                    <div key={lIdx} dir="auto" className="flex items-start gap-2 pl-1">
                      <span className="shrink-0 text-emerald-400">
                        {orderedItem ? `${orderedItem[1]}.` : '•'}
                      </span>
                      <span className="min-w-0">{renderFormattedText(itemText)}</span>
                    </div>
                  );
                }

                const isArabicLine = containsArabicScript(trimmed);
                if (isArabicLine) {
                  return (
                    <p
                      key={lIdx}
                      dir="rtl"
                      lang="ar"
                      className="text-right font-quran text-lg sm:text-xl leading-[2.1] text-emerald-100 break-words"
                    >
                      {renderFormattedText(trimmed)}
                    </p>
                  );
                }

                return (
                  <p key={lIdx} dir="auto" className="leading-relaxed break-words">
                    {renderFormattedText(trimmed)}
                  </p>
                );
              })}
            </div>
          );
        }

        // Table block
        const table = block.content as ParsedTable;

        // Visual Side-by-Side Comparison for Namaz Postures
        if (table.isPostureComparison) {
          return (
            <div key={bIdx} className="my-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 min-w-0 break-words">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {t('Physical Namaz Posture Comparison (Side-by-Side)')}
                </span>
                <span className="text-[11px] text-stone-500 font-mono shrink-0">{t('Sunnah vs Common Errors')}</span>
              </div>

              {table.rows.map((row, rIdx) => {
                const correctCell = row[0] || { text: '' };
                const incorrectCell = row[1] || { text: '' };

                return (
                  <div key={rIdx} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                    {/* Column 1: ✅ Correct Posture (Sahi) */}
                    <div className="min-w-0 rounded-2xl bg-gradient-to-b from-emerald-950/40 to-stone-900 border-2 border-emerald-500/50 p-4 sm:p-5 shadow-xl flex flex-col justify-between space-y-4">
                      <div className="space-y-3 min-w-0">
                        {/* Header badge */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/60 pb-2.5">
                          <div className="flex items-center space-x-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                            <h4 className="text-xs sm:text-sm font-extrabold text-emerald-300 uppercase tracking-wide break-words">
                              {table.headers[0] || `✅ ${t('Correct Posture (Sahi)')}`}
                            </h4>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-500/40 font-bold shrink-0">
                            {t('Sunnah Standard')}
                          </span>
                        </div>

                        {/* Visual Image */}
                        {correctCell.image && (
                          <MarkdownImage
                            src={correctCell.image.src}
                            alt={correctCell.image.alt || t('Correct Posture')}
                            isCorrect={true}
                          />
                        )}

                        {/* Detailed Alignment Points */}
                        <div className="text-xs sm:text-sm text-stone-200 leading-relaxed space-y-2 pt-1 break-words min-w-0">
                          {renderFormattedText(correctCell.text)}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-emerald-950 text-[11px] text-emerald-400/90 font-medium flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                        <span className="min-w-0 break-words">{t("Preserves stillness (Tum'anina) and complies with authentic Hadith")}</span>
                      </div>
                    </div>

                    {/* Column 2: ❌ Incorrect Posture (Ghalat) */}
                    <div className="min-w-0 rounded-2xl bg-gradient-to-b from-rose-950/40 to-stone-900 border-2 border-rose-500/50 p-4 sm:p-5 shadow-xl flex flex-col justify-between space-y-4">
                      <div className="space-y-3 min-w-0">
                        {/* Header badge */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-900/60 pb-2.5">
                          <div className="flex items-center space-x-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
                            <h4 className="text-xs sm:text-sm font-extrabold text-rose-300 uppercase tracking-wide break-words">
                              {table.headers[1] || `❌ ${t('Incorrect Posture (Ghalat)')}`}
                            </h4>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-950 text-rose-300 border border-rose-500/40 font-bold shrink-0">
                            {t('Common Pitfalls')}
                          </span>
                        </div>

                        {/* Visual Image */}
                        {incorrectCell.image && (
                          <MarkdownImage
                            src={incorrectCell.image.src}
                            alt={incorrectCell.image.alt || t('Incorrect Posture')}
                            isCorrect={false}
                          />
                        )}

                        {/* Detailed Error Points */}
                        <div className="text-xs sm:text-sm text-stone-200 leading-relaxed space-y-2 pt-1 break-words min-w-0">
                          {renderFormattedText(incorrectCell.text)}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-rose-950 text-[11px] text-rose-400/90 font-medium flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                        <span className="min-w-0 break-words">{t('Invalidates prayer or detracts from full spiritual reward')}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }

        // Standard Markdown Table Fallback
        return (
          <div key={bIdx} className="my-4 overflow-x-auto rounded-xl border border-stone-800">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-stone-950 text-emerald-400 border-b border-stone-800">
                <tr>
                  {table.headers.map((h, hIdx) => (
                    <th key={hIdx} className="p-3 font-bold uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800 bg-stone-900/60">
                {table.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-stone-800/40 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-3 align-top leading-relaxed">
                        {cell.image && (
                          <div className="mb-2 max-w-xs">
                            <MarkdownImage src={cell.image.src} alt={cell.image.alt} />
                          </div>
                        )}
                        {renderFormattedText(cell.text)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
};
