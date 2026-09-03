import React, { useState } from 'react';
import { Calendar, Search, Activity, CheckCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { toISODateString, formatDate } from '../../lib/dates';

export default function AdminAttendance() {
  const [selectedDate, setSelectedDate] = useState(toISODateString(new Date()));
  const [searchTerm, setSearchTerm] = useState('');

  const allAttendance = GymStore.getAllAttendanceWithDetails();

  const filtered = allAttendance.filter((att) => {
    if (selectedDate && att.check_in_date !== selectedDate) return false;
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      att.member_name.toLowerCase().includes(q) ||
      att.member_username.toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">FLOOR ACTIVITY</span>
          <h1 className="admin-page-title">Attendance & Check-Ins</h1>
          <p className="admin-page-sub">
            Verified check-in timestamps. Enforced at maximum 1 check-in per member per calendar date.
          </p>
        </div>
        <div className="attendance-counter-badge">
          <strong>{filtered.length}</strong> Visits Logged
        </div>
      </div>

      <div className="admin-controls-bar">
        <div className="filter-select-group">
          <label className="text-xs text-muted mr-2">Filter by Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="date-input-clean"
          />
          {selectedDate !== toISODateString(new Date()) && (
            <button
              className="btn-link-sm ml-2"
              onClick={() => setSelectedDate(toISODateString(new Date()))}
            >
              Today
            </button>
          )}
        </div>

        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search member name or username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="admin-panel-card mt-4">
        {filtered.length > 0 ? (
          <div className="admin-table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>MEMBER</th>
                  <th>USERNAME</th>
                  <th>DATE</th>
                  <th>TIME OF CHECK-IN</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((att) => (
                  <tr key={att.id}>
                    <td>
                      <strong>{att.member_name}</strong>
                    </td>
                    <td>@{att.member_username}</td>
                    <td>{formatDate(att.check_in_date)}</td>
                    <td>
                      <span className="font-mono text-xs">
                        {new Date(att.check_in_time).toLocaleTimeString()}
                      </span>
                    </td>
                    <td>
                      <span className="text-green text-xs font-bold inline-flex items-center gap-1">
                        <CheckCircle size={14} /> Attended
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel-state">
            <p>No check-in entries found for {formatDate(selectedDate)}.</p>
          </div>
        )}
      </div>
    </div>
  );
}
