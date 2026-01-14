import UserProvider from "@/components/UserProvider";
import Switches from "@/components/instant/Switches";

export default function Page() {
  return (
    <UserProvider>
      <h1 className="text-2xl text-center font-bold uppercase">Instant Experience</h1>
      <Switches />
    </UserProvider>
  );
}
