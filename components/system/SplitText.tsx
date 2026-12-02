import { Fragment, type ElementType } from "react";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  /** "chars" wraps each character; "words" wraps each word only. */
  by?: "chars" | "words";
  charClassName?: string;
};

/**
 * Accessible split text: screen readers get the full string once,
 * the visual spans are aria-hidden. Words never break mid-word.
 */
export function SplitText({ text, as: Tag = "span", className, by = "chars", charClassName = "split-char" }: Props) {
  const words = text.split(" ");
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      {words.map((word, wi) => (
        <Fragment key={wi}>
          <span className="split-word" aria-hidden="true">
            {by === "words"
              ? word
              : Array.from(word).map((ch, ci) => (
                  <span key={ci} className={charClassName}>{ch}</span>
                ))}
          </span>
          {wi < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
