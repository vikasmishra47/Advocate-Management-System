import { useEffect, useState } from 'react';
import { IconUpload } from '@tabler/icons-react';
import Modal from './Modal';
import FormField from './FormField';
import FileUploader from './FileUploader';
import { useClients } from '../hooks/useClients';
import { useApp } from '../context/AppContext';
import { uploadDocument } from '../services/documentService';

export default function UploadDocumentModal({ onClose }) {
  const { data: clients } = useClients();
  const { addToast, bumpData } = useApp();
  const [clientId, setClientId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!clientId && clients?.[0]?._id) setClientId(clients[0]._id);
  }, [clients, clientId]);

  async function onUpload(file) {
    if (!clientId) {
      setError('Select a client folder first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await uploadDocument(clientId, file);
      addToast('File uploaded', 'success');
      bumpData();
      onClose();
    } catch (err) {
      setError(err.message);
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Upload document" onClose={onClose}>
      <FormField label="Client folder">
        <select className="select" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
          <option value="">Select a client</option>
          {(clients || []).map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </FormField>
      <div className="toolbar folder-toolbar">
        <FileUploader
          onSelect={onUpload}
          disabled={busy || !clientId}
          label={
            busy ? (
              'Uploading…'
            ) : (
              <>
                <IconUpload size={14} /> Upload
              </>
            )
          }
        />
      </div>
      {error ? <p className="error-text">{error}</p> : null}
    </Modal>
  );
}
