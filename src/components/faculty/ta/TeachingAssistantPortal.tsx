import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import type {
  AssignmentItem,
  CourseExtras,
  CourseQuizItem,
  CourseSectionMaterial,
  OutlookMessage,
  ScheduleSession,
} from '../../../data/campusData';
import {
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  PRIMARY_STUDENT_ID,
} from '../../../data/facultyGroupsData';
import type { CourseScoreBreakdown, GpaCourseRow } from '../../../data/gpaData';
import {
  FacultyMemberProfile,
  resolveFacultyMember,
  toggleTaCourseAccount,
} from '../../../data/facultyPortalData';
import type { SessionFocusRequest } from '../FacultyCourseSessionsView';
import type { StudentTaskGradeEntry } from './TaAssignmentsView';
import type { OfficeHourRequest } from './TaOfficeHoursView';
import { TaBottomNav, TaMainTab } from './TaBottomNav';
import { TaHomeDashboard } from './TaHomeDashboard';
import { TaMoreDrawer } from './TaMoreDrawer';
import {
  loadTaAccentForMember,
  saveTaAccentForMember,
  TA_ACCENT_OPTIONS,
  TaAccentKey,
} from './taAccentThemes';
import { DoctorHomeDashboard } from '../doctor/DoctorHomeDashboard';
import { DoctorBottomNav } from '../doctor/DoctorBottomNav';
import { AppErrorBoundary } from '../../ui/AppErrorBoundary';
import { PortalSkeleton } from '../../ui/PortalSkeleton';
import { scheduleIdleTask } from '../../../utils/idleTask';
import { lazyWithRetry, prefetchSafely } from '../../../utils/lazyRetry';
import type { RegisteredAccount } from '../../../utils/authAccounts';

// Code-split heavy faculty sub-views so initial Doctor/TA login paints immediately
const loadFacultyCourseSessionsView = () => import('../FacultyCourseSessionsView');
const loadFacultyMessagesView = () => import('../FacultyMessagesView');
const loadTaAssignmentsView = () => import('./TaAssignmentsView');
const loadTaGradesHubView = () => import('./TaGradesHubView');
const loadTaMaterialsView = () => import('./TaMaterialsView');
const loadTaMoreView = () => import('./TaMoreView');
const loadTaOfficeHoursView = () => import('./TaOfficeHoursView');
const loadTaScheduleView = () => import('./TaScheduleView');
const loadTaStudentsView = () => import('./TaStudentsView');
const loadCampusMapView = () => import('../../campus/CampusMapView');

const FacultyCourseSessionsView = lazyWithRetry(() =>
  loadFacultyCourseSessionsView().then((m) => ({ default: m.FacultyCourseSessionsView }))
);
const FacultyMessagesView = lazyWithRetry(() =>
  loadFacultyMessagesView().then((m) => ({ default: m.FacultyMessagesView }))
);
const TaAssignmentsView = lazyWithRetry(() =>
  loadTaAssignmentsView().then((m) => ({ default: m.TaAssignmentsView }))
);
const TaGradesHubView = lazyWithRetry(() =>
  loadTaGradesHubView().then((m) => ({ default: m.TaGradesHubView }))
);
const TaMaterialsView = lazyWithRetry(() =>
  loadTaMaterialsView().then((m) => ({ default: m.TaMaterialsView }))
);
const TaMoreView = lazyWithRetry(() =>
  loadTaMoreView().then((m) => ({ default: m.TaMoreView }))
);
const TaOfficeHoursView = lazyWithRetry(() =>
  loadTaOfficeHoursView().then((m) => ({ default: m.TaOfficeHoursView }))
);
const TaScheduleView = lazyWithRetry(() =>
  loadTaScheduleView().then((m) => ({ default: m.TaScheduleView }))
);
const TaStudentsView = lazyWithRetry(() =>
  loadTaStudentsView().then((m) => ({ default: m.TaStudentsView }))
);
const CampusMapView = lazyWithRetry(() =>
  loadCampusMapView().then((m) => ({ default: m.CampusMapView }))
);

function SubviewFallback() {
  return <PortalSkeleton variant="subview" />;
}

const c2Primary = FACULTY_STUDENTS_BY_GROUP.C2[0];
const c2Second = FACULTY_STUDENTS_BY_GROUP.C2[1];
const c1First = FACULTY_STUDENTS_BY_GROUP.C1[0];

