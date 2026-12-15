import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import type { OutlookMessage } from '../../../data/campusData';
import { isPrimaryStudentId } from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';

export interface OfficeHourRequest {
  id: string;
  studentName: string;
  studentId: string;
  group: string;
  topic: string;
  requestedTime: string;
  status: 'Pending' | 'Approved' | 'Resolved';
}

interface TaOfficeHoursViewProps {
  member: FacultyMemberProfile;
  requests: OfficeHourRequest[];
  onUpdateRequestStatus: (id: string, status: 'Approved' | 'Resolved') => void;
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
}

export const TaOfficeHoursView = memo(function TaOfficeHoursView({
  member,
  requests,
  onUpdateRequestStatus,
  onSendStudentMessage,
}: TaOfficeHoursViewProps) {
  const [filter, setFilter] = useState<'all' | 'Pending' | 'Approved' | 'Resolved'>('all');
  const [toast, setToast] = useState<string | null>(null);
  const toastRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    };
  }, []);

  const triggerToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => {
      setToast(null);
      toastRef.current = null;
    }, 3200);
  }, []);

  const handleAction = (req: OfficeHourRequest, nextStatus: 'Approved' | 'Resolved') => {
    onUpdateRequestStatus(req.id, nextStatus);

    if (isPrimaryStudentId(req.studentId)) {
      onSendStudentMessage({
        sender: member.name,
        senderEmail: member.email,
        subject:
          nextStatus === 'Approved'
            ? `Office Hours Confirmed — ${member.courseCode}`
            : `Office Hours Completed — ${member.courseCode}`,
        preview:
          nextStatus === 'Approved'
            ? `Your office hour request (${req.requestedTime}) is confirmed at ${member.office}.`
            : `Thanks for attending office hours regarding "${req.topic}".`,
        body:
          nextStatus === 'Approved'
            ? `Hi ${req.studentName}, your office hour slot for "${req.topic}" is confirmed for ${req.requestedTime} at ${member.office}. Please bring your lab sheet.`
            : `Hi ${req.studentName}, your office hour inquiry ("${req.topic}") has been marked resolved.`,
        category: 'Academic',
      });
      triggerToast(`Updated ${req.studentName} & notified Student Gmail`);
    } else {
      triggerToast(`Marked ${req.studentName} as ${nextStatus}`);
    }
  };

  const visibleRequests =
    filter === 'all' ? requests : requests.filter((r) => r.status === filter);

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'ST';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  return (
    <div className="space-y-4 pb-6">
      {toast && (
        <div
          role="status"
          className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-sans font-semibold"
          style={{
            backgroundColor: 'var(--status-bg)',
            border: '1px solid var(--status-border)',
            color: 'var(--status-text)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Office Hours Info Strip */}
      <div
        className="rounded-[18px] px-4 py-3.5 flex items-center justify-between gap-2.5"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-tan)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--status-pending-bg)',
              color: 'var(--status-pending-text)',
              border: '1px solid var(--status-pending-border)',
            }}
          >
            <Clock className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
              {member.office}
            </p>
            <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
              {member.officeHours}
            </p>
          </div>
        </div>
        <span
          className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold tabular-nums shrink-0"
          style={{
            backgroundColor: 'var(--status-pending-bg)',
            color: 'var(--status-pending-text)',
          }}
        >
          {requests.filter((r) => r.status === 'Pending').length} Pending
        </span>
      </div>

      {/* Filter Bar */}
      <div
        className="p-1.5 rounded-[16px] grid grid-cols-4 gap-1"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {(['all', 'Pending', 'Approved', 'Resolved'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className="py-2 px-1.5 rounded-[11px] text-[11px] font-sans font-bold cursor-pointer capitalize transition-all"
              style={{
                backgroundColor: active ? 'var(--pill-active-bg)' : 'transparent',
                color: active ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                boxShadow: active ? '0 4px 12px rgba(24, 34, 72, 0.14)' : undefined,
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Requests List */}
      <div className="space-y-2.5">
        {visibleRequests.length === 0 ? (
          <div
            className="rounded-[18px] p-6 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
              No requests in this filter
            </p>
          </div>
        ) : (
          visibleRequests.map((req) => (
            <article
              key={req.id}
              className="ta-soft-card rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-start gap-3">
                <span
                  className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 font-sans font-extrabold text-[11.5px] tracking-tight mt-0.5"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-accent)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {getInitials(req.studentName)}
                </span>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                      {req.studentName}
                    </h3>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-sans font-bold shrink-0"
                      style={{
                        backgroundColor:
                          req.status === 'Pending'
                            ? 'var(--status-pending-bg)'
                            : req.status === 'Approved'
                              ? 'var(--status-bg)'
                              : 'var(--bg-subcard)',
                        color:
                          req.status === 'Pending'
                            ? 'var(--status-pending-text)'
                            : req.status === 'Approved'
                              ? 'var(--status-text)'
                              : 'var(--text-secondary)',
                      }}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                    ID {req.studentId} · Group {req.group} · {req.requestedTime}
                  </p>
                  <p className="text-[12.5px] font-sans text-[var(--text-primary)] pt-1 leading-relaxed">
                    {req.topic}
                  </p>
                </div>
              </div>

              {req.status !== 'Resolved' && (
                <div className="flex items-center gap-2 pt-0.5">
                  {req.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => handleAction(req, 'Approved')}
                      className="ta-btn-primary flex-1 h-9 rounded-[11px] text-[11.5px] font-sans font-bold cursor-pointer"
                    >
                      Confirm Slot
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAction(req, 'Resolved')}
                    className="flex-1 h-9 rounded-[11px] text-[11.5px] font-sans font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    Mark Resolved
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
});
