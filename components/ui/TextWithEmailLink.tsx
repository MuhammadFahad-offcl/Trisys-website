/** Turns the email address inside a text into a mailto link. */
export function TextWithEmailLink({
  text,
  email,
  className,
}: {
  text: string;
  email: string;
  className: string;
}) {
  const [before, after] = text.split(email);
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a href={`mailto:${email}`} className={className}>
        {email}
      </a>
      {after}
    </>
  );
}
