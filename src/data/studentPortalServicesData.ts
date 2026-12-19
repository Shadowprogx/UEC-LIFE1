import { computeTotalScore, GpaCourseRow, GRADE_POINTS } from './gpaData';

export interface FinalExamScheduleItem {
  id: string;
  dayName: string;
  dateLabel: string;
  shortDate: string;
  monthLabel: string;
  timeRange: string;
  courseCode: string;
  portalCode: string;
  courseTitle: string;
  subtitle?: string;
  duration: string;
  room: string;
  accentHex: string;
}

export const EXAM_SCHEDULE_METADATA = {
  faculty: 'Faculty of Computer Science & Information Technology',
  title: 'Time Schedule (Proposal)',
  term: 'Fall 2026/2027',
  examType: 'Final Exam',
  controlUnitHead: 'Dr. Ashraf Deraz',
  deanName: 'Prof. Dr. Yehia El-Halwagy',
  deanTitle: 'Dean, Faculty of Computer Science & IT',
};

export const FALL_2026_FINAL_EXAMS: FinalExamScheduleItem[] = [
  {
    id: 'exam-mat011',
    dayName: 'Wednesday',
    dateLabel: '30 December 2026',
    shortDate: '30',
    monthLabel: 'DEC',
    timeRange: '10:00 – 12:00',
    courseCode: 'MAT011',
    portalCode: 'MAT011',
    courseTitle: 'Mathematics 0',
    duration: '2 hours',
    room: 'TBA',
    accentHex: '#2563EB',
  },
  {
    id: 'exam-uc1',
    dayName: 'Sunday',
    dateLabel: '03 January 2027',
    shortDate: '03',
    monthLabel: 'JAN',
    timeRange: '10:00 – 12:00',
    courseCode: 'UC1',
    portalCode: 'LAN112-CS',
    courseTitle: 'University Requirement 1',
    subtitle: 'Critical Thinking',
    duration: '2 hours',
    room: 'TBA',
    accentHex: '#16A34A',
  },
  {
    id: 'exam-uc2',
    dayName: 'Tuesday',
    dateLabel: '05 January 2027',
    shortDate: '05',
    monthLabel: 'JAN',
    timeRange: '10:00 – 12:00',
    courseCode: 'UC2',
    portalCode: 'GEO217-CS',
    courseTitle: 'University Requirement 2',
    subtitle: 'Climate Change & Sustainability',
    duration: '2 hours',
    room: 'TBA',
    accentHex: '#0D9488',
  },
  {
    id: 'exam-cit014',
    dayName: 'Sunday',
    dateLabel: '10 January 2027',
    shortDate: '10',
    monthLabel: 'JAN',
    timeRange: '13:00 – 15:00',
    courseCode: 'CIT014',
    portalCode: 'CIT014',
    courseTitle: 'Structured Programming',
    duration: '2 hours',
    room: 'TBA',
    accentHex: '#D97706',
  },
  {
    id: 'exam-phy211',
    dayName: 'Wednesday',
    dateLabel: '13 January 2027',
    shortDate: '13',
    monthLabel: 'JAN',
    timeRange: '13:00 – 15:00',
    courseCode: 'PHY211',
    portalCode: 'PHY211',
    courseTitle: 'Physics II',
    duration: '2 hours',
    room: 'TBA',
    accentHex: '#EA580C',
  },
  {
    id: 'exam-mat111',
    dayName: 'Sunday',
    dateLabel: '17 January 2027',
    shortDate: '17',
    monthLabel: 'JAN',
    timeRange: '13:00 – 15:00',
    courseCode: 'MAT111',
    portalCode: 'MAT111',
    courseTitle: 'Mathematics I',
    duration: '2 hours',
    room: 'TBA',
    accentHex: '#7C3AED',
  },
];

export const OFFICIAL_PORTAL_COURSE_META: Record<
  string,
  { portalCode: string; officialTitle: string; credits: number }
