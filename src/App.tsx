import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { preloadCriticalImages, preloadSecondaryImages } from './utils/preloadImages';
import { scheduleIdleTask } from './utils/idleTask';
import { lazyWithRetry, prefetchSafely } from './utils/lazyRetry';
import { SplashScreen } from './components/SplashScreen';
import { LoginScreen } from './components/LoginScreen';
import { RegisterScreen } from './components/RegisterScreen';
import {
  findRegisteredAccount,
  loadRegisteredAccounts,
  persistRegisteredAccounts,
  RegisteredAccount,
} from './utils/authAccounts';
import {
  AssignmentItem,
  COURSE_EXTRAS_BY_CODE,
  CourseExtras,
  CourseQuizItem,
  CourseSectionMaterial,
  INITIAL_ASSIGNMENTS,
  INITIAL_OUTLOOK_MESSAGES,
  OutlookMessage,
  ScheduleSession,
} from './data/campusData';
import { FacultyGroupCode, GROUP_SCHEDULES } from './data/facultyGroupsData';
import {
  computeTotalScore,
  CourseScoreBreakdown,
  GpaCourseRow,
  INITIAL_GPA_COURSES,
  scoreToLetterGrade,
} from './data/gpaData';
import {
  FACULTY_DOCTORS,
  FACULTY_TAS,
  type UserRole,
} from './data/facultyPortalData';
import { ThemeProvider } from './context/ThemeContext';
import { formatLiveSubmissionStamp } from './hooks/useLiveClock';
import { AppErrorBoundary } from './components/ui/AppErrorBoundary';
import { OfflineBanner } from './components/ui/OfflineBanner';
import { PortalSkeleton } from './components/ui/PortalSkeleton';

const loadHomeScreen = () => import('./components/HomeScreen');
const HomeScreen = lazyWithRetry(() =>
  loadHomeScreen().then((m) => ({ default: m.HomeScreen }))
);


const loadTeachingAssistantPortal = () =>
  import('./components/faculty/ta/TeachingAssistantPortal');
const TeachingAssistantPortal = lazyWithRetry(() =>
  loadTeachingAssistantPortal().then((m) => ({ default: m.TeachingAssistantPortal }))
);

type Screen = 'splash' | 'login' | 'register' | 'home' | 'faculty';

