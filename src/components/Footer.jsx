import Link from "next/link";

export default function Footer() {
  return (
    <footer className="p-2">
      <div className="max-w-md mx-auto text-gray-200 text-center text-balance">
        <p className="text-sm">
          Presented by{" "}
          <Link
            href="https://forgoodandco.com"
            target="_blank"
            rel="noferrer nofollow"
            className="bg-linear-30 from-(--color-stop-1) via-(--color-stop-2) to-(--color-stop-3) bg-clip-text text-transparent"
          >
            For Good &amp; Company
          </Link>
          .
        </p>
        <p className="text-sm">Web experience by Adam Smedberg</p>
      </div>
    </footer>
  );
}
