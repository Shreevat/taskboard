import ClientBoard from "@/components/taskboard/ClientBoard";

export default function Home() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-border px-6 py-3">
        <p className="text-xs text-muted-foreground">Drag cards and columns to reorder</p>
      </header>

      {/* Board */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden">
        <ClientBoard />
      </main>
    </div>
  );
}
