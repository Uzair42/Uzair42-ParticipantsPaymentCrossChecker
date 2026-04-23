import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, RotateCcw, Save, Check } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

type TemplateName = "emerald" | "royal-blue" | "crimson" | "monochrome" | "purple";

interface CardCustomizerProps {
  currentCustomization?: { template?: TemplateName };
  onSave?: () => void;
}

export function CardCustomizer({ currentCustomization, onSave }: CardCustomizerProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateName>(
    currentCustomization?.template || "emerald"
  );
  const [isSaving, setIsSaving] = useState(false);

  const templatesQuery = trpc.admin.getCardTemplates.useQuery();
  const updateMutation = trpc.admin.updateCardCustomization.useMutation();

  const templates = templatesQuery.data?.templates || [];

  const handleSave = async () => {
    try {
      setIsSaving(true);
      await updateMutation.mutateAsync({ template: selectedTemplate });
      toast.success("Card template updated!");
      onSave?.();
    } catch (error: any) {
      toast.error(error?.message || "Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  if (templatesQuery.isLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <span className="ml-2 text-slate-600">Loading templates...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map(t => {
          const colors = t.template.colors as any;
          const bg = colors?.backgroundGradient;
          const overlay = colors?.overlayGradient;
          const accent = colors?.borderMain || "#fbbf24";
          const isSelected = selectedTemplate === t.name;

          return (
            <button
              key={t.name}
              onClick={() => setSelectedTemplate(t.name as TemplateName)}
              className={`relative rounded-xl border-2 p-0 overflow-hidden transition-all text-left ${
                isSelected
                  ? "border-emerald-500 ring-2 ring-emerald-200"
                  : "border-slate-200 hover:border-slate-400"
              }`}
            >
              {isSelected && (
                <div className="absolute top-2 right-2 z-10 bg-emerald-500 rounded-full p-1">
                  <Check className="h-3 w-3 text-white" />
                </div>
              )}

              {/* Preview card miniature */}
              <div
                className="h-32 w-full relative"
                style={{
                  background: bg
                    ? `linear-gradient(${bg.direction || 135}deg, ${bg.color1}, ${bg.color2}, ${bg.color3})`
                    : "#1a1a1a",
                }}
              >
                {overlay && (
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(${overlay.direction || 135}deg, ${overlay.color1}, ${overlay.color2}, ${overlay.color3})`,
                      opacity: overlay.opacity || 0.2,
                    }}
                  />
                )}

                {/* Mini card layout preview */}
                <div className="absolute inset-3 border rounded-lg flex flex-col" style={{ borderColor: accent }}>
                  <div className="px-3 pt-2 pb-1 text-center border-b" style={{ borderColor: `${accent}40` }}>
                    <div className="h-1.5 w-16 mx-auto rounded" style={{ backgroundColor: accent, opacity: 0.7 }} />
                    <div className="h-2 w-24 mx-auto mt-1 rounded bg-white/70" />
                  </div>
                  <div className="flex-1 flex">
                    <div className="flex-1 px-2 py-2 space-y-1">
                      <div className="h-1 w-10 rounded" style={{ backgroundColor: accent, opacity: 0.5 }} />
                      <div className="h-2 w-20 rounded bg-white/60" />
                      <div className="h-1 w-14 rounded bg-white/30" />
                    </div>
                    <div className="w-12 flex items-center justify-center border-l" style={{ borderColor: `${accent}30` }}>
                      <div className="w-7 h-7 rounded bg-white/80" />
                    </div>
                  </div>
                  <div className="px-2 py-1 border-t flex justify-between" style={{ borderColor: `${accent}40` }}>
                    <div className="h-1 w-16 rounded bg-white/30" />
                    <div className="h-1 w-8 rounded" style={{ backgroundColor: accent, opacity: 0.4 }} />
                  </div>
                </div>
              </div>

              <div className="p-3 bg-white">
                <p className="text-sm font-bold text-slate-900 capitalize">{(t.name as string).replace(/-/g, " ")}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full border border-slate-200" style={{ backgroundColor: bg?.color1 || "#1a1a1a" }} />
                  <span className="h-3 w-3 rounded-full border border-slate-200" style={{ backgroundColor: overlay?.color2 || "#1e5b44" }} />
                  <span className="h-3 w-3 rounded-full border border-slate-200" style={{ backgroundColor: accent }} />
                  <span className="text-[10px] text-slate-500 ml-1">
                    {(t.template.layout as any)?.showCornerDecorations ? "ornate" : "minimal"}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-[#173f31] hover:bg-[#0f2b21] text-white px-8"
        >
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Apply Template
        </Button>
      </div>
    </div>
  );
}