> = {
  UC2: {
    portalCode: 'GEO217-CS',
    officialTitle: 'Climate Change and Sustainability',
    credits: 2,
  },
  UC1: {
    portalCode: 'LAN112-CS',
    officialTitle: 'Critical Thinking',
    credits: 2,
  },
  MAT111: {
    portalCode: 'MAT111',
    officialTitle: 'Mathematics I',
    credits: 3,
  },
  CIT014: {
    portalCode: 'CIT014',
    officialTitle: 'Structured Programming 1',
    credits: 3,
  },
  PHY211: {
    portalCode: 'PHY211',
    officialTitle: 'Physics II',
    credits: 3,
  },
  MAT011: {
    portalCode: 'MAT011',
    officialTitle: 'Mathematics 0',
    credits: 3,
  },
};

export function getPortalCourseCode(code: string): string {
  return OFFICIAL_PORTAL_COURSE_META[code]?.portalCode ?? code;
}

export function getOfficialCourseTitle(code: string, fallbackTitle: string): string {
  return OFFICIAL_PORTAL_COURSE_META[code]?.officialTitle ?? fallbackTitle;
}

export function getCourseCredits(code: string): number {
  return OFFICIAL_PORTAL_COURSE_META[code]?.credits ?? 3;
}

export function findFinalExamForCourse(courseCode: string): FinalExamScheduleItem | undefined {
  return FALL_2026_FINAL_EXAMS.find(
    (item) =>
      item.courseCode.toUpperCase() === courseCode.toUpperCase() ||
      item.portalCode.toUpperCase() === courseCode.toUpperCase()
  );
}

export interface AssessmentSubItem {
  id: string;
  label: string;
  meta: string;
  score: number;
  max: number;
}

export interface AssessmentCategoryGroup {
  key: 'midterm' | 'project' | 'practical' | 'classwork';
  title: string;
  source: string;
  earned: number;
  max: number;
  accent: 'gold' | 'violet' | 'teal' | 'blue';
  items: AssessmentSubItem[];
}

export interface CourseGradePolicy {
  midtermMax: number;     // Always 20
  finalMax: number;       // Always 40
  practicalMax: number;   // 10
  practicalLabel: string;
  projectMax: number;     // 20 (CIT014), 10 (UC2), 0 (MAT111 / PHY211 / UC1)
  projectLabel?: string;
  classworkMax: number;   // 10 (CIT014), 20 (UC2), 30 (MAT111 / PHY211 / UC1)
  classworkSplit: {
    quizzesMax: number;
    assignmentsMax: number;
    attendanceMax: number;
  };
}

export function getCourseGradePolicy(courseCode: string): CourseGradePolicy {
  switch (courseCode.toUpperCase()) {
    case 'CIT014':
      return {
        midtermMax: 20,
        finalMax: 40,
        practicalMax: 10,
        practicalLabel: 'Practical Lab Exam',
        projectMax: 20,
        projectLabel: 'C Programming Project',
        classworkMax: 10,
        classworkSplit: {
          quizzesMax: 4,
          assignmentsMax: 3,
          attendanceMax: 3,
        },
      };
    case 'UC2':
      return {
        midtermMax: 20,
        finalMax: 40,
        practicalMax: 10,
        practicalLabel: 'Practical Activities',
        projectMax: 10,
        projectLabel: 'Sustainability Project',
        classworkMax: 20,
        classworkSplit: {
          quizzesMax: 7,
          assignmentsMax: 7,
          attendanceMax: 6,
        },
      };
    case 'PHY211':
      return {
        midtermMax: 20,
        finalMax: 40,
        practicalMax: 10,
        practicalLabel: 'Practical Physics Lab',
        projectMax: 0,
        classworkMax: 30,
        classworkSplit: {
          quizzesMax: 10,
          assignmentsMax: 10,
          attendanceMax: 10,
        },
      };
    case 'MAT111':
      return {
        midtermMax: 20,
        finalMax: 40,
        practicalMax: 10,
        practicalLabel: 'Practical Tutorial',
        projectMax: 0,
        classworkMax: 30,
        classworkSplit: {
          quizzesMax: 10,
          assignmentsMax: 10,
          attendanceMax: 10,
        },
      };
    default:
      return {
        midtermMax: 20,
        finalMax: 40,
        practicalMax: 10,
        practicalLabel: 'Practical Seminar',
        projectMax: 0,
        classworkMax: 30,
        classworkSplit: {
          quizzesMax: 10,
          assignmentsMax: 10,
          attendanceMax: 10,
        },
      };
  }
}

