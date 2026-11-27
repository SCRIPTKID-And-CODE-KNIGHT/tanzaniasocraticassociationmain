import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import { ArrowLeft, Download, GraduationCap, School, Upload, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Kind = "student" | "teacher" | "school";
type Award = { label: string; title: string; subtitle: string; intro: string; body: (s: string, d: string) => string };

const EX = (s: string, d: string) => `the TASSA Advanced Level Geography ${s} Examination conducted on ${d}`;

const AWARDS: Record<Kind, Award[]> = {
  student: [
    { label: "Appreciation", title: "CERTIFICATE", subtitle: "OF APPRECIATION", intro: "This certificate is proudly presented to",
      body: (s, d) => `in recognition of outstanding academic performance in ${EX(s, d)}. Your dedication and hard work are highly commended.` },
    { label: "Best candidate (merit)", title: "CERTIFICATE", subtitle: "OF ACADEMIC MERIT", intro: "This certificate is proudly awarded to",
      body: (s, d) => `in recognition of distinguished achievement as one of the best performing candidates in ${EX(s, d)}.` },
    { label: "Distinction (Grade A)", title: "CERTIFICATE", subtitle: "OF DISTINCTION", intro: "This certificate is proudly awarded to",
      body: (s, d) => `for attaining a Grade A with distinction in ${EX(s, d)}.` },
    { label: "Subject excellence", title: "CERTIFICATE", subtitle: "OF SUBJECT EXCELLENCE", intro: "This certificate is proudly awarded to",
      body: (s, d) => `for the highest mark in a Geography paper in ${EX(s, d)}.` },
    { label: "Most improved", title: "CERTIFICATE", subtitle: "OF COMMENDABLE IMPROVEMENT", intro: "This certificate is proudly presented to",
      body: (s, d) => `in recognition of remarkable improvement in performance in ${EX(s, d)}.` },
    { label: "Participation", title: "CERTIFICATE", subtitle: "OF PARTICIPATION", intro: "This is to certify that",
      body: (s, d) => `was a registered candidate and sat ${EX(s, d)}.` },
  ],
  teacher: [
    { label: "Best teacher", title: "CERTIFICATE", subtitle: "OF TEACHING EXCELLENCE", intro: "This certificate is proudly awarded to",
      body: (s, d) => `in recognition of distinguished teaching, dedicated mentorship and outstanding candidate performance in ${EX(s, d)}.` },
    { label: "Examination service", title: "CERTIFICATE", subtitle: "OF SERVICE & SUPERVISION", intro: "This certificate is presented to",
      body: (s, d) => `in grateful appreciation of integrity and service in the supervision and coordination of ${EX(s, d)}.` },
    { label: "Appreciation", title: "CERTIFICATE", subtitle: "OF APPRECIATION", intro: "This certificate is proudly presented to",
      body: (s, d) => `in appreciation of valuable contribution and commitment to ${EX(s, d)}.` },
  ],
  school: [
    { label: "Appreciation & merit", title: "CERTIFICATE", subtitle: "OF APPRECIATION & MERIT", intro: "This certificate is proudly awarded to",
      body: (s, d) => `in recognition of excellent institutional performance and commitment to academic excellence in ${EX(s, d)}.` },
    { label: "Best performing school", title: "CERTIFICATE", subtitle: "OF INSTITUTIONAL EXCELLENCE", intro: "This certificate is proudly awarded to",
      body: (s, d) => `for distinguished performance as one of the best performing schools in ${EX(s, d)}.` },
    { label: "Participation", title: "CERTIFICATE", subtitle: "OF PARTICIPATION", intro: "This is to certify that",
      body: (s, d) => `participated as a member school in ${EX(s, d)}.` },
  ],
};

const SERIES = Array.from({ length: 8 }, (_, i) => `Series ${i + 1}`);

function buildPdf(kind: Kind, award: number, extra: string, name: string, series: string, date: string, examDate: string, logo: string | null) {
  const t = AWARDS[kind][award] ?? AWARDS[kind][0];
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297, H = 210;
  const green: [number, number, number] = [6, 78, 59];
  const gold: [number, number, number] = [180, 140, 50];

  doc.setFillColor(253, 251, 243);
  doc.rect(0, 0, W, H, "F");
  doc.setDrawColor(...green); doc.setLineWidth(3); doc.rect(8, 8, W - 16, H - 16);
  doc.setDrawColor(...gold); doc.setLineWidth(0.8); doc.rect(13, 13, W - 26, H - 26);

  if (logo) {
    try { doc.addImage(logo, 22, 20, 28, 28); doc.addImage(logo, W - 50, 20, 28, 28); } catch { /* ignore bad image */ }
  }

  doc.setTextColor(...green);
  doc.setFont("times", "bold"); doc.setFontSize(15);
  doc.text("TANZANIA ADVANCED SOCRATIC SCHOOLS ASSOCIATION", W / 2, 30, { align: "center" });

  doc.setFont("times", "bold"); doc.setFontSize(40);
  doc.text(t.title, W / 2, 66, { align: "center" });
  doc.setTextColor(...gold); doc.setFontSize(18);
  doc.text(t.subtitle, W / 2, 77, { align: "center" });

  doc.setTextColor(60, 60, 60); doc.setFont("times", "italic"); doc.setFontSize(13);
  doc.text(t.intro, W / 2, 94, { align: "center" });

  doc.setTextColor(...green); doc.setFont("times", "bold"); doc.setFontSize(30);
  doc.text(name.toUpperCase() || "RECIPIENT NAME", W / 2, 112, { align: "center" });
  doc.setDrawColor(...gold); doc.setLineWidth(0.5); doc.line(W / 2 - 80, 116, W / 2 + 80, 116);

  let y = 128;
  if (extra.trim()) {
    doc.setTextColor(...gold); doc.setFont("times", "bold"); doc.setFontSize(13);
    doc.text(extra.trim(), W / 2, 124, { align: "center" }); y = 134;
  }
  doc.setTextColor(50, 50, 50); doc.setFont("times", "normal"); doc.setFontSize(13);
  doc.text(doc.splitTextToSize(t.body(series, examDate.trim() || "[examination date]"), 200), W / 2, y, { align: "center" });

  const d = new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.4);
  doc.line(35, 172, 105, 172); doc.line(W - 105, 172, W - 35, 172);
  doc.setFontSize(12); doc.setFont("times", "bold");
  doc.text(d, 70, 168, { align: "center" });
  doc.text("DAUDI MUSULA MANUMBA", W - 70, 178, { align: "center" });
  doc.setFont("times", "normal"); doc.setFontSize(10);
  doc.text("Date of Issue", 70, 178, { align: "center" });
  doc.text("TASSA Coordinator", W - 70, 184, { align: "center" });
  return doc;
}

