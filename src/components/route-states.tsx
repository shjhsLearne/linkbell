import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-extrabold">頁面載入失敗</h1>
        <p className="mt-2 text-sm text-muted-foreground">請再試一次，或回到首頁。</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            再試一次
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">回首頁</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-extrabold">找不到這個頁面</h1>
        <div className="mt-6">
          <Button asChild>
            <Link to="/">回首頁</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
