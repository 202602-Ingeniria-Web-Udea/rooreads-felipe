"use client";

import { useState, useEffect } from "react";
import { ListFilter, PenLine } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PHONICS_CATALOG,
  PHONICS_STAGE_GROUPS,
  findPhonicsPatternByLabel,
} from "@/lib/phonics-catalog";

interface PhonicsLevelSelectorProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

export function PhonicsLevelSelector({
  id = "phonicsLevel",
  label = "Nivel fonético",
  value,
  onChange,
}: PhonicsLevelSelectorProps) {
  const [mode, setMode] = useState<"catalog" | "manual">(() =>
    findPhonicsPatternByLabel(value) ? "catalog" : "manual"
  );

  useEffect(() => {
    const matched = findPhonicsPatternByLabel(value);
    if (matched) {
      setMode("catalog");
    }
  }, [value]);

  const handleModeChange = (next: string) => {
    const nextMode = next as "catalog" | "manual";
    setMode(nextMode);
    if (nextMode === "catalog" && !findPhonicsPatternByLabel(value)) {
      onChange(PHONICS_CATALOG[0].label);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Tabs value={mode} onValueChange={handleModeChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="catalog" className="gap-1.5 text-xs">
            <ListFilter className="h-3.5 w-3.5" />
            Desde lista
          </TabsTrigger>
          <TabsTrigger value="manual" className="gap-1.5 text-xs">
            <PenLine className="h-3.5 w-3.5" />
            Manual
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="mt-2">
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger id={id}>
              <SelectValue placeholder="Selecciona un patrón del Scope & Sequence" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {PHONICS_STAGE_GROUPS.map((group) => (
                <SelectGroup key={group.stage}>
                  <SelectLabel>{group.stage}</SelectLabel>
                  {group.items.map((item) => (
                    <SelectItem key={item.id} value={item.label}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </TabsContent>

        <TabsContent value="manual" className="mt-2">
          <Input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ej. CVC Short I & O, o combinación personalizada"
            required
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
