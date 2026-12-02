import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../AuthContext';

const emptyForm = { name: '', code: '', description: '' };

export default function AdminSubjectsPage() {
  const { token } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest('/subjects', { token });
      setSubjects(response.data || []);
    } catch (requestError) {
      setError(requestError.message || 'Không thể tải danh sách môn học.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  function editSubject(subject) {
    setEditingId(subject._id);
    setForm({ name: subject.name, code: subject.code, description: subject.description || '' });
    setError('');
    setNotice('');
  }

  function cancelEdit() {
    setEditingId('');
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(editingId ? `/subjects/${editingId}` : '/subjects', {
        token,
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      });
      setNotice(editingId ? 'Đã cập nhật môn học.' : 'Đã thêm môn học.');
      cancelEdit();
      await loadSubjects();
    } catch (requestError) {
      setError(requestError.message || 'Không thể lưu môn học.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(subject) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/subjects/${subject._id}`, {
        token,
        method: 'PUT',
        body: JSON.stringify({ isActive: !subject.isActive }),
      });
      setNotice(subject.isActive ? 'Đã ẩn môn học.' : 'Đã kích hoạt môn học.');
      await loadSubjects();
    } catch (requestError) {
      setError(requestError.message || 'Không thể cập nhật trạng thái môn học.');
    }
  }

  async function deleteSubject(subject) {
    if (!window.confirm(`Xóa môn học "${subject.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/subjects/${subject._id}`, { token, method: 'DELETE' });
      setNotice('Đã xóa môn học.');
      await loadSubjects();
    } catch (requestError) {
      setError(requestError.message || 'Không thể xóa môn học.');
    }
  }

  return (
    <section className="admin-section">
      <div className="admin-section-heading">
        <div>
          <h2>Môn học</h2>
          <p className="muted">Quản lý môn học dùng trong đề thi và khối xét tuyển.</p>
        </div>
      </div>
      {error && <div className="notice error" role="alert">{error}</div>}
      {notice && <div className="notice success" role="status">{notice}</div>}

      <form className="panel admin-form admin-compact-form" onSubmit={handleSubmit}>
        <h3>{editingId ? 'Cập nhật môn học' : 'Thêm môn học'}</h3>
        <div className="admin-form-grid">
          <label className="admin-field"><span>Tên môn</span><input className="input-control" required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="admin-field"><span>Mã môn</span><input className="input-control" required maxLength={20} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} /></label>
          <label className="admin-field admin-field-wide"><span>Mô tả</span><textarea className="input-control admin-textarea" maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        </div>
        <div className="admin-form-actions">
          <button className="button primary" type="submit" disabled={saving}>{saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Thêm môn học'}</button>
          {editingId && <button className="button secondary" type="button" onClick={cancelEdit}>Hủy</button>}
        </div>
      </form>

      {loading ? <div className="exam-state" role="status">Đang tải môn học...</div> : subjects.length === 0 ? (
        <div className="exam-state">Chưa có môn học nào.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Mã môn</th><th>Tên môn</th><th>Mô tả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>{subjects.map((subject) => (
              <tr key={subject._id}>
                <td><strong>{subject.code}</strong></td><td>{subject.name}</td><td>{subject.description || '—'}</td>
                <td><span className={`admin-status ${subject.isActive ? 'published' : ''}`}>{subject.isActive ? 'Đang hoạt động' : 'Đã ẩn'}</span></td>
                <td><div className="admin-actions">
                  <button className="button secondary small" type="button" onClick={() => editSubject(subject)}>Sửa</button>
                  <button className="button secondary small" type="button" onClick={() => toggleActive(subject)}>{subject.isActive ? 'Ẩn' : 'Kích hoạt'}</button>
                  <button className="button danger small" type="button" onClick={() => deleteSubject(subject)}>Xóa</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
