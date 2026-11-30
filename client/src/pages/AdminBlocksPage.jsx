import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../AuthContext';

const emptyForm = { code: '', name: '', description: '', subjects: [] };

export default function AdminBlocksPage() {
  const { token } = useAuth();
  const [blocks, setBlocks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [blockResponse, subjectResponse] = await Promise.all([
        apiRequest('/blocks', { token }),
        apiRequest('/subjects', { token }),
      ]);
      setBlocks(blockResponse.data || []);
      setSubjects(subjectResponse.data || []);
    } catch (requestError) {
      setError(requestError.message || 'Không thể tải danh sách khối thi.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function editBlock(block) {
    setEditingId(block._id);
    setForm({
      code: block.code,
      name: block.name,
      description: block.description || '',
      subjects: (block.subjects || []).map((subject) => subject._id || subject),
    });
    setError('');
    setNotice('');
  }

  function cancelEdit() {
    setEditingId('');
    setForm(emptyForm);
  }

  function toggleSubject(id) {
    setForm((current) => ({
      ...current,
      subjects: current.subjects.includes(id)
        ? current.subjects.filter((subjectId) => subjectId !== id)
        : [...current.subjects, id],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(editingId ? `/blocks/${editingId}` : '/blocks', {
        token,
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      });
      setNotice(editingId ? 'Đã cập nhật khối thi.' : 'Đã thêm khối thi.');
      cancelEdit();
      await loadData();
    } catch (requestError) {
      setError(requestError.message || 'Không thể lưu khối thi.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteBlock(block) {
    if (!window.confirm(`Xóa khối thi "${block.code} — ${block.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/blocks/${block._id}`, { token, method: 'DELETE' });
      setNotice('Đã xóa khối thi.');
      await loadData();
    } catch (requestError) {
      setError(requestError.message || 'Không thể xóa khối thi.');
    }
  }

  return (
    <section className="admin-section">
      <div className="admin-section-heading">
        <div>
          <h2>Khối thi</h2>
          <p className="muted">Quản lý tổ hợp xét tuyển và các môn thành phần.</p>
        </div>
      </div>
      {error && <div className="notice error" role="alert">{error}</div>}
      {notice && <div className="notice success" role="status">{notice}</div>}

      <form className="panel admin-form admin-compact-form" onSubmit={handleSubmit}>
        <h3>{editingId ? 'Cập nhật khối thi' : 'Thêm khối thi'}</h3>
        <div className="admin-form-grid">
          <label className="admin-field"><span>Mã khối</span><input className="input-control" required maxLength={20} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="Ví dụ: A00" /></label>
          <label className="admin-field"><span>Tên khối</span><input className="input-control" required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ví dụ: Toán, Vật lý, Hóa học" /></label>
          <label className="admin-field admin-field-wide"><span>Mô tả</span><textarea className="input-control admin-textarea" maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <fieldset className="admin-field admin-field-wide admin-subject-picker">
            <legend>Môn thuộc khối</legend>
            {subjects.length === 0 ? <p className="muted">Thêm môn học trước khi chọn môn cho khối.</p> : (
              <div className="admin-checkbox-grid">
                {subjects.map((subject) => (
                  <label key={subject._id}><input type="checkbox" checked={form.subjects.includes(subject._id)} onChange={() => toggleSubject(subject._id)} /> {subject.name}</label>
                ))}
              </div>
            )}
          </fieldset>
        </div>
        <div className="admin-form-actions">
          <button className="button primary" type="submit" disabled={saving}>{saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Thêm khối thi'}</button>
          {editingId && <button className="button secondary" type="button" onClick={cancelEdit}>Hủy</button>}
        </div>
      </form>

      {loading ? <div className="exam-state" role="status">Đang tải khối thi...</div> : blocks.length === 0 ? (
        <div className="exam-state">Chưa có khối thi nào.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Mã khối</th><th>Tên khối</th><th>Môn học</th><th>Mô tả</th><th>Thao tác</th></tr></thead>
            <tbody>{blocks.map((block) => (
              <tr key={block._id}>
                <td><strong>{block.code}</strong></td><td>{block.name}</td>
                <td>{(block.subjects || []).map((subject) => subject.name).filter(Boolean).join(', ') || '—'}</td>
                <td>{block.description || '—'}</td>
                <td><div className="admin-actions">
                  <button className="button secondary small" type="button" onClick={() => editBlock(block)}>Sửa</button>
                  <button className="button danger small" type="button" onClick={() => deleteBlock(block)}>Xóa</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
