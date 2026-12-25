import { notFound } from 'next/navigation';

// Addresses that no other page has. Without this file Next.js answers them with its own plain English page.
// Made on each request: a stored copy for every wrong address someone tries would only pile up.
export const dynamic = 'force-dynamic';

// Said here too, so the browser tab gets the title of not-found.tsx.
export function generateMetadata() {
  notFound();
}

export default function NoSuchPage() {
  notFound();
}
