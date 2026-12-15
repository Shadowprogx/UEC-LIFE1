import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Mail,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import type { OutlookAttachment, OutlookMessage } from '../../data/campusData';
import {
  FACULTY_GROUPS,
  FacultyGroupCode,
  TOTAL_FACULTY_STUDENTS,
} from '../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';
import { AppSelect } from '../ui/AppSelect';
import { sanitizePlainText } from '../../utils/safeValidation';

interface FacultyMessagesViewProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
  sentMessages: OutlookMessage[];
}

function formatAttachmentSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export const FacultyMessagesView = memo(function FacultyMessagesView({
  member,
  selectedGroup,
  onSendStudentMessage,
  sentMessages,
}: FacultyMessagesViewProps) {
  const isDoctor = member.role === 'Doctor';
  const [audience, setAudience] = useState<string>(`Group ${selectedGroup}`);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<OutlookAttachment[]>([]);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);
  const sendCooldownRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (sendCooldownRef.current !== null) window.clearTimeout(sendCooldownRef.current);
    };
  }, []);

  const audienceOptions = useMemo(
    () => [
      {
        value: `All Groups (${TOTAL_FACULTY_STUDENTS} Students)`,
        label: `All Groups (${TOTAL_FACULTY_STUDENTS} Students)`,
      },
      {
        value: 'Shady Walid Taha Ahmed (ID 26100477)',
        label: 'Shady Walid Taha Ahmed (ID 26100477 • Group C2)',
      },
      ...FACULTY_GROUPS.map((g) => ({
        value: `Group ${g}`,
        label: `Group ${g}`,
      })),
    ],
    []
  );

  const templates = isDoctor
    ? [
        {
          label: 'Lecture Slides Posted',
          subject: `${member.courseCode} — New Lecture Slides Available`,
          body: `Dear students, Week 8 lecture slides and worked examples for ${member.courseTitle} are now uploaded on UEC Life. Please review them before our upcoming session.`,
        },
        {
          label: 'Midterm Scope',
          subject: `${member.courseCode} — Midterm Exam Coverage & Format`,
          body: `Reminder: The ${member.courseTitle} midterm covers Chapters 1–4. Bring your University ID card and scientific calculator. Office hours: ${member.officeHours}.`,
        },
      ]
    : [
        {
          label: 'Lab Sheet Reminder',
          subject: `${member.courseCode} Lab — Weekly Sheet & Pre-Lab Prep`,
          body: `Hi everyone, please bring your completed lab sheet for ${member.courseTitle} to ${member.office}. Submissions close on UEC Life at 11:59 PM.`,
        },
        {
          label: 'Section Office Hours',
          subject: `${member.courseCode} — Extra Section Support & Q&A`,
          body: `I will be available at ${member.office} (${member.officeHours}) to help with assignments, code debugging, and problem-set questions.`,
        },
      ];

  const handlePickFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: OutlookAttachment[] = Array.from(files).map((file, idx) => {
      const lower = file.name.toLowerCase();
      const isImage =
        file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic|svg)$/i.test(lower);
      const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
      return {
        id: `att-${Date.now()}-${idx}`,
        name: file.name,
        size: formatAttachmentSize(file.size),
        mimeType: file.type || undefined,
        objectUrl: URL.createObjectURL(file),
        isImage,
        isPdf,
      };
    });
    setAttachments((prev) => [...prev, ...added]);
  };

  const handleRemoveAttachment = (attId: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === attId);
      if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((item) => item.id !== attId);
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = sanitizePlainText(subject, 160);
    const cleanBody = sanitizePlainText(body, 2000);
    if (!cleanSubject || (!cleanBody && attachments.length === 0) || isSending) return;

    const finalBody =
      cleanBody ||
      `Attached ${attachments.length} ${attachments.length === 1 ? 'file' : 'files'} from ${member.name}.`;

    setIsSending(true);
    onSendStudentMessage({
      sender: member.name,
      senderEmail: member.email,
      subject: `[${audience}] ${cleanSubject}`,
      preview: finalBody.slice(0, 96),
      body: finalBody,
      category: 'Academic',
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    });

    setSubject('');
    setBody('');
    setAttachments([]);
    setSentNotice(
      attachments.length > 0
        ? `Sent to ${audience} with ${attachments.length} ${attachments.length === 1 ? 'file' : 'files'}`
        : `Delivered live to ${audience} Gmail inbox`
    );
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setSentNotice(null);
      noticeTimerRef.current = null;
    }, 3200);
    sendCooldownRef.current = window.setTimeout(() => {
      setIsSending(false);
      sendCooldownRef.current = null;
    }, 450);
  };

  return (
    <div className="space-y-4">
      {sentNotice && (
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
          <span>{sentNotice}</span>
        </div>
      )}

      {/* Compose Broadcast Form */}
      <form
        onSubmit={handleSend}
        className="rounded-[20px] p-4 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[var(--text-accent)]" />
          <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
            Send Student Gmail Notice
          </h2>
        </div>

        {/* Quick Template Chips */}
        <div className="flex flex-wrap gap-1.5">
          {templates.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                setSubject(tpl.subject);
                setBody(tpl.body);
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-card-secondary)',
                color: 'var(--text-primary)',
              }}
            >
              + {tpl.label}
            </button>
          ))}
        </div>

        {/* Target Audience */}
        <div>
          <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
            Recipients
          </label>
          <AppSelect
            ariaLabel="Select Gmail recipients"
            value={audience}
            options={audienceOptions}
            onChange={setAudience}
          />
        </div>

        {/* Subject */}
        <div>
          <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
            Subject
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={`${member.courseCode} — Announcement title...`}
            className="w-full h-10 rounded-[12px] px-3 text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--border-tan)]"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          />
        </div>

        {/* Body */}
        <div>
          <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
            Message
          </label>
          <textarea
            rows={4}
            required={attachments.length === 0}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message..."
            className="w-full rounded-[12px] p-3 text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--border-tan)] resize-none"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          />
        </div>

        {/* Attach Any File(s) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[11px] text-[12px] font-sans font-bold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-tan)',
                color: 'var(--text-primary)',
              }}
            >
              <Paperclip className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
              <span>Attach File</span>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  handlePickFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>

            {attachments.length > 0 && (
              <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                {attachments.length} {attachments.length === 1 ? 'file' : 'files'} attached
              </span>
            )}
          </div>

          {attachments.length > 0 && (
            <div className="space-y-1.5">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="rounded-[11px] px-2.5 py-2 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {att.isImage && att.objectUrl ? (
                      <img
                        src={att.objectUrl}
                        alt={att.name}
                        className="w-8 h-8 rounded-[7px] object-cover shrink-0"
                      />
                    ) : (
                      <span
                        className="w-8 h-8 rounded-[7px] flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-accent)',
                        }}
                      >
                        {att.isImage ? (
                          <ImageIcon className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                        {att.name}
                      </p>
                      <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                        {att.size}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(att.id)}
                    aria-label={`Remove ${att.name}`}
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer text-[var(--status-danger-text)]"
                    style={{ backgroundColor: 'var(--status-danger-bg)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSending || !subject.trim() || (!body.trim() && attachments.length === 0)}
          className="ta-btn-primary w-full h-11 rounded-[12px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-55 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-text)',
          }}
        >
          <Send className="w-4 h-4" />
          {isSending ? 'Sending...' : 'Send to Student Gmail'}
        </button>
      </form>

      {/* Sent Announcements Log */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
            Recent Broadcasts
          </h3>
        </div>

        {sentMessages.slice(0, 6).map((m) => (
          <div
            key={m.id}
            className="rounded-[16px] p-3.5 space-y-1.5"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                {m.subject}
              </p>
              <span className="text-[10.5px] font-sans text-[var(--text-secondary)] shrink-0">
                {m.time}
              </span>
            </div>
            <p className="text-[11.5px] font-sans text-[var(--text-secondary)] line-clamp-2">
              {m.body}
            </p>
            {m.attachments && m.attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {m.attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] text-[10px] font-sans font-semibold text-[var(--text-primary)] max-w-full"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <Paperclip className="w-2.5 h-2.5 text-[var(--text-accent)] shrink-0" />
                    <span className="truncate max-w-[170px]">{att.name}</span>
                  </span>
                ))}
              </div>
            )}
            <p className="text-[10.5px] font-sans font-semibold text-[var(--text-accent)] pt-0.5">
              From: {m.sender}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
});
