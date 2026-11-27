import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Upload, FileSpreadsheet, Loader2, CheckCircle, Plus, Trash2, Table2, Download } from "lucide-react";
import * as XLSX from "xlsx";
import SubmissionDeadlineCountdown, { type SubmissionSetting } from "@/components/SubmissionDeadlineCountdown";
import { downloadResultTemplate } from "@/lib/resultTemplate";
import { parseBroadsheet, summarize, type Candidate } from "@/lib/broadsheet";


interface ResultRow {
  student_name: string;
  subject: string;
  marks: string;
  grade: string;
}

const emptyRow = (): ResultRow => ({ student_name: "", subject: "", marks: "", grade: "" });

const gradeFor = (marks: string) => {
  const n = Number(marks);
  if (!marks || Number.isNaN(n)) return "";
  if (n >= 80) return "A";
  if (n >= 65) return "B";
  if (n >= 50) return "C";
  if (n >= 35) return "D";
  return "F";
};


export default function ResultsSubmissionPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"upload" | "typed">("upload");
  const [rows, setRows] = useState<ResultRow[]>([emptyRow(), emptyRow(), emptyRow()]);

  const [deadlineSetting, setDeadlineSetting] = useState<SubmissionSetting | null>(null);
  const { toast } = useToast();
  const [schools, setSchools] = useState<{ id: string; school_name: string; region: string }[]>([]);
  const [preview, setPreview] = useState<Candidate[] | null>(null);
  const [previewErrors, setPreviewErrors] = useState<string[]>([]);

  useEffect(() => {
    (supabase.rpc as any)("get_public_schools").then(({ data }: any) => {
      const list = (data || []).slice().sort((a: any, b: any) => a.school_name.localeCompare(b.school_name));
      setSchools(list);
    });
  }, []);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("submission_settings")
        .select("id, deadline, is_enabled, block_after_deadline, message")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) setDeadlineSetting(data as SubmissionSetting);
    };
    load();
  }, []);

  // is_enabled is the master switch: OFF = submissions closed entirely
  const acceptingEnabled = deadlineSetting ? deadlineSetting.is_enabled : true;
  const deadlinePassed = deadlineSetting
    ? new Date(deadlineSetting.deadline).getTime() <= Date.now()
    : false;
  const isLocked =
    !acceptingEnabled ||
    (Boolean(deadlineSetting?.block_after_deadline) && deadlinePassed);
  const isExpired = !acceptingEnabled || deadlinePassed;

  const [formData, setFormData] = useState({
    schoolName: "",
    teacherName: "",
    teacherEmail: "",
    teacherPhone: "",
    seriesNumber: "",
    notes: "",
  });

  const downloadTemplate = async () => {
    const typedName = formData.schoolName.trim();
    let studentCount = 50;
    let averageDivisor = 2;
    let matchedName = typedName;

    if (typedName) {
      const { data } = await supabase
        .from("result_templates")
        .select("school_name, student_count, average_divisor")
        .ilike("school_name", `%${typedName}%`)
        .limit(1)
        .maybeSingle();
      if (data) {
        studentCount = data.student_count;
        averageDivisor = Number(data.average_divisor);
        matchedName = data.school_name;
      }
    }

    downloadResultTemplate({
      schoolName: matchedName,
      studentCount,
      averageDivisor,
      seriesNumber: formData.seriesNumber || undefined,
    });

    toast({
      title: "Template downloaded",
      description: `${studentCount} student rows, average = Total ÷ ${averageDivisor}. Fill it in offline, then upload it here.`,
    });
  };


  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (index: number) =>
    setRows((prev) => (prev.length === 1 ? [emptyRow()] : prev.filter((_, i) => i !== index)));

  const updateRow = (index: number, field: keyof ResultRow, value: string) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, [field]: value };
        if (field === "marks") next.grade = gradeFor(value);
        return next;
      })
    );
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const text = e.clipboardData.getData("text/plain");
    if (!text || !/[\t\n]/.test(text)) return;
    e.preventDefault();
    const parsed = text
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => {
        const [student_name = "", subject = "", marks = "", grade = ""] = line.split("\t");
        const m = marks.trim();
        return {
          student_name: student_name.trim(),
          subject: subject.trim(),
          marks: m,
          grade: grade.trim() || gradeFor(m),
        };
      });
    if (parsed.length === 0) return;
    setRows((prev) => {
      const next = [...prev];
      parsed.forEach((row, i) => {
        next[index + i] = row;
      });
      return next;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(null);
    setPreviewErrors([]);
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      toast({ title: "Use the Excel template", description: "Only the official Excel template (.xlsx) or CSV can be submitted.", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please upload a file smaller than 10MB", variant: "destructive" });
      return;
    }
    setSelectedFile(file);
    try {
      const list = parseBroadsheet(await file.arrayBuffer());
      const errs: string[] = [];
      if (list.length === 0) errs.push("No candidates found. Make sure you used the official template and filled the Candidate Full Name column.");
      list.forEach((c) => {
        [["Geography 1", c.geo1], ["Geography 2", c.geo2]].forEach(([label, v]) => {
          if (v !== null && ((v as number) < 0 || (v as number) > 100)) errs.push(`No. ${c.no} ${c.name}: ${label} mark ${v} is outside 0–100.`);
        });
        if (c.sex && c.sex !== "F" && c.sex !== "M") errs.push(`No. ${c.no} ${c.name}: Sex must be F or M.`);
      });
      setPreview(list);
      setPreviewErrors(errs.slice(0, 20));
    } catch {
      setPreview([]);
      setPreviewErrors(["This file could not be read. Download the template again and copy your marks into it."]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLocked) {
      toast({
        title: "Submissions closed",
        description: "The deadline has passed. The system is no longer accepting results.",
        variant: "destructive",
      });
      return;
    }

    const filledRows = rows.filter((r) => r.student_name.trim() !== "");

    if (mode === "upload" && !selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }

    if (mode === "upload" && (!preview || preview.length === 0 || previewErrors.length > 0)) {
      toast({ title: "Fix the file first", description: "Correct the problems listed under the file, then upload it again.", variant: "destructive" });
      return;
    }

    if (mode === "typed" && filledRows.length === 0) {
      toast({
        title: "No results entered",
        description: "Add at least one student row before submitting",
        variant: "destructive",
      });
      return;
    }

    if (!formData.schoolName || !formData.teacherName || !formData.teacherPhone || !formData.seriesNumber) {
      toast({
        title: "Missing required fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      let fileUrl: string | null = null;
      let fileNameValue: string | null = null;

      if (mode === "upload" && selectedFile) {
        // Upload file to storage
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Date.now()}-${formData.schoolName.replace(/\s+/g, '_')}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('result-submissions')
          .upload(fileName, selectedFile);

        if (uploadError) throw uploadError;

        // Get file URL
        const { data: urlData } = supabase.storage
          .from('result-submissions')
          .getPublicUrl(fileName);

        fileUrl = urlData.publicUrl;
        fileNameValue = selectedFile.name;
      }

      // Save submission record
      const { data: inserted, error: insertError } = await supabase
        .from('result_submissions')
        .insert({
          school_name: formData.schoolName,
          teacher_name: formData.teacherName,
          teacher_email: formData.teacherEmail || null,
          teacher_phone: formData.teacherPhone,
          series_number: parseInt(formData.seriesNumber),
          file_url: fileUrl,
          file_name: fileNameValue,
          source: mode,
          notes: formData.notes || null,
        })
        .select('id')
        .single();

      if (insertError) throw insertError;

      if (mode === "typed" && inserted) {
        const { error: rowsError } = await supabase
          .from('result_submission_rows')
          .insert(
            filledRows.map((r, index) => ({
              submission_id: inserted.id,
              student_name: r.student_name.trim(),
              subject: r.subject.trim() || null,
              marks: r.marks === "" ? null : Number(r.marks),
              grade: r.grade.trim() || gradeFor(r.marks) || null,
              position: index + 1,
            }))
          );
        if (rowsError) throw rowsError;
      }



      setIsSuccess(true);
      toast({
        title: "Results submitted successfully!",
        description: "Your results have been uploaded and will be reviewed by admin.",
      });

    } catch (error: any) {
      console.error("Submission error:", error);
      toast({
        title: "Submission failed",
        description: error.message || "Failed to submit results. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background py-12">
        <div className="container mx-auto px-4 max-w-lg">
          <Card className="text-center">
            <CardContent className="pt-8 pb-8">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Submission Successful!</h2>
              <p className="text-muted-foreground mb-6">
                Your results have been uploaded and will be reviewed by the admin team.
              </p>
              <Button onClick={() => {
                setIsSuccess(false);
                setSelectedFile(null);
                setRows([emptyRow(), emptyRow(), emptyRow()]);

                setFormData({
                  schoolName: "",
                  teacherName: "",
                  teacherEmail: "",
                  teacherPhone: "",
                  seriesNumber: "",
                  notes: "",
                });
              }}>
                Submit Another
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Submit Results</h1>
          <p className="text-muted-foreground">
            Teachers can upload exam results for their schools here
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Results Submission Form
            </CardTitle>
            <CardDescription>
              Upload your results as Excel, PDF, Word, or CSV file
            </CardDescription>
          </CardHeader>
          <CardContent>
            {deadlineSetting && (
              <SubmissionDeadlineCountdown setting={deadlineSetting} expired={isExpired} />
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="schoolName">School Name *</Label>
                  <Select value={formData.schoolName} onValueChange={(value) => setFormData({ ...formData, schoolName: value })}>
                    <SelectTrigger id="schoolName"><SelectValue placeholder="Select your registered school" /></SelectTrigger>
                    <SelectContent>
                      {schools.map((sc) => (
                        <SelectItem key={sc.id} value={sc.school_name}>{sc.school_name} ({sc.region})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="seriesNumber">Series Number *</Label>
                  <Select
                    value={formData.seriesNumber}
                    onValueChange={(value) => setFormData({ ...formData, seriesNumber: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select series" />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          Series {num}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="teacherName">Teacher Name *</Label>
                  <Input
                    id="teacherName"
                    value={formData.teacherName}
                    onChange={(e) => setFormData({ ...formData, teacherName: e.target.value })}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="teacherPhone">Phone Number *</Label>
                  <Input
                    id="teacherPhone"
                    type="tel"
                    value={formData.teacherPhone}
                    onChange={(e) => setFormData({ ...formData, teacherPhone: e.target.value })}
                    placeholder="e.g., 0712345678"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="teacherEmail">Email (Optional)</Label>
                <Input
                  id="teacherEmail"
                  type="email"
                  value={formData.teacherEmail}
                  onChange={(e) => setFormData({ ...formData, teacherEmail: e.target.value })}
                  placeholder="Enter your email address"
                />
              </div>

              <div className="space-y-3">
                  <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3">
                    <p className="text-sm font-medium">Recommended for schools with slow internet</p>
                    <ol className="text-sm text-muted-foreground list-decimal pl-5 space-y-1">
                      <li>Select your school and series above, then download the template.</li>
                      <li>Fill only candidate name, sex, Geography 1 and Geography 2. Total, average and grade fill themselves.</li>
                      <li>Come back and upload the filled file — one file per school.</li>
                    </ol>
                    <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
                      <Download className="h-4 w-4 mr-2" /> Download Excel template
                    </Button>
                  </div>
                  <Label htmlFor="file">Results File *</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                    <input
                      id="file"
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label htmlFor="file" className="cursor-pointer">
                      <Upload className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                      {selectedFile ? (
                        <p className="text-sm text-foreground font-medium">{selectedFile.name}</p>
                      ) : (
                        <>
                          <p className="text-sm text-muted-foreground">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Official Excel template only (max 10MB)
                          </p>
                        </>
                      )}
                    </label>
                  </div>
              </div>


              {preview && (
                <div className="rounded-lg border border-border p-4 space-y-3">
                  {(() => {
                    const sm = summarize(preview);
                    return (
                      <p className="text-sm">
                        <span className="font-semibold">File check:</span> {preview.length} candidates · {sm.sat} sat · {sm.absent} absent
                        {sm.average !== null && <> · school average {sm.average}</>}
                      </p>
                    );
                  })()}
                  {previewErrors.length > 0 ? (
                    <ul className="text-sm text-destructive list-disc pl-5 space-y-1">
                      {previewErrors.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  ) : (
                    <div className="max-h-64 overflow-auto border border-border">
                      <table className="w-full text-xs">
                        <thead className="bg-muted sticky top-0"><tr>{["No.", "Name", "Sex", "Geo 1", "Geo 2", "Total", "Avg", "Grade"].map((h) => <th key={h} className="px-2 py-1 text-left font-semibold">{h}</th>)}</tr></thead>
                        <tbody>
                          {preview.map((c, i) => (
                            <tr key={i} className="border-t border-border">
                              <td className="px-2 py-1">{c.no}</td><td className="px-2 py-1">{c.name}</td><td className="px-2 py-1">{c.sex}</td>
                              <td className="px-2 py-1">{c.geo1 ?? "-"}</td><td className="px-2 py-1">{c.geo2 ?? "-"}</td>
                              <td className="px-2 py-1">{c.total ?? "-"}</td><td className="px-2 py-1">{c.average ?? "-"}</td><td className="px-2 py-1 font-semibold">{c.grade}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Any additional information about the results..."
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting || isLocked}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLocked ? "Submissions Closed" : isSubmitting ? "Submitting..." : "Submit Results"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}