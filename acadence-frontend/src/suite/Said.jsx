/** Text that arrives word by word, as if someone were saying it. Screen readers get it whole. */
export default function Said({ children }) {
  const text = [children].flat().join("");
  return (
    <span className="s-said" key={text}>
      <span className="s-sr">{text}</span>
      {text.split(/(?<=\s)/).map((word, i) => <span key={i} aria-hidden="true" style={{ "--i": Math.min(i, 40) }}>{word}</span>)}
    </span>
  );
}
