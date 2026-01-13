import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1 className="text-2xl text-center font-bold uppercase">Welcome</h1>
      <div className="flex flex-row flex-nowrap gap-4 my-6">
        <Link href="/ai" className="py-2 px-4 border border-white rounded basis-1/2 text-center">
          AI Experience
        </Link>
        <Link href="/instant" className="py-2 px-4 border border-white rounded basis-1/2 text-center">
          Instant Experience
        </Link>
      </div>
    </main>
  );
}
