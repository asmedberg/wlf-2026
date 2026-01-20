import { ObjectProvider } from "@/components/instant/ObjectProvider";
import Objects from "@/components/instant/Objects";

export default function Page() {
  return (
    <ObjectProvider>
      <h1 className="mb-6 text-2xl text-center font-bold uppercase">Instant Experience</h1>
      <Objects />
    </ObjectProvider>
  );
}