function splitScoreAcrossSlots(total: number, maxSlots: number[]): number[] {
  const sumMax = maxSlots.reduce((a, b) => a + b, 0);
  if (sumMax <= 0) return maxSlots.map(() => 0);

  const clampedTotal = Math.max(0, Math.min(sumMax, total));
  const raw = maxSlots.map((slotMax) => (clampedTotal * slotMax) / sumMax);
  const rounded = raw.map((val, idx) =>
    Math.min(maxSlots[idx], Math.round(val * 2) / 2)
  );

  let diff =
    Math.round((clampedTotal - rounded.reduce((a, b) => a + b, 0)) * 2) / 2;
  let guard = 0;
  while (Math.abs(diff) >= 0.25 && guard < 30) {
    const step = diff > 0 ? 0.5 : -0.5;
    let adjusted = false;
    for (let i = 0; i < rounded.length; i++) {
      const next = Math.round((rounded[i] + step) * 2) / 2;
      if (next >= 0 && next <= maxSlots[i]) {
        rounded[i] = next;
        diff = Math.round((diff - step) * 2) / 2;
        adjusted = true;
        if (Math.abs(diff) < 0.25) break;
      }
    }
    if (!adjusted) break;
    guard++;
  }
  return rounded;
}

export function computeTerm1CourseworkScore(course: GpaCourseRow): number {
  const raw =
    course.scores.quiz +
    course.scores.hw +
    course.scores.cw +
    course.scores.attendance +
    course.scores.midterm +
    (course.scores.bonus ?? 0);
  return Math.min(60, Math.round(raw * 10) / 10);
}

export function getCourseDetailedAssessments(
  course: GpaCourseRow
): AssessmentCategoryGroup[] {
  const policy = getCourseGradePolicy(course.code);
  const yearWorkTotal = Math.min(
    40,
    course.scores.quiz +
      course.scores.hw +
      course.scores.cw +
      course.scores.attendance
  );

  const bucketMaxes =
    policy.projectMax > 0
      ? [policy.practicalMax, policy.projectMax, policy.classworkMax]
      : [policy.practicalMax, policy.classworkMax];

  const bucketScores = splitScoreAcrossSlots(yearWorkTotal, bucketMaxes);
  const practicalEarned = bucketScores[0];
  const projectEarned = policy.projectMax > 0 ? bucketScores[1] : 0;
  const classworkEarned =
    policy.projectMax > 0 ? bucketScores[2] : bucketScores[1];

  const { quizzesMax, assignmentsMax, attendanceMax } = policy.classworkSplit;
  const [quizzesEarned, assignmentsEarned, attendanceEarned] =
    splitScoreAcrossSlots(classworkEarned, [
      quizzesMax,
      assignmentsMax,
      attendanceMax,
    ]);

  const groups: AssessmentCategoryGroup[] = [
    {
      key: 'midterm',
      title: 'Midterm Exam',
      source: course.doctorName,
      earned: Math.min(policy.midtermMax, course.scores.midterm),
      max: policy.midtermMax,
      accent: 'gold',
      items: [
        {
          id: `${course.id}-midterm`,
          label: 'Written Midterm Exam',
          meta: 'Week 7 · Term 1',
          score: Math.min(policy.midtermMax, course.scores.midterm),
          max: policy.midtermMax,
        },
      ],
    },
    {
      key: 'practical',
      title: 'Practical',
      source: course.taName ?? course.doctorName,
      earned: practicalEarned,
      max: policy.practicalMax,
      accent: 'teal',
      items: [
        {
          id: `${course.id}-practical`,
          label: policy.practicalLabel,
          meta: 'Lab & Hands-on Assessment',
          score: practicalEarned,
          max: policy.practicalMax,
        },
      ],
    },
  ];

  if (policy.projectMax > 0) {
    const projectSplits =
      policy.projectMax >= 20
        ? splitScoreAcrossSlots(projectEarned, [8, 12])
        : [projectEarned];

    groups.push({
      key: 'project',
      title: 'Project',
      source: course.taName
        ? `${course.doctorName} · ${course.taName}`
        : course.doctorName,
      earned: projectEarned,
      max: policy.projectMax,
      accent: 'violet',
      items:
        policy.projectMax >= 20
          ? [
              {
                id: `${course.id}-proj-1`,
                label: 'Project Implementation & Code',
                meta: policy.projectLabel ?? 'Course Project',
                score: projectSplits[0],
                max: 8,
              },
              {
                id: `${course.id}-proj-2`,
                label: 'Final Project Defense & Report',
                meta: 'Team Evaluation',
                score: projectSplits[1],
                max: 12,
              },
            ]
          : [
              {
                id: `${course.id}-proj-single`,
                label: policy.projectLabel ?? 'Course Project',
                meta: 'Submission & Presentation',
                score: projectSplits[0],
                max: policy.projectMax,
              },
            ],
    });
  }

  groups.push({
    key: 'classwork',
    title: 'Classwork',
    source: course.taName ? `Dr. & ${course.taName}` : course.doctorName,
    earned: classworkEarned,
    max: policy.classworkMax,
    accent: 'blue',
    items: [
      {
        id: `${course.id}-cw-quizzes`,
        label: 'Quizzes',
        meta: 'In-Section Quizzes',
        score: quizzesEarned,
        max: quizzesMax,
      },
      {
        id: `${course.id}-cw-assignments`,
        label: 'Assignments',
        meta: 'Sheets & Submissions',
        score: assignmentsEarned,
        max: assignmentsMax,
      },
      {
        id: `${course.id}-cw-attendance`,
        label: 'Attendance',
        meta: 'Lectures & Sections',
        score: attendanceEarned,
        max: attendanceMax,
      },
    ],
  });

  return groups;
}

