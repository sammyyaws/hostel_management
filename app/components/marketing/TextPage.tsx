export default function TextPage({
  title,
  sections,
}: {
  title: string;
  sections: [heading: string, text: string][];
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mt-9">
          <h2 className="text-lg font-bold">{heading}</h2>
          <p className="mt-2 leading-7 text-on-surface-variant">{text}</p>
        </section>
      ))}
    </article>
  );
}
