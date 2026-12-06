import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function MathText({ children }) {
  let source = String(children || "")
    .replace(/\\\\\(/g, "$")
    .replace(/\\\\\)/g, "$")
    .replace(/\\\\\[/g, "$$")
    .replace(/\\\\\]/g, "$$")
    .replace(/\\\(/g, "$")
    .replace(/\\\)/g, "$")
    .replace(/\\\[/g, "$$")
    .replace(/\\\]/g, "$$")
    .replace(/\\\\([A-Za-z])/g, "\\$1");

  // Normalize legacy exam data that contains bare vector commands.
  const vectorPattern =
    /\\(?:vec|overrightarrow|overline|underline|widehat|tilde|hat|bar|dot|ddot)\s*(?:\{(?:[^{}]|\{[^{}]*\})*\}|[A-Za-z])/g;

  source = source
    .split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g)
    .map((part) =>
      /^\$\$[\s\S]*\$\$?$/.test(part) || /^\$[^$\n]+\$$/.test(part)
        ? part
        : part.replace(vectorPattern, (expression) => `$${expression}$`),
    )
    .join("");

  return (
    <div className="math-text">
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
