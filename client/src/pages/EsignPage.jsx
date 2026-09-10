import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicEsign, signPublicEsign } from '../services/esignService';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';

export default function EsignPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [signerName, setSignerName] = useState('');
  const canvasRef = useRef(null);
  const drawing = useRef(false);

  useEffect(() => {
    getPublicEsign(token)
      .then((payload) => {
        setData(payload);
        setSignerName(payload.recipientName || '');
      })
      .catch((err) => setError(err.message));
  }, [token]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#1a1a18';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    function pos(e) {
      const rect = canvas.getBoundingClientRect();
      const point = e.touches ? e.touches[0] : e;
      return { x: point.clientX - rect.left, y: point.clientY - rect.top };
    }
    function start(e) {
      drawing.current = true;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      e.preventDefault();
    }
    function move(e) {
      if (!drawing.current) return;
      const p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      e.preventDefault();
    }
    function end() {
      drawing.current = false;
    }
    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end);
    return () => {
      canvas.removeEventListener('mousedown', start);
      canvas.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', end);
      canvas.removeEventListener('touchstart', start);
      canvas.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end);
    };
  }, [data]);

  async function submit(e) {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    setError('');
    try {
      const signature = canvas.toDataURL('image/png');
      const result = await signPublicEsign(token, { signature, signerName });
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!data && !error) return <Spinner />;

  return (
    <div className="esign-page">
      <div className="esign-card">
        <h1>Signature request</h1>
        {error ? <p className="error-text">{error}</p> : null}
        {data ? (
          <>
            <p>
              Document: <strong>{data.document?.fileName}</strong>
            </p>
            <p className="caveat">{data.disclaimer}</p>
            {data.status === 'Signed' ? (
              <p>Signed {data.signedAt ? new Date(data.signedAt).toLocaleString('en-IN') : ''}.</p>
            ) : data.status === 'Expired' ? (
              <p>This link has expired.</p>
            ) : (
              <form onSubmit={submit}>
                <FormField label="Your name">
                  <input className="text-input" required value={signerName} onChange={(e) => setSignerName(e.target.value)} />
                </FormField>
                <p className="field-label">Draw your signature</p>
                <canvas ref={canvasRef} className="sign-canvas" width={520} height={180} />
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      const ctx = canvasRef.current?.getContext('2d');
                      ctx?.clearRect(0, 0, 520, 180);
                    }}
                  >
                    Clear
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy ? 'Saving…' : 'Sign document'}
                  </button>
                </div>
              </form>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
