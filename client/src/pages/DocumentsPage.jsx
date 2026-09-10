import { useEffect, useState } from 'react';
import { IconFolder, IconFileTypePdf, IconPhoto, IconFileTypeDoc, IconFile, IconTrash, IconUpload } from '@tabler/icons-react';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import FileUploader from '../components/FileUploader';
import { useClients } from '../hooks/useClients';
import { useApp } from '../context/AppContext';
import { getDocuments, uploadDocument, deleteDocument, updateDocument, fileUrl } from '../services/documentService';
import { formatDate, formatFileSize } from '../utils/formatDate';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';

function typeIcon(type) {
  if (type === 'pdf') return IconFileTypePdf;
  if (type === 'image') return IconPhoto;
  if (type === 'doc') return IconFileTypeDoc;
  return IconFile;
}

export default function DocumentsPage() {
  const { data: clients, isLoading, error } = useClients();
  const { bumpData } = useApp();
  const [counts, setCounts] = useState({});
  const [openClient, setOpenClient] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getDocuments()
      .then((files) => {
        if (cancelled) return;
        const next = {};
        files.forEach((f) => {
          const id = f.client;
          next[id] = (next[id] || 0) + 1;
        });
        setCounts(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [clients]);

  return (
    <>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <p className="error-text">{error.message}</p>
      ) : clients?.length ? (
        <Panel icon={<IconFolder size={16} />} title="Client folders">
          {clients.map((client) => {
            const count = counts[client._id] || 0;
            return (
              <ListItem
                key={client._id}
                leading={<IconFolder size={16} />}
                title={client.name}
                meta={`${count} ${count === 1 ? 'file' : 'files'}`}
                onClick={() => setOpenClient(client)}
              />
            );
          })}
        </Panel>
      ) : (
        <EmptyState>Add a client to start a document folder.</EmptyState>
      )}
      {openClient ? (
        <FolderModal
          client={openClient}
          onClose={() => {
            setOpenClient(null);
            bumpData();
            getDocuments().then((files) => {
              const next = {};
              files.forEach((f) => {
                next[f.client] = (next[f.client] || 0) + 1;
              });
              setCounts(next);
            });
          }}
        />
      ) : null}
    </>
  );
}

function FolderModal({ client, onClose }) {
  const { addToast } = useApp();
  const [files, setFiles] = useState(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  async function load() {
    const list = await getDocuments({ client: client._id });
    setFiles(list);
  }

  useEffect(() => {
    let cancelled = false;
    getDocuments({ client: client._id })
      .then((list) => {
        if (!cancelled) setFiles(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [client._id]);

  async function onUpload(file) {
    setUploading(true);
    setError('');
    try {
      await uploadDocument(client._id, file);
      addToast('File uploaded', 'success');
      await load();
    } catch (err) {
      setError(err.message);
      addToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  async function onDelete(id) {
    try {
      await deleteDocument(id);
      addToast('File deleted', 'success');
      await load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <Modal title={client.name} onClose={onClose} wide>
      <div className="toolbar folder-toolbar">
        <FileUploader onSelect={onUpload} disabled={uploading} label={uploading ? 'Uploading…' : (
          <>
            <IconUpload size={14} /> Upload
          </>
        )} />
      </div>
      {error ? <p className="error-text">{error}</p> : null}
      {!files ? (
        <Spinner />
      ) : files.length ? (
        <div className="hearing-list">
          {files.map((file) => {
            const Icon = typeIcon(file.fileType);
            return (
              <ListItem
                key={file._id}
                leading={<Icon size={16} />}
                title={
                  file.fileUrl?.startsWith('/uploads/seed-') ? (
                    file.fileName
                  ) : (
                    <a href={fileUrl(file.fileUrl)} target="_blank" rel="noreferrer">
                      {file.fileName}
                    </a>
                  )
                }
                meta={formatFileSize(file.fileSize)}
                fields={[
                  { label: 'Size', value: formatFileSize(file.fileSize) },
                  { label: 'Uploaded', value: formatDate(file.uploadedAt) },
                ]}
                actions={
                  <div className="list-item-trailing">
                    <label className="check-item compact-check">
                      <input
                        type="checkbox"
                        checked={Boolean(file.sharedWithClient)}
                        onChange={async (e) => {
                          try {
                            await updateDocument(file._id, { sharedWithClient: e.target.checked, fileName: file.fileName });
                            await load();
                          } catch (err) {
                            addToast(err.message, 'error');
                          }
                        }}
                      />
                      <span>Client</span>
                    </label>
                    <button type="button" className="icon-btn" aria-label={`Delete ${file.fileName}`} onClick={() => onDelete(file._id)}>
                      <IconTrash size={16} />
                    </button>
                  </div>
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState>No files in this folder yet.</EmptyState>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
