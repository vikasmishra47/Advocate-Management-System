export default function FileUploader({ onSelect, accept, label = 'Upload', disabled }) {
  return (
    <label className="btn btn-ghost">
      {label}
      <input
        className="sr-only"
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelect(file);
          e.target.value = '';
        }}
      />
    </label>
  );
}
