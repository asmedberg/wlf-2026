import HomePage from "@/components/HomePage";

export default function Home() {
  // return <HomePage />;
  return (
    <div className="text-center">
      <h2 className="mb-6 text-shadow-med">Thank You!</h2>
      <div className="text-xl leading-tight text-balance">
        <p className="mb-4">
          We had over <strong className="text-(--color-stop-1) text-shadow-light">450</strong> Imaginations and over{" "}
          <strong className="text-(--color-stop-1) text-shadow-light">3200</strong> Object Interactions!
        </p>
        <p>
          Thanks again to everyone that participated. It was an amazing Winter Lights Festival 2026! Hope to see you
          again next year.
        </p>
      </div>
    </div>
  );
}
