export default function AuthHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 text-on-surface-variant">{text}</p>
    </div>
  );
}
