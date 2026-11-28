import { NavLink, Outlet } from 'react-router-dom';

const sections = [
  { to: '/admin', label: 'Tổng quan', end: true },
  { to: '/admin/exams', label: 'Ngân hàng đề thi' },
  { to: '/admin/subjects', label: 'Môn học' },
  { to: '/admin/blocks', label: 'Khối thi' },
];

export default function AdminLayout() {
  return (
    <div className="admin-page">
      <header className="admin-heading">
        <div>
          <div className="eyebrow">Không gian quản trị</div>
          <h1>Quản lý nội dung</h1>
          <p className="muted">Tổ chức ngân hàng đề thi, môn học và khối xét tuyển.</p>
        </div>
      </header>
      <nav className="admin-nav" aria-label="Quản lý nội dung">
        {sections.map((section) => (
          <NavLink
            key={section.to}
            to={section.to}
            end={section.end}
            className={({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`}
          >
            {section.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