const INITIAL_OFFICE_REQUESTS: OfficeHourRequest[] = [
  {
    id: 'oh-1',
    studentName: c2Primary?.name ?? 'Shady Walid Taha Ahmed',
    studentId: c2Primary?.universityId ?? PRIMARY_STUDENT_ID,
    group: 'C2',
    topic: 'Pointer matrix lab debugging & assignment question',
    requestedTime: 'Tomorrow · 01:15 PM',
    status: 'Pending',
  },
  {
    id: 'oh-2',
    studentName: c2Second?.name ?? 'Abdullah Ahmed Abdelhalim Othman',
    studentId: c2Second?.universityId ?? '26100297',
    group: 'C2',
    topic: 'Quiz 2 revision sheet problem #4 clarification',
    requestedTime: 'Tomorrow · 01:45 PM',
    status: 'Pending',
  },
  {
    id: 'oh-3',
    studentName: c1First?.name ?? 'Ahmed Mohsen Mohamed Abdulmajeed',
    studentId: c1First?.universityId ?? '26100594',
    group: 'C1',
    topic: 'Makeup lab attendance verification',
    requestedTime: 'Wednesday · 12:30 PM',
    status: 'Approved',
  },
];

interface TeachingAssistantPortalProps {
  role?: 'Doctor' | 'Teaching Assistant';
  facultyId: string;
  registeredAccount?: RegisteredAccount | null;
  schedulesByGroup: Record<FacultyGroupCode, ScheduleSession[]>;
  courseExtrasByCode: Record<string, CourseExtras>;
  studentGpaCourses: GpaCourseRow[];
  onUpdateStudentCourseGrade: (
    courseCode: string,
    scores: CourseScoreBreakdown,
    feedback: string
  ) => void;
  studentAssignments: AssignmentItem[];
  onCreateAssignment: (assignment: AssignmentItem) => void;
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  onAddSectionMaterial: (courseCode: string, material: CourseSectionMaterial) => void;
  onDeleteSectionMaterial: (courseCode: string, materialId: string) => void;
  onAddQuiz: (courseCode: string, quiz: CourseQuizItem) => void;
  onDeleteQuiz?: (courseCode: string, quizId: string) => void;
  onGradeQuiz: (courseCode: string, quizId: string, score: number) => void;
  onSyncPrimaryStudentAttendance: (
    courseCode: string,
    group: FacultyGroupCode,
    status: 'Present' | 'Absent',
    sessionTitle?: string,
    sessionType?: 'Lecture' | 'Section'
  ) => void;
  onSyncPrimaryStudentBonus?: (courseCode: string, bonusPoints: number, note?: string) => void;
  studentOutlookMessages: OutlookMessage[];
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
  onSignOut: () => void;
}

const SUBVIEW_TITLES: Partial<Record<TaMainTab, string>> = {
  schedule: 'Academic Schedule',
  sections: 'Sections',
  students: 'Students',
  assignments: 'Assignments',
  gradebook: 'Grades',
  materials: 'Course Files',
  messages: 'Student Gmail',
  'office-hours': 'Office Hours',
  more: 'More',
};

const MORE_SUBPAGES: ReadonlySet<TaMainTab> = new Set([
  'gradebook',
  'materials',
  'messages',
  'office-hours',
  'map',
]);

