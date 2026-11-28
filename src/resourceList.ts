export type Resource = { id: string; title: string; kind: "Reference" | "Practice data" | "Guide"; blurb: string; file: string; bytes: number };

// Files live in public/resources. bytes is the file size when this list was written.
export const resources: Resource[] = [
  { id: "python-reference", title: "Python quick reference", kind: "Reference", blurb: "The syntax from the Python lessons on one page, with common errors and what they mean.", file: "/resources/python-reference.md", bytes: 2001 },
  { id: "javascript-reference", title: "JavaScript quick reference", kind: "Reference", blurb: "The syntax from the JavaScript lessons on one page, with common errors and what they mean.", file: "/resources/javascript-reference.md", bytes: 1902 },
  { id: "practice-sales", title: "Practice data: sales (CSV)", kind: "Practice data", blurb: "Sample sales rows to practise reading CSV and building reports. Sample data for practice, not real sales.", file: "/resources/practice-sales.csv", bytes: 141 },
  { id: "practice-towns", title: "Practice data: town temperatures (JSON)", kind: "Practice data", blurb: "Sample towns and temperatures to practise reading JSON. Sample data for practice, not real measurements.", file: "/resources/practice-towns.json", bytes: 211 },
  { id: "using-offline", title: "Using Qimuro Academy Pro offline", kind: "Guide", blurb: "How to set the platform up once and keep learning without internet.", file: "/resources/using-offline.md", bytes: 1413 },
];
