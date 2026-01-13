import UserProvider from "@/components/UserProvider";

export default function Page() {
  return (
    <UserProvider>
      <h1 className="text-2xl text-center font-bold uppercase">AI Experience</h1>
    </UserProvider>
  );
}
