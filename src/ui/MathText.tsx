import katex from "katex";

interface MathTextProps {
  text: string;
}

export function MathText({ text }: MathTextProps) {
  const segments = text.split("$");
  if (segments.length % 2 === 0) {
    throw new Error(`Unbalanced "$" delimiter in text: ${text}`);
  }

  return (
    <>
      {segments.map((segment, index) => {
        if (index % 2 === 0) {
          return segment ? <span key={index}>{segment}</span> : null;
        }
        const html = katex.renderToString(segment, {
          throwOnError: true,
          displayMode: false,
        });
        return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </>
  );
}

interface TexProps {
  tex: string;
  className?: string;
}

export function Tex({ tex, className }: TexProps) {
  const html = katex.renderToString(tex, {
    throwOnError: true,
    displayMode: true,
  });
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
