import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Paperclip,
  X,
} from 'lucide-react';
import { OutlookAttachment, OutlookMessage } from '../data/campusData';
import { useTheme } from '../context/ThemeContext';
import { isSafeBlobUrl } from '../utils/safeValidation';

interface OutlookNotificationsViewProps {
  studentEmail: string;
  messages: OutlookMessage[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onBack: () => void;
}

type MailFilter = 'All' | 'New' | 'Academic';

export function OutlookNotificationsView({
  messages,
  onMarkRead,
  onMarkAllRead,
  onBack,
}: OutlookNotificationsViewProps) {
  const { isDark } = useTheme();
  const [filter, setFilter] = useState<MailFilter>('All');
  const [expandedId, setExpandedId] = useState<string | null>(messages[0]?.id ?? null);
  const [previewAttachment, setPreviewAttachment] = useState<{
    message: OutlookMessage;
    file: OutlookAttachment;
  } | null>(null);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.unread).length,
    [messages]
  );

  const filteredMessages = useMemo(() => {
    if (filter === 'New') return messages.filter((m) => m.unread);
    if (filter === 'Academic') return messages.filter((m) => m.category === 'Academic');
    return messages;
  }, [messages, filter]);

  const handleToggleMessage = (msg: OutlookMessage) => {
    if (msg.unread) {
      onMarkRead(msg.id);
    }
    setExpandedId((curr) => (curr === msg.id ? null : msg.id));
  };

  const handleDownloadAttachment = (msg: OutlookMessage, file: OutlookAttachment) => {
    if (file.objectUrl) {
      const link = document.createElement('a');
      link.href = file.objectUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
    const content = [
      `UEC Life — Gmail Attachment`,
      `File: ${file.name} (${file.size})`,
      `From: ${msg.sender} <${msg.senderEmail}>`,
      `Subject: ${msg.subject}`,
      `Date: ${msg.time}`,
      '',
      msg.body,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name.endsWith('.txt') ? file.name : `${file.name}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Bar (Read-Only Inbox — No Compose / Send) */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
            Gmail Announcements
          </h1>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[36px] px-3 rounded-xl text-[12px] font-sans font-semibold cursor-pointer shrink-0 transition-opacity hover:opacity-80"
            style={{
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#DCFCE7',
              border: isDark
                ? '1px solid rgba(52, 211, 153, 0.50)'
                : '1px solid #16A34A',
              color: isDark ? '#6EE7B7' : '#15803D',
            }}
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="px-5 space-y-4">
        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['All', 'New', 'Academic'] as const).map((tab) => {
            const active = filter === tab;
            const isNewTab = tab === 'New';
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer inline-flex items-center gap-1.5"
                style={
                  active
                    ? isNewTab
                      ? {
                          backgroundColor: '#16A34A',
                          color: '#FFFFFF',
                          boxShadow: 'var(--shadow-card)',
                        }
                      : {
                          backgroundColor: 'var(--pill-active-bg)',
                          color: 'var(--pill-active-text)',
                          boxShadow: 'var(--shadow-card)',
                        }
                    : isNewTab && unreadCount > 0
                      ? {
                          backgroundColor: isDark
                            ? 'rgba(16, 185, 129, 0.16)'
                            : '#DCFCE7',
                          border: isDark
                            ? '1px solid rgba(52, 211, 153, 0.48)'
                            : '1px solid #16A34A',
                          color: isDark ? '#6EE7B7' : '#15803D',
                        }
                      : {
                          backgroundColor: 'var(--pill-inactive-bg)',
                          border: '1px solid var(--pill-inactive-border)',
                          color: 'var(--pill-inactive-text)',
                        }
                }
              >
                {isNewTab && unreadCount > 0 && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: active
                        ? '#FFFFFF'
                        : isDark
                          ? '#34D399'
                          : '#16A34A',
                    }}
                    aria-hidden="true"
                  />
                )}
                <span>{isNewTab ? `New (${unreadCount})` : tab}</span>
              </button>
            );
          })}
        </div>

        {/* Announcements List (Read-Only + Open Files) */}
        <div className="space-y-3">
          {filteredMessages.length === 0 ? (
            <div
              className="rounded-[18px] p-6 text-center space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <CheckCircle2 className="w-8 h-8 text-[var(--status-text)] mx-auto" />
              <p className="text-[15px] font-sans font-bold text-[var(--text-primary)]">
                All caught up!
              </p>
            </div>
          ) : (
            filteredMessages.map((msg, idx) => {
              const isAccent = idx % 2 === 1;
              const isExpanded = expandedId === msg.id;
              const isNew = msg.unread;
              const fileCount = msg.attachments?.length ?? 0;
              return (
                <div
                  key={msg.id}
                  className="rounded-[18px] overflow-hidden transition-all"
                  style={
                    isNew
                      ? {
                          background: isDark
                            ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.24) 0%, rgba(6, 95, 70, 0.36) 100%)'
                            : '#DCFCE7',
                          border: isDark
                            ? '1.5px solid rgba(52, 211, 153, 0.78)'
                            : '1.5px solid #16A34A',
                          boxShadow: isDark
                            ? '0 8px 22px rgba(16, 185, 129, 0.16)'
                            : '0 6px 18px rgba(22, 163, 74, 0.14)',
                        }
                      : {
                          backgroundColor: isAccent
                            ? 'var(--bg-card-accent)'
                            : 'var(--bg-card)',
                          border: isAccent
                            ? '1px solid var(--border-accent-card)'
                            : '1px solid var(--border-color)',
                          boxShadow: 'var(--shadow-card)',
                        }
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleToggleMessage(msg)}
                    className="w-full text-left p-4 flex items-start gap-3 cursor-pointer"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-sans font-bold shrink-0 mt-0.5"
                      style={
                        isNew
                          ? {
                              backgroundColor: isDark ? '#10B981' : '#16A34A',
                              color: isDark ? '#042F2E' : '#FFFFFF',
                              border: isDark
                                ? '1px solid rgba(110, 231, 183, 0.65)'
                                : '1px solid #15803D',
                            }
                          : {
                              backgroundColor: 'var(--bg-subcard)',
                              color: 'var(--text-accent)',
                              border: '1px solid var(--border-color)',
                            }
                      }
                    >
                      {msg.sender
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isNew && (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: isDark ? '#34D399' : '#16A34A',
                              }}
                              aria-label="New announcement"
                            />
                          )}
                          <span
                            className="text-[12px] font-sans font-bold truncate"
                            style={{
                              color: isNew
                                ? isDark
                                  ? '#ECFDF5'
                                  : '#14532D'
                                : 'var(--text-primary)',
                            }}
                          >
                            {msg.sender}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isNew && (
                            <span
                              className="px-2 py-0.5 rounded-full text-[9.5px] font-sans font-extrabold uppercase tracking-wide"
                              style={{
                                backgroundColor: isDark
                                  ? 'rgba(16, 185, 129, 0.30)'
                                  : '#BBF7D0',
                                border: isDark
                                  ? '1px solid rgba(52, 211, 153, 0.60)'
                                  : '1px solid #16A34A',
                                color: isDark ? '#6EE7B7' : '#14532D',
                              }}
                            >
                              New
                            </span>
                          )}
                          <span
                            className="text-[10.5px] font-sans tabular-nums"
                            style={{
                              color: isNew
                                ? isDark
                                  ? '#A7F3D0'
                                  : '#166534'
                                : 'var(--text-secondary)',
                            }}
                          >
                            {msg.time}
                          </span>
                        </div>
                      </div>

                      <h2
                        className="mt-0.5 text-[13px] font-sans font-bold leading-snug"
                        style={{
                          color: isNew
                            ? isDark
                              ? '#6EE7B7'
                              : '#15803D'
                            : 'var(--text-accent)',
                        }}
                      >
                        {msg.subject}
                      </h2>

                      {fileCount > 0 && !isExpanded && (
                        <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] text-[10px] font-sans font-bold"
                          style={{
                            backgroundColor: isNew
                              ? isDark
                                ? 'rgba(16, 185, 129, 0.22)'
                                : '#BBF7D0'
                              : 'var(--bg-subcard)',
                            color: isNew
                              ? isDark
                                ? '#A7F3D0'
                                : '#14532D'
                              : 'var(--text-accent)',
                          }}
                        >
                          <Paperclip className="w-3 h-3 shrink-0" />
                          <span>
                            {fileCount} {fileCount === 1 ? 'File' : 'Files'}
                          </span>
                        </div>
                      )}
                    </div>

                    <span
                      className="shrink-0 mt-1"
                      style={{
                        color: isNew
                          ? isDark
                            ? '#6EE7B7'
                            : '#15803D'
                          : 'var(--text-secondary)',
                      }}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      className="px-4 pb-4 pt-2.5 space-y-3"
                      style={{
                        borderTop: isNew
                          ? isDark
                            ? '1px solid rgba(52, 211, 153, 0.32)'
                            : '1px solid rgba(22, 163, 74, 0.28)'
                          : '1px solid var(--border-color)',
                      }}
                    >
                      <div
                        className="flex items-center justify-between gap-2 text-[11px] font-sans"
                        style={{
                          color: isNew
                            ? isDark
                              ? '#A7F3D0'
                              : '#166534'
                            : 'var(--text-secondary)',
                        }}
                      >
                        <span className="truncate">From: {msg.senderEmail}</span>
                        <span
                          className="px-2 py-0.5 rounded-[6px] text-[10px] font-semibold shrink-0"
                          style={
                            isNew
                              ? {
                                  backgroundColor: isDark
                                    ? 'rgba(16, 185, 129, 0.25)'
                                    : '#BBF7D0',
                                  color: isDark ? '#6EE7B7' : '#14532D',
                                }
                              : {
                                  backgroundColor: 'var(--bg-subcard)',
                                  color: 'var(--text-accent)',
                                }
                          }
                        >
                          {msg.category}
                        </span>
                      </div>

                      <p
                        className="text-[12.5px] font-sans leading-relaxed whitespace-pre-line"
                        style={{
                          color: isNew
                            ? isDark
                              ? '#ECFDF5'
                              : '#14532D'
                            : 'var(--text-primary)',
                        }}
                      >
                        {msg.body}
                      </p>

                      {/* Attached Files — Open & Download Only */}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <p
                            className="text-[10.5px] font-sans font-bold uppercase tracking-wider flex items-center gap-1"
                            style={{
                              color: isNew
                                ? isDark
                                  ? '#A7F3D0'
                                  : '#166534'
                                : 'var(--text-secondary)',
                            }}
                          >
                            <Paperclip className="w-3 h-3" />
                            Attachments ({msg.attachments.length})
                          </p>

                          <div className="space-y-1.5">
                            {msg.attachments.map((file) => (
                              <div
                                key={file.id}
                                className="rounded-[12px] p-2.5 flex items-center justify-between gap-2"
                                style={{
                                  backgroundColor: 'var(--bg-subcard)',
                                  border: '1px solid var(--border-color)',
                                }}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {file.isImage && file.objectUrl ? (
                                    <img
                                      src={file.objectUrl}
                                      alt={file.name}
                                      className="w-9 h-9 rounded-[8px] object-cover shrink-0"
                                    />
                                  ) : (
                                    <span
                                      className="w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0"
                                      style={{
                                        backgroundColor: 'var(--bg-card)',
                                        color: 'var(--text-accent)',
                                        border: '1px solid var(--border-color)',
                                      }}
                                    >
                                      {file.isImage ? (
                                        <ImageIcon className="w-4 h-4" />
                                      ) : (
                                        <FileText className="w-4 h-4" />
                                      )}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                                      {file.name}
                                    </p>
                                    <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                                      {file.size}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewAttachment({ message: msg, file })
                                    }
                                    className="h-8 px-2.5 rounded-[9px] inline-flex items-center gap-1 text-[11px] font-sans font-bold cursor-pointer transition-opacity hover:opacity-90"
                                    style={{
                                      backgroundColor: 'var(--btn-primary-bg)',
                                      color: 'var(--btn-primary-text)',
                                    }}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Open</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDownloadAttachment(msg, file)}
                                    aria-label={`Download ${file.name}`}
                                    className="w-8 h-8 rounded-[9px] inline-flex items-center justify-center cursor-pointer transition-opacity hover:opacity-85"
                                    style={{
                                      backgroundColor: 'var(--bg-card)',
                                      color: 'var(--text-primary)',
                                      border: '1px solid var(--border-color)',
                                    }}
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* In-App Attachment File Viewer Modal */}
      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewAttachment.file.name}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/76 p-3"
          onClick={() => setPreviewAttachment(null)}
        >
          <div
            className="w-full max-w-[400px] max-h-[84dvh] rounded-[22px] overflow-hidden flex flex-col shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-card-solid)',
              border: '1px solid var(--border-tan)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-4 py-3.5 flex items-center justify-between gap-2 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="min-w-0">
                <p className="text-[10.5px] font-sans font-bold text-[var(--text-accent)] truncate">
                  {previewAttachment.message.sender} · {previewAttachment.file.size}
                </p>
                <h3 className="text-[14px] font-serif font-bold text-[var(--text-primary)] truncate">
                  {previewAttachment.file.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                aria-label="Close file viewer"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--bg-subcard)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {isSafeBlobUrl(previewAttachment.file.objectUrl) && previewAttachment.file.isImage ? (
                <img
                  src={previewAttachment.file.objectUrl}
                  alt={previewAttachment.file.name}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[54dvh] object-contain rounded-[12px] bg-black/20 border border-[var(--border-color)]"
                />
              ) : isSafeBlobUrl(previewAttachment.file.objectUrl) && previewAttachment.file.isPdf ? (
                <iframe
                  src={previewAttachment.file.objectUrl}
                  title={previewAttachment.file.name}
                  sandbox="allow-downloads"
                  referrerPolicy="no-referrer"
                  className="w-full h-[54dvh] rounded-[12px] bg-white border border-[var(--border-color)]"
                />
              ) : (
                <div
                  className="rounded-[14px] p-4 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-10 h-10 rounded-[11px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        color: 'var(--text-accent)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <FileText className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                        {previewAttachment.file.name}
                      </p>
                      <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                        {previewAttachment.file.size} · {previewAttachment.message.subject}
                      </p>
                    </div>
                  </div>
                  <p className="text-[12px] font-sans text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-color)]">
                    {previewAttachment.message.body}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  handleDownloadAttachment(
                    previewAttachment.message,
                    previewAttachment.file
                  )
                }
                className="w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-2 text-[12.5px] font-sans font-bold cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <Download className="w-4 h-4" />
                <span>Download {previewAttachment.file.name}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
