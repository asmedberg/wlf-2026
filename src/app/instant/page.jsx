import UserProvider from "@/components/UserProvider";

export default function Page() {
  return (
    <UserProvider>
      <h1 className="text-2xl text-center font-bold uppercase">Instant Experience</h1>
    </UserProvider>
  );
}
