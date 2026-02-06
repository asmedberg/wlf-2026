"use client";
import Link from "next/link";
import { useLocation } from "@/lib/LocationProvider";

const StyledLink = ({ href, children }) => {
  return (
    <Link
      href={href}
      replace={true}
      className={[
        "flex items-center justify-center basis-1/2 w-full max-w-48",
        "aspect-square py-2 px-4 bg-black/85 text-center text-xl gradient-border"
      ].join(" ")}
    >
      {children}
    </Link>
  );
};

export default function HomePage() {
  const { locationStatus, checkLocation } = useLocation();

  if (locationStatus === "checking") {
    return (
      <div className="text-center">
        <h2 className="text-shadow-med">Checking Your Location</h2>
        <p className="text-shadow-med">Please allow location access to participate</p>
      </div>
    );
  }

  if (locationStatus === "denied") {
    return (
      <div className="text-center">
        <h2 className="text-shadow-med">Location Access Required</h2>
        <p className="mb-6 text-shadow-med">You can still view the installation</p>
        <button onClick={checkLocation}>Try Again</button>
      </div>
    );
  }

  if (locationStatus === "outside") {
    return (
      <div className="text-center">
        <h2 className="mb-6 text-shadow-med">You&apos;re too far from the experience.</h2>
        <button onClick={checkLocation}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row flex-nowrap items-center gap-6 my-6">
      <StyledLink href="/ai">AI Experience</StyledLink>
      <StyledLink href="/instant">Instant Experience</StyledLink>
    </div>
  );
}
