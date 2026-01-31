import { useRef } from 'react';

export default function FileUpload({ onFileUpload, error }) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = ['.xlsx', '.xls'].some(ext => (file.name || '').toLowerCase().endsWith(ext)) && file.size <= 10 * 1024 * 1024;
    if (!ok) {
      alert('Use .xlsx or .xls, max 10MB');
      return;
    }
    onFileUpload(file);
    e.target.value = '';
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept=".xlsx,.xls" onChange={handleChange} className="hidden-input" />
      <button className="button" onClick={() => inputRef.current?.click()}>Upload Excel File</button>
      {error && <div className="error-message">{error}</div>}
    </div>
  );
}
