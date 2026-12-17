import { LegalFooter, Nav } from "../nav";
import { Workspace } from "./workspace";

export default function DesignDraftWorkspace() {
  return (
    <div className="flex flex-1 flex-col">
      <Nav current="workspace" />
      <main className="flex flex-1 flex-col"><Workspace /></main>
      <LegalFooter />
    </div>
  );
}