export function TeachingAssistantPortal({
  role = 'Teaching Assistant',
  facultyId,
  registeredAccount,
  schedulesByGroup,
  courseExtrasByCode,
  studentGpaCourses,
  onUpdateStudentCourseGrade,
  studentAssignments,
  onCreateAssignment,
  onGradeAssignment,
  onAddSectionMaterial,
  onDeleteSectionMaterial,
  onAddQuiz,
  onDeleteQuiz,
  onGradeQuiz,
  onSyncPrimaryStudentAttendance,
  onSyncPrimaryStudentBonus,
  studentOutlookMessages,
  onSendStudentMessage,
  onSignOut,
}: TeachingAssistantPortalProps) {
  const { isDark, toggleTheme } = useTheme();
  const [member, setMember] = useState<FacultyMemberProfile>(() => {
    const base = resolveFacultyMember(role, facultyId);
    if (registeredAccount && registeredAccount.role === role) {
      return {
        ...base,
        id: registeredAccount.universityId,
        name: registeredAccount.fullName,
        department: registeredAccount.faculty,
        email: registeredAccount.email,
      };
    }
    return base;
  });
  const isDoctor = member.role === 'Doctor';
  const [activeTab, setActiveTab] = useState<TaMainTab>('home');
  const [previousTab, setPreviousTab] = useState<TaMainTab>('home');
  const activeTabRef = useRef<TaMainTab>('home');
  activeTabRef.current = activeTab;

  const [selectedGroup, setSelectedGroup] = useState<FacultyGroupCode>('C2');
  const [sessionFocusRequest, setSessionFocusRequest] = useState<SessionFocusRequest | null>(null);
  const [groupPickerToken, setGroupPickerToken] = useState<number>(0);
  const [studentsGroupPickerToken, setStudentsGroupPickerToken] = useState<number>(0);
  const [assignmentsResetToken, setAssignmentsResetToken] = useState<number>(0);
  const [studentTaskGrades, setStudentTaskGrades] = useState<Record<string, StudentTaskGradeEntry>>(
    {}
  );
  const [officeRequests, setOfficeRequests] = useState<OfficeHourRequest[]>(INITIAL_OFFICE_REQUESTS);
  const [isMoreDrawerOpen, setIsMoreDrawerOpen] = useState<boolean>(false);
  const [accentColor, setAccentColor] = useState<TaAccentKey>(() =>
    loadTaAccentForMember(member.id, member.courseCode)
  );
  const childBackHandlerRef = useRef<(() => boolean) | null>(null);

  // Warm the most frequently visited faculty tabs silently during idle time
  useEffect(() => {
    return scheduleIdleTask(
      () => {
        prefetchSafely(loadTaScheduleView);
        prefetchSafely(loadFacultyCourseSessionsView);
        prefetchSafely(loadTaStudentsView);
        prefetchSafely(loadTaAssignmentsView);
      },
      { timeout: 1400, fallbackDelay: 450 }
    );
  }, []);

  const registerChildBackHandler = useCallback((handler: (() => boolean) | null) => {
    childBackHandlerRef.current = handler;
  }, []);

  const handleSaveStudentTaskGrade = useCallback(
    (studentId: string, assignmentId: string, score: string, feedback: string) => {
      const key = `${studentId}-${assignmentId}`;
      setStudentTaskGrades((prev) => ({
        ...prev,
        [key]: { studentId, score, feedback },
      }));
    },
    []
  );

  const syncedHwScoresByStudentId = useMemo(() => {
    const totals: Record<string, { sum: number; count: number }> = {};
    for (const entry of Object.values(studentTaskGrades)) {
      if (!entry.studentId || !entry.score) continue;
      const match = entry.score.trim().match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?/);
      if (!match) continue;
      const num = Number(match[1]);
      const denom = match[2] ? Number(match[2]) : 10;
      if (!Number.isFinite(num) || !Number.isFinite(denom) || denom <= 0) continue;
      const normalized = Math.max(0, Math.min(10, Math.round((num / denom) * 10 * 2) / 2));
      if (!totals[entry.studentId]) totals[entry.studentId] = { sum: 0, count: 0 };
      totals[entry.studentId].sum += normalized;
      totals[entry.studentId].count += 1;
    }
    const result: Record<string, number> = {};
    for (const [studentId, { sum, count }] of Object.entries(totals)) {
      result[studentId] = Math.round((sum / count) * 2) / 2;
    }
    return result;
  }, [studentTaskGrades]);

  const navigateTo = useCallback((tab: TaMainTab) => {
    if (tab === 'more') {
      setIsMoreDrawerOpen(true);
      return;
    }
    setIsMoreDrawerOpen(false);
    childBackHandlerRef.current = null;
    if (tab === 'sections') {
      setSessionFocusRequest(null);
      setGroupPickerToken((t) => t + 1);
    }
    if (tab === 'students') {
      setStudentsGroupPickerToken((t) => t + 1);
    }
    if (tab === 'assignments') {
      setAssignmentsResetToken((t) => t + 1);
    }
    setPreviousTab(activeTabRef.current);
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const goHome = useCallback(() => {
    navigateTo('home');
  }, [navigateTo]);

  const handleOpenGradesPage = useCallback(() => {
    navigateTo('gradebook');
  }, [navigateTo]);

  const handleToggleMoreDrawer = useCallback(() => {
    setIsMoreDrawerOpen((prev) => !prev);
  }, []);

  const handleCloseMoreDrawer = useCallback(() => {
    setIsMoreDrawerOpen(false);
  }, []);

  const handleBack = useCallback(() => {
    if (isMoreDrawerOpen) {
      setIsMoreDrawerOpen(false);
      return;
    }
    if (childBackHandlerRef.current && childBackHandlerRef.current()) {
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
      return;
    }
    if (MORE_SUBPAGES.has(activeTab)) {
      const target =
        previousTab === 'home' || previousTab === 'assignments' ? previousTab : 'home';
      setActiveTab(target);
    } else {
      setActiveTab('home');
    }
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [activeTab, previousTab, isMoreDrawerOpen]);

  const handleOpenSectionForGroup = useCallback(
    (group: FacultyGroupCode, sessionNumber?: number) => {
      childBackHandlerRef.current = null;
      setSelectedGroup(group);
      setGroupPickerToken(0);
      setSessionFocusRequest({
        group,
        sessionNumber,
        innerTab: 'attendance',
        token: Date.now(),
      });
      setPreviousTab(activeTabRef.current);
      setActiveTab('sections');
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
    },
    []
  );

  const handleSwitchCourseAccount = useCallback(() => {
    if (member.role === 'Doctor' || !member.secondaryCourse) return;
    const nextMember = toggleTaCourseAccount(member);
    setMember(nextMember);
    setAccentColor(loadTaAccentForMember(nextMember.id, nextMember.courseCode));
    const groups = nextMember.assignedGroups;
    if (groups && groups.length > 0) {
      setSelectedGroup((prev) =>
        groups.includes(prev) ? prev : groups.includes('C2') ? 'C2' : groups[0]
      );
    }
  }, [member]);

  const handleChangeAccentColor = useCallback(
    (nextAccent: string) => {
      const cast = nextAccent as TaAccentKey;
      setAccentColor(cast);
      saveTaAccentForMember(member.id, cast, member.courseCode);
    },
    [member.id, member.courseCode]
  );

  const handleUpdateOfficeStatus = useCallback((id: string, status: 'Approved' | 'Resolved') => {
    setOfficeRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }, []);

  const pendingOfficeHoursCount = useMemo(
    () => officeRequests.filter((r) => r.status === 'Pending').length,
    [officeRequests]
  );

  const activeCourseExtras = courseExtrasByCode[member.courseCode];

  // Full-screen Campus Map sub-view
  if (activeTab === 'map') {
    return (
      <AppErrorBoundary onReset={goHome}>
        <Suspense fallback={<SubviewFallback />}>
          <CampusMapView onBack={goHome} />
        </Suspense>
      </AppErrorBoundary>
    );
  }

  return (
    <div
      data-ta-accent={!isDoctor ? accentColor : undefined}
      className={
        activeTab === 'home'
          ? `${isDoctor ? 'doctor-portal-theme' : 'ta-portal-theme'} h-screen h-[100svh] w-full flex flex-col overflow-hidden`
          : `${isDoctor ? 'doctor-portal-theme' : 'ta-portal-theme'} min-h-screen min-h-[100svh] w-full flex flex-col overflow-x-clip pb-28`
      }
      style={{
        background: 'var(--bg-primary)',
      }}
    >
      {/* Clean Enterprise Sticky Sub-Header for non-Home tabs */}
      {activeTab !== 'home' && (
        <header
          className="sticky top-0 z-30 px-4 h-[58px] flex items-center justify-between gap-2 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--ta-header-bg)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className={`w-9 h-9 ${isDoctor ? 'rounded-full' : 'rounded-[10px]'} flex items-center justify-center text-[var(--text-primary)] cursor-pointer transition-colors hover:opacity-85 active:scale-95`}
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <ArrowLeft className="w-[17px] h-[17px]" strokeWidth={1.85} />
          </button>

          <div className="min-w-0 text-center">
            <h1
              className={`text-[15.5px] ${
                isDoctor ? 'font-serif font-bold' : 'font-sans font-semibold tracking-[-0.015em]'
              } text-[var(--text-primary)] truncate leading-tight`}
            >
              {activeTab === 'sections'
                ? isDoctor
                  ? 'Lectures'
                  : 'Sections'
                : SUBVIEW_TITLES[activeTab] || (isDoctor ? 'Doctor Portal' : 'TA Portal')}
            </h1>
            <p className="ta-code-num text-[11px] font-sans font-medium text-[var(--text-secondary)] truncate leading-tight mt-0.5">
              {activeTab === 'schedule'
                ? isDoctor
                  ? `${member.courseCode} · All Groups`
                  : `${member.courseCode} · ${(member.assignedGroups ?? ['C1', 'C2', 'C3']).join(' · ')}`
                : `${member.courseCode} · Group ${selectedGroup}`}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`w-9 h-9 ${isDoctor ? 'rounded-full' : 'rounded-[10px]'} flex items-center justify-center text-[var(--text-primary)] cursor-pointer transition-colors hover:opacity-85 active:scale-95`}
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            {isDark ? (
              <Sun className="w-[16px] h-[16px] text-[var(--ta-gold-ink)]" strokeWidth={1.85} />
            ) : (
              <Moon className="w-[16px] h-[16px] text-[var(--text-accent)]" strokeWidth={1.85} />
            )}
          </button>
        </header>
      )}

      {/* Keep Home Dashboard mounted for instant zero-lag return */}
      <div
        className={
          activeTab === 'home'
            ? 'flex-1 min-h-0 flex flex-col overflow-hidden uec-page-soft'
            : 'hidden'
        }
      >
        {isDoctor ? (
          <DoctorHomeDashboard
            member={member}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            schedulesByGroup={schedulesByGroup}
            studentAssignments={studentAssignments}
            outlookMessages={studentOutlookMessages}
            pendingOfficeHoursCount={pendingOfficeHoursCount}
            onNavigate={navigateTo}
            onOpenLectureForGroup={handleOpenSectionForGroup}
          />
        ) : (
          <TaHomeDashboard
            member={member}
            selectedGroup={selectedGroup}
            schedulesByGroup={schedulesByGroup}
            studentAssignments={studentAssignments}
            outlookMessages={studentOutlookMessages}
            pendingOfficeHoursCount={pendingOfficeHoursCount}
            onNavigate={navigateTo}
            onOpenSectionForGroup={handleOpenSectionForGroup}
            onSwitchCourseAccount={handleSwitchCourseAccount}
          />
        )}
      </div>

      {/* Lazy-loaded Faculty Sub-Views */}
      {activeTab !== 'home' && (
        <main
          key={activeTab}
          className={`flex-1 pt-4 uec-page-soft ${activeTab === 'schedule' ? 'px-2.5' : 'px-4'}`}
        >
          <AppErrorBoundary onReset={goHome}>
            <Suspense fallback={<SubviewFallback />}>
              {activeTab === 'schedule' && (
                <TaScheduleView
                  member={member}
                  schedulesByGroup={schedulesByGroup}
                  onOpenSectionForGroup={handleOpenSectionForGroup}
                  registerBackHandler={registerChildBackHandler}
                />
              )}

              {activeTab === 'sections' && (
                <FacultyCourseSessionsView
                  member={member}
                  schedulesByGroup={schedulesByGroup}
                  courseExtras={activeCourseExtras}
                  selectedGroup={selectedGroup}
                  onSelectGroup={setSelectedGroup}
                  onAddQuiz={onAddQuiz}
                  onDeleteQuiz={onDeleteQuiz}
                  onGradeQuiz={onGradeQuiz}
                  onAddSectionMaterial={onAddSectionMaterial}
                  onDeleteSectionMaterial={onDeleteSectionMaterial}
                  onSyncPrimaryStudentAttendance={onSyncPrimaryStudentAttendance}
                  onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
                  focusRequest={sessionFocusRequest}
                  resetToGroupPickerToken={groupPickerToken}
                  registerBackHandler={registerChildBackHandler}
                />
              )}

              {activeTab === 'students' && (
                <TaStudentsView
                  member={member}
                  selectedGroup={selectedGroup}
                  onSelectGroup={setSelectedGroup}
                  courseExtras={activeCourseExtras}
                  studentGpaCourses={studentGpaCourses}
                  studentAssignments={studentAssignments}
                  onCreateAssignment={onCreateAssignment}
                  onAddQuiz={onAddQuiz}
                  onGradeAssignment={onGradeAssignment}
                  studentTaskGrades={studentTaskGrades}
                  onSaveStudentTaskGrade={handleSaveStudentTaskGrade}
                  onSendStudentMessage={onSendStudentMessage}
                  resetToGroupPickerToken={studentsGroupPickerToken}
                  registerBackHandler={registerChildBackHandler}
                />
              )}

              {activeTab === 'assignments' && (
                <TaAssignmentsView
                  member={member}
                  selectedGroup={selectedGroup}
                  onSelectGroup={setSelectedGroup}
                  studentAssignments={studentAssignments}
                  onCreateAssignment={onCreateAssignment}
                  onGradeAssignment={onGradeAssignment}
                  studentTaskGrades={studentTaskGrades}
                  onSaveStudentTaskGrade={handleSaveStudentTaskGrade}
                  onOpenGradesPage={handleOpenGradesPage}
                  resetToken={assignmentsResetToken}
                  registerBackHandler={registerChildBackHandler}
                />
              )}

              {activeTab === 'gradebook' && (
                <TaGradesHubView
                  member={member}
                  selectedGroup={selectedGroup}
                  onSelectGroup={setSelectedGroup}
                  courseExtras={activeCourseExtras}
                  studentGpaCourses={studentGpaCourses}
                  onUpdateStudentCourseGrade={onUpdateStudentCourseGrade}
                  studentAssignments={studentAssignments}
                  onCreateAssignment={onCreateAssignment}
                  onGradeAssignment={onGradeAssignment}
                  onAddQuiz={onAddQuiz}
                  onDeleteQuiz={onDeleteQuiz}
                  onGradeQuiz={onGradeQuiz}
                  onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
                  syncedHwScoresByStudentId={syncedHwScoresByStudentId}
                />
              )}

              {activeTab === 'materials' && (
                <TaMaterialsView
                  member={member}
                  courseExtras={activeCourseExtras}
                  selectedGroup={selectedGroup}
                  onAddSectionMaterial={onAddSectionMaterial}
                  onDeleteSectionMaterial={onDeleteSectionMaterial}
                />
              )}

              {activeTab === 'messages' && (
                <FacultyMessagesView
                  member={member}
                  selectedGroup={selectedGroup}
                  onSendStudentMessage={onSendStudentMessage}
                  sentMessages={studentOutlookMessages}
                />
              )}

              {activeTab === 'office-hours' && (
                <TaOfficeHoursView
                  member={member}
                  requests={officeRequests}
                  onUpdateRequestStatus={handleUpdateOfficeStatus}
                  onSendStudentMessage={onSendStudentMessage}
                />
              )}

              {activeTab === 'more' && (
                <TaMoreView
                  member={member}
                  accentColor={accentColor}
                  accentOptions={TA_ACCENT_OPTIONS}
                  onChangeAccentColor={handleChangeAccentColor}
                  onSwitchCourseAccount={handleSwitchCourseAccount}
                  onNavigate={navigateTo}
                  onSignOut={onSignOut}
                />
              )}
            </Suspense>
          </AppErrorBoundary>
        </main>
      )}

      {isDoctor ? (
        <DoctorBottomNav
          activeTab={activeTab}
          onSelectTab={navigateTo}
          isMoreOpen={isMoreDrawerOpen}
          onToggleMore={handleToggleMoreDrawer}
        />
      ) : (
        <TaBottomNav
          activeTab={activeTab}
          onSelectTab={navigateTo}
          isMoreOpen={isMoreDrawerOpen}
          onToggleMore={handleToggleMoreDrawer}
          moreBadgeCount={0}
        />
      )}

      <TaMoreDrawer
        isOpen={isMoreDrawerOpen}
        onClose={handleCloseMoreDrawer}
        activeTab={activeTab}
        member={member}
        accentColor={accentColor}
        accentOptions={TA_ACCENT_OPTIONS}
        onChangeAccentColor={handleChangeAccentColor}
        onSwitchCourseAccount={handleSwitchCourseAccount}
        onNavigate={navigateTo}
        onSignOut={onSignOut}
      />
    </div>
  );
}
