export default function RootLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="flex flex-col items-center space-y-3" role="status" aria-live="polite">
        <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-dark-muted font-medium">Loading...</p>
      </div>
    </div>
  );
}
