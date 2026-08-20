import { useState } from 'react';
import { User, Lesson, UserProgress, Course } from '../types';
import { 
  UserCircle, 
  GraduationCap, 
  Award, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  Download, 
  Eye, 
  X, 
  Calendar,
  FileText,
  BadgeAlert,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';

interface UserProfileProps {
  user: User;
  lessons: Lesson[];
  progress: UserProgress[];
  setActiveTab: (tab: string) => void;
  onSelectLesson: (lesson: Lesson) => void;
}

export default function UserProfile({ 
  user, 
  lessons, 
  progress, 
  setActiveTab, 
  onSelectLesson 
}: UserProfileProps) {
  
  const [selectedCert, setSelectedCert] = useState<{
    courseTitle: string;
    issueDate: string;
    certId: string;
  } | null>(null);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Map and group lessons into unique courses
  const coursesMap: { [key: string]: Lesson[] } = {};
  lessons.forEach((lesson) => {
    const courseName = lesson.courseName || "General Studies";
    if (!coursesMap[courseName]) {
      coursesMap[courseName] = [];
    }
    coursesMap[courseName].push(lesson);
  });

  const courses: Course[] = Object.keys(coursesMap).map((courseName, idx) => {
    const courseLessons = coursesMap[courseName];
    const totalDurationMin = courseLessons.reduce((acc, curr) => {
      return acc + (parseInt(curr.duration) || 12);
    }, 0);

    let description = "Unlock dynamic core syllabus modules and gain complete hands-on mastery of industrial standards.";
    if (courseName === "Fullstack Web Architectures & Workflows") {
      description = "Master modern fullstack architectures, reactive layout boundaries, Tailwind CSS v4 workflows, and production delivery.";
    } else if (courseName === "UI/UX Design & Advanced JS") {
      description = "Deepen your expertise in geometric typography layouts, white-space density rules, and demystify standard event loop systems.";
    } else if (courseLessons.length > 0) {
      description = courseLessons[0].description;
    }

    const firstThumbnail = courseLessons.find(l => l.thumbnailUrl)?.thumbnailUrl;
    const fallbackThumb = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60";

    return {
      id: `course-${idx}`,
      title: courseName,
      description,
      lessons: courseLessons,
      thumbnailUrl: firstThumbnail || fallbackThumb,
      duration: `${totalDurationMin} mins`
    };
  });

  // Categorize courses based on completion status
  const inProgressCourses: { course: Course; completedCount: number; totalCount: number; percent: number; nextLessonToStudy: Lesson | null }[] = [];
  const completedCourses: { course: Course; completedAtDate: string }[] = [];

  courses.forEach((course) => {
    const courseLessons = course.lessons;
    const totalCount = courseLessons.length;
    if (totalCount === 0) return;

    let completedCount = 0;
    let hasStartedAny = false;
    let latestCompletedTime = 0;
    let nextLessonToStudy: Lesson | null = null;

    courseLessons.forEach((lesson) => {
      const prog = progress.find(p => p.lessonId === lesson.id);
      if (prog) {
        hasStartedAny = true;
        if (prog.status === 'completed') {
          completedCount++;
          const compTime = prog.completedAt ? new Date(prog.completedAt).getTime() : 0;
          if (compTime > latestCompletedTime) {
            latestCompletedTime = compTime;
          }
        }
      }
    });

    // Find the first uncompleted lesson to guide the student's journey
    const firstUncompleted = courseLessons.find(lesson => {
      const prog = progress.find(p => p.lessonId === lesson.id);
      return !prog || prog.status !== 'completed';
    });
    nextLessonToStudy = firstUncompleted || courseLessons[0];

    const percent = Math.round((completedCount / totalCount) * 100);

    const quizPassKey = `apex_quiz_passed_${user.id}_${course.title}`;
    const savedQuiz = localStorage.getItem(quizPassKey);
    const hasPassedQuiz = savedQuiz ? JSON.parse(savedQuiz).passed : false;

    if (completedCount === totalCount || hasPassedQuiz) {
      const dateStr = latestCompletedTime > 0 
        ? new Date(latestCompletedTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date(user.createdAt || Date.now()).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

      completedCourses.push({
        course,
        completedAtDate: dateStr
      });
    } else if (hasStartedAny && completedCount < totalCount) {
      inProgressCourses.push({
        course,
        completedCount,
        totalCount,
        percent,
        nextLessonToStudy
      });
    }
  });

  // Generate Certificates
  const certificates = completedCourses.map(({ course, completedAtDate }) => {
    // Generate deterministic certificate serial ID based on course and user attributes
    const cleanCourseAbbr = course.title.replace(/[^A-Za-z0-9]/g, '').substring(0, 6).toUpperCase();
    const cleanUserAbbr = user.id.substring(0, 8).toUpperCase();
    const certId = `CERT-${cleanCourseAbbr}-${cleanUserAbbr}`;

    return {
      courseTitle: course.title,
      issueDate: completedAtDate,
      certId,
      thumbnailUrl: course.thumbnailUrl
    };
  });

  // PDF Download Logic using jsPDF
  const handleDownloadPDF = async (cert: { courseTitle: string; issueDate: string; certId: string }) => {
    setDownloadingId(cert.certId);
    
    // Slight timeout to give a nice feedback state
    await new Promise(resolve => setTimeout(resolve, 600));

    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [842, 595] // Elegant landscape structure
      });

      // 1. Off-White/Cream Premium Paper Canvas
      doc.setFillColor(254, 253, 250);
      doc.rect(0, 0, 842, 595, 'F');

      // 2. Double Border Construction
      // Outer border in Deep Royal Indigo
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(5);
      doc.rect(20, 20, 802, 555);

      // Inner border in Burnished Amber Gold
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(1.5);
      doc.rect(26, 26, 790, 543);

      // Corner Accents
      doc.setFillColor(217, 119, 6);
      // Top-Left
      doc.rect(20, 20, 15, 15, 'F');
      // Top-Right
      doc.rect(807, 20, 15, 15, 'F');
      // Bottom-Left
      doc.rect(20, 560, 15, 15, 'F');
      // Bottom-Right
      doc.rect(807, 560, 15, 15, 'F');

      // 3. Certificate Typography Layout
      // Title
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(32);
      doc.setTextColor(30, 27, 75); // Deep Indigo
      doc.text('CERTIFICATE OF COMPLETION', 421, 95, { align: 'center' });

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(113, 113, 122);
      doc.text('VERIFIED PROFESSIONAL STUDY SYLLABUS', 421, 115, { align: 'center' });

      // Presentation Statement
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(14);
      doc.setTextColor(113, 113, 122);
      doc.text('This credential is proudly awarded to', 421, 160, { align: 'center' });

      // Recipient Name
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(26);
      doc.setTextColor(79, 70, 229); // Royal Indigo-600
      doc.text(user.name.toUpperCase(), 421, 205, { align: 'center' });

      // Gold separating accent line below recipient name
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(2);
      doc.line(240, 218, 602, 218);

      // Description Statement
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(82, 82, 91); // Zinc-600
      doc.text('for successful completion of all industrial coursework modules and lab achievements of', 421, 255, { align: 'center' });

      // Course Title
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(9, 9, 11);
      doc.text(cert.courseTitle, 421, 295, { align: 'center' });

      // Explanatory narrative
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(113, 113, 122);
      doc.text('The curriculum represents a comprehensive study structure encompassing industry-standard systems engineering,', 421, 332, { align: 'center' });
      doc.text('reactive viewport composition, accessibility metrics, and validated production-grade architectures.', 421, 346, { align: 'center' });

      // Signatures Dividers & Metadata
      // Left Signature line (Curriculum Lead)
      doc.setDrawColor(161, 161, 170);
      doc.setLineWidth(1);
      doc.line(120, 440, 280, 440);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(63, 63, 70);
      doc.text('SkillUp Hub Academic Board', 200, 455, { align: 'center' });

      // Right Signature line (Platform Administrator)
      doc.line(562, 440, 722, 440);
      
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(11);
      doc.setTextColor(79, 70, 229);
      doc.text('SkillUp Certified', 642, 432, { align: 'center' });
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(63, 63, 70);
      doc.text('Curriculum Delivery Lead', 642, 455, { align: 'center' });

      // Verification seal at center bottom
      doc.setFillColor(245, 158, 11);
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(1.5);
      doc.circle(421, 440, 32, 'FD'); // Medallion Seal

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(146, 64, 14); // Dark amber text
      doc.text('VERIFIED', 421, 438, { align: 'center' });
      doc.text('CREDENTIAL', 421, 446, { align: 'center' });

      // Bottom Metadata: Verification ID & Date
      doc.setFont('Courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(161, 161, 170);
      doc.text(`VERIFICATION ID: ${cert.certId}`, 421, 515, { align: 'center' });

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`DATE OF CONFERRAL: ${cert.issueDate}`, 421, 528, { align: 'center' });

      // Save File
      const safeFileName = cert.courseTitle.replace(/[^A-Za-z0-9]/g, '_').toLowerCase();
      doc.save(`skillup_certificate_${safeFileName}.pdf`);

    } catch (err) {
      console.error("PDF compiling error: ", err);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn" id="user-profile-view">
      
      {/* Student Banner/Profile Card */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 pointer-events-none" />
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-10 relative">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <UserCircle className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white tracking-tight">{user.name}</h1>
                <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider">
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-mono">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="p-3 bg-zinc-950/40 border border-zinc-800/80 rounded-xl flex items-center gap-2.5 text-xs">
              <BookOpen className="h-4 w-4 text-zinc-500" />
              <div>
                <span className="text-[10px] text-zinc-500 block leading-none uppercase tracking-wider font-semibold">Active Courses</span>
                <span className="text-zinc-200 font-bold">{inProgressCourses.length}</span>
              </div>
            </div>

            <div className="p-3 bg-zinc-950/40 border border-zinc-800/80 rounded-xl flex items-center gap-2.5 text-xs">
              <Award className="h-4 w-4 text-indigo-400" />
              <div>
                <span className="text-[10px] text-zinc-500 block leading-none uppercase tracking-wider font-semibold">Completed</span>
                <span className="text-indigo-400 font-bold">{completedCourses.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Sections Structure */}
      <div className="space-y-8">
        
        {/* Section 1: In Progress */}
        <div className="space-y-4" id="profile-section-inprogress">
          <div className="flex items-center gap-2 border-b border-zinc-850 pb-2">
            <Clock className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">Courses In Progress</h2>
            <span className="ml-1 text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.2 rounded-full">
              {inProgressCourses.length}
            </span>
          </div>

          {inProgressCourses.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-zinc-900/20 border border-dashed border-zinc-800 text-zinc-500 text-xs">
              <Clock className="h-6 w-6 mx-auto mb-2 opacity-30 text-amber-400" />
              <p className="font-semibold text-zinc-400 mb-1">No active studies at this instant</p>
              <p className="max-w-md mx-auto text-[11px] text-zinc-500">Pick course modules in the curriculum section to begin gaining skills and progressing on verified syllabus streams.</p>
              <button 
                onClick={() => setActiveTab('lessons')}
                className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-[11px] font-semibold border border-zinc-800 transition-all cursor-pointer"
              >
                <span>Browse Course Materials</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inProgressCourses.map(({ course, completedCount, totalCount, percent, nextLessonToStudy }) => (
                <div key={course.id} className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] text-zinc-500 font-mono uppercase">Course Milestone</span>
                      <h3 className="text-xs font-bold text-zinc-200 line-clamp-1">{course.title}</h3>
                      <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{course.description}</p>
                    </div>
                    {course.thumbnailUrl && (
                      <img 
                        src={course.thumbnailUrl} 
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-lg object-cover shrink-0 border border-zinc-800/80"
                      />
                    )}
                  </div>

                  {/* Progress Indicator */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-zinc-500 font-medium">Syllabus Completion</span>
                      <span className="text-zinc-300 font-bold">{completedCount} of {totalCount} completed ({percent}%)</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-amber-500 rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-zinc-950/40">
                    <span className="text-[10px] text-zinc-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {course.duration} remaining
                    </span>

                    {nextLessonToStudy && (
                      <button
                        onClick={() => onSelectLesson(nextLessonToStudy)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-zinc-200 hover:text-white text-[11px] font-semibold border border-zinc-700/80 transition-all cursor-pointer"
                      >
                        <span>Resume Lesson</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Completed */}
        <div className="space-y-4" id="profile-section-completed">
          <div className="flex items-center gap-2 border-b border-zinc-850 pb-2">
            <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">Completed Courses</h2>
            <span className="ml-1 text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.2 rounded-full">
              {completedCourses.length}
            </span>
          </div>

          {completedCourses.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-zinc-900/20 border border-dashed border-zinc-800 text-zinc-500 text-xs">
              <CheckCircle2 className="h-6 w-6 mx-auto mb-2 opacity-30 text-indigo-400" />
              <p className="font-semibold text-zinc-400 mb-1">No completed courses yet</p>
              <p className="max-w-md mx-auto text-[11px] text-zinc-500">Upon achieving 100% completions inside a curriculum track, courses will move here and unlock digital certificate options instantly.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedCourses.map(({ course, completedAtDate }) => (
                <div key={course.id} className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" />
                        <span className="text-[10px] text-indigo-400 font-mono font-bold uppercase">Fully Completed</span>
                      </div>
                      <h3 className="text-xs font-bold text-zinc-200 line-clamp-1">{course.title}</h3>
                      <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{course.description}</p>
                    </div>
                    {course.thumbnailUrl && (
                      <img 
                        src={course.thumbnailUrl} 
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-lg object-cover shrink-0 border border-zinc-850"
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-950/40 text-[10px]">
                    <span className="text-zinc-500">Completed on {completedAtDate}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold uppercase tracking-wide">
                      100% Finished
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Certificates */}
        <div className="space-y-4" id="profile-section-certificates">
          <div className="flex items-center gap-2 border-b border-zinc-850 pb-2">
            <Award className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">Earned Academic Certificates</h2>
            <span className="ml-1 text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 rounded-full">
              {certificates.length}
            </span>
          </div>

          {certificates.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-zinc-900/20 border border-dashed border-zinc-800 text-zinc-500 text-xs">
              <Award className="h-6 w-6 mx-auto mb-2 opacity-30 text-emerald-400" />
              <p className="font-semibold text-zinc-400 mb-1">No certificates unlocked</p>
              <p className="max-w-md mx-auto text-[11px] text-zinc-500">Complete all curriculum milestones for any study stream to achieve a verified certificate downloadable in print-ready PDF format.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {certificates.map((cert) => (
                <div key={cert.certId} className="group p-5 rounded-2xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 hover:border-zinc-700 transition-all space-y-4 relative flex flex-col justify-between">
                  <div className="absolute top-3 right-3">
                    <div className="h-7 w-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                      <Award className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[9px] text-zinc-500 font-mono tracking-widest uppercase block leading-none">Verified Diploma</span>
                    <h3 className="text-xs font-bold text-zinc-100 group-hover:text-white transition-colors pr-6 leading-tight">
                      {cert.courseTitle}
                    </h3>
                    <div className="space-y-1 pt-1 font-mono text-[9px] text-zinc-500">
                      <p className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 shrink-0" />
                        <span>Issued: {cert.issueDate}</span>
                      </p>
                      <p className="flex items-center gap-1 truncate">
                        <FileText className="h-3 w-3 shrink-0" />
                        <span>ID: {cert.certId}</span>
                      </p>
                    </div>
                  </div>

                  {/* PDF Download and Preview buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-zinc-850/60">
                    <button
                      onClick={() => setSelectedCert(cert)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-zinc-800 hover:bg-zinc-705 border border-zinc-700 text-zinc-300 hover:text-white transition-all cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Preview</span>
                    </button>
                    
                    <button
                      disabled={downloadingId === cert.certId}
                      onClick={() => handleDownloadPDF(cert)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-all cursor-pointer shadow-sm shadow-indigo-600/10"
                    >
                      {downloadingId === cert.certId ? (
                        <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Download className="h-3 w-3" />
                      )}
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Certificate CSS Preview Modal */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: -15 }}
              className="w-full max-w-4xl rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden relative flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="p-4 border-b border-zinc-850 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-indigo-400" />
                  <h3 className="text-sm font-bold text-zinc-100">Verification Certificate Preview</h3>
                </div>
                <button 
                  onClick={() => setSelectedCert(null)}
                  className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer p-1 rounded-lg bg-zinc-950/40 border border-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Preview Space */}
              <div className="p-6 overflow-y-auto flex-1 flex justify-center items-center bg-zinc-950/40">
                
                {/* CSS Certificate Container */}
                <div className="w-full max-w-[760px] aspect-[1.414/1] bg-[rgb(254,253,250)] text-zinc-950 p-8 rounded-lg border-[10px] border-indigo-600 relative overflow-hidden shadow-2xl flex flex-col justify-between selection:bg-indigo-100 selection:text-indigo-900">
                  {/* Decorative Amber inner line */}
                  <div className="absolute inset-1 border border-amber-600 pointer-events-none" />

                  {/* Decors on Corners */}
                  <div className="absolute top-0 left-0 w-4 h-4 bg-amber-600" />
                  <div className="absolute top-0 right-0 w-4 h-4 bg-amber-600" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 bg-amber-600" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 bg-amber-600" />

                  {/* Header details */}
                  <div className="text-center space-y-1.5 mt-2">
                    <h2 className="text-xl md:text-2xl font-black text-indigo-950 tracking-wide font-sans">CERTIFICATE OF COMPLETION</h2>
                    <p className="text-[8px] md:text-[9px] text-zinc-500 font-semibold tracking-widest font-sans">VERIFIED PROFESSIONAL STUDY SYLLABUS</p>
                  </div>

                  {/* Presentation text */}
                  <div className="text-center space-y-2 my-1">
                    <p className="text-[10px] md:text-[11px] italic text-zinc-500">This credential is proudly awarded to</p>
                    <p className="text-lg md:text-2xl font-extrabold text-indigo-600 font-sans tracking-wide border-b border-amber-500/60 pb-1.5 max-w-[420px] mx-auto uppercase">
                      {user.name}
                    </p>
                  </div>

                  {/* Curriculum Details */}
                  <div className="text-center space-y-2">
                    <p className="text-[10px] text-zinc-600 leading-tight">for successful completion of all industrial coursework modules and lab achievements of</p>
                    <p className="text-sm md:text-lg font-bold text-zinc-950 tracking-tight font-sans leading-none px-4">
                      {selectedCert.courseTitle}
                    </p>
                    <p className="text-[8px] md:text-[9px] text-zinc-400 max-w-[500px] mx-auto leading-relaxed">
                      The curriculum represents a comprehensive study structure encompassing industry-standard systems engineering, reactive viewport composition, accessibility metrics, and validated production-grade architectures.
                    </p>
                  </div>

                  {/* Medallion & Signature block */}
                  <div className="grid grid-cols-3 items-center pt-2">
                    <div className="text-center space-y-1">
                      <div className="border-t border-zinc-400 pt-1.5 max-w-[150px] mx-auto">
                        <p className="text-[8px] md:text-[9px] text-zinc-600 font-sans leading-tight">SkillUp Hub Academic Board</p>
                      </div>
                    </div>

                    <div className="flex justify-center">
                      {/* Medallion */}
                      <div className="h-14 w-14 rounded-full bg-amber-500/10 border-2 border-amber-500 flex flex-col items-center justify-center text-amber-600 font-sans shrink-0">
                        <Sparkles className="h-3 w-3 animate-spin duration-3000" />
                        <span className="text-[6px] font-black tracking-widest leading-none mt-1">VERIFIED</span>
                      </div>
                    </div>

                    <div className="text-center space-y-1">
                      <p className="text-[9px] italic text-indigo-600 font-bold leading-none mb-1">SkillUp Certified</p>
                      <div className="border-t border-zinc-400 pt-1.5 max-w-[150px] mx-auto">
                        <p className="text-[8px] md:text-[9px] text-zinc-600 font-sans leading-tight">Curriculum Delivery Lead</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer metadata */}
                  <div className="text-center space-y-1 mt-1">
                    <p className="text-[7px] md:text-[8px] text-zinc-400 font-mono">VERIFICATION ID: {selectedCert.certId}</p>
                    <p className="text-[8px] text-zinc-500 font-sans leading-none">DATE OF CONFERRAL: {selectedCert.issueDate}</p>
                  </div>

                </div>

              </div>

              {/* Action buttons */}
              <div className="p-4 bg-zinc-950/80 border-t border-zinc-850 flex items-center justify-end gap-3">
                <button 
                  onClick={() => setSelectedCert(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
                >
                  Close Preview
                </button>
                <button 
                  disabled={downloadingId === selectedCert.certId}
                  onClick={() => handleDownloadPDF(selectedCert)}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {downloadingId === selectedCert.certId ? (
                    <span className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>Download print-ready PDF</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