function getInitialScreen(): Screen {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return 'login';
    }
  }
  return 'splash';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(getInitialScreen);
  const [activeRole, setActiveRole] = useState<UserRole>('Student');
  const [registeredAccounts, setRegisteredAccounts] = useState<RegisteredAccount[]>(
    () => loadRegisteredAccounts()
  );
  const [activeRegisteredAccount, setActiveRegisteredAccount] =
    useState<RegisteredAccount | null>(null);

  useEffect(() => {
    void preloadCriticalImages();

    // Warm Student, Doctor, and TA chunks + secondary media during idle time
    return scheduleIdleTask(
      () => {
        prefetchSafely(loadHomeScreen);
        prefetchSafely(loadTeachingAssistantPortal);
        preloadSecondaryImages();
      },
      { timeout: 1200, fallbackDelay: 400 }
    );
  }, []);

  const [studentId, setStudentId] = useState('26100477');
  const [facultyId, setFacultyId] = useState('DR-101');
  const [schedulesByGroup, setSchedulesByGroup] = useState<
    Record<FacultyGroupCode, ScheduleSession[]>
  >(() => ({ ...GROUP_SCHEDULES }));
  const [courseExtrasByCode, setCourseExtrasByCode] = useState<Record<string, CourseExtras>>(
    () => ({ ...COURSE_EXTRAS_BY_CODE })
  );
  const [studentOutlookMessages, setStudentOutlookMessages] = useState<OutlookMessage[]>(
    INITIAL_OUTLOOK_MESSAGES
  );
  const [studentGpaCourses, setStudentGpaCourses] = useState<GpaCourseRow[]>(
    INITIAL_GPA_COURSES
  );
  const [studentAssignments, setStudentAssignments] = useState<AssignmentItem[]>(
    INITIAL_ASSIGNMENTS
  );


  const handleSubmitStudentAssignment = useCallback(
    (id: string, fileInfo: { fileName: string; fileSize: string }) => {
      setStudentAssignments((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                status: 'Submitted',
                dueDate: formatLiveSubmissionStamp(),
                submittedFileName: fileInfo.fileName,
                submittedFileSize: fileInfo.fileSize,
              }
            : a
        )
      );
    },
    []
  );

  const resolveCourseSender = useCallback((courseCode: string, preferDoctor = false) => {
    const primaryList = preferDoctor ? FACULTY_DOCTORS : FACULTY_TAS;
    const secondaryList = preferDoctor ? FACULTY_TAS : FACULTY_DOCTORS;
    const matched =
      primaryList.find((m) => m.courseCode === courseCode) ??
      secondaryList.find((m) => m.courseCode === courseCode);
    if (matched) {
      return { name: matched.name, email: matched.email };
    }
    return { name: `UEC ${courseCode} Faculty`, email: `${courseCode.toLowerCase()}@uec.edu.eg` };
  }, []);

  const handleCreateAssignment = useCallback(
    (assignment: AssignmentItem) => {
      setStudentAssignments((prev) => [assignment, ...prev]);

      const sender = resolveCourseSender(assignment.courseCode, false);
      const lowerFile = assignment.fileName.toLowerCase();
      const targetGroupsText = assignment.targetGroups?.length
        ? ` · Groups: ${assignment.targetGroups.join(', ')}`
        : '';
      const bodyText = `A new assignment "${assignment.title}" has been posted for ${assignment.courseCode}.\nDue: ${assignment.deadline || assignment.dueDate}${targetGroupsText}\n\n${assignment.description}`;

      setStudentOutlookMessages((prev) => [
        {
          id: `auto-asgn-${Date.now()}`,
          sender: sender.name,
          senderEmail: sender.email,
          subject: `New Assignment: ${assignment.title} (${assignment.courseCode})`,
          preview: bodyText.slice(0, 96),
          body: bodyText,
          time: 'Just now',
          category: 'Academic',
          unread: true,
          attachments: assignment.fileName
            ? [
                {
                  id: `att-asgn-${Date.now()}`,
                  name: assignment.fileName,
                  size: assignment.fileSize || '500 KB',
                  objectUrl: assignment.objectUrl,
                  isImage: /\.(png|jpe?g|webp|gif|heic|svg)$/i.test(lowerFile),
                  isPdf: lowerFile.endsWith('.pdf'),
                },
              ]
            : undefined,
        },
        ...prev,
      ]);
    },
    [resolveCourseSender]
  );

  const handleUpdateStudentCourseGrade = useCallback(
    (courseCode: string, scores: CourseScoreBreakdown, feedback: string) => {
      setStudentGpaCourses((prev) =>
        prev.map((course) => {
          if (course.code !== courseCode) return course;
          const total = computeTotalScore(scores);
          return {
            ...course,
            scores: { ...scores },
            grade: scoreToLetterGrade(total),
            feedback: feedback || course.feedback,
          };
        })
      );
    },
    []
  );

  const studentAssignmentsRef = useRef<AssignmentItem[]>(studentAssignments);
  useEffect(() => {
    studentAssignmentsRef.current = studentAssignments;
  }, [studentAssignments]);

  const handleGradeAssignment = useCallback(
    (assignmentId: string, score: string, feedback: string) => {
      const target = studentAssignmentsRef.current.find((a) => a.id === assignmentId);
      const matchedCourseCode = target?.courseCode ?? null;

      setStudentAssignments((prev) =>
        prev.map((a) => {
          if (a.id !== assignmentId) return a;
          return {
            ...a,
            status: 'Submitted',
            score,
            feedback,
          };
        })
      );

      // Sync numeric HW score (e.g. "9/10" or "18/20") directly into Student Grades / GPA breakdown
      const ratioMatch = score.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
      let normalizedHw: number | null = null;
      if (ratioMatch) {
        const earned = Number.parseFloat(ratioMatch[1]);
        const maxVal = Number.parseFloat(ratioMatch[2]);
        if (!Number.isNaN(earned) && !Number.isNaN(maxVal) && maxVal > 0) {
          normalizedHw = Math.round(((earned / maxVal) * 10) * 10) / 10;
        }
      } else {
        const numericPart = Number.parseFloat(score);
        if (!Number.isNaN(numericPart)) {
          normalizedHw = numericPart;
        }
      }

      if (matchedCourseCode && normalizedHw !== null) {
        const clampedHw = Math.max(0, Math.min(10, Math.round(normalizedHw * 2) / 2));
        setStudentGpaCourses((prev) =>
          prev.map((course) => {
            if (course.code !== matchedCourseCode) return course;
            const nextScores = { ...course.scores, hw: clampedHw };
            return {
              ...course,
              scores: nextScores,
              grade: scoreToLetterGrade(computeTotalScore(nextScores)),
            };
          })
        );
      }
    },
    []
  );

  const handleAddSectionMaterial = useCallback(
    (courseCode: string, material: CourseSectionMaterial) => {
      setCourseExtrasByCode((prev) => {
        const existing = prev[courseCode];
        if (!existing) return prev;
        return {
          ...prev,
          [courseCode]: {
            ...existing,
            sections: [material, ...existing.sections],
          },
        };
      });

      const isLecture = material.sectionLabel.toLowerCase().includes('lecture');
      const sender = resolveCourseSender(courseCode, isLecture);
      const lowerFile = material.fileName.toLowerCase();
      const labelKind = isLecture ? 'Lecture File' : 'Section File';
      const bodyText = `New ${labelKind.toLowerCase()} uploaded for ${courseCode} (${material.sectionLabel}).\nTitle: ${material.title}\n\n${material.summary}`;

      setStudentOutlookMessages((prev) => [
        {
          id: `auto-mat-${Date.now()}`,
          sender: material.taName || sender.name,
          senderEmail: sender.email,
          subject: `New ${labelKind}: ${material.title} (${courseCode})`,
          preview: bodyText.slice(0, 96),
          body: bodyText,
          time: 'Just now',
          category: 'Academic',
          unread: true,
          attachments: material.fileName
            ? [
                {
                  id: `att-mat-${Date.now()}`,
                  name: material.fileName,
                  size: material.fileSize || '1.0 MB',
                  objectUrl: material.objectUrl,
                  isImage: /\.(png|jpe?g|webp|gif|heic|svg)$/i.test(lowerFile),
                  isPdf: lowerFile.endsWith('.pdf'),
                },
              ]
            : undefined,
        },
        ...prev,
      ]);
    },
    [resolveCourseSender]
  );

  const handleDeleteSectionMaterial = useCallback(
    (courseCode: string, materialId: string) => {
      setCourseExtrasByCode((prev) => {
        const existing = prev[courseCode];
        if (!existing) return prev;
        return {
          ...prev,
          [courseCode]: {
            ...existing,
            sections: existing.sections.filter((s) => s.id !== materialId),
          },
        };
      });
    },
    []
  );

  const handleAddQuiz = useCallback(
    (courseCode: string, quiz: CourseQuizItem) => {
      setCourseExtrasByCode((prev) => {
        const existing = prev[courseCode];
        if (!existing) return prev;
        return {
          ...prev,
          [courseCode]: {
            ...existing,
            quizzes: [quiz, ...existing.quizzes],
          },
        };
      });

      const sender = resolveCourseSender(courseCode, false);
      const lowerFile = (quiz.fileName || '').toLowerCase();
      const statusDetail =
        quiz.status === 'Completed' && quiz.score !== undefined
          ? `Status: Graded (${quiz.score}/${quiz.maxScore})`
          : `Date: ${quiz.date} · Duration: ${quiz.duration} · Max Score: ${quiz.maxScore}`;
      const bodyText = `A new quiz "${quiz.title}" has been added for ${courseCode}.\nTopic: ${quiz.topic}\n${statusDetail}`;

      setStudentOutlookMessages((prev) => [
        {
          id: `auto-quiz-${Date.now()}`,
          sender: sender.name,
          senderEmail: sender.email,
          subject: `New Quiz: ${quiz.title} (${courseCode})`,
          preview: bodyText.slice(0, 96),
          body: bodyText,
          time: 'Just now',
          category: 'Academic',
          unread: true,
          attachments: quiz.fileName
            ? [
                {
                  id: `att-quiz-${Date.now()}`,
                  name: quiz.fileName,
                  size: '350 KB',
                  isImage: /\.(png|jpe?g|webp|gif|heic|svg)$/i.test(lowerFile),
                  isPdf: lowerFile.endsWith('.pdf'),
                },
              ]
            : undefined,
        },
        ...prev,
      ]);
    },
    [resolveCourseSender]
  );

  const handleDeleteQuiz = useCallback((courseCode: string, quizId: string) => {
    setCourseExtrasByCode((prev) => {
      const existing = prev[courseCode];
      if (!existing) return prev;
      return {
        ...prev,
        [courseCode]: {
          ...existing,
          quizzes: existing.quizzes.filter((q) => q.id !== quizId),
        },
      };
    });
  }, []);

  const handleGradeQuiz = useCallback(
    (courseCode: string, quizId: string, score: number) => {
      setCourseExtrasByCode((prev) => {
        const existing = prev[courseCode];
        if (!existing) return prev;
        return {
          ...prev,
          [courseCode]: {
            ...existing,
            quizzes: existing.quizzes.map((q) =>
              q.id === quizId ? { ...q, status: 'Completed', score } : q
            ),
          },
        };
      });

      // Also sync Quiz mark into Student GPA
      const clampedQuiz = Math.max(0, Math.min(10, Math.round(score)));
      setStudentGpaCourses((prev) =>
        prev.map((course) => {
          if (course.code !== courseCode) return course;
          const nextScores = { ...course.scores, quiz: clampedQuiz };
          return {
            ...course,
            scores: nextScores,
            grade: scoreToLetterGrade(computeTotalScore(nextScores)),
          };
        })
      );
    },
    []
  );

  const handleSyncPrimaryStudentBonus = useCallback(
    (courseCode: string, bonusPoints: number, note?: string) => {
      const clampedBonus = Math.max(0, Math.min(5, Math.round(bonusPoints * 2) / 2));
      setStudentGpaCourses((prev) =>
        prev.map((course) => {
          if (course.code !== courseCode) return course;
          const nextScores = { ...course.scores, bonus: clampedBonus };
          return {
            ...course,
            scores: nextScores,
            grade: scoreToLetterGrade(computeTotalScore(nextScores)),
            feedback: note ? note : course.feedback,
          };
        })
      );
    },
    []
  );

  const handleSyncPrimaryStudentAttendance = useCallback(
    (
      courseCode: string,
      group: FacultyGroupCode,
      status: 'Present' | 'Absent',
      sessionTitle?: string,
      sessionType: 'Lecture' | 'Section' = 'Section'
    ) => {
      // 1. Update Student's Schedule session status for that course's matching session type
      setSchedulesByGroup((prev) => ({
        ...prev,
        [group]: (prev[group] || []).map((s) => {
          if (s.code !== courseCode) return s;
          const isMatch =
            sessionType === 'Lecture'
              ? s.type === 'Lecture'
              : s.type === 'Lab' || s.type === 'Tutorial' || s.type === 'Practical';
          if (!isMatch) return s;
          return {
            ...s,
            attended: status === 'Present',
            attendanceStatus: status === 'Present' ? 'attended' : 'absent',
          };
        }),
      }));

      // 2. Append live entry to Student's Course Attendance Log inside Courses -> Attendance
      const todayStamp = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
      });
      setCourseExtrasByCode((prev) => {
        const existing = prev[courseCode];
        if (!existing) return prev;
        return {
          ...prev,
          [courseCode]: {
            ...existing,
            attendanceLog: [
              {
                id: `att-live-${Date.now()}`,
                sessionTitle:
                  sessionTitle || `${sessionType} Check-in (Group ${group})`,
                type: sessionType,
                date: todayStamp,
                status,
              },
              ...existing.attendanceLog,
            ],
          },
        };
      });
    },
    []
  );

  const handleSendStudentMessage = useCallback(
    (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => {
      const newMail: OutlookMessage = {
        ...msg,
        id: `faculty-msg-${Date.now()}`,
        time: 'Just now',
        unread: true,
      };
      setStudentOutlookMessages((prev) => [newMail, ...prev]);
    },
    []
  );

  const handleMarkStudentMailRead = useCallback((id: string) => {
    setStudentOutlookMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  }, []);

  const handleMarkAllStudentMailRead = useCallback(() => {
    setStudentOutlookMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
  }, []);

  const handleSplashComplete = useCallback(() => {
    setScreen((current) => (current === 'splash' ? 'login' : current));
  }, []);

  const handleLogin = useCallback(
    (payload?: { universityId?: string; role?: UserRole }) => {
      const nextRole: UserRole = payload?.role || 'Student';
      const enteredId =
        payload?.universityId ||
        (nextRole === 'Doctor'
          ? 'DR-101'
          : nextRole === 'Teaching Assistant'
            ? 'TA-201'
            : '26100477');

      const matchedAccount = findRegisteredAccount(
        registeredAccounts,
        nextRole,
        enteredId
      );
      setActiveRegisteredAccount(matchedAccount ?? null);
      setActiveRole(nextRole);

      if (nextRole === 'Doctor' || nextRole === 'Teaching Assistant') {
        setFacultyId(enteredId);
        setScreen('faculty');
      } else {
        setStudentId(enteredId);
        setScreen('home');
      }
    },
    [registeredAccounts]
  );

  const handleRegisterAccount = useCallback((account: RegisteredAccount) => {
    setRegisteredAccounts((prev) => {
      const next = [account, ...prev];
      persistRegisteredAccounts(next);
      return next;
    });
    setActiveRegisteredAccount(account);
    setActiveRole(account.role);

    if (account.role === 'Doctor' || account.role === 'Teaching Assistant') {
      setFacultyId(account.universityId);
      setScreen('faculty');
    } else {
      setStudentId(account.universityId);
      setScreen('home');
    }
  }, []);

  const handleOpenRegister = useCallback(() => {
    setScreen('register');
  }, []);

  const handleBackToLogin = useCallback(() => {
    setScreen('login');
  }, []);

  const handleSignOut = useCallback(() => {
    setActiveRegisteredAccount(null);
    setScreen('login');
  }, []);

  const c2StudentAssignments = useMemo(
    () =>
      studentAssignments.filter(
        (a) => !a.targetGroups || a.targetGroups.length === 0 || a.targetGroups.includes('C2')
      ),
    [studentAssignments]
  );

  return (
    <ThemeProvider>
      <div className="min-h-screen min-h-dvh w-full bg-[#0B0F1E] flex justify-center">
        <div
          className="w-full max-w-[430px] min-h-screen min-h-dvh relative shadow-[0_0_50px_rgba(0,0,0,0.55)] overflow-x-hidden"
          style={{
            backgroundColor:
              screen === 'home' || screen === 'faculty'
                ? 'var(--bg-primary-solid)'
                : '#0E1B54',
          }}
        >
          <OfflineBanner />
          {screen === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}
          {screen === 'login' && (
            <div className="uec-page-soft w-full min-h-screen min-h-dvh">
              <LoginScreen
                registeredAccounts={registeredAccounts}
                onLogin={handleLogin}
                onOpenRegister={handleOpenRegister}
              />
            </div>
          )}
          {screen === 'register' && (
            <div className="uec-page-forward w-full min-h-screen min-h-dvh">
              <RegisterScreen
                existingAccounts={registeredAccounts}
                onRegister={handleRegisterAccount}
                onBackToLogin={handleBackToLogin}
              />
            </div>
          )}
          {screen === 'home' && (
            <div className="w-full min-h-screen min-h-dvh">
              <AppErrorBoundary onReset={handleSignOut}>
                <Suspense fallback={<PortalSkeleton variant="hero" />}>
                  <HomeScreen
                    studentId={studentId}
                    role="Student"
                    registeredAccount={activeRegisteredAccount}
                    schedulesByGroup={schedulesByGroup}
                    onUpdateSchedulesByGroup={setSchedulesByGroup}
                    courseExtrasByCode={courseExtrasByCode}
                    outlookMessages={studentOutlookMessages}
                    onMarkMailRead={handleMarkStudentMailRead}
                    onMarkAllMailRead={handleMarkAllStudentMailRead}
                    gpaCourses={studentGpaCourses}
                    assignments={c2StudentAssignments}
                    onSubmitAssignment={handleSubmitStudentAssignment}
                    onSignOut={handleSignOut}
                  />
                </Suspense>
              </AppErrorBoundary>
            </div>
          )}
          {screen === 'faculty' && activeRole === 'Doctor' && (
            <div className="w-full min-h-screen min-h-dvh">
              <AppErrorBoundary onReset={handleSignOut}>
                <Suspense fallback={<PortalSkeleton variant="hero" />}>
                  <TeachingAssistantPortal
                    role="Doctor"
                    facultyId={facultyId}
                    registeredAccount={activeRegisteredAccount}
                    schedulesByGroup={schedulesByGroup}
                    courseExtrasByCode={courseExtrasByCode}
                    studentGpaCourses={studentGpaCourses}
                    onUpdateStudentCourseGrade={handleUpdateStudentCourseGrade}
                    studentAssignments={studentAssignments}
                    onCreateAssignment={handleCreateAssignment}
                    onGradeAssignment={handleGradeAssignment}
                    onAddSectionMaterial={handleAddSectionMaterial}
                    onDeleteSectionMaterial={handleDeleteSectionMaterial}
                    onAddQuiz={handleAddQuiz}
                    onDeleteQuiz={handleDeleteQuiz}
                    onGradeQuiz={handleGradeQuiz}
                    onSyncPrimaryStudentAttendance={handleSyncPrimaryStudentAttendance}
                    onSyncPrimaryStudentBonus={handleSyncPrimaryStudentBonus}
                    studentOutlookMessages={studentOutlookMessages}
                    onSendStudentMessage={handleSendStudentMessage}
                    onSignOut={handleSignOut}
                  />
                </Suspense>
              </AppErrorBoundary>
            </div>
          )}
          {screen === 'faculty' && activeRole === 'Teaching Assistant' && (
            <div className="w-full min-h-screen min-h-dvh">
              <AppErrorBoundary onReset={handleSignOut}>
                <Suspense fallback={<PortalSkeleton variant="hero" />}>
                  <TeachingAssistantPortal
                    facultyId={facultyId}
                    registeredAccount={activeRegisteredAccount}
                    schedulesByGroup={schedulesByGroup}
                    courseExtrasByCode={courseExtrasByCode}
                    studentGpaCourses={studentGpaCourses}
                    onUpdateStudentCourseGrade={handleUpdateStudentCourseGrade}
                    studentAssignments={studentAssignments}
                    onCreateAssignment={handleCreateAssignment}
                    onGradeAssignment={handleGradeAssignment}
                    onAddSectionMaterial={handleAddSectionMaterial}
                    onDeleteSectionMaterial={handleDeleteSectionMaterial}
                    onAddQuiz={handleAddQuiz}
                    onDeleteQuiz={handleDeleteQuiz}
                    onGradeQuiz={handleGradeQuiz}
                    onSyncPrimaryStudentAttendance={handleSyncPrimaryStudentAttendance}
                    onSyncPrimaryStudentBonus={handleSyncPrimaryStudentBonus}
                    studentOutlookMessages={studentOutlookMessages}
                    onSendStudentMessage={handleSendStudentMessage}
                    onSignOut={handleSignOut}
                  />
                </Suspense>
              </AppErrorBoundary>
            </div>
          )}
        </div>
      </div>
    </ThemeProvider>
  );
}
