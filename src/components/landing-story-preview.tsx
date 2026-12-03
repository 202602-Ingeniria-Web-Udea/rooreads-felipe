"use client";

import { useState } from "react";
import { BookOpen, Heart, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const PREVIEW_PAGES = [
  {
    pageNumber: 1,
    text: "Sam is a cat. Sam has a tan hat.",
  },
  {
    pageNumber: 2,
    text: "Sam sat on the mat. The cat can nap on the mat.",
  },
  {
    pageNumber: 3,
    text: "A rat ran past the mat. Tap, tap, tap!",
  },
];

const SIGHT_WORDS = new Set(["the", "is", "a", "on"]);

export function LandingStoryPreview() {
  const [pageIdx, setPageIdx] = useState(0);
  const [showHearts, setShowHearts] = useState(true);
  const page = PREVIEW_PAGES[pageIdx];

  return (
    <Card className="border-2 shadow-md">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b bg-secondary/40 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" />
          <span className="font-reader text-sm font-semibold">
            Sam the Cat
          </span>
          <Badge variant="default" className="text-[11px]">
            CVC Short A
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Heart className="h-3.5 w-3.5 text-amber-600" />
          <Label
            htmlFor="hero-hearts"
            className="cursor-pointer text-xs text-muted-foreground"
          >
            Heart words
          </Label>
          <Switch
            id="hero-hearts"
            checked={showHearts}
            onCheckedChange={setShowHearts}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div className="flex min-h-[148px] flex-col items-center justify-center rounded-lg border bg-background p-6">
          <p className="font-reader text-center text-2xl font-medium leading-relaxed text-foreground sm:text-3xl">
            {page.text.split(/(\s+)/).map((tok, i) => {
              const clean = tok.replace(/[^a-zA-Z]/g, "").toLowerCase();
              if (showHearts && SIGHT_WORDS.has(clean)) {
                return (
                  <span
                    key={i}
                    className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-950 underline decoration-amber-400 decoration-2 underline-offset-4"
                  >
                    {tok}
                  </span>
                );
              }
              return <span key={i}>{tok}</span>;
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Heart words:</span>
            {["the", "is", "a", "on"].map((w) => (
              <Badge key={w} variant="heart" className="font-reader text-xs">
                {w}
              </Badge>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={pageIdx === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[48px] text-center text-xs font-medium text-muted-foreground">
              {page.pageNumber} / {PREVIEW_PAGES.length}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={pageIdx === PREVIEW_PAGES.length - 1}
              onClick={() =>
                setPageIdx((p) => Math.min(PREVIEW_PAGES.length - 1, p + 1))
              }
              aria-label="Página siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
