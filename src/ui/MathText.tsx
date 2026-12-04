import { useLayoutEffect, useRef, useState } from "react";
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

export function FitTexLine({ tex, className }: { tex: string; className?: string }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const [scalePct, setScalePct] = useState(100);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!box || !inner) return;

    const measure = () => {
      inner.style.fontSize = "100%";
      const available = box.clientWidth;
      const needed = inner.scrollWidth;
      if (available > 0 && needed > available) {
        const pct = Math.max(60, Math.floor((available / needed) * 100));
        setScalePct(pct);
        inner.style.fontSize = `${pct}%`;
      } else {
        setScalePct(100);
        inner.style.fontSize = "100%";
      }
    };

    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(box);
      return () => ro.disconnect();
    }
  }, [tex]);

  return (
    <span ref={boxRef} className={`fit-tex-line${className ? ` ${className}` : ""}`}>
      <span
        ref={innerRef}
        className="fit-tex-inner"
        style={{ fontSize: `${scalePct}%` }}
      >
        <Tex tex={tex} />
      </span>
    </span>
  );
}

interface RuleLinesProps {
  tex: string;
  className?: string;
}

export function RuleLines({ tex, className }: RuleLinesProps) {
  const parts = tex
    .split("\\qquad")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  return (
    <span className={`rule-lines${className ? ` ${className}` : ""}`}>
      {parts.map((part, idx) => (
        <FitTexLine key={idx} tex={part} />
      ))}
    </span>
  );
}
