import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1 className="text-5xl text-center font-bold tracking-widest uppercase">Pixel Drift</h1>
      <div className="flex flex-row flex-nowrap gap-4 my-6">
        <Link
          href="/ai"
          className="flex items-center justify-center aspect-square py-2 px-4 border-2 border-white bg-black basis-1/2 text-center text-xl animate-pulse"
        >
          AI Experience
        </Link>
        <Link
          href="/instant"
          className="flex items-center justify-center aspect-square py-2 px-4 border-2 border-white bg-black basis-1/2 text-center text-xl animate-pulse"
        >
          Instant Experience
        </Link>
      </div>
    </main>
  );
}
