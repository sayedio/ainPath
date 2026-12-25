/** Shows a letter from its plain text: "## " a heading, "> " a quoted chat line, "- " a list item. */
export function LetterBody({ text }: { text: string }) {
  return text.split(/\n{2,}/).map((p, i) => {
    const lines = p.split("\n");
    if (p.startsWith("## ")) return <h3 key={i} className="mt-2 text-lg">{p.slice(3)}</h3>;
    if (lines.every((l) => l.startsWith("> ")))
      return (
        <blockquote key={i} className="grid gap-1 border-l-2 border-primary pl-4 text-foreground/85">
          {lines.map((l, j) => <p key={j} className="break-words">{l.slice(2)}</p>)}
        </blockquote>
      );
    if (lines.every((l) => l.startsWith("- ")))
      return <ul key={i} className="grid gap-1">{lines.map((l, j) => <li key={j} className="break-words">{l.slice(2)}</li>)}</ul>;
    return <p key={i} className="break-words whitespace-pre-line">{p}</p>;
  });
}
