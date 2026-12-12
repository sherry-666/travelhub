import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="max-w-[1200px] mx-auto px-6 py-20 flex flex-col gap-4 items-start">
      <h1 className="font-serif text-[44px]">Page not found</h1>
      <p className="text-muted">This page doesn’t exist, or the link is out of date.</p>
      <Link href="/en" className="font-semibold">Back to the home page →</Link>
    </main>
  );
}