export function formatOfficialUniversityEmail(universityId: string): string {
  const cleanId = universityId.trim().replace(/\s+/g, '');
  return `${cleanId || '26100101'}@uec.edu.eg`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerHtmlFileDownload(filename: string, htmlDocument: string): void {
  const blob = new Blob([htmlDocument], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadMidtermResultsReport(
  studentName: string,
  studentId: string,
  courses: GpaCourseRow[]
): void {
  const rowsHtml = courses
    .map((course) => {
      const code = getPortalCourseCode(course.code);
      const title = getOfficialCourseTitle(course.code, course.title);
      return `<tr>
        <td>${escapeHtml(title)}</td>
        <td class="center">${escapeHtml(code)}</td>
        <td class="center strong">${course.scores.midterm} / 20</td>
        <td class="center">-</td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Midterm Results — Fall 2026 — ${escapeHtml(studentName)}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; color: #10203a; margin: 32px; background: #fff; }
  .header { border-bottom: 2px solid #c5a059; padding-bottom: 12px; margin-bottom: 20px; }
  h1 { font-size: 22px; margin: 0 0 6px; }
  .meta { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 13px; color: #475569; }
  table { width: 100%; border-collapse: collapse; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; }
  th { background: #102542; color: #fff; padding: 12px 10px; text-align: left; }
  th.center, td.center { text-align: center; }
  td { border: 1px solid #e2e8f0; padding: 12px 10px; }
  td.strong { font-weight: 700; }
  .footer { margin-top: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 12px; color: #64748b; }
</style>
</head>
<body>
  <div class="header">
    <h1>Midterm Results — Fall 2026 — ${escapeHtml(studentName)}</h1>
    <div class="meta">University of East Capital · Faculty of Computer Science &amp; IT · ID: ${escapeHtml(studentId)}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Course</th>
        <th class="center">Code</th>
        <th class="center">Midterm Grade</th>
        <th class="center">Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="footer">Generated from UEC Life Student Portal.</div>
</body>
</html>`;

  triggerHtmlFileDownload(`UEC_Midterm_Results_${studentId}.html`, html);
}

export function downloadFinalTranscriptReport(
  studentName: string,
  studentId: string,
  courses: GpaCourseRow[],
  gpa: number
): void {
  const rowsHtml = courses
    .map((course) => {
      const code = getPortalCourseCode(course.code);
      const title = getOfficialCourseTitle(course.code, course.title);
      const total = computeTotalScore(course.scores);
      const pts = GRADE_POINTS[course.grade];
      return `<tr>
        <td>${escapeHtml(title)}</td>
        <td class="center">${escapeHtml(code)}</td>
        <td class="center">${total} / 100</td>
        <td class="center strong">${escapeHtml(course.grade)}</td>
        <td class="center">${pts.toFixed(2)}</td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Final Results — Fall 2026 — ${escapeHtml(studentName)}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; color: #10203a; margin: 32px; background: #fff; }
  .header { border-bottom: 2px solid #c5a059; padding-bottom: 12px; margin-bottom: 20px; }
  h1 { font-size: 22px; margin: 0 0 6px; }
  .meta { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 13px; color: #475569; }
  .summary { display: flex; gap: 24px; margin-bottom: 18px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; }
  th { background: #102542; color: #fff; padding: 12px 10px; text-align: left; }
  th.center, td.center { text-align: center; }
  td { border: 1px solid #e2e8f0; padding: 12px 10px; }
  td.strong { font-weight: 700; }
</style>
</head>
<body>
  <div class="header">
    <h1>Final Results — Fall 2026 — ${escapeHtml(studentName)}</h1>
    <div class="meta">University of East Capital · Faculty of Computer Science &amp; IT · ID: ${escapeHtml(studentId)}</div>
  </div>
  <div class="summary">
    <div><strong>Semester GPA:</strong> ${gpa.toFixed(2)} / 4.00</div>
    <div><strong>Cumulative GPA:</strong> ${gpa.toFixed(2)} / 4.00</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Course</th>
        <th class="center">Code</th>
        <th class="center">Total</th>
        <th class="center">Grade</th>
        <th class="center">Points</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

  triggerHtmlFileDownload(`UEC_Final_Results_${studentId}.html`, html);
}

export function downloadExamScheduleReport(): void {
  const rowsHtml = FALL_2026_FINAL_EXAMS.map(
    (exam) => `<tr>
      <td>${escapeHtml(exam.dayName)}, ${escapeHtml(exam.dateLabel)}</td>
      <td class="center">${escapeHtml(exam.timeRange)}</td>
      <td class="center strong">${escapeHtml(exam.courseCode)}</td>
      <td>${escapeHtml(exam.courseTitle)}${exam.subtitle ? ` (${escapeHtml(exam.subtitle)})` : ''}</td>
      <td class="center">${escapeHtml(exam.duration)}</td>
      <td class="center">${escapeHtml(exam.room)}</td>
    </tr>`
  ).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Final Exam Time Schedule — Fall 2026/2027</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #10203a; margin: 32px; background: #fff; }
  .banner { background: #0b4f7c; color: #fff; padding: 18px 20px; border-radius: 8px; margin-bottom: 20px; }
  .banner h1 { margin: 0 0 4px; font-size: 20px; }
  .banner p { margin: 0; font-size: 13px; opacity: 0.9; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  th { background: #0b4f7c; color: #fff; padding: 11px 10px; text-align: left; }
  th.center, td.center { text-align: center; }
  td { border: 1px solid #cbd5e1; padding: 11px 10px; }
  td.strong { font-weight: 700; }
  .sigs { display: flex; justify-content: space-between; margin-top: 36px; font-size: 13px; }
  .sig-box { text-align: center; width: 42%; border-top: 1px solid #94a3b8; padding-top: 8px; }
</style>
</head>
<body>
  <div class="banner">
    <h1>${escapeHtml(EXAM_SCHEDULE_METADATA.title)} — ${escapeHtml(EXAM_SCHEDULE_METADATA.examType)} (${escapeHtml(EXAM_SCHEDULE_METADATA.term)})</h1>
    <p>${escapeHtml(EXAM_SCHEDULE_METADATA.faculty)}</p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Day &amp; Date</th>
        <th class="center">Time</th>
        <th class="center">Code</th>
        <th>Course</th>
        <th class="center">Duration</th>
        <th class="center">Room</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="sigs">
    <div class="sig-box"><strong>${escapeHtml(EXAM_SCHEDULE_METADATA.controlUnitHead)}</strong><br/>Head of Control Unit</div>
    <div class="sig-box"><strong>${escapeHtml(EXAM_SCHEDULE_METADATA.deanName)}</strong><br/>${escapeHtml(EXAM_SCHEDULE_METADATA.deanTitle)}</div>
  </div>
</body>
</html>`;

  triggerHtmlFileDownload('UEC_Final_Exam_Schedule_Fall_2026_2027.html', html);
}
