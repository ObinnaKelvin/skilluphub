import React, { useState, useEffect } from 'react';
import { QuizSubmission, QuizReportSummary, CourseTrack, Quiz } from '../types';
import { api } from '../lib/api';
import { 
  FileSpreadsheet, 
  FileText, 
  Download, 
  Search, 
  Filter, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Eye, 
  Trash2, 
  Users, 
  Award, 
  Clock, 
  Check, 
  Layers, 
  Calendar,
  Sparkles,
  ArrowUpDown,
  FileCheck2,
  TrendingUp,
  Percent
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

interface TestReportsProps {
  courseTracks?: CourseTrack[];
  quizzes?: Quiz[];
}

export default function TestReports({ courseTracks = [], quizzes = [] }: TestReportsProps) {
  const [reportData, setReportData] = useState<QuizReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrack, setSelectedTrack] = useState('all');
  const [selectedQuizId, setSelectedQuizId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'passed' | 'failed'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest' | 'name'>('newest');

  // Selected submission modal
  const [inspectSubmission, setInspectSubmission] = useState<QuizSubmission | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Fetch report data
  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getQuizReports({
        courseName: selectedTrack !== 'all' ? selectedTrack : undefined,
        quizId: selectedQuizId !== 'all' ? selectedQuizId : undefined,
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        q: searchQuery.trim() || undefined
      });
      setReportData(data);
    } catch (err: any) {
      console.error('Failed to fetch test reports:', err);
      setError(err.message || 'Failed to load test taker reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [selectedTrack, selectedQuizId, selectedStatus]);

  // Handle Search on Enter or debounce
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchReports();
  };

  // Delete test record
  const handleDeleteSubmission = async (id: string, candidateName: string, quizTitle: string) => {
    if (!window.confirm(`Are you sure you want to remove the test record for ${candidateName} on "${quizTitle}"?`)) {
      return;
    }

    setError('');
    setSuccess('');
    try {
      await api.deleteQuizReport(id);
      setSuccess(`Test record for ${candidateName} has been deleted.`);
      if (inspectSubmission?.id === id) {
        setInspectSubmission(null);
      }
      await fetchReports();
    } catch (err: any) {
      setError(err.message || 'Failed to delete test taker record.');
    }
  };

  // Sort submissions
  const getSortedSubmissions = (subs: QuizSubmission[]) => {
    return [...subs].sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime();
      }
      if (sortBy === 'highest') {
        return b.percentage - a.percentage;
      }
      if (sortBy === 'lowest') {
        return a.percentage - b.percentage;
      }
      if (sortBy === 'name') {
        return a.userName.localeCompare(b.userName);
      }
      return 0;
    });
  };

  const currentSubmissions = reportData ? getSortedSubmissions(reportData.submissions) : [];

  // ==========================================
  // EXCEL EXPORT (Native .xlsx with SheetJS)
  // ==========================================
  const exportToExcel = () => {
    if (!reportData || currentSubmissions.length === 0) {
      setError('No test taker data available to export.');
      return;
    }

    setIsExportingExcel(true);
    setError('');

    try {
      // Format rows for Excel
      const excelRows = currentSubmissions.map((sub, index) => ({
        '#': index + 1,
        'Submission ID': sub.id,
        'Candidate Name': sub.userName,
        'Candidate Email': sub.userEmail,
        'Course Track': sub.courseName,
        'Quiz Assessment Title': sub.quizTitle,
        'Score Obtained': sub.score,
        'Total Questions': sub.totalQuestions,
        'Score Percentage (%)': `${sub.percentage}%`,
        'Passing Grade Threshold': `${sub.passingScore}%`,
        'Outcome Status': sub.passed ? 'PASSED' : 'FAILED',
        'Time Spent': sub.timeSpent || 'N/A',
        'Date Completed': new Date(sub.completedAt).toLocaleString()
      }));

      // Create Workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelRows);

      // Auto-size columns
      const colWidths = [
        { wch: 4 },  // #
        { wch: 18 }, // Submission ID
        { wch: 22 }, // Candidate Name
        { wch: 26 }, // Candidate Email
        { wch: 32 }, // Course Track
        { wch: 36 }, // Quiz Assessment Title
        { wch: 15 }, // Score Obtained
        { wch: 15 }, // Total Questions
        { wch: 20 }, // Score Percentage
        { wch: 22 }, // Passing Grade
        { wch: 16 }, // Outcome Status
        { wch: 14 }, // Time Spent
        { wch: 22 }  // Date Completed
      ];
      ws['!cols'] = colWidths;

      // Append Summary Sheet
      const summaryData = [
        { 'Report Metric': 'Total Test Submissions', 'Value': reportData.totalSubmissions },
        { 'Report Metric': 'Unique Test Candidates', 'Value': reportData.uniqueTestTakers },
        { 'Report Metric': 'Passed Candidates', 'Value': reportData.passedCount },
        { 'Report Metric': 'Failed Candidates', 'Value': reportData.failedCount },
        { 'Report Metric': 'Overall Pass Rate', 'Value': `${reportData.overallPassRate}%` },
        { 'Report Metric': 'Average Score', 'Value': `${reportData.averageScore}%` },
        { 'Report Metric': 'Highest Score Recorded', 'Value': `${reportData.highestScore}%` },
        { 'Report Metric': 'Lowest Score Recorded', 'Value': `${reportData.lowestScore}%` },
        { 'Report Metric': 'Report Generated Date', 'Value': new Date().toLocaleString() }
      ];
      const wsSummary = XLSX.utils.json_to_sheet(summaryData);
      wsSummary['!cols'] = [{ wch: 28 }, { wch: 24 }];

      XLSX.utils.book_append_sheet(wb, ws, 'Test Takers Roster');
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

      const dateStr = new Date().toISOString().split('T')[0];
      XLSX.writeFile(wb, `SkillUp_Test_Takers_Report_${dateStr}.xlsx`);
      setSuccess('Excel report downloaded successfully (.xlsx).');
    } catch (err: any) {
      console.error('Failed to export Excel:', err);
      setError('Failed to export Excel report.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  // ==========================================
  // PDF EXPORT (High-Fidelity PDF with jsPDF)
  // ==========================================
  const exportToPDF = () => {
    if (!reportData || currentSubmissions.length === 0) {
      setError('No test taker data available to export.');
      return;
    }

    setIsExportingPdf(true);
    setError('');

    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'pt',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 36;
      let y = margin;

      // 1. Header Banner
      doc.setFillColor(15, 23, 42); // Dark slate header
      doc.rect(0, 0, pageWidth, 70, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('SkillUp Hub - Test Takers & Assessment Report', margin, 32);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(203, 213, 225);
      doc.text(`Official Academic Record  |  Generated on: ${new Date().toLocaleString()}`, margin, 52);

      y = 88;

      // 2. Executive Summary Metrics Box
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, pageWidth - margin * 2, 54, 6, 6, 'FD');

      const colW = (pageWidth - margin * 2) / 5;
      
      const metrics = [
        { label: 'Total Candidates', value: `${reportData.totalSubmissions}` },
        { label: 'Unique Takers', value: `${reportData.uniqueTestTakers}` },
        { label: 'Pass Rate', value: `${reportData.overallPassRate}% (${reportData.passedCount} Passed)` },
        { label: 'Average Score', value: `${reportData.averageScore}%` },
        { label: 'Score Range', value: `${reportData.lowestScore}% - ${reportData.highestScore}%` }
      ];

      metrics.forEach((m, i) => {
        const mx = margin + i * colW + 12;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(m.label.toUpperCase(), mx, y + 20);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(m.value, mx, y + 40);
      });

      y += 72;

      // 3. Table Header
      const tableHeaders = [
        { title: '#', x: margin, w: 24 },
        { title: 'Candidate Name', x: margin + 24, w: 120 },
        { title: 'Email', x: margin + 144, w: 140 },
        { title: 'Course Track', x: margin + 284, w: 140 },
        { title: 'Quiz Assessment', x: margin + 424, w: 160 },
        { title: 'Score', x: margin + 584, w: 60 },
        { title: 'Result', x: margin + 644, w: 60 },
        { title: 'Date', x: margin + 704, w: 64 }
      ];

      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin, y, pageWidth - margin * 2, 24, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);

      tableHeaders.forEach((th) => {
        doc.text(th.title, th.x + 4, y + 16);
      });

      y += 24;

      // 4. Table Rows
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);

      currentSubmissions.forEach((sub, idx) => {
        // Page break if needed
        if (y > pageHeight - 50) {
          doc.addPage();
          y = margin;
          // Re-render header row on new page
          doc.setFillColor(241, 245, 249);
          doc.rect(margin, y, pageWidth - margin * 2, 24, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(51, 65, 85);
          tableHeaders.forEach((th) => {
            doc.text(th.title, th.x + 4, y + 16);
          });
          y += 24;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
        }

        // Alternate row fill
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
        }

        // Row border
        doc.setDrawColor(241, 245, 249);
        doc.line(margin, y + 22, pageWidth - margin, y + 22);

        doc.setTextColor(30, 41, 59);

        // #
        doc.text(`${idx + 1}`, tableHeaders[0].x + 4, y + 15);

        // Name
        const safeName = doc.splitTextToSize(sub.userName, 115)[0] || sub.userName;
        doc.text(safeName, tableHeaders[1].x + 4, y + 15);

        // Email
        const safeEmail = doc.splitTextToSize(sub.userEmail, 135)[0] || sub.userEmail;
        doc.setTextColor(71, 85, 105);
        doc.text(safeEmail, tableHeaders[2].x + 4, y + 15);

        // Track
        doc.setTextColor(30, 41, 59);
        const safeTrack = doc.splitTextToSize(sub.courseName, 135)[0] || sub.courseName;
        doc.text(safeTrack, tableHeaders[3].x + 4, y + 15);

        // Quiz
        const safeQuiz = doc.splitTextToSize(sub.quizTitle, 155)[0] || sub.quizTitle;
        doc.text(safeQuiz, tableHeaders[4].x + 4, y + 15);

        // Score
        doc.setFont('helvetica', 'bold');
        doc.text(`${sub.score}/${sub.totalQuestions} (${sub.percentage}%)`, tableHeaders[5].x + 4, y + 15);

        // Status badge
        if (sub.passed) {
          doc.setTextColor(22, 101, 52); // green
          doc.text('PASSED', tableHeaders[6].x + 4, y + 15);
        } else {
          doc.setTextColor(153, 27, 27); // red
          doc.text('FAILED', tableHeaders[6].x + 4, y + 15);
        }

        // Date
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        const formattedDate = new Date(sub.completedAt).toLocaleDateString();
        doc.text(formattedDate, tableHeaders[7].x + 4, y + 15);

        y += 22;
      });

      // 5. Footer Page Numbers
      const pageCount = (doc.internal as any).getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `SkillUp Academy Assessment Portal  |  Page ${i} of ${pageCount}`,
          pageWidth / 2,
          pageHeight - 16,
          { align: 'center' }
        );
      }

      const dateStr = new Date().toISOString().split('T')[0];
      doc.save(`SkillUp_Test_Takers_Report_${dateStr}.pdf`);
      setSuccess('PDF report generated and downloaded successfully.');
    } catch (err: any) {
      console.error('Failed to generate PDF:', err);
      setError('Failed to generate PDF report.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Download Individual Candidate Certificate / Scorecard PDF
  const downloadCandidatePDF = (sub: QuizSubmission) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 40;

      // Header
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, pageWidth, 90, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('OFFICIAL TEST SCORECARD', margin, 42);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(203, 213, 225);
      doc.text('SkillUp Hub Academic Assessment Verification System', margin, 66);

      let y = 120;

      // Candidate Profile Block
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, pageWidth - margin * 2, 85, 8, 8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text(sub.userName, margin + 16, y + 28);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text(`Email: ${sub.userEmail}`, margin + 16, y + 48);
      doc.text(`Candidate Ref ID: ${sub.userId || sub.id}`, margin + 16, y + 66);

      // Outcome badge on right
      if (sub.passed) {
        doc.setFillColor(220, 252, 231);
        doc.setDrawColor(187, 247, 208);
        doc.roundedRect(pageWidth - margin - 110, y + 16, 94, 52, 6, 6, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(22, 101, 52);
        doc.text('PASSED', pageWidth - margin - 63, y + 46, { align: 'center' });
      } else {
        doc.setFillColor(254, 226, 226);
        doc.setDrawColor(254, 202, 202);
        doc.roundedRect(pageWidth - margin - 110, y + 16, 94, 52, 6, 6, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(153, 27, 27);
        doc.text('FAILED', pageWidth - margin - 63, y + 46, { align: 'center' });
      }

      y += 110;

      // Assessment Details
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('Assessment Particulars', margin, y);

      y += 16;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, pageWidth - margin * 2, 140, 8, 8, 'FD');

      const particulars = [
        { label: 'Course Track', val: sub.courseName },
        { label: 'Quiz Title', val: sub.quizTitle },
        { label: 'Score Achieved', val: `${sub.score} out of ${sub.totalQuestions} (${sub.percentage}%)` },
        { label: 'Passing Benchmark', val: `${sub.passingScore}% Required` },
        { label: 'Duration / Time Spent', val: sub.timeSpent || '10 mins' },
        { label: 'Completion Timestamp', val: new Date(sub.completedAt).toLocaleString() }
      ];

      particulars.forEach((p, idx) => {
        const rowY = y + 24 + idx * 19;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(p.label + ':', margin + 16, rowY);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(p.val, margin + 160, rowY);
      });

      y += 170;

      // Official Stamp & Verification Note
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(margin, y, pageWidth - margin * 2, 60, 6, 6, 'F');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        'This document is an electronically authenticated score transcript generated by SkillUp Hub. It serves as verified proof of candidate assessment performance.',
        margin + 14,
        y + 24,
        { maxWidth: pageWidth - margin * 2 - 28 }
      );

      doc.save(`Candidate_Transcript_${sub.userName.replace(/\s+/g, '_')}_${sub.id}.pdf`);
      setSuccess(`Downloaded official scorecard for ${sub.userName}.`);
    } catch (e) {
      console.error('Failed to download candidate scorecard PDF', e);
      setError('Failed to generate candidate scorecard.');
    }
  };

  return (
    <div className="space-y-6" id="test-reports-view">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0 shadow-lg shadow-indigo-500/5">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
              Test Takers & Assessment Reports
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Official Roster
              </span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Comprehensive report logs of all registered individuals and candidates who partook in curriculum test assessments.
            </p>
          </div>
        </div>

        {/* Export Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="btn-export-excel"
            onClick={exportToExcel}
            disabled={isExportingExcel || loading || currentSubmissions.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/15 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
            title="Export full test roster to Microsoft Excel (.xlsx)"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>{isExportingExcel ? 'Exporting...' : 'Export to Excel'}</span>
          </button>

          <button
            id="btn-export-pdf"
            onClick={exportToPDF}
            disabled={isExportingPdf || loading || currentSubmissions.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/15 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
            title="Export structured assessment report as PDF document"
          >
            <FileText className="h-4 w-4" />
            <span>{isExportingPdf ? 'Generating...' : 'Export to PDF'}</span>
          </button>

          <button
            id="btn-refresh-reports"
            onClick={fetchReports}
            disabled={loading}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700/60 transition-all cursor-pointer disabled:opacity-50"
            title="Refresh reports data"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Alert Banners */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2.5" id="reports-error-banner">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs flex items-start gap-2.5" id="reports-success-banner">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Executive Key Metrics Bar */}
      {reportData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="reports-metrics-grid">
          {/* Total Test Attempts */}
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
                Total Test Attempts
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white tracking-tight">{reportData.totalSubmissions}</span>
                <span className="text-[11px] text-zinc-500 font-medium">({reportData.uniqueTestTakers} Students)</span>
              </div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <Users className="h-5 w-5" />
            </div>
          </div>

          {/* Overall Pass Rate */}
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
                Overall Pass Rate
              </span>
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-bold tracking-tight ${reportData.overallPassRate >= 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {reportData.overallPassRate}%
                </span>
                <span className="text-[11px] text-zinc-500 font-medium">
                  ({reportData.passedCount} Passed, {reportData.failedCount} Failed)
                </span>
              </div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <Award className="h-5 w-5" />
            </div>
          </div>

          {/* Average Score */}
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
                Average Score
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white tracking-tight">{reportData.averageScore}%</span>
                <span className="text-[11px] text-zinc-500 font-medium">Mean Performance</span>
              </div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          {/* Highest / Lowest Score Range */}
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
                Score Range
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white tracking-tight">{reportData.highestScore}%</span>
                <span className="text-[11px] text-zinc-500 font-medium">(Low: {reportData.lowestScore}%)</span>
              </div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
              <Percent className="h-5 w-5" />
            </div>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3" id="reports-filters-wrapper">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              id="input-search-reports"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name, email, quiz title, or course track..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/80"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTimeout(fetchReports, 0);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {/* Filter: Course Track */}
          <div className="flex items-center gap-2">
            <select
              id="select-filter-track"
              value={selectedTrack}
              onChange={(e) => setSelectedTrack(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Course Tracks</option>
              {courseTracks.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>

            {/* Filter: Quiz Assessment */}
            <select
              id="select-filter-quiz"
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer max-w-[200px] truncate"
            >
              <option value="all">All Quizzes</option>
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>

            {/* Filter: Status */}
            <select
              id="select-filter-status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Outcomes</option>
              <option value="passed">Passed Only</option>
              <option value="failed">Failed Only</option>
            </select>

            {/* Sort Dropdown */}
            <select
              id="select-sort-reports"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Score</option>
              <option value="lowest">Lowest Score</option>
              <option value="name">Candidate Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Active Filter Chips */}
        {(selectedTrack !== 'all' || selectedQuizId !== 'all' || selectedStatus !== 'all' || searchQuery) && (
          <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/60 text-xs text-zinc-400">
            <span className="text-[11px] font-medium text-zinc-500">Active Filters:</span>
            {selectedTrack !== 'all' && (
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 flex items-center gap-1.5 text-[11px]">
                Track: {selectedTrack}
                <button onClick={() => setSelectedTrack('all')} className="hover:text-white"><X className="h-3 w-3" /></button>
              </span>
            )}
            {selectedQuizId !== 'all' && (
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 flex items-center gap-1.5 text-[11px]">
                Quiz: {quizzes.find(q => q.id === selectedQuizId)?.title || selectedQuizId}
                <button onClick={() => setSelectedQuizId('all')} className="hover:text-white"><X className="h-3 w-3" /></button>
              </span>
            )}
            {selectedStatus !== 'all' && (
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 flex items-center gap-1.5 text-[11px]">
                Status: {selectedStatus.toUpperCase()}
                <button onClick={() => setSelectedStatus('all')} className="hover:text-white"><X className="h-3 w-3" /></button>
              </span>
            )}
            {searchQuery && (
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 flex items-center gap-1.5 text-[11px]">
                Query: "{searchQuery}"
                <button onClick={() => { setSearchQuery(''); fetchReports(); }} className="hover:text-white"><X className="h-3 w-3" /></button>
              </span>
            )}
            <button
              onClick={() => {
                setSelectedTrack('all');
                setSelectedQuizId('all');
                setSelectedStatus('all');
                setSearchQuery('');
              }}
              className="text-[11px] text-indigo-400 hover:underline ml-auto font-medium cursor-pointer"
            >
              Reset All
            </button>
          </div>
        )}
      </div>

      {/* Main Test Takers Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 overflow-hidden" id="reports-table-container">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-indigo-400" />
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Test Taker Records ({currentSubmissions.length})
            </h3>
          </div>
          <span className="text-[11px] text-zinc-500">
            Showing {currentSubmissions.length} of {reportData?.totalSubmissions || 0} attempts
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
            <RefreshCw className="h-6 w-6 animate-spin text-indigo-500 mb-3" />
            <span className="text-xs font-medium">Compiling test taker assessment reports...</span>
          </div>
        ) : currentSubmissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-500 text-center px-4">
            <div className="h-12 w-12 rounded-2xl bg-zinc-800/80 flex items-center justify-center text-zinc-400 mb-3">
              <Users className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-zinc-300 mb-1">No Test Taker Records Found</h4>
            <p className="text-xs text-zinc-500 max-w-sm">
              {searchQuery || selectedTrack !== 'all' || selectedStatus !== 'all'
                ? 'No test attempts matched your active search query or filter selection.'
                : 'No test attempts have been logged yet. Candidates taking quizzes will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/60 text-zinc-400 font-semibold">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Quiz & Course Track</th>
                  <th className="py-3.5 px-4">Score & Performance</th>
                  <th className="py-3.5 px-4">Outcome</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Date Completed</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {currentSubmissions.map((sub) => {
                  const initial = sub.userName ? sub.userName.charAt(0).toUpperCase() : 'S';
                  return (
                    <tr 
                      key={sub.id} 
                      className="hover:bg-zinc-800/40 transition-colors group"
                      id={`report-row-${sub.id}`}
                    >
                      {/* Candidate Name & Email */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0">
                            {initial}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-zinc-200 group-hover:text-white transition-colors">
                              {sub.userName}
                            </span>
                            <span className="text-[11px] text-zinc-500 font-mono">
                              {sub.userEmail}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Quiz & Course Track */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex flex-col">
                          <span className="font-medium text-zinc-200 line-clamp-1">
                            {sub.quizTitle}
                          </span>
                          <span className="text-[10px] text-indigo-400 font-medium line-clamp-1 mt-0.5">
                            {sub.courseName}
                          </span>
                        </div>
                      </td>

                      {/* Score & Progress */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 w-32">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-zinc-200">{sub.score} / {sub.totalQuestions}</span>
                            <span className={sub.passed ? 'text-emerald-400' : 'text-rose-400'}>
                              {sub.percentage}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${sub.passed ? 'bg-emerald-500' : 'bg-rose-500'}`}
                              style={{ width: `${Math.min(100, sub.percentage)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Status Outcome Badge */}
                      <td className="py-3.5 px-4">
                        {sub.passed ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <Check className="h-3 w-3" />
                            PASSED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            <X className="h-3 w-3" />
                            FAILED
                          </span>
                        )}
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-4 text-zinc-400 text-xs">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-zinc-500" />
                          <span>{sub.timeSpent || '10 mins'}</span>
                        </div>
                      </td>

                      {/* Date Completed */}
                      <td className="py-3.5 px-4 text-zinc-400 text-xs">
                        <div className="flex flex-col">
                          <span>{new Date(sub.completedAt).toLocaleDateString()}</span>
                          <span className="text-[10px] text-zinc-500 font-mono">
                            {new Date(sub.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            id={`btn-inspect-sub-${sub.id}`}
                            onClick={() => setInspectSubmission(sub)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Inspect Test Breakdown"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          <button
                            id={`btn-cert-sub-${sub.id}`}
                            onClick={() => downloadCandidatePDF(sub)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                            title="Download Candidate Scorecard PDF"
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          <button
                            id={`btn-del-sub-${sub.id}`}
                            onClick={() => handleDeleteSubmission(sub.id, sub.userName, sub.quizTitle)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete Test Record"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect Candidate Submission Modal */}
      <AnimatePresence>
        {inspectSubmission && (
          <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl my-8"
              id="inspect-submission-modal"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-zinc-800 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                    inspectSubmission.passed 
                      ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                      : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                  }`}>
                    {inspectSubmission.passed ? <Award className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-white">
                        {inspectSubmission.userName}
                      </h3>
                      {inspectSubmission.passed ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          PASSED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          FAILED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">
                      {inspectSubmission.userEmail}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setInspectSubmission(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 text-xs text-zinc-300 max-h-[70vh] overflow-y-auto">
                {/* Key Particulars Box */}
                <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-zinc-950 border border-zinc-800/80">
                  <div>
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider block">
                      Assessment
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 mt-0.5 block line-clamp-1">
                      {inspectSubmission.quizTitle}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider block">
                      Course Track
                    </span>
                    <span className="text-xs font-semibold text-indigo-400 mt-0.5 block line-clamp-1">
                      {inspectSubmission.courseName}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider block">
                      Score Achieved
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 mt-0.5 block">
                      {inspectSubmission.score} / {inspectSubmission.totalQuestions} ({inspectSubmission.percentage}%)
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider block">
                      Pass Threshold
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 mt-0.5 block">
                      {inspectSubmission.passingScore}% Required
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider block">
                      Duration
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 mt-0.5 block">
                      {inspectSubmission.timeSpent || '10 mins'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider block">
                      Submission Date
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 mt-0.5 block">
                      {new Date(inspectSubmission.completedAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Performance Visualizer */}
                <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-zinc-300">Grade Mastery Bar</span>
                    <span className={inspectSubmission.passed ? 'text-emerald-400' : 'text-rose-400'}>
                      {inspectSubmission.percentage}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        inspectSubmission.passed ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, inspectSubmission.percentage)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-zinc-500 block">
                    {inspectSubmission.passed 
                      ? 'The candidate met the threshold requirements and successfully earned curriculum completion.'
                      : 'The candidate did not meet the passing grade threshold on this attempt.'}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => downloadCandidatePDF(inspectSubmission)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all cursor-pointer shadow-md shadow-indigo-600/15"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Scorecard PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectSubmission(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
