import Link from "next/link";

const StyledLink = ({ href, children }) => {
  return (
    <Link
      href={href}
      replace={true}
      className={[
        "flex items-center justify-center basis-1/2 w-full max-w-48",
        "aspect-square py-2 px-4 bg-black/65 text-center text-xl gradient-border"
      ].join(" ")}
    >
      {children}
    </Link>
  );
};

export default function Home() {
  return (
    <main>
      <h1 className="text-5xl text-center font-bold tracking-widest uppercase">Pixel Drift</h1>
      <div className="flex flex-col sm:flex-row flex-nowrap items-center gap-6 my-6">
        <StyledLink href="/ai">AI Experience</StyledLink>
        <StyledLink href="/instant">Instant Experience</StyledLink>
      </div>
    </main>
  );
}
