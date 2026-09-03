import React, { useState } from 'react';
import { MessageCircle, Phone, UserPlus, Filter } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatDate } from '../../lib/dates';
import { buildEnquiryWhatsAppUrl } from '../../lib/whatsapp';

export default function AdminEnquiries({ onConvertToMember }) {
  const [enquiries, setEnquiries] = useState(GymStore.getEnquiries());
  const [statusFilter, setStatusFilter] = useState('ALL');

  const reload = () => {
    setEnquiries([...GymStore.getEnquiries()]);
  };

  const handleStatusChange = (id, newStatus) => {
    GymStore.updateEnquiryStatus(id, newStatus);
    reload();
  };

  const filtered = enquiries.filter((e) => {
    if (statusFilter !== 'ALL' && e.status !== statusFilter.toLowerCase()) return false;
    return true;
  });

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">INBOUND LEADS</span>
          <h1 className="admin-page-title">Membership Enquiries</h1>
          <p className="admin-page-sub">
            Leads submitted directly from the public website enquiry modal. Convert qualified prospects directly into registered members.
          </p>
        </div>
        <div className="member-count-badge">
          <strong>{filtered.length}</strong> Enquiries
        </div>
      </div>

      <div className="admin-controls-bar">
        <div className="filter-pill-group">
          {['ALL', 'NEW', 'CONTACTED', 'CONVERTED', 'REJECTED'].map((st) => (
            <button
              key={st}
              className={`filter-pill ${statusFilter === st ? 'filter-pill-active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-panel-card mt-4">
        {filtered.length > 0 ? (
          <div className="admin-table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>PROSPECT NAME</th>
                  <th>MOBILE NUMBER</th>
                  <th>INTERESTED PLAN</th>
                  <th>RECEIVED AT</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((enq) => (
                  <tr key={enq.id}>
                    <td>
                      <strong>{enq.name}</strong>
                    </td>
                    <td>
                      <span className="font-mono text-xs">{enq.mobile}</span>
                    </td>
                    <td>
                      <strong>{enq.plan_name}</strong>
                    </td>
                    <td>{formatDate(enq.created_at)}</td>
                    <td>
                      <select
                        value={enq.status}
                        onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                        className={`status-select status-${enq.status}`}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="converted">Converted</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td>
                      <div className="table-actions-cell">
                        <button
                          className="btn-primary-sm"
                          onClick={() => onConvertToMember(enq)}
                          title="Convert to Member"
                        >
                          <UserPlus size={13} /> Convert
                        </button>
                        <a
                          href={`https://wa.me/${enq.mobile.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${enq.name}, thank you for your enquiry regarding the ${enq.plan_name} membership at Fit Plus Gym.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-table-action"
                          title="WhatsApp Prospect"
                        >
                          <MessageCircle size={14} />
                        </a>
                        <a
                          href={`tel:${enq.mobile}`}
                          className="btn-table-action"
                          title="Call Prospect"
                        >
                          <Phone size={14} />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel-state">
            <p>No enquiries in this view.</p>
          </div>
        )}
      </div>
    </div>
  );
}