export default function CertificateGeneratorPage() {
  const navigate = useNavigate();
  const [kind, setKind] = useState<Kind>("student");
  const [award, setAward] = useState(0);
  const [extra, setExtra] = useState("");
  const [name, setName] = useState("");
  const [series, setSeries] = useState("Series 6");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [examDate, setExamDate] = useState("");
  const [logo, setLogo] = useState<string | null>(null);
  const [preview, setPreview] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      const url = buildPdf(kind, award, extra, name, series, date, examDate, logo).output("bloburl").toString();
      setPreview((old) => { if (old) URL.revokeObjectURL(old); return url; });
    }, 300);
    return () => clearTimeout(id);
  }, [kind, award, extra, name, series, date, examDate, logo]);

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !f.type.startsWith("image/")) return;
    const r = new FileReader();
    r.onload = () => setLogo(r.result as string);
    r.readAsDataURL(f);
  };

  const download = () =>
    buildPdf(kind, award, extra, name, series, date, examDate, logo).save(`Certificate-${(name || "recipient").replace(/\s+/g, "_")}.pdf`);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to admin
        </Button>
        <h1 className="font-serif text-3xl font-bold text-foreground">Certificates</h1>
        <p className="mb-6 text-muted-foreground">Choose who it is for, type the name, and download.</p>

        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="space-y-5 rounded-lg border bg-card p-5">
            <div className="grid grid-cols-3 gap-2">
              {([["student", "Student", GraduationCap], ["teacher", "Teacher", UserRound], ["school", "School", School]] as const).map(([k, label, Icon]) => (
                <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} onClick={() => { setKind(k); setAward(0); setExtra(""); }}>
                  <Icon className="mr-1 h-4 w-4" /> {label}
                </Button>
              ))}
            </div>
            <div className="space-y-2">
              <Label>Certificate type</Label>
              <Select value={String(award)} onValueChange={(v) => setAward(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{AWARDS[kind].map((a, i) => <SelectItem key={a.label} value={String(i)}>{a.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">{kind === "student" ? "Student name" : kind === "teacher" ? "Teacher name" : "School name"}</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)}
                placeholder={kind === "student" ? "e.g. Neema John" : kind === "teacher" ? "e.g. Mr. Juma Hassan" : "e.g. Geita Secondary School"} />
            </div>
            {kind !== "school" && (
              <div className="space-y-2">
                <Label htmlFor="extra">{kind === "teacher" ? "School (optional)" : "Position or school (optional)"}</Label>
                <Input id="extra" value={extra} onChange={(e) => setExtra(e.target.value)}
                  placeholder={kind === "teacher" ? "e.g. Nyakato Secondary School" : "e.g. 1st Position Overall"} />
              </div>
            )}
            <div className="space-y-2">
              <Label>Examination series</Label>
              <Select value={series} onValueChange={setSeries}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SERIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exam-date">Examination conducted date</Label>
              <Input id="exam-date" value={examDate} onChange={(e) => setExamDate(e.target.value)}
                placeholder="e.g. 12–14 October 2026" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date of issue</Label>
              <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Logo</Label>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={onLogo} />
              {logo ? (
                <div className="flex items-center gap-3">
                  <img src={logo} alt="Logo" className="h-12 w-12 rounded border object-contain" />
                  <Button variant="ghost" size="sm" onClick={() => setLogo(null)}><X className="mr-1 h-4 w-4" />Remove</Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>
                  <Upload className="mr-2 h-4 w-4" /> Add logo (PNG or JPG)
                </Button>
              )}
            </div>
            <Button className="w-full" size="lg" onClick={download} disabled={!name.trim() || !examDate.trim() || !date}>
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
          </div>

          <div className="overflow-hidden rounded-lg border bg-muted">
            {preview && <iframe title="Certificate preview" src={`${preview}#toolbar=0&view=FitH`} className="h-[560px] w-full" />}
          </div>
        </div>
      </div>
    </div>
  );
}
