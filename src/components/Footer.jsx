import Link from "next/link";

const StyledLink = ({ href, children }) => {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-linear-30 from-(--color-stop-1) via-(--color-stop-2) to-(--color-stop-3) bg-clip-text text-transparent"
    >
      {children}
    </Link>
  );
};

export default function Footer() {
  return (
    <footer className="p-2">
      <div className="max-w-md mx-auto text-gray-200 text-center text-balance">
        <p className="text-sm">
          Presented by <StyledLink href="https://forgoodandco.com">For Good &amp; Company</StyledLink>.
        </p>
        <p className="text-sm">
          Web experience by <StyledLink href="https://out-of-site.com">Adam Smedberg</StyledLink>
        </p>
      </div>
    </footer>
  );
}
