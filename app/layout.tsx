import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
export const metadata = {
  title: "PrepAI • Resume Analyser",
  description:
    "Compare your resume with a job description and prepare for your next role.",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
