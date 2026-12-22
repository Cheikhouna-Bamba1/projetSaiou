// Cas de test (semgrep --test) en .jsx : le mode test de Semgrep ne lit pas les .tsx ;
// la règle s'applique bien aux .tsx en analyse normale.
export function Fautif({ html }) {
  // ruleid: dakar-no-dangerously-set-inner-html
  return <div className="x" dangerouslySetInnerHTML={{ __html: html }} />;
}

// ruleid: dakar-no-dangerously-set-inner-html
export const props = {
  id: "a",
  dangerouslySetInnerHTML: { __html: "<b>x</b>" },
};

export function Correct({ texte }) {
  // ok: dakar-no-dangerously-set-inner-html
  return <div className="x">{texte}</div>;
}
