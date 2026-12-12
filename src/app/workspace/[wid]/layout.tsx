import { SimulationPanel } from "@/modules/simulation";

export default async function WorkspaceLayout({
  children,
  params,
}: LayoutProps<"/workspace/[wid]">) {
  const { wid } = await params;
  return (
    <>
      {children}
      <SimulationPanel key={wid} workspaceId={wid} />
    </>
  );
}
