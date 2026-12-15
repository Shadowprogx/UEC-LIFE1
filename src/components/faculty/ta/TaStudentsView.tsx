import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  Mail,
  Paperclip,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AssignmentItem,
  CourseExtras,
  CourseQuizItem,
  OutlookAttachment,
  OutlookMessage,
} from '../../../data/campusData';
import {
  CURRENT_SEMESTER_WEEK,
  getCourseSessions,
} from '../../../data/courseSessionsData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  FacultyStudent,
  isPrimaryStudentId,
} from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import {
  CourseScoreBreakdown,
  GRADE_POINTS,
  GpaCourseRow,
  computeTotalScore,
  scoreToLetterGrade,
} from '../../../data/gpaData';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';

type AttendanceMark = 'present' | 'late' | 'absent';
type StudentProfileTab = 'grades' | 'tasks' | 'attendance';

interface StudentAssignmentRecord {
  id: string;
  title: string;
  courseCode: string;
  dueDate: string;
  description: string;
  status: 'Submitted' | 'Pending';
  submittedFileName?: string;
  submittedFileSize?: string;
  submittedAt?: string;
  score?: string;
  feedback?: string;
  isLivePrimary?: boolean;
}

interface ExcuseAttachment {
  id: string;
  name: string;
  size: string;
  isImage: boolean;
  isPdf: boolean;
  objectUrl: string;
}

interface StudentExcuseRecord {
  id: string;
  sessionLabel: string;
  note: string;
  attachments: ExcuseAttachment[];
  createdAt: string;
}

interface TaStudentsViewProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  courseExtras?: CourseExtras;
  studentGpaCourses: GpaCourseRow[];
  studentAssignments: AssignmentItem[];
  onCreateAssignment?: (assignment: AssignmentItem) => void;
  onAddQuiz?: (courseCode: string, quiz: CourseQuizItem) => void;
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  studentTaskGrades?: Record<string, { score?: string; feedback?: string }>;
  onSaveStudentTaskGrade?: (
    studentId: string,
    assignmentId: string,
    score: string,
    feedback: string
  ) => void;
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
  resetToGroupPickerToken?: number;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

function getStudentNumericSeed(student: FacultyStudent): number {
  return Number(student.id.replace(/\D/g, '')) || Number(student.universityId.slice(-3)) || 7;
}

function getStudentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function buildDefaultScoresForStudent(
  student: FacultyStudent,
  primaryCourseRow?: GpaCourseRow
): CourseScoreBreakdown {
  if (isPrimaryStudentId(student.universityId) && primaryCourseRow) {
    return { ...primaryCourseRow.scores };
  }
  const seed = getStudentNumericSeed(student);
  return {
    quiz: Math.min(10, 6 + (seed % 5)),
    attendance: Math.min(10, 7 + (seed % 4)),
    midterm: Math.min(20, 13 + (seed % 7)),
    cw: Math.min(10, 7 + ((seed + 2) % 4)),
    hw: Math.min(10, 6 + ((seed + 1) % 5)),
    finalExam: Math.min(40, 27 + ((seed * 3) % 13)),
    bonus: seed % 4 === 0 ? 1 : seed % 7 === 0 ? 1.5 : 0,
  };
}

function buildDefaultAttendanceForStudent(
  student: FacultyStudent,
  kind: 'Lecture' | 'Section',
  sessionNumber: number
): AttendanceMark {
  const num = getStudentNumericSeed(student);
  if (isPrimaryStudentId(student.universityId)) {
    if (kind === 'Section' && sessionNumber === 4) return 'absent';
    if (kind === 'Lecture' && sessionNumber === 3) return 'late';
    return 'present';
  }
  const factor = kind === 'Lecture' ? 5 : 3;
  const seed = (num + sessionNumber * factor) % 9;
  if (seed === 0) return 'absent';
  if (seed === 4) return 'late';
  return 'present';
}

function buildStudentAssignments(
  student: FacultyStudent,
  courseCode: string,
  allAssignments: AssignmentItem[],
  localOverrides: Record<string, { score?: string; feedback?: string }>
): StudentAssignmentRecord[] {
  const groupMatches = (a: AssignmentItem) =>
    !a.targetGroups || a.targetGroups.length === 0 || a.targetGroups.includes(student.group);
  const courseTasks = allAssignments.filter((a) => a.courseCode === courseCode && groupMatches(a));
  const sourceTasks =
    courseTasks.length > 0 ? courseTasks : allAssignments.filter(groupMatches).slice(0, 4);
  const isPrimary = isPrimaryStudentId(student.universityId);
  const seed = getStudentNumericSeed(student);
  const shortFirstName = student.name.split(' ')[0] || 'Student';

  return sourceTasks.map((task, idx) => {
    const overrideKey = `${student.id}-${task.id}`;
    const override = localOverrides[overrideKey];

    if (isPrimary) {
      return {
        id: task.id,
        title: task.title,
        courseCode: task.courseCode,
        dueDate: task.dueDate,
        description: task.description,
        status: task.status,
        submittedFileName:
          task.submittedFileName ??
          (task.status === 'Submitted'
            ? `${task.courseCode}_Task${idx + 1}_${shortFirstName}_${student.universityId}.pdf`
            : undefined),
        submittedFileSize:
          task.submittedFileSize ?? (task.status === 'Submitted' ? '1.4 MB' : undefined),
        submittedAt: task.status === 'Submitted' ? 'Submitted on time' : undefined,
        score: override?.score ?? task.score,
        feedback: override?.feedback ?? task.feedback,
        isLivePrimary: true,
      };
    }

    const isFreshlyCreated =
      task.id.startsWith('ta-assign-') || task.id.startsWith('ta-stu-assign-');
    const submitted = isFreshlyCreated ? task.status === 'Submitted' : (seed + idx) % 3 !== 0;
    const isGraded = !isFreshlyCreated && submitted && idx === 0;
    const defaultScore = isGraded ? `${Math.min(10, 7 + ((seed + idx) % 4))}/10` : undefined;
    const score = override?.score ?? task.score ?? defaultScore;

    return {
      id: task.id,
      title: task.title,
      courseCode: task.courseCode,
      dueDate: task.dueDate,
      description: task.description,
      status: submitted ? 'Submitted' : 'Pending',
      submittedFileName: submitted
        ? `${task.courseCode}_Task${idx + 1}_${shortFirstName}_${student.universityId}.pdf`
        : undefined,
      submittedFileSize: submitted
        ? `${(0.9 + ((seed + idx) % 14) * 0.15).toFixed(1)} MB`
        : undefined,
      submittedAt: submitted
        ? idx % 2 === 0
          ? 'Submitted 1 day early'
          : 'Submitted on time'
        : undefined,
      score,
      feedback:
        override?.feedback ??
        (isGraded ? 'Clear structure and solid solution steps.' : undefined),
      isLivePrimary: false,
    };
  });
}

function formatFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export const TaStudentsView = memo(function TaStudentsView({
  member,
  selectedGroup,
  onSelectGroup,
  courseExtras,
  studentGpaCourses,
  studentAssignments,
  onCreateAssignment,
  onAddQuiz,
  onGradeAssignment,
  studentTaskGrades,
  onSaveStudentTaskGrade,
  onSendStudentMessage,
  resetToGroupPickerToken,
  registerBackHandler,
}: TaStudentsViewProps) {
  const isDoctor = member.role === 'Doctor';
  const availableGroups: FacultyGroupCode[] = useMemo(
    () =>
      isDoctor
        ? FACULTY_GROUPS
        : member.assignedGroups?.length
          ? member.assignedGroups
          : FACULTY_GROUPS.slice(0, 3),
    [isDoctor, member.assignedGroups]
  );

  // 3-step drill-down: Square Group Cards -> Group Students 2-Col Grid -> Organized Student Profile
  const [groupChosen, setGroupChosen] = useState<boolean>(false);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StudentProfileTab>('grades');
  const [attendanceKind, setAttendanceKind] = useState<'Lecture' | 'Section'>(
    isDoctor ? 'Lecture' : 'Section'
  );

  const prevResetTokenRef = useRef<number | undefined>(resetToGroupPickerToken);
  const prevCourseCodeRef = useRef<string>(member.courseCode);

  // Search inside group student list
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 140);

  // Persisted assignment grades across students (merged with shared portal state)
  const [localAssignmentGradeOverrides, setLocalAssignmentGradeOverrides] = useState<
    Record<string, { score?: string; feedback?: string }>
  >({});
  const assignmentGradeOverrides = useMemo(
    () => ({ ...(studentTaskGrades ?? {}), ...localAssignmentGradeOverrides }),
    [studentTaskGrades, localAssignmentGradeOverrides]
  );
  const [taskDraftInputs, setTaskDraftInputs] = useState<
    Record<string, { score: string; feedback: string }>
  >({});

  // Excuses per `${courseCode}-${studentId}`
  const [excusesByStudent, setExcusesByStudent] = useState<Record<string, StudentExcuseRecord[]>>(
    {}
  );
  const [excuseSessionLabel, setExcuseSessionLabel] = useState('General Absence Excuse');
  const [excuseNote, setExcuseNote] = useState('');
  const [excuseDraftFiles, setExcuseDraftFiles] = useState<ExcuseAttachment[]>([]);

  // In-app file / photo preview modal
  const [previewFile, setPreviewFile] = useState<{
    subtitle: string;
    title: string;
    fileName: string;
    fileSize: string;
    meta?: string;
    description?: string;
    objectUrl?: string;
    isImage?: boolean;
    isPdf?: boolean;
  } | null>(null);

  // Quick email composer
  const [showMessageBox, setShowMessageBox] = useState(false);
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgAttachments, setMsgAttachments] = useState<OutlookAttachment[]>([]);

  // Profile quick-add composer (Add Quiz / Add Assignment)
  const [profileComposer, setProfileComposer] = useState<'quiz' | 'assignment' | null>(null);
  const [customQuizzesByStudent, setCustomQuizzesByStudent] = useState<
    Record<string, CourseQuizItem[]>
  >({});
  const [studentQuizScoreOverrides, setStudentQuizScoreOverrides] = useState<
    Record<string, { state: 'attended' | 'missed' | 'upcoming'; score: number | null }>
  >({});
  const [customAssignmentsByStudent, setCustomAssignmentsByStudent] = useState<
    Record<string, AssignmentItem[]>
  >({});

  // Add Quiz form fields
  const [quizScope, setQuizScope] = useState<'student' | 'group'>('student');
  const [quizTitle, setQuizTitle] = useState('');
  const [quizTopic, setQuizTopic] = useState('');
  const [quizStatus, setQuizStatus] = useState<'Completed' | 'Upcoming'>('Completed');
  const [quizDate, setQuizDate] = useState('Dec 22, 2026');
  const [quizMaxScore, setQuizMaxScore] = useState('10');
  const [quizStudentScore, setQuizStudentScore] = useState('');

  // Add Assignment form fields
  const [assignScope, setAssignScope] = useState<'student' | 'group'>('student');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('Dec 24, 2026');
  const [assignDescription, setAssignDescription] = useState('');
  const [assignFile, setAssignFile] = useState<{
    name: string;
    size: string;
    objectUrl?: string;
  } | null>(null);

  // Toast banner
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Reset to 3 square group cards when Students tab is explicitly re-tapped
  useEffect(() => {
    if (prevResetTokenRef.current === resetToGroupPickerToken) return;
    prevResetTokenRef.current = resetToGroupPickerToken;
    if (!resetToGroupPickerToken) return;
    setGroupChosen(false);
    setActiveStudentId(null);
    setSearchQuery('');
    setShowMessageBox(false);
    setProfileComposer(null);
  }, [resetToGroupPickerToken]);

  // Register step-by-step back navigation for the single top header Back arrow
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (previewFile) {
        setPreviewFile(null);
        return true;
      }
      if (profileComposer) {
        setProfileComposer(null);
        return true;
      }
      if (activeStudentId !== null) {
        setActiveStudentId(null);
        return true;
      }
      if (groupChosen) {
        setGroupChosen(false);
        setSearchQuery('');
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, previewFile, profileComposer, activeStudentId, groupChosen]);

  // Reset when TA switches course
  useEffect(() => {
    if (prevCourseCodeRef.current === member.courseCode) return;
    prevCourseCodeRef.current = member.courseCode;
    setGroupChosen(false);
    setActiveStudentId(null);
    setSearchQuery('');
  }, [member.courseCode]);

  const primaryCourseRow = useMemo(
    () => studentGpaCourses.find((c) => c.code === member.courseCode),
    [studentGpaCourses, member.courseCode]
  );

  const lectureSlots = useMemo(
    () => getCourseSessions(member.courseCode, 'Lecture'),
    [member.courseCode]
  );
  const sectionSlots = useMemo(
    () => getCourseSessions(member.courseCode, 'Section'),
    [member.courseCode]
  );

  const groupStudents = useMemo(
    () => FACULTY_STUDENTS_BY_GROUP[selectedGroup] ?? [],
    [selectedGroup]
  );

  const filteredGroupStudents = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return groupStudents;
    return groupStudents.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.universityId.toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q) ||
        (isPrimaryStudentId(st.universityId) && ('shady waleed'.includes(q) || q === '477'))
    );
  }, [groupStudents, debouncedSearch]);

  const activeStudent = useMemo(
    () =>
      activeStudentId ? groupStudents.find((st) => st.id === activeStudentId) ?? null : null,
    [groupStudents, activeStudentId]
  );

  const getStudentScores = useCallback(
    (student: FacultyStudent): { scores: CourseScoreBreakdown } => {
      return { scores: buildDefaultScoresForStudent(student, primaryCourseRow) };
    },
    [primaryCourseRow]
  );

  const getStudentAttendanceSummary = useCallback(
    (student: FacultyStudent) => {
      let lecturesAttended = 0;
      let lecturesHeld = 0;
      let sectionsAttended = 0;
      let sectionsHeld = 0;
      const absentSessions: string[] = [];

      for (const slot of lectureSlots) {
        if (slot.defaultStatus === 'upcoming') continue;
        lecturesHeld += 1;
        const mark = buildDefaultAttendanceForStudent(student, 'Lecture', slot.number);
        if (mark === 'present' || mark === 'late') lecturesAttended += 1;
        else absentSessions.push(`Lecture ${slot.number} · ${slot.title}`);
      }

      for (const slot of sectionSlots) {
        if (slot.defaultStatus === 'upcoming') continue;
        sectionsHeld += 1;
        const mark = buildDefaultAttendanceForStudent(student, 'Section', slot.number);
        if (mark === 'present' || mark === 'late') sectionsAttended += 1;
        else absentSessions.push(`Section ${slot.number} · ${slot.title}`);
      }

      const totalHeld = lecturesHeld + sectionsHeld;
      const totalAttended = lecturesAttended + sectionsAttended;
      const pct = totalHeld > 0 ? Math.round((totalAttended / totalHeld) * 100) : 100;

      return {
        lecturesAttended,
        lecturesHeld,
        sectionsAttended,
        sectionsHeld,
        totalAttended,
        totalHeld,
        pct,
        absentSessions,
      };
    },
    [lectureSlots, sectionSlots]
  );

  const handleOpenStudent = (student: FacultyStudent) => {
    const attSummary = getStudentAttendanceSummary(student);
    setActiveStudentId(student.id);
    setActiveTab('grades');
    setAttendanceKind(isDoctor ? 'Lecture' : 'Section');
    setShowMessageBox(false);
    setProfileComposer(null);
    setMsgSubject('');
    setMsgBody('');
    setExcuseSessionLabel(attSummary.absentSessions[0] ?? 'General Absence Excuse');
    setExcuseNote('');
    setExcuseDraftFiles([]);
  };

  // =========================================================================
  // STEP 3: ORGANIZED STUDENT PROFILE (3 Clean Tabs: Quizzes | Assignments | Attendance + Excuse)
  // =========================================================================
  if (activeStudent !== null) {
    const isPrimary = isPrimaryStudentId(activeStudent.universityId);
    const currentScores = getStudentScores(activeStudent).scores;
    const totalScore = computeTotalScore(currentScores);
    const letterGrade = scoreToLetterGrade(totalScore);
    const courseGpaPoints = GRADE_POINTS[letterGrade];

    const studentKey = `${member.courseCode}-${activeStudent.id}`;
    const attendanceSummary = getStudentAttendanceSummary(activeStudent);
    const mergedAssignments = [
      ...(customAssignmentsByStudent[studentKey] ?? []),
      ...studentAssignments,
    ];
    const tasks = buildStudentAssignments(
      activeStudent,
      member.courseCode,
      mergedAssignments,
      assignmentGradeOverrides
    );
    const submittedTasks = tasks.filter((t) => t.status === 'Submitted');
    const notSubmittedTasks = tasks.filter((t) => t.status === 'Pending');

    const studentSeed = getStudentNumericSeed(activeStudent);
    const courseQuizzes = [
      ...(customQuizzesByStudent[studentKey] ?? []),
      ...(courseExtras?.quizzes ?? []),
    ];

    // Resolve each quiz into Attended (with score), Missed (did not attend), or Upcoming
    const quizStatuses = courseQuizzes.map((qz, idx) => {
      const override = studentQuizScoreOverrides[`${activeStudent.id}-${qz.id}`];
      if (override) {
        return { quiz: qz, state: override.state, score: override.score };
      }

      if (qz.status === 'Upcoming') {
        return { quiz: qz, state: 'upcoming' as const, score: null };
      }

      if (qz.id.startsWith('ta-stu-quiz-') || qz.id.startsWith('ta-prof-quiz-')) {
        return {
          quiz: qz,
          state: 'attended' as const,
          score: qz.score ?? qz.maxScore,
        };
      }

      const slotNum = qz.sessionNumber ?? (idx === 0 ? 4 : idx === 1 ? 8 : CURRENT_SEMESTER_WEEK);
      const isHeld = qz.status === 'Completed' || slotNum <= CURRENT_SEMESTER_WEEK;

      if (!isHeld) {
        return { quiz: qz, state: 'upcoming' as const, score: null };
      }

      // Determine if student missed this quiz (aligned with their attendance on that session)
      const sessionMark = buildDefaultAttendanceForStudent(activeStudent, 'Section', slotNum);
      const missedQuiz = isPrimary
        ? sessionMark === 'absent' && qz.score === undefined
        : sessionMark === 'absent' || (studentSeed + idx) % 5 === 0;

      if (missedQuiz) {
        return { quiz: qz, state: 'missed' as const, score: null };
      }

      const scoreVal =
        isPrimary && qz.score !== undefined
          ? qz.score
          : Math.min(qz.maxScore, Math.max(5, qz.maxScore - 3 + ((studentSeed + idx) % 4)));

      return { quiz: qz, state: 'attended' as const, score: scoreVal };
    });

    const attendedQuizzes = quizStatuses.filter((q) => q.state === 'attended');
    const missedQuizzes = quizStatuses.filter((q) => q.state === 'missed');
    const upcomingQuizzes = quizStatuses.filter((q) => q.state === 'upcoming');

    const excuseKey = `${member.courseCode}-${activeStudent.id}`;
    const studentExcuses = excusesByStudent[excuseKey] ?? [];

    const getTaskDraft = (task: StudentAssignmentRecord) => {
      const key = `${activeStudent.id}-${task.id}`;
      if (taskDraftInputs[key]) return taskDraftInputs[key];
      return {
        score: task.score ?? '',
        feedback: task.feedback ?? '',
      };
    };

    const updateTaskDraft = (
      task: StudentAssignmentRecord,
      patch: Partial<{ score: string; feedback: string }>
    ) => {
      const key = `${activeStudent.id}-${task.id}`;
      const existing = getTaskDraft(task);
      setTaskDraftInputs((prev) => ({
        ...prev,
        [key]: { ...existing, ...patch },
      }));
    };

    const handleSaveTaskGrade = (task: StudentAssignmentRecord) => {
      const draft = getTaskDraft(task);
      const scoreText = draft.score.trim();
      if (!scoreText) {
        showToast('Enter a grade first before saving');
        return;
      }
      const overrideKey = `${activeStudent.id}-${task.id}`;
      const feedbackText =
        draft.feedback.trim() || (isDoctor ? 'Graded by Doctor.' : 'Graded by TA.');
      setLocalAssignmentGradeOverrides((prev) => ({
        ...prev,
        [overrideKey]: {
          score: scoreText,
          feedback: feedbackText,
        },
      }));
      if (onSaveStudentTaskGrade) {
        onSaveStudentTaskGrade(activeStudent.id, task.id, scoreText, feedbackText);
      }
      if (task.isLivePrimary) {
        onGradeAssignment(task.id, scoreText, feedbackText);
      }
      showToast(`Saved grade (${scoreText}) for "${task.title}"`);
    };

    const handlePickExcuseFiles = (files: FileList) => {
      const added: ExcuseAttachment[] = Array.from(files).map((file, idx) => {
        const lower = file.name.toLowerCase();
        const isImage =
          file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic)$/i.test(lower);
        const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
        return {
          id: `exc-file-${Date.now()}-${idx}`,
          name: file.name,
          size: formatFileSize(file.size),
          isImage,
          isPdf,
          objectUrl: URL.createObjectURL(file),
        };
      });
      setExcuseDraftFiles((prev) => [...prev, ...added]);
    };

    const handleRemoveDraftExcuseFile = (fileId: string) => {
      setExcuseDraftFiles((prev) => {
        const target = prev.find((f) => f.id === fileId);
        if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
        return prev.filter((f) => f.id !== fileId);
      });
    };

    const handleSaveExcuse = (e: React.FormEvent) => {
      e.preventDefault();
      if (!excuseNote.trim() && excuseDraftFiles.length === 0) {
        showToast('Write an excuse note or attach a file/photo first');
        return;
      }

      const newExcuse: StudentExcuseRecord = {
        id: `exc-${Date.now()}`,
        sessionLabel: excuseSessionLabel || 'General Absence Excuse',
        note: excuseNote.trim(),
        attachments: [...excuseDraftFiles],
        createdAt: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setExcusesByStudent((prev) => ({
        ...prev,
        [excuseKey]: [newExcuse, ...(prev[excuseKey] ?? [])],
      }));
      setExcuseNote('');
      setExcuseDraftFiles([]);
      showToast(`Saved excuse for ${activeStudent.name}`);
    };

    const handleDeleteExcuse = (excuse: StudentExcuseRecord) => {
      excuse.attachments.forEach((att) => URL.revokeObjectURL(att.objectUrl));
      setExcusesByStudent((prev) => ({
        ...prev,
        [excuseKey]: (prev[excuseKey] ?? []).filter((item) => item.id !== excuse.id),
      }));
      showToast('Excuse removed');
    };

    const handleSendQuickMessage = (e: React.FormEvent) => {
      e.preventDefault();
      if (!msgBody.trim() && msgAttachments.length === 0) return;
      const bodyText =
        msgBody.trim() ||
        `Attached ${msgAttachments.length} ${msgAttachments.length === 1 ? 'file' : 'files'} for ${activeStudent.name}.`;
      onSendStudentMessage({
        sender: member.name,
        senderEmail: member.email,
        subject: msgSubject.trim() || `${member.courseCode} — Follow-up for ${activeStudent.name}`,
        preview: bodyText.slice(0, 90),
        body: bodyText,
        category: 'Academic',
        attachments: msgAttachments.length > 0 ? [...msgAttachments] : undefined,
      });
      setMsgSubject('');
      setMsgBody('');
      setMsgAttachments([]);
      setShowMessageBox(false);
      showToast(`Message sent to ${activeStudent.name}`);
    };

    const handleAddQuizSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const title = quizTitle.trim();
      if (!title) {
        showToast('Enter a quiz title first');
        return;
      }
      const maxNum = Math.max(1, Number(quizMaxScore) || 10);
      const parsedScore =
        quizStatus === 'Completed' && quizStudentScore.trim() !== ''
          ? Math.max(0, Math.min(maxNum, Number(quizStudentScore)))
          : undefined;
      const safeScore =
        parsedScore !== undefined && Number.isFinite(parsedScore) ? parsedScore : undefined;

      const quizId =
        quizScope === 'group' ? `ta-prof-quiz-${Date.now()}` : `ta-stu-quiz-${Date.now()}`;
      const newQuiz: CourseQuizItem = {
        id: quizId,
        title,
        topic: quizTopic.trim() || `${member.courseTitle} Assessment`,
        date:
          quizDate.trim() ||
          new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        duration: '20 mins',
        status: quizStatus,
        score: quizStatus === 'Completed' ? (safeScore ?? maxNum) : undefined,
        maxScore: maxNum,
        fileName: `${member.courseCode}_${title.replace(/\s+/g, '_')}.pdf`,
        sessionNumber: quizStatus === 'Completed' ? CURRENT_SEMESTER_WEEK : CURRENT_SEMESTER_WEEK + 1,
      };

      if (quizScope === 'group' && onAddQuiz) {
        onAddQuiz(member.courseCode, newQuiz);
      } else {
        setCustomQuizzesByStudent((prev) => ({
          ...prev,
          [studentKey]: [newQuiz, ...(prev[studentKey] ?? [])],
        }));
      }

      setStudentQuizScoreOverrides((prev) => ({
        ...prev,
        [`${activeStudent.id}-${quizId}`]:
          quizStatus === 'Upcoming'
            ? { state: 'upcoming', score: null }
            : { state: 'attended', score: safeScore ?? maxNum },
      }));

      setQuizTitle('');
      setQuizTopic('');
      setQuizStudentScore('');
      setProfileComposer(null);
      setActiveTab('grades');
      showToast(
        quizScope === 'group'
          ? `Added quiz "${title}" for Group ${activeStudent.group}`
          : `Added quiz "${title}" for ${activeStudent.name.split(' ')[0]}`
      );
    };

    const handleAddAssignmentSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const title = assignTitle.trim();
      if (!title) {
        showToast('Enter an assignment title first');
        return;
      }
      const due = assignDueDate.trim() || 'Dec 24, 2026';
      const assignmentId =
        assignScope === 'group' ? `ta-assign-${Date.now()}` : `ta-stu-assign-${Date.now()}`;
      const newAssignment: AssignmentItem = {
        id: assignmentId,
        courseCode: member.courseCode,
        title,
        dueDate: due,
        deadline: `${due} · 11:59 PM`,
        fileName: assignFile?.name ?? `${member.courseCode}_${title.replace(/\s+/g, '_')}.pdf`,
        fileSize: assignFile?.size ?? '420 KB',
        objectUrl: assignFile?.objectUrl,
        status: 'Pending',
        description:
          assignDescription.trim() ||
          `Assigned by ${member.name} for ${
            assignScope === 'group' ? `Group ${activeStudent.group}` : activeStudent.name
          }.`,
        targetGroups: [activeStudent.group],
      };

      if (assignScope === 'group' && onCreateAssignment) {
        onCreateAssignment(newAssignment);
      } else {
        setCustomAssignmentsByStudent((prev) => ({
          ...prev,
          [studentKey]: [newAssignment, ...(prev[studentKey] ?? [])],
        }));
      }

      setAssignTitle('');
      setAssignDescription('');
      setAssignFile(null);
      setProfileComposer(null);
      setActiveTab('tasks');
      showToast(
        assignScope === 'group'
          ? `Added assignment "${title}" for Group ${activeStudent.group}`
          : `Added assignment "${title}" for ${activeStudent.name.split(' ')[0]}`
      );
    };

    const activeAttendanceSlots = attendanceKind === 'Lecture' ? lectureSlots : sectionSlots;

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

        {/* Compact Student Identity + Key Metrics Header */}
        <section
          className="rounded-[22px] p-4 space-y-3.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-tan)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className="w-12 h-12 rounded-[15px] flex items-center justify-center shrink-0 font-sans font-extrabold text-[15px] tracking-tight"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-tan)',
                  color: 'var(--text-accent)',
                }}
              >
                {getStudentInitials(activeStudent.name)}
              </div>
              <div className="min-w-0">
                <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)] leading-snug">
                  {activeStudent.name}
                </h2>
                <p className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums mt-0.5">
                  ID {activeStudent.universityId} · Group {activeStudent.group}
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate mt-0.5">
                  {activeStudent.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setProfileComposer(null);
                setShowMessageBox((prev) => !prev);
              }}
              aria-label={`Message ${activeStudent.name}`}
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-[0.94]"
              style={{
                backgroundColor: showMessageBox ? 'var(--btn-primary-bg)' : 'var(--bg-subcard)',
                color: showMessageBox ? 'var(--btn-primary-text)' : 'var(--text-accent)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Mail className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Total
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                {totalScore}
              </p>
              <p className="text-[10px] font-sans font-bold text-[var(--text-accent)]">
                {letterGrade} ({courseGpaPoints.toFixed(1)})
              </p>
            </div>

            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Quizzes
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                {attendedQuizzes.length}/{attendedQuizzes.length + missedQuizzes.length}
              </p>
              <p
                className="text-[10px] font-sans font-semibold tabular-nums"
                style={{
                  color:
                    missedQuizzes.length > 0
                      ? 'var(--status-danger-text)'
                      : 'var(--status-text)',
                }}
              >
                {missedQuizzes.length > 0 ? `${missedQuizzes.length} Missed` : 'All Taken'}
              </p>
            </div>

            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Tasks
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                {submittedTasks.length}/{tasks.length}
              </p>
              <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                {notSubmittedTasks.length} Left
              </p>
            </div>

            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Attend.
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--status-text)] tabular-nums mt-0.5">
                {attendanceSummary.pct}%
              </p>
              <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                {attendanceSummary.totalAttended}/{attendanceSummary.totalHeld}
              </p>
            </div>
          </div>

          {/* Quick Actions: Add Quiz & Add Assignment */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setShowMessageBox(false);
                setProfileComposer((prev) => (prev === 'quiz' ? null : 'quiz'));
              }}
              className="h-9 rounded-[11px] px-2.5 inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap"
              style={
                profileComposer === 'quiz'
                  ? {
                      background: 'var(--ta-cta-gradient)',
                      color: 'var(--ta-cta-ink)',
                      boxShadow: '0 6px 16px var(--ta-accent-glow)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-tan)',
                    }
              }
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Quiz</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowMessageBox(false);
                setProfileComposer((prev) => (prev === 'assignment' ? null : 'assignment'));
              }}
              className="h-9 rounded-[11px] px-2.5 inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap"
              style={
                profileComposer === 'assignment'
                  ? {
                      background: 'var(--ta-cta-gradient)',
                      color: 'var(--ta-cta-ink)',
                      boxShadow: '0 6px 16px var(--ta-accent-glow)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-tan)',
                    }
              }
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Assignment</span>
            </button>
          </div>

          {profileComposer === 'quiz' && (
            <form
              onSubmit={handleAddQuizSubmit}
              className="rounded-[14px] p-3 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-tan)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <FileQuestion className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                  <p className="text-[12px] font-sans font-bold text-[var(--text-primary)]">
                    Add New Quiz
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileComposer(null)}
                  aria-label="Close add quiz form"
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'student', label: `${activeStudent.name.split(' ')[0]} Only` },
                    { id: 'group', label: `Group ${activeStudent.group}` },
                  ] as const
                ).map((opt) => {
                  const active = quizScope === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuizScope(opt.id)}
                      className="h-8 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--pill-active-bg)' : 'var(--bg-input)',
                        color: active ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                        border: active ? '1px solid transparent' : '1px solid var(--border-color)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Quiz title (e.g. Makeup Quiz 2)..."
                className="w-full h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />

              <input
                type="text"
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                placeholder="Topic (optional)..."
                className="w-full h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />

              <div className="grid grid-cols-2 gap-1.5">
                {(['Completed', 'Upcoming'] as const).map((st) => {
                  const active = quizStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setQuizStatus(st)}
                      className="h-8 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--ta-accent-soft)' : 'var(--bg-input)',
                        color: active ? 'var(--text-accent)' : 'var(--text-secondary)',
                        border: active
                          ? '1px solid var(--ta-accent-soft-border)'
                          : '1px solid var(--border-color)',
                      }}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {quizStatus === 'Completed' ? (
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={quizStudentScore}
                    onChange={(e) => setQuizStudentScore(e.target.value)}
                    placeholder="Score (e.g. 9)"
                    className="h-9 rounded-[10px] px-3 text-[12px] font-sans font-bold text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] tabular-nums focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  />
                ) : (
                  <input
                    type="text"
                    value={quizDate}
                    onChange={(e) => setQuizDate(e.target.value)}
                    placeholder="Date (e.g. Dec 22)"
                    className="h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  />
                )}
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={quizMaxScore}
                  onChange={(e) => setQuizMaxScore(e.target.value)}
                  placeholder="Max score (10)"
                  className="h-9 rounded-[10px] px-3 text-[12px] font-sans font-bold text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />
              </div>

              <button
                type="submit"
                className="ta-btn-primary w-full h-9 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Save Quiz
              </button>
            </form>
          )}

          {profileComposer === 'assignment' && (
            <form
              onSubmit={handleAddAssignmentSubmit}
              className="rounded-[14px] p-3 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-tan)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                  <p className="text-[12px] font-sans font-bold text-[var(--text-primary)]">
                    Add New Assignment
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileComposer(null)}
                  aria-label="Close add assignment form"
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'student', label: `${activeStudent.name.split(' ')[0]} Only` },
                    { id: 'group', label: `Group ${activeStudent.group}` },
                  ] as const
                ).map((opt) => {
                  const active = assignScope === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAssignScope(opt.id)}
                      className="h-8 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--pill-active-bg)' : 'var(--bg-input)',
                        color: active ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                        border: active ? '1px solid transparent' : '1px solid var(--border-color)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                required
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="Assignment title (e.g. Sheet 4 / Makeup Task)..."
                className="w-full h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />

              <input
                type="text"
                value={assignDueDate}
                onChange={(e) => setAssignDueDate(e.target.value)}
                placeholder="Due date (e.g. Dec 24, 2026)..."
                className="w-full h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />

              <textarea
                rows={2}
                value={assignDescription}
                onChange={(e) => setAssignDescription(e.target.value)}
                placeholder="Instructions or notes (optional)..."
                className="w-full rounded-[10px] px-3 py-2 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />

              <div className="flex items-center justify-between gap-2">
                <label
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Paperclip className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                  <span>{assignFile ? assignFile.name : 'Attach PDF / Sheet'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setAssignFile({
                          name: file.name,
                          size: formatFileSize(file.size),
                          objectUrl: URL.createObjectURL(file),
                        });
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                {assignFile && (
                  <button
                    type="button"
                    onClick={() => setAssignFile(null)}
                    aria-label="Remove attached file"
                    className="text-[11px] font-sans font-bold text-[var(--status-danger-text)] cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="ta-btn-primary w-full h-9 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Assignment
              </button>
            </form>
          )}

          {showMessageBox && (
            <form
              onSubmit={handleSendQuickMessage}
              className="rounded-[14px] p-3 space-y-2 border-t"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                borderColor: 'var(--border-color)',
              }}
            >
              <p className="text-[11px] font-sans font-bold text-[var(--text-primary)]">
                Message {activeStudent.name}
              </p>
              <input
                type="text"
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                placeholder="Subject (optional)..."
                className="w-full h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <textarea
                rows={2}
                required={msgAttachments.length === 0}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Write a message..."
                className="w-full rounded-[10px] px-3 py-2 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <div className="space-y-1.5">
                <label
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Paperclip className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                  <span>Attach File</span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) {
                        const added: OutlookAttachment[] = Array.from(files).map((file, idx) => {
                          const lower = file.name.toLowerCase();
                          return {
                            id: `stu-msg-att-${Date.now()}-${idx}`,
                            name: file.name,
                            size: formatFileSize(file.size),
                            mimeType: file.type || undefined,
                            objectUrl: URL.createObjectURL(file),
                            isImage:
                              file.type.startsWith('image/') ||
                              /\.(png|jpe?g|webp|gif|heic|svg)$/i.test(lower),
                            isPdf: file.type === 'application/pdf' || lower.endsWith('.pdf'),
                          };
                        });
                        setMsgAttachments((prev) => [...prev, ...added]);
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                {msgAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msgAttachments.map((att) => (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] text-[10.5px] font-sans font-semibold text-[var(--text-primary)]"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <Paperclip className="w-3 h-3 text-[var(--text-accent)] shrink-0" />
                        <span className="truncate max-w-[140px]">{att.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setMsgAttachments((prev) => prev.filter((item) => item.id !== att.id))
                          }
                          aria-label={`Remove ${att.name}`}
                          className="text-[var(--status-danger-text)] cursor-pointer ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="submit"
                className="ta-btn-primary w-full h-9 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send Message
              </button>
            </form>
          )}
        </section>

        {/* Organized 3-Tab Switcher (No "All" Tab) */}
        <div
          className="p-1.5 rounded-[16px] grid grid-cols-3 gap-1"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {(
            [
              { id: 'grades', label: 'Quizzes' },
              { id: 'tasks', label: `Assignments (${tasks.length})` },
              { id: 'attendance', label: 'Attendance' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="py-2 px-1.5 rounded-[11px] text-[11px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap truncate"
                style={{
                  backgroundColor: active ? 'var(--pill-active-bg)' : 'transparent',
                  color: active ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                  boxShadow: active ? '0 4px 12px rgba(24, 34, 72, 0.14)' : undefined,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* =============================================================== */}
        {/* TAB 1: QUIZZES (ATTENDED & MISSED) + COURSE GRADES & BONUS      */}
        {/* =============================================================== */}
        {activeTab === 'grades' && (
          <div className="space-y-3.5">
            {/* Quizzes Breakdown: Attended vs Missed */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileQuestion className="w-4 h-4 text-[var(--text-accent)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Quizzes Record
                  </h3>
                </div>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
                  {attendedQuizzes.length} Taken · {missedQuizzes.length} Missed
                </span>
              </div>

              {courseQuizzes.length === 0 ? (
                <p className="text-[12px] font-sans text-[var(--text-secondary)] text-center py-2">
                  No quizzes recorded yet
                </p>
              ) : (
                <div className="space-y-3">
                  {/* Missed Quizzes Highlight */}
                  {missedQuizzes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--status-danger-text)] flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Missed Quizzes ({missedQuizzes.length})
                      </p>
                      {missedQuizzes.map(({ quiz }) => (
                        <div
                          key={quiz.id}
                          className="rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-2"
                          style={{
                            backgroundColor: 'var(--status-danger-bg)',
                            border: '1px solid var(--status-danger-border)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {quiz.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                              {quiz.date} · {quiz.topic}
                            </p>
                          </div>
                          <span className="text-[11px] font-sans font-extrabold text-[var(--status-danger-text)] shrink-0">
                            Absent · 0/{quiz.maxScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Attended Quizzes */}
                  {attendedQuizzes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--status-text)] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Attended Quizzes ({attendedQuizzes.length})
                      </p>
                      {attendedQuizzes.map(({ quiz, score }) => (
                        <div
                          key={quiz.id}
                          className="rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-2"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {quiz.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                              {quiz.date} · {quiz.duration}
                            </p>
                          </div>
                          <span className="text-[13px] font-sans font-extrabold text-[var(--status-text)] tabular-nums shrink-0">
                            {score}/{quiz.maxScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Upcoming Quizzes */}
                  {upcomingQuizzes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Upcoming ({upcomingQuizzes.length})
                      </p>
                      {upcomingQuizzes.map(({ quiz }) => (
                        <div
                          key={quiz.id}
                          className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {quiz.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                              {quiz.date} · Max /{quiz.maxScore}
                            </p>
                          </div>
                          <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] shrink-0">
                            Upcoming
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: ASSIGNMENTS (SUBMITTED + FILE + GRADE/SAVE | NOT DONE)   */}
        {/* =============================================================== */}
        {activeTab === 'tasks' && (
          <div className="space-y-3.5">
            {/* Group 1: Submitted Assignments */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[var(--status-text)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Submitted ({submittedTasks.length})
                  </h3>
                </div>
              </div>

              {submittedTasks.length === 0 ? (
                <p className="text-[12px] font-sans text-[var(--text-secondary)] text-center py-3">
                  No assignments submitted yet
                </p>
              ) : (
                <div className="space-y-3">
                  {submittedTasks.map((task) => {
                    const draft = getTaskDraft(task);
                    return (
                      <div
                        key={task.id}
                        className="rounded-[14px] p-3 space-y-2.5"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-tan)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                              {task.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] mt-0.5 tabular-nums">
                              Due {task.dueDate} · {task.submittedAt ?? 'Submitted'}
                            </p>
                          </div>
                          {task.score && (
                            <span className="text-[11.5px] font-sans font-extrabold text-[var(--status-text)] tabular-nums shrink-0">
                              {task.score}
                            </span>
                          )}
                        </div>

                        {/* Uploaded File Card + Open Button */}
                        {task.submittedFileName && (
                          <div
                            className="rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[11.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                                  {task.submittedFileName}
                                </p>
                                {task.submittedFileSize && (
                                  <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                                    {task.submittedFileSize}
                                  </p>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setPreviewFile({
                                  subtitle: `${activeStudent.name} · Uploaded Assignment`,
                                  title: task.title,
                                  fileName: task.submittedFileName!,
                                  fileSize: task.submittedFileSize ?? '1.2 MB',
                                  meta: task.submittedAt ?? 'Submitted',
                                  description: task.description,
                                })
                              }
                              className="h-8 px-3 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer shrink-0"
                              style={{
                                backgroundColor: 'var(--bg-subcard)',
                                color: 'var(--text-primary)',
                                border: '1px solid var(--border-tan)',
                              }}
                            >
                              Open
                            </button>
                          </div>
                        )}

                        {/* Direct Grade Input + Feedback + Save */}
                        <div className="space-y-2 pt-0.5">
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={draft.score}
                              onChange={(e) => updateTaskDraft(task, { score: e.target.value })}
                              placeholder="Grade (e.g. 9/10)"
                              aria-label={`Grade for ${task.title}`}
                              className="h-9 rounded-[10px] px-2.5 text-[12px] font-sans font-bold text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] tabular-nums focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-input)',
                                border: '1px solid var(--border-color)',
                              }}
                            />
                            <input
                              type="text"
                              value={draft.feedback}
                              onChange={(e) => updateTaskDraft(task, { feedback: e.target.value })}
                              placeholder="Note / feedback..."
                              aria-label={`Feedback for ${task.title}`}
                              className="col-span-2 h-9 rounded-[10px] px-2.5 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-input)',
                                border: '1px solid var(--border-color)',
                              }}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSaveTaskGrade(task)}
                            className="ta-btn-primary w-full h-9 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            Save Grade
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Group 2: Not Submitted Assignments */}
            <section
              className="rounded-[18px] p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[var(--status-danger-text)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Not Submitted ({notSubmittedTasks.length})
                  </h3>
                </div>
              </div>

              {notSubmittedTasks.length === 0 ? (
                <p className="text-[12px] font-sans font-semibold text-[var(--status-text)] py-1">
                  All course assignments have been submitted.
                </p>
              ) : (
                <div className="space-y-2">
                  {notSubmittedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-[13px] px-3 py-2.5 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--status-danger-bg)',
                        border: '1px solid var(--status-danger-border)',
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {task.title}
                        </p>
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums mt-0.5">
                          Due {task.dueDate} · No file uploaded
                        </p>
                      </div>
                      <span className="text-[11px] font-sans font-extrabold text-[var(--status-danger-text)] shrink-0">
                        Missing
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: READ-ONLY ATTENDANCE + EXCUSE (FILES, PHOTOS & NOTE)     */}
        {/* =============================================================== */}
        {activeTab === 'attendance' && (
          <div className="space-y-3.5">
            {/* Read-Only Lectures & Sections Log */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-[var(--text-accent)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Attendance Record
                  </h3>
                </div>
                <span className="text-[11.5px] font-sans font-extrabold text-[var(--status-text)] tabular-nums">
                  {attendanceSummary.pct}%
                </span>
              </div>

              {/* Sections vs Lectures Read-Only Toggle */}
              <div
                className="p-1 rounded-[12px] grid grid-cols-2 gap-1"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setAttendanceKind('Section')}
                  className="py-1.5 px-2 rounded-[9px] text-[11.5px] font-sans font-semibold cursor-pointer tabular-nums"
                  style={{
                    backgroundColor:
                      attendanceKind === 'Section' ? 'var(--pill-active-bg)' : 'transparent',
                    color:
                      attendanceKind === 'Section'
                        ? 'var(--pill-active-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  Sections ({attendanceSummary.sectionsAttended}/{attendanceSummary.sectionsHeld})
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceKind('Lecture')}
                  className="py-1.5 px-2 rounded-[9px] text-[11.5px] font-sans font-semibold cursor-pointer tabular-nums"
                  style={{
                    backgroundColor:
                      attendanceKind === 'Lecture' ? 'var(--pill-active-bg)' : 'transparent',
                    color:
                      attendanceKind === 'Lecture'
                        ? 'var(--pill-active-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  Lectures ({attendanceSummary.lecturesAttended}/{attendanceSummary.lecturesHeld})
                </button>
              </div>

              {/* Strictly Read-Only Attendance Rows */}
              <div className="space-y-1.5">
                {activeAttendanceSlots.map((slot) => {
                  const isUpcoming = slot.defaultStatus === 'upcoming';
                  const mark = isUpcoming
                    ? null
                    : buildDefaultAttendanceForStudent(activeStudent, attendanceKind, slot.number);

                  return (
                    <div
                      key={`${attendanceKind}-${slot.number}`}
                      className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border:
                          slot.number === CURRENT_SEMESTER_WEEK
                            ? '1px solid var(--border-tan)'
                            : '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[11px] font-sans font-extrabold tabular-nums shrink-0"
                          style={{
                            backgroundColor:
                              mark === 'present'
                                ? 'var(--status-bg)'
                                : mark === 'late'
                                  ? 'var(--status-pending-bg)'
                                  : mark === 'absent'
                                    ? 'var(--status-danger-bg)'
                                    : 'var(--bg-card)',
                            color:
                              mark === 'present'
                                ? 'var(--status-text)'
                                : mark === 'late'
                                  ? 'var(--status-pending-text)'
                                  : mark === 'absent'
                                    ? 'var(--status-danger-text)'
                                    : 'var(--text-secondary)',
                          }}
                        >
                          {String(slot.number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                            {attendanceKind} {slot.number} · {slot.title}
                          </p>
                          <p className="text-[10px] font-sans text-[var(--text-secondary)]">
                            {slot.weekLabel}
                          </p>
                        </div>
                      </div>

                      {isUpcoming ? (
                        <span className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)] shrink-0">
                          Upcoming
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-sans font-bold shrink-0"
                          style={{
                            color:
                              mark === 'present'
                                ? 'var(--status-text)'
                                : mark === 'late'
                                  ? 'var(--status-pending-text)'
                                  : 'var(--status-danger-text)',
                          }}
                        >
                          {mark === 'present' && <Check className="w-3.5 h-3.5" />}
                          {mark === 'late' && <Clock className="w-3.5 h-3.5" />}
                          {mark === 'absent' && <X className="w-3.5 h-3.5" />}
                          <span>
                            {mark === 'present' ? 'Present' : mark === 'late' ? 'Late' : 'Absent'}
                          </span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Excuse Card Underneath Attendance (Note + Upload Photos & Files) */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1.5px solid var(--border-tan)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-[var(--text-accent)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Excuse
                  </h3>
                </div>
                {studentExcuses.length > 0 && (
                  <span className="text-[11px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                    {studentExcuses.length} Saved
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveExcuse} className="space-y-2.5">
                {/* Optional Session Pick if Student Has Absent Sessions */}
                {attendanceSummary.absentSessions.length > 0 && (
                  <select
                    value={excuseSessionLabel}
                    onChange={(e) => setExcuseSessionLabel(e.target.value)}
                    aria-label="Select absence for excuse"
                    className="w-full h-10 rounded-[11px] px-3 text-[12px] font-sans font-semibold text-[var(--text-primary)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {attendanceSummary.absentSessions.map((lbl) => (
                      <option key={lbl} value={lbl}>
                        {lbl}
                      </option>
                    ))}
                    <option value="General Absence Excuse">General Absence Excuse</option>
                  </select>
                )}

                {/* Written Excuse Reason */}
                <textarea
                  rows={3}
                  value={excuseNote}
                  onChange={(e) => setExcuseNote(e.target.value)}
                  placeholder="Write excuse reason or notes (e.g. medical report, official permission)..."
                  className="w-full rounded-[12px] px-3 py-2.5 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />

                {/* Upload Files & Photos Row */}
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className="h-10 px-3 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px dashed var(--border-tan)',
                    }}
                  >
                    <ImageIcon className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                    <span>Upload Photos</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handlePickExcuseFiles(e.target.files);
                        }
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  <label
                    className="h-10 px-3 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px dashed var(--border-tan)',
                    }}
                  >
                    <Upload className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                    <span>Upload Files</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handlePickExcuseFiles(e.target.files);
                        }
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Draft Attached Photos / Files Preview */}
                {excuseDraftFiles.length > 0 && (
                  <div className="space-y-1.5">
                    {excuseDraftFiles.map((att) => (
                      <div
                        key={att.id}
                        className="rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {att.isImage ? (
                            <img
                              src={att.objectUrl}
                              alt={att.name}
                              className="w-9 h-9 rounded-[7px] object-cover shrink-0 border border-[var(--border-color)]"
                            />
                          ) : (
                            <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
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
                          onClick={() => handleRemoveDraftExcuseFile(att.id)}
                          aria-label={`Remove ${att.name}`}
                          className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--status-danger-text)] cursor-pointer shrink-0"
                          style={{ backgroundColor: 'var(--status-danger-bg)' }}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="ta-btn-primary w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12.5px] font-sans font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save Excuse
                </button>
              </form>

              {/* Saved Excuses List */}
              {studentExcuses.length > 0 && (
                <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--border-color)' }}>
                  <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Recorded Excuses ({studentExcuses.length})
                  </p>
                  {studentExcuses.map((exc) => (
                    <div
                      key={exc.id}
                      className="rounded-[13px] p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-sans font-bold text-[var(--text-accent)] truncate">
                            {exc.sessionLabel}
                          </p>
                          <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                            Saved at {exc.createdAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteExcuse(exc)}
                          aria-label="Delete excuse"
                          className="w-7 h-7 rounded-[8px] inline-flex items-center justify-center cursor-pointer shrink-0"
                          style={{
                            backgroundColor: 'var(--status-danger-bg)',
                            color: 'var(--status-danger-text)',
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {exc.note && (
                        <p className="text-[12px] font-sans text-[var(--text-primary)] leading-relaxed">
                          {exc.note}
                        </p>
                      )}

                      {exc.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-0.5">
                          {exc.attachments.map((att) => (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() =>
                                setPreviewFile({
                                  subtitle: `${activeStudent.name} · Excuse Attachment`,
                                  title: exc.sessionLabel,
                                  fileName: att.name,
                                  fileSize: att.size,
                                  meta: `Attached at ${exc.createdAt}`,
                                  description: exc.note,
                                  objectUrl: att.objectUrl,
                                  isImage: att.isImage,
                                  isPdf: att.isPdf,
                                })
                              }
                              className="rounded-[10px] p-1.5 pr-2.5 flex items-center gap-2 cursor-pointer max-w-full"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                border: '1px solid var(--border-tan)',
                              }}
                            >
                              {att.isImage ? (
                                <img
                                  src={att.objectUrl}
                                  alt={att.name}
                                  className="w-8 h-8 rounded-[6px] object-cover shrink-0"
                                />
                              ) : (
                                <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0 ml-1" />
                              )}
                              <span className="text-[11px] font-sans font-bold text-[var(--text-primary)] truncate max-w-[160px]">
                                {att.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* In-App File & Photo Viewer Modal */}
        {previewFile && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewFile.fileName}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3"
            onClick={() => setPreviewFile(null)}
          >
            <div
              className="w-full max-w-[400px] max-h-[82dvh] rounded-[22px] overflow-hidden flex flex-col shadow-2xl"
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
                    {previewFile.subtitle}
                  </p>
                  <h3 className="text-[14px] font-serif font-bold text-[var(--text-primary)] truncate">
                    {previewFile.fileName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  aria-label="Close file preview"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3">
                {previewFile.objectUrl && previewFile.isImage ? (
                  <img
                    src={previewFile.objectUrl}
                    alt={previewFile.fileName}
                    className="w-full max-h-[52dvh] object-contain rounded-[12px] bg-black/20 border border-[var(--border-color)]"
                  />
                ) : previewFile.objectUrl && previewFile.isPdf ? (
                  <iframe
                    src={previewFile.objectUrl}
                    title={previewFile.fileName}
                    className="w-full h-[52dvh] rounded-[12px] bg-white border border-[var(--border-color)]"
                  />
                ) : (
                  <div
                    className="rounded-[14px] p-4 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-sans font-bold text-[var(--text-primary)]">
                        <BookOpen className="w-4 h-4 text-[var(--text-accent)]" />
                        {previewFile.title}
                      </span>
                      <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums shrink-0">
                        {previewFile.fileSize}
                      </span>
                    </div>
                    {previewFile.meta && (
                      <p className="text-[11.5px] font-sans font-semibold text-[var(--status-text)]">
                        {previewFile.meta}
                      </p>
                    )}
                    {previewFile.description && (
                      <p className="text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-[var(--border-color)]">
                        {previewFile.description}
                      </p>
                    )}
                  </div>
                )}

                {previewFile.objectUrl && (
                  <a
                    href={previewFile.objectUrl}
                    download={previewFile.fileName}
                    className="ta-btn-primary w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold"
                  >
                    <FileText className="w-4 h-4" />
                    Download {previewFile.fileName}
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STEP 1: CHOOSE FROM 3 SQUARE GROUP CARDS
  // =========================================================================
  if (!groupChosen) {
    return (
      <div className="space-y-4">
        <div className="px-0.5">
          <h2 className="text-[17px] font-serif font-bold text-[var(--text-primary)]">
            My Groups
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {availableGroups.map((grp) => {
            const studentsInGrp = FACULTY_STUDENTS_BY_GROUP[grp] ?? [];
            const isSelected = grp === selectedGroup;

            return (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  onSelectGroup(grp);
                  setGroupChosen(true);
                  setSearchQuery('');
                }}
                className="ta-gloss-tile relative aspect-square rounded-[22px] p-3 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer active:scale-[0.97]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: isSelected
                    ? '1.5px solid var(--border-tan)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {isSelected && (
                  <span
                    className="absolute top-0 left-5 right-5 h-[2.5px] rounded-b-full"
                    style={{ backgroundColor: 'var(--text-accent)' }}
                    aria-hidden="true"
                  />
                )}
                <span className="text-[9.5px] font-sans font-bold tracking-[0.1em] uppercase text-[var(--text-accent)]">
                  Group
                </span>
                <span className="text-[30px] font-serif font-extrabold text-[var(--text-primary)] leading-none">
                  {grp}
                </span>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums mt-0.5"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <Users className="w-2.5 h-2.5 text-[var(--text-accent)]" />
                  {studentsInGrp.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: STUDENTS LIST IN SELECTED GROUP
  // =========================================================================
  return (
    <div className="space-y-3.5 pb-6">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
          Group {selectedGroup} Students
        </h2>
        <span className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
          {groupStudents.length} Students
        </span>
      </div>

      {/* Search Students in This Group */}
      <div
        className="rounded-[14px] px-3.5 h-10 flex items-center gap-2"
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
        }}
      >
        <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search Group ${selectedGroup} by name or ID...`}
          className="w-full bg-transparent text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Student Roster Square Cards (2-column grid scrolling downward) */}
      {filteredGroupStudents.length === 0 ? (
        <div
          className="rounded-[16px] p-6 text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
            No students found matching &ldquo;{searchQuery.trim()}&rdquo;
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredGroupStudents.map((student) => {
            const { scores } = getStudentScores(student);
            const total = computeTotalScore(scores);
            const letter = scoreToLetterGrade(total);
            const att = getStudentAttendanceSummary(student);
            const studentKey = `${member.courseCode}-${student.id}`;
            const tasks = buildStudentAssignments(
              student,
              member.courseCode,
              [...(customAssignmentsByStudent[studentKey] ?? []), ...studentAssignments],
              assignmentGradeOverrides
            );
            const submitted = tasks.filter((t) => t.status === 'Submitted').length;
            const isPrimary = isPrimaryStudentId(student.universityId);

            return (
              <button
                key={student.id}
                type="button"
                onClick={() => handleOpenStudent(student)}
                className="ta-soft-card relative aspect-square w-full text-left rounded-[20px] p-3.5 flex flex-col justify-between cursor-pointer active:scale-[0.97] transition-all overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: isPrimary
                    ? '1.5px solid var(--border-tan)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {isPrimary && (
                  <span
                    className="absolute top-0 left-5 right-5 h-[2.5px] rounded-b-full"
                    style={{ backgroundColor: 'var(--text-accent)' }}
                    aria-hidden="true"
                  />
                )}

                {/* Top row: Avatar + Grade */}
                <div className="flex items-start justify-between gap-2 w-full">
                  <span
                    className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 font-sans font-extrabold text-[12.5px] tracking-tight"
                    style={{
                      backgroundColor: 'var(--ta-accent-soft)',
                      color: 'var(--text-accent)',
                      border: '1px solid var(--ta-accent-soft-border)',
                    }}
                  >
                    {getStudentInitials(student.name)}
                  </span>

                  <div className="text-right leading-tight shrink-0">
                    <p className="text-[13.5px] font-serif font-extrabold text-[var(--text-accent)] tabular-nums">
                      {letter}
                    </p>
                    <p className="text-[10px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
                      {total}/100
                    </p>
                  </div>
                </div>

                {/* Middle: Student Name & ID */}
                <div className="min-w-0 my-1">
                  <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                    {student.name}
                  </p>
                  <p className="ta-code-num text-[10.5px] font-sans font-semibold text-[var(--text-secondary)] mt-1 truncate">
                    ID {student.universityId}
                  </p>
                </div>

                {/* Bottom Metrics Footer */}
                <div
                  className="pt-2 flex items-center justify-between gap-1.5 border-t text-[10px] font-sans tabular-nums"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span
                    className="px-1.5 py-0.5 rounded-[6px] font-bold text-[var(--status-text)]"
                    style={{ backgroundColor: 'var(--status-bg)' }}
                  >
                    {att.pct}% Att.
                  </span>
                  <span className="font-semibold text-[var(--text-secondary)] truncate">
                    {submitted}/{tasks.length} Tasks
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
