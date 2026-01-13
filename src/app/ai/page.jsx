import Experience from "@/components/ai/Experience";
import UserProvider from "@/components/UserProvider";

export default function Page() {
  return (
    <UserProvider>
      <h1 className="mb-8 text-2xl text-center font-bold uppercase">AI Experience</h1>
      <Experience />
    </UserProvider>
  );
}
