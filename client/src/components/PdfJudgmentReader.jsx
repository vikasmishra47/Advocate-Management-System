import { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions, TextLayer } from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { IconChevronLeft, IconChevronRight, IconMinus, IconPlus } from '@tabler/icons-react';
import { HIGHLIGHT_COLORS } from '../utils/constants';
import { clearHighlights, highlightPhrase } from '../utils/textHighlight';

GlobalWorkerOptions.workerSrc = workerSrc;

export default function PdfJudgmentReader({ blob, highlights, onAddHighlight, onRemoveHighlight }) {
  const canvasRef = useRef(null);
  const textLayerRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [draft, setDraft] = useState(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const wrapRef = useRef(null);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    let cancelled = false;
    let loadingTask;
    let doc;
    setBusy(true);
    setError('');
    setPageNumber(1);
    setPdf(null);
    blob
      .arrayBuffer()
      .then((data) => {
        loadingTask = getDocument({ data });
        return loadingTask.promise;
      })
      .then((loaded) => {
        doc = loaded;
        if (cancelled) {
          doc.destroy();
          return;
        }
        setPdf(doc);
        setPageCount(doc.numPages);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not render this PDF');
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });

    return () => {
      cancelled = true;
      loadingTask?.destroy?.();
      doc?.destroy?.();
    };
  }, [blob]);

  useEffect(() => {
    if (!pdf || !canvasRef.current || !textLayerRef.current) return undefined;
    let cancelled = false;

    async function render() {
      const page = await pdf.getPage(pageNumber);
      if (cancelled) return;
      const viewport = page.getViewport({ scale: 1.25 * zoomRef.current });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d', { alpha: false });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      await page.render({ canvasContext: context, viewport }).promise;
      if (cancelled) return;

      const textContent = await page.getTextContent();
      const layer = textLayerRef.current;
      layer.innerHTML = '';
      layer.style.width = `${viewport.width}px`;
      layer.style.height = `${viewport.height}px`;
      layer.style.setProperty('--scale-factor', String(viewport.scale));
      const textLayer = new TextLayer({
        textContentSource: textContent,
        container: layer,
        viewport,
      });
      await textLayer.render();
      if (cancelled) return;
      clearHighlights(layer);
      (highlights || [])
        .filter((h) => Number(h.pageNumber) === pageNumber)
        .forEach((h) => {
          highlightPhrase(layer, h.text, `research-hl research-hl-${h.color || 'gold'}`, {
            note: h.note || '',
            id: h._id || '',
          });
        });
    }

    render().catch((err) => {
      if (!cancelled) setError(err.message || 'Could not render this page');
    });

    return () => {
      cancelled = true;
    };
  }, [pdf, pageNumber, highlights, zoom]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    let startDist = 0;
    let startZoom = 1;
    function dist(touches) {
      const [a, b] = touches;
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }
    function onStart(e) {
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = zoomRef.current;
      }
    }
    function onMove(e) {
      if (e.touches.length === 2 && startDist) {
        e.preventDefault();
        const next = Math.min(3, Math.max(0.7, startZoom * (dist(e.touches) / startDist)));
        zoomRef.current = next;
        setZoom(next);
      }
    }
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
    };
  }, []);

  function onMouseUp() {
    const sel = window.getSelection();
    const text = sel?.toString().replace(/\s+/g, ' ').trim();
    if (!text || text.length < 2) {
      setDraft(null);
      return;
    }
    const anchor = sel.anchorNode?.parentElement;
    if (!textLayerRef.current?.contains(anchor)) {
      setDraft(null);
      return;
    }
    setDraft({ text, pageNumber, color: 'gold', note: '' });
  }

  function saveDraft(e) {
    e.preventDefault();
    if (!draft?.text) return;
    onAddHighlight?.({
      text: draft.text,
      pageNumber: draft.pageNumber,
      color: draft.color,
      note: draft.note.trim(),
      createdAt: new Date().toISOString(),
    });
    window.getSelection()?.removeAllRanges();
    setDraft(null);
  }

  const pageHighlights = (highlights || []).filter((h) => Number(h.pageNumber) === pageNumber);

  return (
    <div className="pdf-reader">
      <div className="pdf-reader-toolbar">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={pageNumber <= 1}
          onClick={() => setPageNumber((n) => Math.max(1, n - 1))}
        >
          <IconChevronLeft size={16} /> Previous
        </button>
        <span className="muted">
          Page {pageNumber} of {pageCount || '—'}
        </span>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!pageCount || pageNumber >= pageCount}
          onClick={() => setPageNumber((n) => Math.min(pageCount, n + 1))}
        >
          Next <IconChevronRight size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))}
        >
          <IconMinus size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(3, Number((z + 0.2).toFixed(2))))}
        >
          <IconPlus size={16} />
        </button>
      </div>
      {error ? <p className="error-text">{error}</p> : null}
      {busy && !pdf ? <p className="muted">Rendering PDF…</p> : null}
      <div className="pdf-page-wrap" ref={wrapRef} onMouseUp={onMouseUp}>
        <canvas ref={canvasRef} className="pdf-canvas" />
        <div ref={textLayerRef} className="textLayer pdf-text-layer" />
      </div>
      {draft ? (
        <form className="pdf-highlight-popover" onSubmit={saveDraft}>
          <p className="pdf-highlight-quote">“{draft.text.slice(0, 180)}{draft.text.length > 180 ? '…' : ''}”</p>
          <div className="pdf-color-row" role="group" aria-label="Highlight colour">
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pdf-color pdf-color-${c.id}${draft.color === c.id ? ' is-selected' : ''}`}
                aria-label={c.label}
                onClick={() => setDraft((s) => ({ ...s, color: c.id }))}
              />
            ))}
          </div>
          <input
            className="text-input"
            value={draft.note}
            onChange={(e) => setDraft((s) => ({ ...s, note: e.target.value }))}
            placeholder="Optional note"
          />
          <div className="judgment-result-actions">
            <button type="submit" className="btn btn-primary">
              Save highlight
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
              Dismiss
            </button>
          </div>
        </form>
      ) : null}
      {pageHighlights.length && onRemoveHighlight ? (
        <ul className="pdf-page-notes">
          {pageHighlights.map((h) => (
            <li key={h._id || `${h.text}-${h.pageNumber}`}>
              <span className={`research-hl-swatch research-hl-${h.color || 'gold'}`} />
              {h.note || h.text.slice(0, 80)}
              <button type="button" className="btn btn-ghost" onClick={() => onRemoveHighlight(h)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
