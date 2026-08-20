import React, { useState, useRef } from 'react';
import { ExcelUserRow, BulkUploadUserResponse } from '../types';
import { api } from '../lib/api';
import { 
  FileSpreadsheet, 
  Download, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Trash2, 
  Eye, 
  EyeOff, 
  UserCheck, 
  FileCheck, 
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Users,
  ShieldCheck,
  GraduationCap
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface ExcelUserUploadProps {
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onUsersAdded: () => void;
}

export default function ExcelUserUpload({ onSuccess, onError, onUsersAdded }: ExcelUserUploadProps) {
  const [parsedRows, setParsedRows] = useState<ExcelUserRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Download official Excel sample template with exact requested headers
  const handleDownloadTemplate = () => {
    try {
      const templateData = [
        {
          'Full Name': 'Sarah Jenkins',
          'Account Role': 'student',
          'Email Address': 'sarah.jenkins@apex.edu',
          'Secure Password': 'Password2026!'
        },
        {
          'Full Name': 'David K. Miller',
          'Account Role': 'student',
          'Email Address': 'david.miller@apex.edu',
          'Secure Password': 'StudentPass123'
        },
        {
          'Full Name': 'Prof. Angela Vance',
          'Account Role': 'instructor',
          'Email Address': 'angela.vance@apex.edu',
          'Secure Password': 'InstructorSecureKey'
        },
        {
          'Full Name': 'Marcus Chen',
          'Account Role': 'student',
          'Email Address': 'marcus.chen@apex.edu',
          'Secure Password': 'Passcode2026#'
        }
      ];

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(templateData);

      // Set explicit column widths
      ws['!cols'] = [
        { wch: 24 }, // Full Name
        { wch: 18 }, // Account Role
        { wch: 30 }, // Email Address
        { wch: 22 }  // Secure Password
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'User Accounts Import');
      XLSX.writeFile(wb, 'Apex_Users_Upload_Template.xlsx');
      onSuccess('Sample template "Apex_Users_Upload_Template.xlsx" downloaded successfully.');
    } catch (e: any) {
      console.error('Template generation failed:', e);
      onError('Failed to generate sample Excel template.');
    }
  };

  // 2. Process file (Excel / CSV)
  const processExcelFile = (file: File) => {
    if (!file) return;

    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

    if (!validExtensions.includes(fileExt)) {
      onError('Please upload a valid Microsoft Excel (.xlsx, .xls) or CSV (.csv) file.');
      return;
    }

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        if (workbook.SheetNames.length === 0) {
          onError('The uploaded Excel workbook contains no sheets.');
          return;
        }

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // Parse JSON rows
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          onError('The uploaded spreadsheet contains no data rows.');
          setParsedRows([]);
          return;
        }

        const seenEmails = new Set<string>();
        const formattedRows: ExcelUserRow[] = rawJson.map((row: any, idx: number) => {
          // Normalize header key access (case-insensitive & whitespace-trimmed)
          const keys = Object.keys(row);
          const getKeyVal = (targetNames: string[]) => {
            for (const key of keys) {
              const cleanedKey = key.trim().toLowerCase().replace(/[\s_-]+/g, '');
              for (const target of targetNames) {
                const cleanedTarget = target.trim().toLowerCase().replace(/[\s_-]+/g, '');
                if (cleanedKey === cleanedTarget) {
                  return String(row[key] || '').trim();
                }
              }
            }
            return '';
          };

          const fullName = getKeyVal(['Full Name', 'fullName', 'Name', 'Student Name', 'User Name', 'Fullname']);
          const rawRole = getKeyVal(['Account Role', 'accountRole', 'Role', 'User Role', 'Account Type']).toLowerCase();
          const emailAddress = getKeyVal(['Email Address', 'emailAddress', 'Email', 'User Email', 'Mail']).toLowerCase();
          const securePassword = getKeyVal(['Secure Password', 'securePassword', 'Password', 'Passcode', 'Pass', 'Default Password']);

          // Role normalization
          let accountRole: 'student' | 'instructor' = 'student';
          if (rawRole.includes('instruct') || rawRole === 'teacher' || rawRole === 'admin' || rawRole === 'staff') {
            accountRole = 'instructor';
          }

          // Row validation
          let status: 'valid' | 'invalid' = 'valid';
          let validationError = '';

          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

          if (!fullName) {
            status = 'invalid';
            validationError = 'Missing "Full Name"';
          } else if (!emailAddress) {
            status = 'invalid';
            validationError = 'Missing "Email Address"';
          } else if (!emailRegex.test(emailAddress)) {
            status = 'invalid';
            validationError = 'Invalid email address format';
          } else if (seenEmails.has(emailAddress)) {
            status = 'invalid';
            validationError = 'Duplicate email within spreadsheet';
          } else if (!securePassword) {
            status = 'invalid';
            validationError = 'Missing "Secure Password"';
          } else if (securePassword.length < 4) {
            status = 'invalid';
            validationError = 'Password too short (min 4 chars)';
          }

          if (emailAddress) {
            seenEmails.add(emailAddress);
          }

          return {
            fullName,
            accountRole,
            emailAddress,
            securePassword,
            status,
            validationError
          };
        });

        setParsedRows(formattedRows);

        const validCount = formattedRows.filter((r) => r.status === 'valid').length;
        const invalidCount = formattedRows.length - validCount;

        if (invalidCount > 0) {
          onError(`Spreadsheet parsed: ${validCount} valid row(s), ${invalidCount} invalid row(s) flagged for review.`);
        } else {
          onSuccess(`Successfully loaded ${validCount} user accounts from "${file.name}". Ready for database insertion.`);
        }
      } catch (err: any) {
        console.error('Failed to parse Excel file:', err);
        onError('Failed to parse Excel file. Please ensure it is a valid .xlsx or .csv spreadsheet.');
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // 3. File Input Change Handler
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processExcelFile(file);
    }
  };

  // 4. Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processExcelFile(file);
    }
  };

  // 5. Remove single row from preview
  const handleRemoveRow = (indexToRemove: number) => {
    setParsedRows((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // 6. Clear all
  const handleClearAll = () => {
    setParsedRows([]);
    setFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 7. Submit to Database API
  const handleUploadToDatabase = async () => {
    const validRows = parsedRows.filter((r) => r.status === 'valid');

    if (validRows.length === 0) {
      onError('No valid user accounts available to upload.');
      return;
    }

    setIsUploading(true);

    try {
      const payloadUsers = validRows.map((r) => ({
        fullName: r.fullName,
        emailAddress: r.emailAddress,
        accountRole: r.accountRole,
        securePassword: r.securePassword
      }));

      const res: BulkUploadUserResponse = await api.bulkUploadUsers(payloadUsers);

      if (res.failedCount > 0 && res.createdCount === 0) {
        onError(`Upload failed: ${res.errors.map((e) => e.error).join(', ')}`);
      } else {
        onSuccess(
          `Success: ${res.createdCount} user account(s) inserted into the database.${
            res.failedCount > 0 ? ` (${res.failedCount} existing or duplicate accounts skipped)` : ''
          }`
        );
        onUsersAdded();
        handleClearAll();
      }
    } catch (err: any) {
      console.error('Bulk upload error:', err);
      onError(err.message || 'Failed to complete user database upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.status === 'valid').length;
  const invalidCount = parsedRows.filter((r) => r.status === 'invalid').length;

  const filteredDisplayRows = parsedRows.filter((r) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.emailAddress.toLowerCase().includes(q) ||
      r.accountRole.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6" id="excel-user-upload-panel">
      {/* Header Info & Template Download */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-zinc-950 border border-zinc-850">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-semibold text-zinc-100">
              Bulk User Enrollment via Excel
            </h4>
          </div>
          <p className="text-xs text-zinc-400">
            Import multiple students or instructors simultaneously into the database using a standardized Excel workbook.
          </p>
        </div>

        <button
          type="button"
          id="btn-download-excel-template"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-750 text-zinc-200 hover:text-white text-xs font-semibold transition-all cursor-pointer shadow-sm shrink-0 active:scale-[0.98]"
        >
          <Download className="h-4 w-4 text-emerald-400" />
          <span>Download Excel Template (.xlsx)</span>
        </button>
      </div>

      {/* Required Columns Spec Box */}
      <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-2">
        <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
          Required Excel Spreadsheet Columns:
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold flex items-center justify-center font-mono">
              1
            </span>
            <div>
              <span className="text-xs font-bold text-zinc-200 block">Full Name</span>
              <span className="text-[10px] text-zinc-500">e.g. Sarah Jenkins</span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold flex items-center justify-center font-mono">
              2
            </span>
            <div>
              <span className="text-xs font-bold text-zinc-200 block">Account Role</span>
              <span className="text-[10px] text-zinc-500">"student" or "instructor"</span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold flex items-center justify-center font-mono">
              3
            </span>
            <div>
              <span className="text-xs font-bold text-zinc-200 block">Email Address</span>
              <span className="text-[10px] text-zinc-500">Unique login address</span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="h-5 w-5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold flex items-center justify-center font-mono">
              4
            </span>
            <div>
              <span className="text-xs font-bold text-zinc-200 block">Secure Password</span>
              <span className="text-[10px] text-zinc-500">Initial user password</span>
            </div>
          </div>
        </div>
      </div>

      {/* Drag & Drop File Upload Zone */}
      <div
        id="excel-dropzone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-8 transition-all flex flex-col items-center justify-center gap-3 cursor-pointer text-center ${
          isDragging
            ? 'border-emerald-500 bg-emerald-500/5 scale-[1.005]'
            : 'border-zinc-750 hover:border-zinc-600 bg-zinc-950/70 hover:bg-zinc-950'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx, .xls, .csv"
          onChange={handleFileInputChange}
          className="hidden"
          id="excel-file-input"
        />

        <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/5">
          <Upload className="h-6 w-6" />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-zinc-200">
            {fileName ? (
              <span className="text-emerald-400 font-mono">Selected: {fileName}</span>
            ) : (
              <span>Drag & drop your Excel spreadsheet here, or <span className="text-indigo-400 underline">browse files</span></span>
            )}
          </p>
          <p className="text-xs text-zinc-500">
            Supported formats: Microsoft Excel (.xlsx, .xls) and CSV (.csv)
          </p>
        </div>
      </div>

      {/* Parsed Rows Preview & Validation Matrix */}
      {parsedRows.length > 0 && (
        <div className="space-y-4 rounded-2xl bg-zinc-950 border border-zinc-800 p-5" id="excel-preview-container">
          {/* Summary Metric Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200">
                <Users className="h-4 w-4 text-zinc-400" />
                <span>{parsedRows.length} Total Users</span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{validCount} Ready to Insert</span>
              </div>

              {invalidCount > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-400">
                  <AlertCircle className="h-4 w-4" />
                  <span>{invalidCount} Errors (Skipped)</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showPasswords ? 'Hide Passwords' : 'Show Passwords'}</span>
              </button>

              <button
                type="button"
                onClick={handleClearAll}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-red-500/10 border border-zinc-800 hover:border-red-500/30 text-zinc-400 hover:text-red-400 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Table of Parsed Users */}
          <div className="overflow-x-auto rounded-xl border border-zinc-850 max-h-[360px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-zinc-900 text-zinc-400 font-semibold border-b border-zinc-800 z-10">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3">Account Role</th>
                  <th className="py-2.5 px-3">Email Address</th>
                  <th className="py-2.5 px-3">Secure Password</th>
                  <th className="py-2.5 px-3">Verification</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850 bg-zinc-950">
                {filteredDisplayRows.map((row, idx) => {
                  const isValid = row.status === 'valid';
                  return (
                    <tr
                      key={idx}
                      className={`hover:bg-zinc-900/60 transition-colors ${
                        !isValid ? 'bg-rose-500/5' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 text-zinc-500 font-mono text-[11px]">
                        {idx + 1}
                      </td>

                      <td className="py-2.5 px-3 font-semibold text-zinc-200">
                        {row.fullName || <span className="text-rose-400 italic">Empty</span>}
                      </td>

                      <td className="py-2.5 px-3">
                        {row.accountRole === 'instructor' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            <ShieldCheck className="h-3 w-3" />
                            Instructor
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <GraduationCap className="h-3 w-3" />
                            Student
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-zinc-300 font-mono text-[11px]">
                        {row.emailAddress || <span className="text-rose-400 italic">Empty</span>}
                      </td>

                      <td className="py-2.5 px-3 font-mono text-zinc-400 text-[11px]">
                        {showPasswords ? (
                          row.securePassword || <span className="text-rose-400 italic">Missing</span>
                        ) : (
                          '••••••••'
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        {isValid ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            <CheckCircle2 className="h-3 w-3" />
                            Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20" title={row.validationError}>
                            <AlertCircle className="h-3 w-3" />
                            {row.validationError}
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Remove from batch"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Database Upload CTA Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
            <span className="text-xs text-zinc-400">
              Only verified rows ({validCount}) will be inserted into the database. Duplicate emails will be automatically prevented.
            </span>

            <button
              type="button"
              id="btn-submit-excel-users"
              onClick={handleUploadToDatabase}
              disabled={isUploading || validCount === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] shrink-0"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Enrolling Users...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span>Upload {validCount} Users to Database</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
